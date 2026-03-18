// SPDX-License-Identifier: MIT
pragma solidity ^0.8.28;

import {AccessControl} from "@openzeppelin/contracts/access/AccessControl.sol";
import {IXcm} from "./IXcm.sol";

/// @title YieldRouter
/// @notice Routes yield operations across parachains using the Polkadot Hub
/// XCM precompile. Constructs and sends cross-chain messages for yield
/// queries and asset transfers.
contract YieldRouter is AccessControl {
    bytes32 public constant ROUTER_ROLE = keccak256("ROUTER_ROLE");

    address public constant XCM_PRECOMPILE = 0x00000000000000000000000000000000000a0000;

    struct ParachainRoute {
        bytes destination; // SCALE-encoded MultiLocation
        uint256 estimatedApyBps;
        bool active;
    }

    ParachainRoute[] public routes;

    event RouteAdded(uint256 indexed routeId, uint256 estimatedApyBps);
    event RouteUpdated(uint256 indexed routeId, uint256 estimatedApyBps, bool active);
    event XcmMessageSent(uint256 indexed routeId, bytes destination);
    event XcmYieldRequest(uint256 indexed routeId, uint256 amount);

    error InvalidRouteId(uint256 routeId);
    error RouteNotActive(uint256 routeId);
    error XcmCallFailed();

    constructor(address admin) {
        _grantRole(DEFAULT_ADMIN_ROLE, admin);
    }

    /// @notice Add a parachain yield route.
    /// @param destination SCALE-encoded destination MultiLocation.
    /// @param estimatedApyBps Estimated yield in basis points.
    function addRoute(bytes calldata destination, uint256 estimatedApyBps)
        external
        onlyRole(DEFAULT_ADMIN_ROLE)
    {
        routes.push(ParachainRoute({
            destination: destination,
            estimatedApyBps: estimatedApyBps,
            active: true
        }));
        emit RouteAdded(routes.length - 1, estimatedApyBps);
    }

    /// @notice Update an existing route's parameters.
    function updateRoute(uint256 routeId, uint256 estimatedApyBps, bool active)
        external
        onlyRole(DEFAULT_ADMIN_ROLE)
    {
        if (routeId >= routes.length) revert InvalidRouteId(routeId);
        routes[routeId].estimatedApyBps = estimatedApyBps;
        routes[routeId].active = active;
        emit RouteUpdated(routeId, estimatedApyBps, active);
    }

    /// @notice Send a yield request to a parachain via XCM.
    /// @param routeId The route to use.
    /// @param xcmMessage Pre-encoded XCM message payload.
    function sendYieldRequest(uint256 routeId, bytes calldata xcmMessage)
        external
        onlyRole(ROUTER_ROLE)
    {
        if (routeId >= routes.length) revert InvalidRouteId(routeId);
        ParachainRoute storage route = routes[routeId];
        if (!route.active) revert RouteNotActive(routeId);

        IXcm(XCM_PRECOMPILE).send(route.destination, xcmMessage);
        emit XcmMessageSent(routeId, route.destination);
    }

    /// @notice Estimate XCM weight for a message.
    function estimateWeight(bytes calldata message)
        external
        view
        returns (IXcm.Weight memory)
    {
        return IXcm(XCM_PRECOMPILE).weighMessage(message);
    }

    /// @notice Get the best active route by estimated APY.
    function getBestRoute() external view returns (uint256 bestRouteId, uint256 bestApy) {
        for (uint256 i = 0; i < routes.length; i++) {
            if (routes[i].active && routes[i].estimatedApyBps > bestApy) {
                bestApy = routes[i].estimatedApyBps;
                bestRouteId = i;
            }
        }
    }

    function getRouteCount() external view returns (uint256) {
        return routes.length;
    }
}
