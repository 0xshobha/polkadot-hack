const hre = require("hardhat");

async function main() {
  const [user] = await hre.ethers.getSigners();
  console.log("Interacting with PolkaYieldX as:", user.address);
  console.log("Balance:", hre.ethers.formatEther(await hre.ethers.provider.getBalance(user.address)), "PAS");
  console.log("---");

  // Read addresses from env or use hardcoded testnet addresses
  const wpasAddr = process.env.WPAS_ADDRESS || "";
  const vaultAddr = process.env.VAULT_ADDRESS || "";
  const pusdAddr = process.env.PUSD_ADDRESS || "";
  const stakingAddr = process.env.STAKING_MANAGER_ADDRESS || "";

  if (!wpasAddr || !vaultAddr) {
    console.log("Set WPAS_ADDRESS and VAULT_ADDRESS env vars, or update this script with deployed addresses.");
    return;
  }

  const wpas = await hre.ethers.getContractAt("WPAS", wpasAddr);
  const vault = await hre.ethers.getContractAt("PolkaYieldXVault", vaultAddr);
  const pusd = await hre.ethers.getContractAt("PUSDStablecoin", pusdAddr);

  // 1. Wrap some PAS into WPAS
  const depositAmount = hre.ethers.parseEther("1.0");
  console.log("Step 1: Wrapping 1.0 PAS into WPAS...");
  let tx = await wpas.deposit({ value: depositAmount });
  await tx.wait();
  console.log("  WPAS balance:", hre.ethers.formatEther(await wpas.balanceOf(user.address)));

  // 2. Approve vault to spend WPAS
  console.log("Step 2: Approving vault to spend WPAS...");
  tx = await wpas.approve(vaultAddr, depositAmount);
  await tx.wait();
  console.log("  Approved.");

  // 3. Deposit into vault
  console.log("Step 3: Depositing 1.0 WPAS into vault...");
  tx = await vault.deposit(depositAmount, user.address);
  await tx.wait();
  console.log("  Vault shares:", hre.ethers.formatEther(await vault.balanceOf(user.address)));
  console.log("  pUSD balance:", hre.ethers.formatEther(await pusd.balanceOf(user.address)));

  // 4. Check vault state
  console.log("Step 4: Vault state...");
  console.log("  Total assets:", hre.ethers.formatEther(await vault.totalAssets()));
  console.log("  Total supply:", hre.ethers.formatEther(await vault.totalSupply()));
  console.log("  Total pUSD minted:", hre.ethers.formatEther(await vault.totalPUSDMinted()));

  // 5. Approve vault for pUSD burn (needed for withdrawal)
  const pusdBalance = await pusd.balanceOf(user.address);
  console.log("Step 5: Approving vault to burn pUSD...");
  tx = await pusd.approve(vaultAddr, pusdBalance);
  await tx.wait();

  // 6. Withdraw
  const shares = await vault.balanceOf(user.address);
  console.log("Step 6: Redeeming all vault shares...");
  tx = await vault.redeem(shares, user.address, user.address);
  await tx.wait();
  console.log("  Vault shares after:", hre.ethers.formatEther(await vault.balanceOf(user.address)));
  console.log("  WPAS balance after:", hre.ethers.formatEther(await wpas.balanceOf(user.address)));
  console.log("  pUSD balance after:", hre.ethers.formatEther(await pusd.balanceOf(user.address)));

  console.log("---");
  console.log("Interaction complete.");
}

main()
  .then(() => process.exit(0))
  .catch((error) => {
    console.error(error);
    process.exit(1);
  });
