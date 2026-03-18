# PolkaYieldX -- Hackathon Pitch

## One-Liner

The first yield-bearing stablecoin on Polkadot Hub backed by auto-staked native DOT, tokenized as ERC4626 shares, with XCM for cross-parachain yield optimization.

## The Problem

Polkadot Hub is the first native Solidity environment with dual-VM architecture, yet it has zero native DeFi primitives. DOT holders must choose between staking yield and DeFi liquidity. There is no native stablecoin backed by real protocol revenue. Cross-chain yield opportunities across parachains go untapped because no protocol bridges staking with XCM-native yield routing.

## The Solution

PolkaYieldX is a production DeFi primitive that:

1. **Accepts DOT deposits** into an ERC4626 vault (industry-standard interface)
2. **Auto-stakes via native staking** using Polkadot Hub precompiles (interface-ready for the staking precompile)
3. **Mints pUSD** -- an over-collateralized stablecoin backed 150% by staked DOT
4. **Optimizes yield** across parachains using the XCM precompile for cross-chain routing
5. **Runs an on-chain optimizer** -- a heuristic decision engine that rebalances yield strategies automatically

## What Makes This Different

### vs Existing Hackathon Submissions
- Not a basic lender/prediction market clone
- Actually uses Polkadot-unique features (XCM precompile, native assets, dual-VM)
- Production-grade architecture with OpenZeppelin v5

### vs Ethereum DeFi
- Native staking yield (not wrapped/bridged)
- XCM as a first-class cross-chain primitive (not afterthought bridging)
- Shared security model makes collateral ultra-safe

### Technical Innovation
- **Hybrid EVM + PVM**: Solidity vault with architecture supporting PVM optimizer
- **Real precompile usage**: XCM precompile for cross-chain yield routing
- **Interface-driven staking**: Ready for the native staking precompile (polkadot-sdk#8367)
- **On-chain optimizer**: Heuristic yield rebalancing running fully on-chain

## Architecture

```
User --> Vault (ERC4626) --> StakingManager --> Native Staking
              |                                      |
              +--> pUSD Mint                   Yield Accrual
              |                                      |
              +--> YieldOptimizer --> YieldRouter --> XCM --> Parachains
```

## Track Qualification

### Track 1: EVM + DeFi/Stablecoin-enabled + AI-powered
- Full EVM Solidity contracts with OpenZeppelin ERC4626
- Stablecoin (pUSD) minting and burning
- On-chain "AI" optimizer for yield strategy decisions

### Track 2: PVM Smart Contracts
- Uses XCM precompile natively
- Architecture supports PVM optimizer contract
- Interface-ready for staking precompile

### OpenZeppelin Sponsor Track
Non-trivial usage of 6 OpenZeppelin libraries:
- ERC4626 (vault accounting)
- ERC20 + ERC20Burnable (stablecoin)
- AccessControl (3 custom roles)
- ReentrancyGuard (security)
- Pausable (emergency circuit breaker)
- SafeERC20 (safe transfers)

## Tech Stack

- **Contracts**: Solidity 0.8.28, OpenZeppelin v5, Hardhat
- **Frontend**: Next.js, React, Tailwind CSS, viem
- **Network**: Polkadot Hub TestNet (Chain ID: 420420417)
- **Precompiles**: XCM (0x...0a0000), ERC20 (per-asset)

## Demo

1. Connect MetaMask to Polkadot Hub TestNet
2. Deposit PAS into the vault
3. Receive pUSD stablecoin + vault shares
4. View real-time APY and TVL on dashboard
5. Trigger yield optimization
6. Withdraw PAS, pUSD is burned

## Team

Built for the Polkadot Solidity Hackathon 2026.

## What's Next

- Integrate real staking precompile when available
- Multi-collateral support (KSM, parachain tokens via XCM)
- Governance token for parameter voting
- Liquidation engine for under-collateralized positions
- Mainnet deployment on Polkadot Hub
