// SPDX-License-Identifier: MIT
pragma solidity ^0.8.28;

/// @title IERC20Precompile
/// @notice Interface for Polkadot Hub per-asset ERC20 precompiles.
/// Each native asset in the Assets pallet maps to a precompile at a
/// deterministic address derived from its asset ID.
/// Note: name(), symbol(), decimals() are NOT available via precompile;
/// metadata comes from the Assets pallet storage.
interface IERC20Precompile {
    function totalSupply() external view returns (uint256);
    function balanceOf(address account) external view returns (uint256);
    function allowance(address owner, address spender) external view returns (uint256);
    function transfer(address to, uint256 amount) external returns (bool);
    function approve(address spender, uint256 amount) external returns (bool);
    function transferFrom(address from, address to, uint256 amount) external returns (bool);
}
