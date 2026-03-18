// SPDX-License-Identifier: MIT
pragma solidity ^0.8.28;

import {ERC20} from "@openzeppelin/contracts/token/ERC20/ERC20.sol";

/// @title WPAS
/// @notice Wrapped PAS token for use as the ERC4626 vault's underlying asset.
/// Similar to WETH -- wraps native PAS into an ERC20 for vault compatibility.
/// Includes a mintYield function for the mock staking system to materialize
/// rewards as actual tokens so the ERC4626 share price appreciates.
contract WPAS is ERC20 {
    event Deposit(address indexed account, uint256 amount);
    event Withdrawal(address indexed account, uint256 amount);

    constructor() ERC20("Wrapped PAS", "WPAS") {}

    receive() external payable {
        deposit();
    }

    function deposit() public payable {
        _mint(msg.sender, msg.value);
        emit Deposit(msg.sender, msg.value);
    }

    function withdraw(uint256 amount) public {
        _burn(msg.sender, amount);
        payable(msg.sender).transfer(amount);
        emit Withdrawal(msg.sender, amount);
    }

    /// @notice Mint mock yield tokens. On testnet this allows the vault's
    /// harvestYield() to materialize staking rewards as real WPAS so
    /// ERC4626 share price increases. In production with a real staking
    /// precompile, rewards would arrive as native PAS instead.
    function mintYield(address to, uint256 amount) external {
        _mint(to, amount);
    }
}
