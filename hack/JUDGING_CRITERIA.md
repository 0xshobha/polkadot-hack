# PolkaYieldX -- Judging Criteria Mapping

## Hackathon Tracks

### Track 1: EVM + DeFi/Stablecoin-enabled + AI-powered ($15k pool)

| Criterion | How PolkaYieldX Qualifies |
|-----------|--------------------------|
| EVM smart contracts | Full Solidity contracts deployed on Polkadot Hub REVM |
| DeFi functionality | ERC4626 vault with deposit/withdraw/yield mechanics |
| Stablecoin | pUSD minted against staked collateral, over-collateralized at 150% |
| AI-powered | On-chain heuristic yield optimizer (YieldOptimizer.sol) with decision tree logic for rebalancing across yield sources |

### Track 2: PVM Smart Contracts ($15k pool)

| Criterion | How PolkaYieldX Qualifies |
|-----------|--------------------------|
| Precompile usage | XCM precompile (0x...0a0000) for cross-chain yield routing |
| Native assets | Interfaces with native asset precompiles (ERC20 per-asset) |
| PVM architecture | StakingManager interface designed for PVM precompile integration; architecture supports standalone PVM optimizer |

### OpenZeppelin Sponsor Track ($1k bonus)

| OZ Library | Usage in Project |
|------------|-----------------|
| ERC4626 | Core vault contract -- full share accounting, deposit/mint/withdraw/redeem |
| ERC20 | pUSD stablecoin base |
| ERC20Burnable | pUSD burn on withdrawal/redemption |
| AccessControl | 3 roles (ADMIN, OPTIMIZER, GUARDIAN) across vault and stablecoin |
| ReentrancyGuard | Protection on deposit, withdraw, harvestYield |
| Pausable | Emergency circuit breaker on vault |
| SafeERC20 | Safe token transfers throughout |

This is non-trivial usage: 7 OZ libraries across 2 contracts with custom role hierarchies and integrated security patterns. Not just a token deployment.

## Differentiation from Existing BUIDLs

| Competitor Pattern | PolkaYieldX Advantage |
|-------------------|----------------------|
| Basic lending (DotLend, NovaDot) | Full vault + stablecoin + yield optimization stack |
| AI risk scoring (VeraScore, LendDOT) | On-chain optimizer vs off-chain API calls |
| Prediction markets (DotDuel) | Production DeFi primitive that scales the ecosystem |
| Simple vaults (VaultKeeper) | ERC4626 standard + XCM integration + staking |
| Privacy/security only (PolkaVote) | Practical yield generation with real economic value |

## Key Innovation Points for Judges

1. **First hybrid EVM+PVM yield vault** -- no other submission combines both tracks this deeply
2. **Real precompile usage** -- XCM precompile calls, not just EVM-compatible code
3. **Interface-ready architecture** -- designed to plug into staking precompile the moment it ships
4. **Production-grade security** -- OZ v5, reentrancy guards, pausable, role-based access
5. **Complete dApp** -- contracts + frontend + deployment scripts + documentation
6. **Composable primitive** -- ERC4626 means other protocols can build on top immediately

## Live Demo Links

> Update these after deploying. Judges can click directly.

| Resource | Link |
|----------|------|
| Live Frontend | `https://polkayieldx.vercel.app` (update after Vercel deploy) |
| Block Explorer (Vault) | `https://blockscout-testnet.polkadot.io/address/<VAULT_ADDRESS>` |
| Block Explorer (pUSD) | `https://blockscout-testnet.polkadot.io/address/<PUSD_ADDRESS>` |
| Demo Video | (add 2-min Loom/YouTube link) |
| GitHub Repository | (add public repo URL) |

## Submission Checklist

- [ ] Public GitHub repository
- [ ] Deployed on Polkadot Hub TestNet
- [ ] Contract addresses updated in `.env` and `frontend/src/utils/constants.ts`
- [ ] Frontend deployed on Vercel
- [ ] Demo video recorded (2 minutes, testnet walkthrough)
- [ ] README with architecture diagram, setup instructions, and live links
- [ ] Submit via DoraHacks platform (all three tracks)
- [ ] Tag OpenZeppelin sponsor track in submission
- [ ] Announce in OpenGuild Discord #hackathon channel
