const hre = require("hardhat");

async function main() {
  const [deployer] = await hre.ethers.getSigners();
  console.log("Deploying PolkaYieldX contracts with account:", deployer.address);
  console.log("Account balance:", hre.ethers.formatEther(await hre.ethers.provider.getBalance(deployer.address)), "PAS");
  console.log("---");

  // 1. Deploy WPAS (Wrapped PAS)
  console.log("Deploying WPAS...");
  const WPAS = await hre.ethers.getContractFactory("WPAS");
  const wpas = await WPAS.deploy();
  await wpas.waitForDeployment();
  const wpasAddr = await wpas.getAddress();
  console.log("  WPAS deployed to:", wpasAddr);

  // 2. Deploy PUSDStablecoin
  console.log("Deploying PUSDStablecoin...");
  const PUSD = await hre.ethers.getContractFactory("PUSDStablecoin");
  const pusd = await PUSD.deploy(deployer.address);
  await pusd.waitForDeployment();
  const pusdAddr = await pusd.getAddress();
  console.log("  PUSDStablecoin deployed to:", pusdAddr);

  // 3. Deploy StakingManager (mock, 12% APY = 1200 bps)
  console.log("Deploying StakingManager...");
  const StakingManager = await hre.ethers.getContractFactory("StakingManager");
  const stakingManager = await StakingManager.deploy(deployer.address, 1200);
  await stakingManager.waitForDeployment();
  const stakingAddr = await stakingManager.getAddress();
  console.log("  StakingManager deployed to:", stakingAddr);

  // 4. Deploy PolkaYieldXVault
  console.log("Deploying PolkaYieldXVault...");
  const Vault = await hre.ethers.getContractFactory("PolkaYieldXVault");
  const vault = await Vault.deploy(wpasAddr, stakingAddr, pusdAddr, deployer.address);
  await vault.waitForDeployment();
  const vaultAddr = await vault.getAddress();
  console.log("  PolkaYieldXVault deployed to:", vaultAddr);

  // 5. Deploy YieldRouter
  console.log("Deploying YieldRouter...");
  const YieldRouter = await hre.ethers.getContractFactory("YieldRouter");
  const yieldRouter = await YieldRouter.deploy(deployer.address);
  await yieldRouter.waitForDeployment();
  const routerAddr = await yieldRouter.getAddress();
  console.log("  YieldRouter deployed to:", routerAddr);

  // 6. Deploy YieldOptimizer (100 bps threshold, 1 hour cooldown)
  console.log("Deploying YieldOptimizer...");
  const YieldOptimizer = await hre.ethers.getContractFactory("YieldOptimizer");
  const optimizer = await YieldOptimizer.deploy(deployer.address, 100, 3600);
  await optimizer.waitForDeployment();
  const optimizerAddr = await optimizer.getAddress();
  console.log("  YieldOptimizer deployed to:", optimizerAddr);

  // 7. Deploy MockPriceOracle (PAS/USD at $6.50 = 6_50000000 with 8 decimals)
  console.log("Deploying MockPriceOracle...");
  const MockPriceOracle = await hre.ethers.getContractFactory("MockPriceOracle");
  const oracle = await MockPriceOracle.deploy(deployer.address, 6_50000000);
  await oracle.waitForDeployment();
  const oracleAddr = await oracle.getAddress();
  console.log("  MockPriceOracle deployed to:", oracleAddr);

  // 8. Set up roles and permissions
  console.log("---");
  console.log("Setting up roles and permissions...");

  const MINTER_ROLE = hre.ethers.keccak256(hre.ethers.toUtf8Bytes("MINTER_ROLE"));
  const VAULT_ROLE = hre.ethers.keccak256(hre.ethers.toUtf8Bytes("VAULT_ROLE"));
  const OPTIMIZER_ROLE = hre.ethers.keccak256(hre.ethers.toUtf8Bytes("OPTIMIZER_ROLE"));
  const KEEPER_ROLE = hre.ethers.keccak256(hre.ethers.toUtf8Bytes("KEEPER_ROLE"));
  const ROUTER_ROLE = hre.ethers.keccak256(hre.ethers.toUtf8Bytes("ROUTER_ROLE"));

  let tx;
  tx = await pusd.grantRole(MINTER_ROLE, vaultAddr);
  await tx.wait();
  console.log("  Granted MINTER_ROLE to vault on pUSD");

  tx = await stakingManager.grantRole(VAULT_ROLE, vaultAddr);
  await tx.wait();
  console.log("  Granted VAULT_ROLE to vault on StakingManager");

  tx = await vault.grantRole(OPTIMIZER_ROLE, optimizerAddr);
  await tx.wait();
  console.log("  Granted OPTIMIZER_ROLE to optimizer on vault");

  tx = await optimizer.grantRole(KEEPER_ROLE, deployer.address);
  await tx.wait();
  console.log("  Granted KEEPER_ROLE to deployer on optimizer");

  tx = await yieldRouter.grantRole(ROUTER_ROLE, optimizerAddr);
  await tx.wait();
  console.log("  Granted ROUTER_ROLE to optimizer on YieldRouter");

  // Also grant OPTIMIZER_ROLE to deployer for manual harvestYield calls
  tx = await vault.grantRole(OPTIMIZER_ROLE, deployer.address);
  await tx.wait();
  console.log("  Granted OPTIMIZER_ROLE to deployer on vault");

  // Wire oracle to vault
  tx = await vault.setPriceOracle(oracleAddr);
  await tx.wait();
  console.log("  Set price oracle on vault");

  // 9. Summary
  console.log("---");
  console.log("Deployment complete! Contract addresses:");
  console.log(JSON.stringify({
    WPAS: wpasAddr,
    PUSDStablecoin: pusdAddr,
    StakingManager: stakingAddr,
    PolkaYieldXVault: vaultAddr,
    YieldRouter: routerAddr,
    YieldOptimizer: optimizerAddr,
    MockPriceOracle: oracleAddr,
  }, null, 2));
  console.log("---");
  console.log("Update your .env and frontend/src/utils/constants.ts with these addresses.");
}

main()
  .then(() => process.exit(0))
  .catch((error) => {
    console.error(error);
    process.exit(1);
  });
