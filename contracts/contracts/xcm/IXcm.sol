// SPDX-License-Identifier: MIT
pragma solidity ^0.8.28;

/// @title IXcm
/// @notice Interface for the Polkadot Hub XCM precompile at 0x00000000000000000000000000000000000a0000.
/// Enables cross-chain messaging to parachains from Solidity contracts.
interface IXcm {
    struct Weight {
        uint64 refTime;
        uint64 proofSize;
    }

    /// @notice Execute an XCM message locally.
    /// @param message SCALE-encoded XCM message bytes.
    /// @param weight Maximum weight for execution.
    function execute(bytes calldata message, Weight calldata weight) external;

    /// @notice Send an XCM message to a destination.
    /// @param destination SCALE-encoded MultiLocation of the destination.
    /// @param message SCALE-encoded XCM message bytes.
    function send(bytes calldata destination, bytes calldata message) external;

    /// @notice Estimate the weight required to execute an XCM message.
    /// @param message SCALE-encoded XCM message bytes.
    /// @return weight The estimated Weight (refTime + proofSize).
    function weighMessage(bytes calldata message) external view returns (Weight memory weight);
}
