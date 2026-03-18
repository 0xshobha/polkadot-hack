// SPDX-License-Identifier: MIT
pragma solidity ^0.8.28;

import {ERC4626} from "@openzeppelin/contracts/token/ERC20/extensions/ERC4626.sol";
import {ERC20} from "@openzeppelin/contracts/token/ERC20/ERC20.sol";
import {IERC20} from "@openzeppelin/contracts/token/ERC20/IERC20.sol";
import {SafeERC20} from "@openzeppelin/contracts/token/ERC20/utils/SafeERC20.sol";
import {AccessControl} from "@openzeppelin/contracts/access/AccessControl.sol";
import {ReentrancyGuard} from "@openzeppelin/contracts/utils/ReentrancyGuard.sol";
import {Pausable} from "@openzeppelin/contracts/utils/Pausable.sol";
import {Math} from "@openzeppelin/contracts/utils/math/Math.sol";

import {IStakingManager} from "../staking/IStakingManager.sol";
import {PUSDStablecoin} from "./PUSDStablecoin.sol";
import {WPAS} from "./WPAS.sol";
import {MockPriceOracle} from "../oracle/MockPriceOracle.sol";

/// @title PolkaYieldXVault
/// @notice Hybrid yield-bearing vault on Polkadot Hub. Deposits are tracked via
/// StakingManager for yield accrual. pUSD stablecoin is minted at a
/// configurable collateral ratio. ERC4626-compliant for composability.
contract PolkaYieldXVault is ERC4626, AccessControl, ReentrancyGuard, Pausable {
    using SafeERC20 for IERC20;
    using Math for uint256;

    bytes32 public constant OPTIMIZER_ROLE = keccak256("OPTIMIZER_ROLE");
    bytes32 public constant GUARDIAN_ROLE = keccak256("GUARDIAN_ROLE");

    IStakingManager public immutable stakingManager;
    PUSDStablecoin public immutable stablecoin;

    /// @dev Collateral ratio in basis points (15000 = 150%)
    uint256 public collateralRatioBps;
    uint256 private constant BPS_DENOMINATOR = 10_000;

    /// @dev Optional price oracle for PAS/USD. If set, _assetsToPUSD uses
    /// the oracle price instead of assuming 1 PAS = 1 USD.
    MockPriceOracle public priceOracle;

    uint256 public totalStaked;
    uint256 public totalPUSDMinted;

    event StablecoinMinted(address indexed to, uint256 amount);
    event StablecoinBurned(address indexed from, uint256 amount);
    event YieldHarvested(uint256 rewards);
    event CollateralRatioUpdated(uint256 oldRatio, uint256 newRatio);
    event OracleUpdated(address oldOracle, address newOracle);

    error ZeroAddress();
    error CollateralRatioTooLow();

    constructor(
        IERC20 asset_,
        IStakingManager stakingManager_,
        PUSDStablecoin stablecoin_,
        address admin
    )
        ERC4626(asset_)
        ERC20("PolkaYieldX Vault Share", "pyxDOT")
    {
        if (address(stakingManager_) == address(0)) revert ZeroAddress();
        if (address(stablecoin_) == address(0)) revert ZeroAddress();
        if (admin == address(0)) revert ZeroAddress();

        stakingManager = stakingManager_;
        stablecoin = stablecoin_;
        collateralRatioBps = 15_000; // 150%

        _grantRole(DEFAULT_ADMIN_ROLE, admin);
        _grantRole(GUARDIAN_ROLE, admin);
    }

    // -------------------------------------------------------------------------
    // ERC4626 overrides
    // -------------------------------------------------------------------------

    /// @notice Total assets under management. Returns the vault's actual token
    /// balance. In production with a real staking precompile, this would
    /// include accrued rewards. The mock StakingManager tracks yield
    /// separately for display/demo purposes.
    function totalAssets() public view override returns (uint256) {
        return IERC20(asset()).balanceOf(address(this));
    }

    /// @notice Projected total value including virtual staking rewards.
    /// Used by the frontend to display estimated APY.
    function projectedTotalValue() external view returns (uint256) {
        return stakingManager.getTotalValue();
    }

    function deposit(uint256 assets, address receiver)
        public override nonReentrant whenNotPaused returns (uint256)
    {
        return super.deposit(assets, receiver);
    }

    function mint(uint256 shares, address receiver)
        public override nonReentrant whenNotPaused returns (uint256)
    {
        return super.mint(shares, receiver);
    }

    function withdraw(uint256 assets, address receiver, address owner)
        public override nonReentrant whenNotPaused returns (uint256)
    {
        return super.withdraw(assets, receiver, owner);
    }

    function redeem(uint256 shares, address receiver, address owner)
        public override nonReentrant whenNotPaused returns (uint256)
    {
        return super.redeem(shares, receiver, owner);
    }

    /// @dev Hook after ERC4626 pulls tokens from caller and mints shares.
    function _deposit(address caller, address receiver, uint256 assets, uint256 shares)
        internal override
    {
        super._deposit(caller, receiver, assets, shares);

        stakingManager.stake(assets);
        totalStaked += assets;

        uint256 pusdAmount = _assetsToPUSD(assets);
        stablecoin.mint(receiver, pusdAmount);
        totalPUSDMinted += pusdAmount;
        emit StablecoinMinted(receiver, pusdAmount);
    }

    /// @dev Hook that burns shares and transfers assets out. We unstake first
    /// so the vault has sufficient token balance for the transfer.
    function _withdraw(
        address caller,
        address receiver,
        address owner,
        uint256 assets,
        uint256 shares
    ) internal override {
        // Unstake so the vault's WPAS balance covers the outgoing transfer.
        uint256 staked = stakingManager.getStakedBalance();
        uint256 unstakeAmount = assets > staked ? staked : assets;
        if (unstakeAmount > 0) {
            stakingManager.unstake(unstakeAmount);
            totalStaked = totalStaked > unstakeAmount ? totalStaked - unstakeAmount : 0;
        }

        // Burn pUSD proportional to withdrawn assets. Reverts if the owner
        // does not hold enough pUSD or has not approved the vault -- this
        // prevents the exploit where a user transfers pUSD away and then
        // withdraws collateral for free.
        uint256 pusdToBurn = _assetsToPUSD(assets);
        if (pusdToBurn > 0) {
            stablecoin.burnFrom(owner, pusdToBurn);
            totalPUSDMinted = totalPUSDMinted > pusdToBurn ? totalPUSDMinted - pusdToBurn : 0;
            emit StablecoinBurned(owner, pusdToBurn);
        }

        super._withdraw(caller, receiver, owner, assets, shares);
    }

    // -------------------------------------------------------------------------
    // Yield operations
    // -------------------------------------------------------------------------

    /// @notice Harvest staking rewards and compound them. Mints mock WPAS to
    /// the vault so totalAssets() actually increases and the ERC4626 share
    /// price appreciates. In production with a real staking precompile,
    /// rewards would arrive as native tokens instead of minting.
    function harvestYield() external onlyRole(OPTIMIZER_ROLE) nonReentrant {
        uint256 rewards = stakingManager.claimRewards();
        if (rewards > 0) {
            WPAS(payable(asset())).mintYield(address(this), rewards);
            stakingManager.stake(rewards);
            totalStaked += rewards;
        }
        emit YieldHarvested(rewards);
    }

    // -------------------------------------------------------------------------
    // Admin
    // -------------------------------------------------------------------------

    function setCollateralRatio(uint256 newRatioBps) external onlyRole(DEFAULT_ADMIN_ROLE) {
        if (newRatioBps < BPS_DENOMINATOR) revert CollateralRatioTooLow();
        uint256 old = collateralRatioBps;
        collateralRatioBps = newRatioBps;
        emit CollateralRatioUpdated(old, newRatioBps);
    }

    function setPriceOracle(MockPriceOracle oracle) external onlyRole(DEFAULT_ADMIN_ROLE) {
        address old = address(priceOracle);
        priceOracle = oracle;
        emit OracleUpdated(old, address(oracle));
    }

    function pause() external onlyRole(GUARDIAN_ROLE) {
        _pause();
    }

    function unpause() external onlyRole(GUARDIAN_ROLE) {
        _unpause();
    }

    // -------------------------------------------------------------------------
    // Internal helpers
    // -------------------------------------------------------------------------

    /// @dev Convert asset amount to pUSD using collateral ratio and oracle
    /// price. If no oracle is set, assumes 1 PAS = 1 USD (testnet default).
    /// Formula: pUSD = (assets * price * BPS_DENOMINATOR) / (collateralRatio * 10^oracleDecimals)
    function _assetsToPUSD(uint256 assets) internal view returns (uint256) {
        if (address(priceOracle) != address(0)) {
            int256 price = priceOracle.getPrice();
            if (price > 0) {
                uint256 oracleDecimals = 10 ** uint256(priceOracle.DECIMALS());
                return assets.mulDiv(
                    uint256(price) * BPS_DENOMINATOR,
                    collateralRatioBps * oracleDecimals
                );
            }
        }
        return assets.mulDiv(BPS_DENOMINATOR, collateralRatioBps);
    }

    function supportsInterface(bytes4 interfaceId)
        public view override(AccessControl) returns (bool)
    {
        return super.supportsInterface(interfaceId);
    }
}
