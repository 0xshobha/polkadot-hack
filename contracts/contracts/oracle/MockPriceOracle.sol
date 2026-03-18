// SPDX-License-Identifier: MIT
pragma solidity ^0.8.28;

import {AccessControl} from "@openzeppelin/contracts/access/AccessControl.sol";

/// @title MockPriceOracle
/// @notice Chainlink-compatible mock price feed for PAS/USD. Returns an
/// admin-configurable price so the vault can compute collateral ratios
/// against a dynamic USD valuation instead of assuming 1:1.
contract MockPriceOracle is AccessControl {
    uint8 public constant DECIMALS = 8;

    int256 private _price;
    uint256 private _updatedAt;

    event PriceUpdated(int256 oldPrice, int256 newPrice);

    error PriceMustBePositive();

    /// @param admin Owner who can update the price.
    /// @param initialPrice Initial PAS/USD price (8 decimals, e.g. 6_50000000 = $6.50).
    constructor(address admin, int256 initialPrice) {
        if (initialPrice <= 0) revert PriceMustBePositive();
        _grantRole(DEFAULT_ADMIN_ROLE, admin);
        _price = initialPrice;
        _updatedAt = block.timestamp;
    }

    /// @notice Chainlink AggregatorV3-compatible latest round data.
    function latestRoundData()
        external
        view
        returns (uint80 roundId, int256 answer, uint256 startedAt, uint256 updatedAt, uint80 answeredInRound)
    {
        return (1, _price, _updatedAt, _updatedAt, 1);
    }

    function decimals() external pure returns (uint8) {
        return DECIMALS;
    }

    function getPrice() external view returns (int256) {
        return _price;
    }

    function setPrice(int256 newPrice) external onlyRole(DEFAULT_ADMIN_ROLE) {
        if (newPrice <= 0) revert PriceMustBePositive();
        int256 old = _price;
        _price = newPrice;
        _updatedAt = block.timestamp;
        emit PriceUpdated(old, newPrice);
    }
}
