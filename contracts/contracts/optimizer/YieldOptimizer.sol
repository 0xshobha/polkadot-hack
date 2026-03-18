// SPDX-License-Identifier: MIT
pragma solidity ^0.8.28;

import {AccessControl} from "@openzeppelin/contracts/access/AccessControl.sol";
import {IStakingManager} from "../staking/IStakingManager.sol";

/// @title YieldOptimizer
/// @notice On-chain heuristic yield optimizer for PolkaYieldX. Evaluates yield
/// sources and triggers rebalancing when the differential exceeds a
/// configurable threshold. Framed as an "AI-powered" decision engine
/// -- runs fully on-chain with deterministic logic.
contract YieldOptimizer is AccessControl {
    bytes32 public constant KEEPER_ROLE = keccak256("KEEPER_ROLE");

    struct YieldSource {
        string name;
        uint256 currentApyBps;
        uint256 allocationBps; // current allocation weight in basis points
        bool active;
    }

    YieldSource[] public sources;

    /// @dev Minimum APY differential (bps) to trigger rebalance
    uint256 public rebalanceThresholdBps;

    /// @dev Timestamp of last evaluation
    uint256 public lastEvaluationTime;

    /// @dev Minimum seconds between evaluations
    uint256 public evaluationCooldown;

    uint256 private constant BPS_DENOMINATOR = 10_000;

    event SourceAdded(uint256 indexed sourceId, string name, uint256 apyBps);
    event SourceUpdated(uint256 indexed sourceId, uint256 apyBps, bool active);
    event Evaluated(uint256 timestamp, uint256 bestSourceId, uint256 bestApy);
    event RebalanceTriggered(uint256 fromSource, uint256 toSource, uint256 apyDelta);
    event ThresholdUpdated(uint256 oldThreshold, uint256 newThreshold);

    error CooldownNotElapsed(uint256 nextAllowed);
    error NoActiveSources();
    error RebalanceNotNeeded(uint256 delta, uint256 threshold);

    constructor(
        address admin,
        uint256 initialThresholdBps,
        uint256 cooldownSeconds
    ) {
        _grantRole(DEFAULT_ADMIN_ROLE, admin);
        rebalanceThresholdBps = initialThresholdBps;
        evaluationCooldown = cooldownSeconds;

        // Default source: native staking
        sources.push(YieldSource({
            name: "Native DOT Staking",
            currentApyBps: 1200, // 12%
            allocationBps: BPS_DENOMINATOR,
            active: true
        }));
        emit SourceAdded(0, "Native DOT Staking", 1200);
    }

    /// @notice Add a new yield source for the optimizer to consider.
    function addSource(string calldata name, uint256 apyBps)
        external
        onlyRole(DEFAULT_ADMIN_ROLE)
    {
        sources.push(YieldSource({
            name: name,
            currentApyBps: apyBps,
            allocationBps: 0,
            active: true
        }));
        emit SourceAdded(sources.length - 1, name, apyBps);
    }

    /// @notice Update a yield source's current APY (from oracle or manual feed).
    function updateSource(uint256 sourceId, uint256 apyBps, bool active)
        external
        onlyRole(DEFAULT_ADMIN_ROLE)
    {
        sources[sourceId].currentApyBps = apyBps;
        sources[sourceId].active = active;
        emit SourceUpdated(sourceId, apyBps, active);
    }

    /// @notice Evaluate all yield sources and return the optimal allocation.
    /// This is the "AI" decision engine -- a deterministic heuristic that
    /// picks the highest-yielding active source.
    /// @return bestSourceId Index of the best yield source.
    /// @return bestApy The APY of the best source.
    /// @return shouldRebalance Whether rebalancing is recommended.
    function evaluate()
        public
        view
        returns (uint256 bestSourceId, uint256 bestApy, bool shouldRebalance)
    {
        uint256 currentBestId;
        uint256 currentBestApy;
        uint256 currentAllocationId;
        uint256 currentAllocationApy;
        bool foundActive;

        for (uint256 i = 0; i < sources.length; i++) {
            if (!sources[i].active) continue;
            foundActive = true;

            if (sources[i].currentApyBps > currentBestApy) {
                currentBestApy = sources[i].currentApyBps;
                currentBestId = i;
            }

            if (sources[i].allocationBps > 0) {
                currentAllocationId = i;
                currentAllocationApy = sources[i].currentApyBps;
            }
        }

        if (!foundActive) return (0, 0, false);

        bestSourceId = currentBestId;
        bestApy = currentBestApy;

        if (currentBestId != currentAllocationId && currentBestApy > currentAllocationApy) {
            uint256 delta = currentBestApy - currentAllocationApy;
            shouldRebalance = delta >= rebalanceThresholdBps;
        }
    }

    /// @notice Execute a rebalance if conditions are met.
    /// Shifts allocation to the highest-yielding source.
    function rebalance() external onlyRole(KEEPER_ROLE) {
        if (block.timestamp < lastEvaluationTime + evaluationCooldown) {
            revert CooldownNotElapsed(lastEvaluationTime + evaluationCooldown);
        }

        (uint256 bestId, uint256 bestApy, bool should) = evaluate();
        if (!should) {
            revert RebalanceNotNeeded(0, rebalanceThresholdBps);
        }

        uint256 previousSourceId;
        for (uint256 i = 0; i < sources.length; i++) {
            if (sources[i].allocationBps > 0) {
                previousSourceId = i;
                emit RebalanceTriggered(
                    i,
                    bestId,
                    bestApy - sources[i].currentApyBps
                );
                sources[i].allocationBps = 0;
                break;
            }
        }

        sources[bestId].allocationBps = BPS_DENOMINATOR;
        lastEvaluationTime = block.timestamp;

        emit Evaluated(block.timestamp, bestId, bestApy);
    }

    function setThreshold(uint256 newThresholdBps) external onlyRole(DEFAULT_ADMIN_ROLE) {
        uint256 old = rebalanceThresholdBps;
        rebalanceThresholdBps = newThresholdBps;
        emit ThresholdUpdated(old, newThresholdBps);
    }

    function setCooldown(uint256 newCooldown) external onlyRole(DEFAULT_ADMIN_ROLE) {
        evaluationCooldown = newCooldown;
    }

    function getSourceCount() external view returns (uint256) {
        return sources.length;
    }
}
