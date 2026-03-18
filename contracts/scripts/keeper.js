const hre = require("hardhat");

const POLL_INTERVAL_MS = 60_000; // 1 minute

async function main() {
  const [keeper] = await hre.ethers.getSigners();
  console.log("Keeper bot started with account:", keeper.address);

  const optimizerAddr = process.env.YIELD_OPTIMIZER_ADDRESS;
  const vaultAddr = process.env.VAULT_ADDRESS;

  if (!optimizerAddr || !vaultAddr) {
    console.log("Set YIELD_OPTIMIZER_ADDRESS and VAULT_ADDRESS in .env");
    process.exit(1);
  }

  const optimizer = await hre.ethers.getContractAt("YieldOptimizer", optimizerAddr);
  const vault = await hre.ethers.getContractAt("PolkaYieldXVault", vaultAddr);

  console.log("Monitoring optimizer at:", optimizerAddr);
  console.log("Vault at:", vaultAddr);
  console.log(`Polling every ${POLL_INTERVAL_MS / 1000}s...`);
  console.log("---");

  async function tick() {
    try {
      // 1. Check if rebalance is needed
      const [bestId, bestApy, shouldRebalance] = await optimizer.evaluate();
      console.log(
        `[${new Date().toISOString()}] Evaluate: bestSource=${bestId}, bestApy=${bestApy}bps, shouldRebalance=${shouldRebalance}`
      );

      if (shouldRebalance) {
        const cooldown = await optimizer.evaluationCooldown();
        const lastEval = await optimizer.lastEvaluationTime();
        const now = BigInt(Math.floor(Date.now() / 1000));

        if (now >= lastEval + cooldown) {
          console.log("  -> Triggering rebalance...");
          const tx = await optimizer.rebalance();
          const receipt = await tx.wait();
          console.log(`  -> Rebalance tx: ${receipt.hash}`);
        } else {
          const remaining = Number(lastEval + cooldown - now);
          console.log(`  -> Cooldown active, ${remaining}s remaining`);
        }
      }

      // 2. Harvest yield from vault
      const totalStaked = await vault.totalStaked();
      if (totalStaked > 0n) {
        console.log("  -> Harvesting yield...");
        const tx = await vault.harvestYield();
        const receipt = await tx.wait();
        console.log(`  -> Harvest tx: ${receipt.hash}`);
        const totalAssets = await vault.totalAssets();
        console.log(`  -> Vault totalAssets after harvest: ${hre.ethers.formatEther(totalAssets)} WPAS`);
      }
    } catch (err) {
      const msg = err instanceof Error ? err.message : String(err);
      if (msg.includes("CooldownNotElapsed") || msg.includes("RebalanceNotNeeded")) {
        console.log(`  -> Skipped: ${msg.split("(")[0].trim()}`);
      } else {
        console.error("  -> Error:", msg);
      }
    }
  }

  // Run immediately then poll
  await tick();
  setInterval(tick, POLL_INTERVAL_MS);
}

main().catch((error) => {
  console.error(error);
  process.exit(1);
});
