# PolkaYieldX -- Technical Architecture

## System Overview

PolkaYieldX is a multi-contract system deployed on Polkadot Hub's EVM (REVM) environment. It combines an ERC4626 vault, a mintable stablecoin, a staking abstraction layer, XCM-based cross-chain routing, and an on-chain yield optimizer.

```
+-------------------+     +-------------------+     +-------------------+
|   Frontend        |     |   MetaMask        |     |   Polkadot Hub    |
|   (Next.js)       |<--->|   Wallet          |<--->|   TestNet         |
+-------------------+     +-------------------+     +-------------------+
                                                           |
                          +--------------------------------+
                          |
              +-----------+-----------+
              |                       |
    +---------v---------+   +---------v---------+
    |  PolkaYieldXVault |   |  YieldOptimizer   |
    |  (ERC4626)        |   |  (Heuristic AI)   |
    +---+-------+-------+   +---------+---------+
        |       |                     |
   +----v--+ +--v---------+   +------v--------+
   | pUSD  | | Staking    |   | YieldRouter   |
   | Token | | Manager    |   | (XCM bridge)  |
   +-------+ +-----+------+   +------+--------+
                    |                 |
              +-----v------+   +-----v-----------+
              | Mock/Future|   | XCM Precompile  |
              | Staking    |   | 0x...0a0000     |
              | Precompile |   +---------+--------+
              +------------+             |
                                  +------v------+
                                  | Parachains  |
                                  +-------------+
```

## Contract Dependency Graph

```
IStakingManager (interface)
    ^
    |
StakingManager (mock impl)
    ^
    |
PolkaYieldXVault (ERC4626 + AccessControl + ReentrancyGuard + Pausable)
    |
    +---> PUSDStablecoin (ERC20 + ERC20Burnable + AccessControl)
    |
    +---> YieldOptimizer (AccessControl)
              |
              +---> YieldRouter (XCM precompile caller)
                        |
                        +---> IXcm (precompile interface)
```

## Contract Details

### PolkaYieldXVault.sol

The central contract. Inherits OpenZeppelin ERC4626 for standardized vault accounting.

**State:**
- `stakingManager`: Address of the staking abstraction contract
- `stablecoin`: Address of pUSD token contract
- `optimizer`: Address of yield optimizer contract
- `collateralRatio`: Over-collateralization ratio (default 15000 = 150%)
- `totalStaked`: Running total of assets delegated to staking

**Key Functions:**
- `deposit(uint256 assets, address receiver)` -- ERC4626 standard, additionally stakes via StakingManager and mints pUSD
- `withdraw(uint256 assets, address receiver, address owner)` -- Unstakes, burns pUSD, returns assets
- `totalAssets()` -- Returns staked balance + accrued rewards from StakingManager
- `harvestYield()` -- Compounds staking rewards back into vault (optimizer role)
- `pause() / unpause()` -- Emergency circuit breaker (guardian role)

**Roles:**
- `DEFAULT_ADMIN_ROLE` -- Contract deployer, can manage other roles
- `OPTIMIZER_ROLE` -- YieldOptimizer contract, can trigger harvests and rebalances
- `GUARDIAN_ROLE` -- Emergency pause/unpause

### PUSDStablecoin.sol

Mintable/burnable ERC20 representing the yield-bearing stablecoin.

**Access Control:**
- `MINTER_ROLE` -- Only vault contract can mint
- Any holder can burn their own tokens

### StakingManager.sol

Abstraction over native DOT staking. Current mock simulates yield accrual.

**Interface (IStakingManager):**
- `stake(uint256 amount)` -- Delegate assets for staking
- `unstake(uint256 amount)` -- Withdraw staked assets
- `getStakedBalance()` -- Total staked (principal)
- `getRewards()` -- Accrued but unclaimed rewards
- `claimRewards()` -- Harvest rewards

**Mock Implementation:**
- Stores deposits with timestamps
- Calculates rewards based on configurable APY and elapsed time
- Ready to swap for real staking precompile when available

### YieldRouter.sol

Bridges yield operations across parachains using the XCM precompile.

**Functions:**
- `sendYieldRequest(bytes dest, uint256 amount)` -- Constructs and sends XCM message
- `estimateXcmWeight(bytes message)` -- Queries weight cost via precompile

### YieldOptimizer.sol

On-chain heuristic engine for yield strategy decisions.

**Strategy Logic:**
- Maintains array of yield sources with current APY
- `evaluate()` -- Compares sources, returns optimal allocation
- `rebalance()` -- Executes rebalance if yield differential exceeds threshold
- Threshold and weights are admin-configurable

## Data Flow: Deposit

```
1. User calls vault.deposit(1000 PAS, userAddr)
2. Vault transfers 1000 PAS from user (SafeERC20)
3. Vault calls stakingManager.stake(1000 PAS)
4. StakingManager records stake with timestamp
5. Vault mints ERC4626 shares to user (standard accounting)
6. Vault mints (1000 / 1.5) = 666 pUSD to user via stablecoin.mint()
7. Events emitted: Deposit, StablecoinMinted
```

## Data Flow: Withdraw

```
1. User calls vault.withdraw(1000 PAS, userAddr, userAddr)
2. Vault calculates pUSD to burn: assets / collateralRatio
3. Vault calls stablecoin.burnFrom(user, pUSD_amount)
4. Vault calls stakingManager.unstake(1000 PAS)
5. StakingManager returns principal (rewards stay for compounding)
6. Vault transfers PAS back to user
7. Vault burns ERC4626 shares
8. Events emitted: Withdraw, StablecoinBurned
```

## Data Flow: Yield Harvest

```
1. Optimizer (or keeper) calls vault.harvestYield()
2. Vault calls stakingManager.claimRewards()
3. Rewards added to vault's totalAssets (increases share price)
4. No new pUSD minted (yield accrues to share holders)
5. Event emitted: YieldHarvested
```

## Security Model

- **Reentrancy**: ReentrancyGuard on deposit/withdraw/harvest
- **Access**: Three-role system prevents unauthorized operations
- **Pausable**: Guardian can halt all operations in emergency
- **Over-collateralization**: 150% ratio provides buffer against volatility
- **SafeERC20**: All token transfers use safe wrappers
- **No external calls to untrusted contracts**: Only interacts with own system contracts and precompiles

## Network Configuration

| Parameter | Value |
|-----------|-------|
| Network | Polkadot Hub TestNet |
| Chain ID | 420420417 |
| RPC | https://eth-rpc-testnet.polkadot.io/ |
| Currency | PAS |
| Block Explorer | https://blockscout-testnet.polkadot.io/ |
| Faucet | https://faucet.polkadot.io/ |
| XCM Precompile | 0x00000000000000000000000000000000000a0000 |
