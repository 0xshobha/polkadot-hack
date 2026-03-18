# PolkaYieldX -- Deployment Guide

## Prerequisites

- Node.js >= 18.0
- npm or yarn
- MetaMask browser extension
- PAS tokens from faucet (https://faucet.polkadot.io/)

## Step 1: Environment Setup

```bash
# Clone the repository
git clone <repo-url> polkadot-hack
cd polkadot-hack

# Copy environment file
cp .env.example .env

# Edit .env with your private key
# PRIVATE_KEY=<your-metamask-private-key-without-0x>
```

## Step 2: MetaMask Configuration

Add Polkadot Hub TestNet to MetaMask:

| Field | Value |
|-------|-------|
| Network Name | Polkadot Hub TestNet |
| RPC URL | https://eth-rpc-testnet.polkadot.io/ |
| Chain ID | 420420417 |
| Currency Symbol | PAS |
| Block Explorer | https://blockscout-testnet.polkadot.io/ |

## Step 3: Get Test Tokens

1. Go to https://faucet.polkadot.io/
2. Select the Polkadot Hub TestNet network
3. Paste your MetaMask address
4. Request PAS tokens

## Step 4: Deploy Smart Contracts

```bash
cd contracts

# Install dependencies
npm install

# Compile contracts
npx hardhat compile

# Deploy to Polkadot Hub TestNet
npx hardhat run scripts/deploy.js --network polkadotHubTestnet
```

The deployment script will output all contract addresses. Copy them into your `.env` file.

Expected output:
```
Deploying PolkaYieldX contracts to Polkadot Hub TestNet...
  PUSDStablecoin deployed to: 0x...
  StakingManager deployed to: 0x...
  PolkaYieldXVault deployed to: 0x...
  YieldRouter deployed to: 0x...
  YieldOptimizer deployed to: 0x...
Setting up roles and permissions...
  Granted MINTER_ROLE to vault on pUSD
  Granted OPTIMIZER_ROLE to optimizer on vault
Deployment complete.
```

## Step 5: Verify on Block Explorer (Optional)

```bash
npx hardhat verify --network polkadotHubTestnet <CONTRACT_ADDRESS> <CONSTRUCTOR_ARGS>
```

## Step 6: Test Contract Interactions

```bash
# Run the interaction script to verify deployment
npx hardhat run scripts/interact.js --network polkadotHubTestnet
```

## Step 7: Start Frontend

```bash
cd ../frontend

# Install dependencies
npm install

# Update contract addresses in src/utils/constants.ts with deployed addresses

# Start development server
npm run dev
```

Open http://localhost:3000 in your browser.

## Step 8: End-to-End Test

1. Connect MetaMask to the frontend
2. Deposit PAS into the vault
3. Verify pUSD minted to your wallet
4. Check dashboard for TVL and APY
5. Withdraw PAS and verify pUSD burned

## Troubleshooting

**Transaction fails with "insufficient funds":**
Request more PAS from the faucet. Each deposit requires PAS for both the deposit amount and gas fees.

**MetaMask shows wrong network:**
Ensure Chain ID is exactly 420420417. Remove and re-add the network if needed.

**Contract deployment times out:**
The testnet can be slow. Increase the timeout in hardhat.config.js or retry.

**Frontend cannot connect:**
Check that the contract addresses in `src/utils/constants.ts` match your deployed addresses.
