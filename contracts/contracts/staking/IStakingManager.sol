// SPDX-License-Identifier: MIT
pragma solidity ^0.8.28;

/// @title IStakingManager
/// @notice Abstraction over native DOT/PAS staking on Polkadot Hub.
/// Designed so the mock can be swapped for the real staking precompile
/// once paritytech/polkadot-sdk#8367 ships.
interface IStakingManager {
    event Staked(address indexed account, uint256 amount);
    event Unstaked(address indexed account, uint256 amount);
    event RewardsClaimed(address indexed account, uint256 amount);

    /// @notice Stake assets for yield generation.
    /// @param amount The amount of underlying asset to stake.
    function stake(uint256 amount) external;

    /// @notice Unstake previously staked assets.
    /// @param amount The amount of underlying asset to unstake.
    function unstake(uint256 amount) external;

    /// @notice Claim accrued staking rewards.
    /// @return rewards The amount of rewards claimed.
    function claimRewards() external returns (uint256 rewards);

    /// @notice Total staked balance (principal only, excludes unclaimed rewards).
    function getStakedBalance() external view returns (uint256);

    /// @notice Accrued but unclaimed staking rewards.
    function getRewards() external view returns (uint256);

    /// @notice Total value: staked principal + unclaimed rewards.
    function getTotalValue() external view returns (uint256);
}
