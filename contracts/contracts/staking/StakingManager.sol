// SPDX-License-Identifier: MIT
pragma solidity ^0.8.28;

import {IStakingManager} from "./IStakingManager.sol";
import {AccessControl} from "@openzeppelin/contracts/access/AccessControl.sol";

/// @title StakingManager
/// @notice Mock staking implementation for Polkadot Hub TestNet.
/// Simulates yield accrual at a configurable APY since the native staking
/// precompile is not yet available (polkadot-sdk#8367).
/// Designed behind IStakingManager so the mock can be swapped for the real
/// precompile with zero changes to the vault contract.
contract StakingManager is IStakingManager, AccessControl {
    bytes32 public constant VAULT_ROLE = keccak256("VAULT_ROLE");
    bytes32 public constant ADMIN_ROLE = DEFAULT_ADMIN_ROLE;

    /// @dev APY in basis points (1200 = 12.00%)
    uint256 public apyBps;

    uint256 public stakedBalance;
    uint256 public lastRewardTimestamp;
    uint256 public accumulatedRewards;

    uint256 private constant BPS_DENOMINATOR = 10_000;
    uint256 private constant SECONDS_PER_YEAR = 365 days;

    error ZeroAmount();
    error InsufficientStakedBalance(uint256 requested, uint256 available);

    constructor(address admin, uint256 initialApyBps) {
        _grantRole(DEFAULT_ADMIN_ROLE, admin);
        apyBps = initialApyBps;
        lastRewardTimestamp = block.timestamp;
    }

    /// @notice Stake assets. Called by the vault after receiving deposits.
    function stake(uint256 amount) external onlyRole(VAULT_ROLE) {
        if (amount == 0) revert ZeroAmount();
        _accrueRewards();
        stakedBalance += amount;
        emit Staked(msg.sender, amount);
    }

    /// @notice Unstake assets. Called by the vault during withdrawals.
    function unstake(uint256 amount) external onlyRole(VAULT_ROLE) {
        if (amount == 0) revert ZeroAmount();
        if (amount > stakedBalance)
            revert InsufficientStakedBalance(amount, stakedBalance);
        _accrueRewards();
        stakedBalance -= amount;
        emit Unstaked(msg.sender, amount);
    }

    /// @notice Claim accrued rewards. Returns them to the vault for compounding.
    function claimRewards() external onlyRole(VAULT_ROLE) returns (uint256 rewards) {
        _accrueRewards();
        rewards = accumulatedRewards;
        accumulatedRewards = 0;
        emit RewardsClaimed(msg.sender, rewards);
    }

    function getStakedBalance() external view returns (uint256) {
        return stakedBalance;
    }

    function getRewards() external view returns (uint256) {
        return accumulatedRewards + _pendingRewards();
    }

    function getTotalValue() external view returns (uint256) {
        return stakedBalance + accumulatedRewards + _pendingRewards();
    }

    /// @notice Admin function to update the simulated APY.
    function setApyBps(uint256 newApyBps) external onlyRole(ADMIN_ROLE) {
        _accrueRewards();
        apyBps = newApyBps;
    }

    function _accrueRewards() internal {
        uint256 pending = _pendingRewards();
        if (pending > 0) {
            accumulatedRewards += pending;
        }
        lastRewardTimestamp = block.timestamp;
    }

    function _pendingRewards() internal view returns (uint256) {
        if (stakedBalance == 0 || block.timestamp <= lastRewardTimestamp) {
            return 0;
        }
        uint256 elapsed = block.timestamp - lastRewardTimestamp;
        return (stakedBalance * apyBps * elapsed) / (BPS_DENOMINATOR * SECONDS_PER_YEAR);
    }
}
