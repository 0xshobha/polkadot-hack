# PolkaYieldX

**Hybrid Native-Staked Yield-Bearing Stablecoin Vault on Polkadot Hub**

The first yield-bearing stablecoin on Polkadot Hub backed by auto-staked native DOT, tokenized as ERC4626 shares, with XCM for cross-parachain yield optimization and an on-chain heuristic optimizer.

> **Polkadot Solidity Hackathon 2026** -- Tracks: EVM + DeFi/Stablecoin + AI | PVM Smart Contracts | OpenZeppelin Sponsor

### Live Links

| Resource | Link |
|----------|------|
| Live App | [polkayieldx.vercel.app](https://polkayieldx.vercel.app) *(update after Vercel deploy)* |
| Block Explorer | [blockscout-testnet.polkadot.io](https://blockscout-testnet.polkadot.io/) *(search deployed addresses)* |
| Demo Video | *(add 2-min walkthrough link)* |
| Faucet | [faucet.polkadot.io](https://faucet.polkadot.io/) |

### Deployed Contracts (Polkadot Hub TestNet)

> Update these after running `npx hardhat run scripts/deploy.js --network polkadotHubTestnet`

| Contract | Address |
|----------|---------|
| WPAS | `0x...` |
| PUSDStablecoin | `0x...` |
| StakingManager | `0x...` |
| PolkaYieldXVault | `0x...` |
| YieldRouter | `0x...` |
| YieldOptimizer | `0x...` |

---

## Table of Contents

- [Overview](#overview)
- [Architecture](#architecture)
- [Smart Contracts](#smart-contracts)
- [Frontend](#frontend)
- [Quick Start](#quick-start)
- [Deployment](#deployment)
- [Testing](#testing)
- [Code Walkthrough](#code-walkthrough)
- [Hackathon Tracks](#hackathon-tracks)
- [Tech Stack](#tech-stack)
- [Project Structure](#project-structure)

---

## Overview

PolkaYieldX is a multi-contract DeFi system deployed on Polkadot Hub's EVM environment:

1. **User deposits PAS** (native token) into an ERC4626 vault
2. **Vault auto-stakes** via the StakingManager abstraction layer
3. **pUSD stablecoin is minted** at 150% collateral ratio
4. **YieldOptimizer** evaluates yield sources and triggers rebalancing on-chain
5. **YieldRouter** sends XCM messages to parachains for cross-chain yield routing
6. **Withdrawal** burns pUSD, unstakes, and returns PAS to the user

### Key Differentiators

- **Real precompile usage**: XCM precompile at `0x...0a0000` for cross-chain messaging
- **Interface-ready staking**: `IStakingManager` designed for the native staking precompile (polkadot-sdk#8367)
- **Production-grade security**: OpenZeppelin v5 with ERC4626, AccessControl, ReentrancyGuard, Pausable
- **Fully composable**: ERC4626 standard means other protocols can build on top
- **On-chain optimizer**: Deterministic heuristic decision engine, not off-chain API calls

---

## Architecture

```
User (MetaMask)
     |
     | deposit PAS
     v
PolkaYieldXVault (ERC4626 + AccessControl + ReentrancyGuard + Pausable)
     |                    |                    |
     | mint pUSD          | stake              | optimize
     v                    v                    v
PUSDStablecoin       StakingManager        YieldOptimizer
(ERC20+Burnable)     (Mock / Precompile)   (Heuristic AI)
                                                |
                                                v
                                           YieldRouter
                                                |
                                           XCM Precompile
                                           (0x...0a0000)
                                                |
                                           Parachains
```

### Data Flow: Deposit

```
1. User sends PAS to WPAS contract (wrap native token to ERC20)
2. User approves vault to spend WPAS
3. User calls vault.deposit(amount, receiver)
4. ERC4626 pulls WPAS from user into vault
5. Vault calls stakingManager.stake(amount) -- accounting layer
6. Vault mints ERC4626 shares to user
7. Vault mints pUSD = amount * 10000 / 15000 to user
```

### Data Flow: Withdraw

```
1. User approves vault to burn their pUSD
2. User calls vault.redeem(shares, receiver, owner)
3. Vault calls stakingManager.unstake(amount) -- accounting layer
4. Vault burns pUSD proportional to withdrawn assets
5. ERC4626 burns shares and transfers WPAS to user
6. User unwraps WPAS to native PAS (optional)
```

---

## Smart Contracts

All contracts are in `contracts/contracts/` and compile with Solidity 0.8.28.

### PolkaYieldXVault.sol (core/PolkaYieldXVault.sol)

The centerpiece. Inherits ERC4626 for standardized vault share accounting.

```solidity
contract PolkaYieldXVault is ERC4626, AccessControl, ReentrancyGuard, Pausable {
    IStakingManager public immutable stakingManager;
    PUSDStablecoin public immutable stablecoin;
    uint256 public collateralRatioBps; // 15000 = 150%
}
```

**Key overrides:**
- `_deposit()` -- after ERC4626 pulls tokens, stakes via StakingManager and mints pUSD
- `_withdraw()` -- unstakes, burns pUSD proportionally, then ERC4626 transfers assets out
- `totalAssets()` -- returns vault's actual WPAS balance
- `projectedTotalValue()` -- includes simulated staking rewards for display
- `harvestYield()` -- compounds rewards (OPTIMIZER_ROLE only)

**Roles:**
- `DEFAULT_ADMIN_ROLE` -- manages other roles, sets collateral ratio
- `OPTIMIZER_ROLE` -- triggers yield harvesting
- `GUARDIAN_ROLE` -- emergency pause/unpause

### PUSDStablecoin.sol (core/PUSDStablecoin.sol)

Mintable/burnable ERC20 stablecoin.

```solidity
contract PUSDStablecoin is ERC20, ERC20Burnable, AccessControl {
    bytes32 public constant MINTER_ROLE = keccak256("MINTER_ROLE");
    function mint(address to, uint256 amount) external onlyRole(MINTER_ROLE);
}
```

Only the vault contract holds MINTER_ROLE. Any holder can burn their own tokens.

### StakingManager.sol (staking/StakingManager.sol)

Mock staking implementation behind the `IStakingManager` interface.

```solidity
interface IStakingManager {
    function stake(uint256 amount) external;
    function unstake(uint256 amount) external;
    function claimRewards() external returns (uint256 rewards);
    function getStakedBalance() external view returns (uint256);
    function getRewards() external view returns (uint256);
    function getTotalValue() external view returns (uint256);
}
```

The mock accrues yield based on configurable APY (default 12%) and elapsed time.
Designed so the implementation can be swapped for the real staking precompile
when `paritytech/polkadot-sdk#8367` ships -- zero changes to the vault contract.

### YieldRouter.sol (xcm/YieldRouter.sol)

Integrates with the Polkadot Hub XCM precompile for cross-chain operations.

```solidity
contract YieldRouter is AccessControl {
    address public constant XCM_PRECOMPILE = 0x00000000000000000000000000000000000a0000;

    function sendYieldRequest(uint256 routeId, bytes calldata xcmMessage) external;
    function estimateWeight(bytes calldata message) external view returns (IXcm.Weight memory);
    function getBestRoute() external view returns (uint256 bestRouteId, uint256 bestApy);
}
```

Manages parachain yield routes with SCALE-encoded destinations. Each route has an
estimated APY and active/inactive status. The XCM precompile's `send()` dispatches
cross-chain messages to parachains.

### YieldOptimizer.sol (optimizer/YieldOptimizer.sol)

On-chain heuristic yield optimizer. The "AI" component.

```solidity
contract YieldOptimizer is AccessControl {
    struct YieldSource {
        string name;
        uint256 currentApyBps;
        uint256 allocationBps;
        bool active;
    }

    function evaluate() public view returns (uint256 bestSourceId, uint256 bestApy, bool shouldRebalance);
    function rebalance() external onlyRole(KEEPER_ROLE);
}
```

**Strategy logic:**
1. Iterates all active yield sources
2. Finds the highest APY source
3. Compares against current allocation
4. If differential exceeds threshold, recommends rebalance
5. `rebalance()` shifts allocation to optimal source with cooldown enforcement

### WPAS.sol (core/WPAS.sol)

Wrapped PAS (like WETH). Wraps native PAS into ERC20 for ERC4626 compatibility.

```solidity
contract WPAS is ERC20 {
    function deposit() public payable; // PAS -> WPAS
    function withdraw(uint256 amount) public; // WPAS -> PAS
}
```

---

## Frontend

Next.js application with Tailwind CSS and viem for blockchain interaction.

### Pages

| Route | Description |
|-------|-------------|
| `/` | Landing page with hero, protocol stats, and feature cards |
| `/vault` | Deposit/withdraw interface with real-time balance display |
| `/dashboard` | Portfolio overview with positions, yield info, and activity |

### Key Hooks

- `useWallet()` -- MetaMask connection, chain switching, account tracking
- `useVault(address)` -- Vault stats, user position, deposit/withdraw transactions
- `useStablecoin()` -- pUSD total supply tracking

### Wallet Integration

The app auto-detects MetaMask and prompts to add/switch to Polkadot Hub TestNet:

```typescript
// Chain configuration
{
  id: 420420417,
  name: "Polkadot Hub TestNet",
  nativeCurrency: { name: "PAS", symbol: "PAS", decimals: 18 },
  rpcUrl: "https://eth-rpc-testnet.polkadot.io/"
}
```

---

## Quick Start

### Prerequisites

- Node.js >= 18
- MetaMask browser extension
- PAS tokens from faucet (https://faucet.polkadot.io/)

### Setup

```bash
git clone <repo-url> polkadot-hack
cd polkadot-hack
cp .env.example .env
# Edit .env with your private key
```

### Compile and Test Contracts

```bash
cd contracts
npm install
npx hardhat compile
npx hardhat test
```

### Deploy to TestNet

```bash
npx hardhat run scripts/deploy.js --network polkadotHubTestnet
# Copy output addresses into .env and frontend/src/utils/constants.ts
```

### Run Frontend

```bash
cd ../frontend
npm install
npm run dev
# Open http://localhost:3000
```

---

## Deployment

See [hack/DEPLOYMENT.md](hack/DEPLOYMENT.md) for the step-by-step deployment guide.

The deployment script (`contracts/scripts/deploy.js`) handles:
1. Deploying all 6 contracts (WPAS, pUSD, StakingManager, Vault, YieldRouter, YieldOptimizer)
2. Setting up all role permissions (MINTER, VAULT, OPTIMIZER, KEEPER, ROUTER)
3. Outputting all contract addresses

---

## Testing

All 30 tests pass:

```
PUSDStablecoin (7 tests)
  - Deployment: name, symbol, admin role, zero address revert
  - Minting: role-restricted minting
  - Burning: self-burn, burnFrom with approval

StakingManager (9 tests)
  - Deployment: APY config, zero initial balance
  - Staking: balance tracking, zero amount revert, role restriction
  - Unstaking: balance reduction, insufficient balance revert
  - Rewards: time-based accrual, total value, claim and reset

PolkaYieldXVault (14 tests)
  - Deployment: name, symbol, asset, collateral ratio
  - Deposit: share minting, pUSD minting at ratio, staking update
  - Withdraw: pUSD burn, WPAS return, full cycle
  - Yield: harvest and compound
  - Pausable: emergency stop and resume
  - Admin: collateral ratio update, minimum enforcement
```

---

## Code Walkthrough

### How the Vault Deposit Works

The `_deposit` override in `PolkaYieldXVault.sol` is the core mechanism:

```solidity
function _deposit(address caller, address receiver, uint256 assets, uint256 shares)
    internal override
{
    // ERC4626 pulls WPAS from caller and mints shares
    super._deposit(caller, receiver, assets, shares);

    // Track in staking manager (accounting layer)
    stakingManager.stake(assets);
    totalStaked += assets;

    // Mint pUSD: assets * 10000 / 15000 (150% collateral)
    uint256 pusdAmount = _assetsToPUSD(assets);
    stablecoin.mint(receiver, pusdAmount);
    totalPUSDMinted += pusdAmount;
}
```

### How XCM Integration Works

The `YieldRouter` uses the Polkadot Hub XCM precompile:

```solidity
address public constant XCM_PRECOMPILE = 0x00000000000000000000000000000000000a0000;

function sendYieldRequest(uint256 routeId, bytes calldata xcmMessage) external {
    ParachainRoute storage route = routes[routeId];
    IXcm(XCM_PRECOMPILE).send(route.destination, xcmMessage);
}
```

The XCM precompile interface supports:
- `execute(message, weight)` -- execute XCM locally
- `send(destination, message)` -- send to another chain
- `weighMessage(message)` -- estimate execution cost

### How the On-Chain Optimizer Works

The `evaluate()` function is the decision engine:

```solidity
function evaluate() public view returns (uint256 bestSourceId, uint256 bestApy, bool shouldRebalance) {
    // Iterate all active sources, find highest APY
    for (uint256 i = 0; i < sources.length; i++) {
        if (sources[i].active && sources[i].currentApyBps > currentBestApy) {
            currentBestApy = sources[i].currentApyBps;
            currentBestId = i;
        }
    }
    // Recommend rebalance if delta > threshold
    shouldRebalance = delta >= rebalanceThresholdBps;
}
```

---

## Hackathon Tracks

### Track 1: EVM + DeFi/Stablecoin + AI ($15k pool)

- Full Solidity EVM contracts deployed on Polkadot Hub REVM
- ERC4626 vault with DeFi mechanics (deposit/withdraw/yield)
- pUSD stablecoin minted against staked collateral
- On-chain heuristic yield optimizer (AI decision engine)

### Track 2: PVM Smart Contracts ($15k pool)

- XCM precompile usage for cross-chain yield routing
- IStakingManager interface ready for native staking precompile
- Architecture supports PVM optimizer via PolkaVM

### OpenZeppelin Sponsor Track ($1k bonus)

Non-trivial usage of 7 OZ libraries:

| Library | Usage |
|---------|-------|
| ERC4626 | Full vault share accounting |
| ERC20 + ERC20Burnable | pUSD stablecoin |
| AccessControl | 5 custom roles across contracts |
| ReentrancyGuard | deposit/withdraw/harvest protection |
| Pausable | Emergency circuit breaker |
| SafeERC20 | Safe token transfers |

---

## Tech Stack

| Component | Technology |
|-----------|-----------|
| Smart Contracts | Solidity 0.8.28, OpenZeppelin v5 |
| Build Tool | Hardhat 2.22+ |
| Frontend | Next.js 15, React 19, TypeScript |
| Styling | Tailwind CSS 3.4 |
| Web3 | viem 2.23 |
| Wallet | MetaMask |
| Network | Polkadot Hub TestNet (Chain ID: 420420417) |
| RPC | https://eth-rpc-testnet.polkadot.io/ |
| Explorer | https://blockscout-testnet.polkadot.io/ |
| Faucet | https://faucet.polkadot.io/ |

---

## Project Structure

```
polkadot-hack/
  README.md                              # This file
  .env.example                           # Environment template
  .gitignore
  hack/                                  # Documentation
    PRD.md                               # Product Requirements Document
    ARCHITECTURE.md                      # Technical architecture
    DEPLOYMENT.md                        # Deployment guide
    PITCH.md                             # Hackathon pitch
    JUDGING_CRITERIA.md                  # Judging criteria mapping
  contracts/                             # Hardhat project
    hardhat.config.js                    # Compiler + network config
    package.json
    contracts/
      core/
        WPAS.sol                         # Wrapped PAS (ERC20)
        PUSDStablecoin.sol               # Yield-bearing stablecoin
        PolkaYieldXVault.sol             # ERC4626 vault (main)
      staking/
        IStakingManager.sol              # Staking interface
        StakingManager.sol               # Mock staking implementation
      xcm/
        IXcm.sol                         # XCM precompile interface
        YieldRouter.sol                  # Cross-chain yield routing
      optimizer/
        YieldOptimizer.sol               # On-chain heuristic optimizer
      interfaces/
        IERC20Precompile.sol             # Native asset ERC20 interface
    scripts/
      deploy.js                          # Full deployment + role setup
      interact.js                        # TestNet interaction demo
    test/
      PolkaYieldXVault.test.js           # Vault tests (14)
      PUSDStablecoin.test.js             # Stablecoin tests (7)
      StakingManager.test.js             # Staking tests (9)
    ignition/modules/
      PolkaYieldX.js                     # Hardhat Ignition module
  frontend/                              # Next.js application
    package.json
    next.config.js
    tailwind.config.js
    src/
      app/
        layout.tsx                       # Root layout
        page.tsx                         # Landing page
        globals.css                      # Tailwind + custom styles
        vault/page.tsx                   # Vault deposit/withdraw
        dashboard/page.tsx               # Portfolio dashboard
      components/
        Header.tsx                       # Navigation header
        Footer.tsx                       # Site footer
        WalletConnect.tsx                # MetaMask connection
        VaultCard.tsx                    # Deposit/withdraw card
        StatsPanel.tsx                   # TVL, APY, supply stats
        TransactionHistory.tsx           # Activity feed
      hooks/
        useWallet.ts                     # Wallet state management
        useVault.ts                      # Vault contract interactions
        useStablecoin.ts                 # pUSD tracking
      utils/
        viem.ts                          # Viem client + chain config
        contracts.ts                     # Contract ABIs
        constants.ts                     # Addresses + helpers
      types/
        index.ts                         # TypeScript interfaces
```

---

## License

MIT
