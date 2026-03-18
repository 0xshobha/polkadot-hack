const { buildModule } = require("@nomicfoundation/hardhat-ignition/modules");

module.exports = buildModule("PolkaYieldX", (m) => {
  const deployer = m.getAccount(0);

  const wpas = m.contract("WPAS");

  const pusd = m.contract("PUSDStablecoin", [deployer]);

  const stakingManager = m.contract("StakingManager", [deployer, 1200]);

  const vault = m.contract("PolkaYieldXVault", [wpas, stakingManager, pusd, deployer]);

  const yieldRouter = m.contract("YieldRouter", [deployer]);

  const yieldOptimizer = m.contract("YieldOptimizer", [deployer, 100, 3600]);

  return { wpas, pusd, stakingManager, vault, yieldRouter, yieldOptimizer };
});
