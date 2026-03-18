# PolkaYieldX -- Product Requirements Document

## 1. Overview

PolkaYieldX is a hybrid yield-bearing stablecoin vault built natively on Polkadot Hub. It accepts DOT (PAS on testnet) deposits, stakes them for yield via the native staking mechanism, and mints an over-collateralized stablecoin (pUSD) against the staked position. An on-chain heuristic optimizer rebalances yield sources across parachains using XCM.

## 2. Problem Statement

Polkadot Hub launched as the first native Solidity environment with dual-VM (REVM + PolkaVM). Despite this, the ecosystem lacks:

- **Liquid staking derivatives** that let users earn staking yield without locking DOT
- **Native stablecoins** backed by real protocol revenue (not algorithmic or bridged)
- **Cross-chain yield optimization** that leverages XCM as a first-class primitive
- **Production DeFi primitives** that use Polkadot-unique features (precompiles, shared security)

Existing hackathon submissions cluster around basic DeFi lending, AI risk scoring, and prediction markets -- none deeply combine both EVM and PVM tracks with meaningful precompile usage.

## 3. Target Users

| User Type | Need |
|-----------|------|
| DOT holders | Earn staking yield without selling or locking DOT |
| DeFi users | Use pUSD as stable collateral across Polkadot parachains |
| Yield farmers | Automated cross-chain yield optimization |
| Developers | Composable ERC4626 vault as a building block |

## 4. Functional Requirements

### 4.1 Vault (Core)

- FR-1: Accept PAS/DOT deposits and issue ERC4626 vault shares
- FR-2: Delegate deposited assets to StakingManager for yield generation
- FR-3: Track total assets including accrued staking rewards
- FR-4: Support standard ERC4626 deposit/mint/withdraw/redeem flows
- FR-5: Mint pUSD stablecoin at 150% collateralization ratio on deposit
- FR-6: Burn pUSD on withdrawal and return underlying assets
- FR-7: Allow optimizer role to trigger yield harvesting and compounding

### 4.2 Stablecoin (pUSD)

- FR-8: ERC20-compliant token with controlled minting (vault-only)
- FR-9: Burnable by any holder (for redemption or deleveraging)
- FR-10: Role-based access control for minter management

### 4.3 Staking

- FR-11: Abstract staking behind interface (IStakingManager)
- FR-12: Mock implementation for testnet with configurable APY
- FR-13: Track staked balances and reward accrual per depositor
- FR-14: Support stake/unstake/claimRewards operations

### 4.4 Cross-Chain Yield (XCM)

- FR-15: Integrate with XCM precompile for cross-chain messaging
- FR-16: Construct and send XCM messages to parachains for yield routing
- FR-17: Support configurable destination chains and yield strategies

### 4.5 Yield Optimizer

- FR-18: On-chain decision engine comparing yield across sources
- FR-19: Trigger rebalance when yield differential exceeds threshold
- FR-20: Configurable strategy weights and thresholds
- FR-21: Role-restricted execution (optimizer role only)

### 4.6 Frontend

- FR-22: MetaMask wallet connection with Polkadot Hub TestNet auto-configuration
- FR-23: Deposit/withdraw interface with real-time balance display
- FR-24: Dashboard showing TVL, APY, pUSD supply, and user positions
- FR-25: Transaction history from on-chain events

## 5. Non-Functional Requirements

- NFR-1: All contracts use OpenZeppelin v5 libraries for security
- NFR-2: ReentrancyGuard on all state-changing vault operations
- NFR-3: Pausable circuit breaker for emergency stops
- NFR-4: Gas-efficient operations suitable for Polkadot Hub's fee model
- NFR-5: Deployable to Polkadot Hub TestNet (chain ID 420420417)
- NFR-6: Frontend loads in under 3 seconds on standard connections

## 6. Technical Constraints

- Staking precompile is not yet available (polkadot-sdk#8367) -- use mock with interface ready for swap
- EVM and PVM cannot call each other directly -- PVM optimizer is standalone
- Available precompiles: XCM (0x...0a0000), ERC20 (per-asset address derivation)
- Testnet currency is PAS, not DOT

## 7. Success Metrics

- Deployed and functional on Polkadot Hub TestNet
- Passes all unit tests for core vault operations
- Frontend connects to testnet and executes deposit/withdraw
- Qualifies for Track 1 (EVM + DeFi), Track 2 (PVM), and OpenZeppelin sponsor track
- Clear documentation and demo video walkthrough

## 8. Out of Scope (v1)

- Real staking integration (blocked on precompile)
- Governance token or DAO structure
- Liquidation engine for under-collateralized positions
- Multi-collateral support beyond PAS/DOT
- Mainnet deployment
