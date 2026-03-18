const { expect } = require("chai");
const { ethers } = require("hardhat");
const { time } = require("@nomicfoundation/hardhat-toolbox/network-helpers");

describe("PolkaYieldXVault", function () {
  let wpas, pusd, stakingManager, vault, optimizer, oracle;
  let owner, user, guardian, attacker;
  const MINTER_ROLE = ethers.keccak256(ethers.toUtf8Bytes("MINTER_ROLE"));
  const VAULT_ROLE = ethers.keccak256(ethers.toUtf8Bytes("VAULT_ROLE"));
  const OPTIMIZER_ROLE = ethers.keccak256(ethers.toUtf8Bytes("OPTIMIZER_ROLE"));
  const GUARDIAN_ROLE = ethers.keccak256(ethers.toUtf8Bytes("GUARDIAN_ROLE"));

  beforeEach(async function () {
    [owner, user, guardian, attacker] = await ethers.getSigners();

    const WPAS = await ethers.getContractFactory("WPAS");
    wpas = await WPAS.deploy();
    await wpas.waitForDeployment();

    const PUSD = await ethers.getContractFactory("PUSDStablecoin");
    pusd = await PUSD.deploy(owner.address);
    await pusd.waitForDeployment();

    const SM = await ethers.getContractFactory("StakingManager");
    stakingManager = await SM.deploy(owner.address, 1200);
    await stakingManager.waitForDeployment();

    const Vault = await ethers.getContractFactory("PolkaYieldXVault");
    vault = await Vault.deploy(
      await wpas.getAddress(),
      await stakingManager.getAddress(),
      await pusd.getAddress(),
      owner.address
    );
    await vault.waitForDeployment();

    const Oracle = await ethers.getContractFactory("MockPriceOracle");
    oracle = await Oracle.deploy(owner.address, 1_00000000); // $1.00 for easy math
    await oracle.waitForDeployment();

    await pusd.grantRole(MINTER_ROLE, await vault.getAddress());
    await stakingManager.grantRole(VAULT_ROLE, await vault.getAddress());
    await vault.grantRole(GUARDIAN_ROLE, guardian.address);
    await vault.grantRole(OPTIMIZER_ROLE, owner.address);
  });

  async function wrapAndApprove(signer, amount) {
    await wpas.connect(signer).deposit({ value: amount });
    await wpas.connect(signer).approve(await vault.getAddress(), amount);
  }

  describe("Deployment", function () {
    it("should set correct name and symbol", async function () {
      expect(await vault.name()).to.equal("PolkaYieldX Vault Share");
      expect(await vault.symbol()).to.equal("pyxDOT");
    });

    it("should reference correct underlying asset", async function () {
      expect(await vault.asset()).to.equal(await wpas.getAddress());
    });

    it("should set 150% collateral ratio", async function () {
      expect(await vault.collateralRatioBps()).to.equal(15000);
    });
  });

  describe("Deposit", function () {
    const depositAmount = ethers.parseEther("10");

    it("should mint vault shares on deposit", async function () {
      await wrapAndApprove(user, depositAmount);
      await vault.connect(user).deposit(depositAmount, user.address);
      expect(await vault.balanceOf(user.address)).to.be.gt(0);
    });

    it("should mint pUSD at collateral ratio", async function () {
      await wrapAndApprove(user, depositAmount);
      await vault.connect(user).deposit(depositAmount, user.address);
      const expectedPusd = depositAmount * 10000n / 15000n;
      expect(await pusd.balanceOf(user.address)).to.equal(expectedPusd);
    });

    it("should increase totalStaked", async function () {
      await wrapAndApprove(user, depositAmount);
      await vault.connect(user).deposit(depositAmount, user.address);
      expect(await vault.totalStaked()).to.equal(depositAmount);
    });

    it("should update staking manager", async function () {
      await wrapAndApprove(user, depositAmount);
      await vault.connect(user).deposit(depositAmount, user.address);
      expect(await stakingManager.getStakedBalance()).to.equal(depositAmount);
    });
  });

  describe("Withdraw", function () {
    const depositAmount = ethers.parseEther("10");

    beforeEach(async function () {
      await wrapAndApprove(user, depositAmount);
      await vault.connect(user).deposit(depositAmount, user.address);
    });

    it("should burn pUSD and return WPAS on redeem", async function () {
      const shares = await vault.balanceOf(user.address);
      const pusdBalance = await pusd.balanceOf(user.address);

      await pusd.connect(user).approve(await vault.getAddress(), pusdBalance);
      await vault.connect(user).redeem(shares, user.address, user.address);

      expect(await vault.balanceOf(user.address)).to.equal(0);
      expect(await pusd.balanceOf(user.address)).to.equal(0);
      expect(await wpas.balanceOf(user.address)).to.equal(depositAmount);
    });

    it("should support partial redemption", async function () {
      const shares = await vault.balanceOf(user.address);
      const halfShares = shares / 2n;
      const pusdBalance = await pusd.balanceOf(user.address);

      await pusd.connect(user).approve(await vault.getAddress(), pusdBalance);
      await vault.connect(user).redeem(halfShares, user.address, user.address);

      expect(await vault.balanceOf(user.address)).to.be.gt(0);
      expect(await wpas.balanceOf(user.address)).to.be.gt(0);
    });
  });

  describe("Exploit prevention", function () {
    const depositAmount = ethers.parseEther("10");

    it("should revert withdrawal when pUSD has been transferred away", async function () {
      await wrapAndApprove(user, depositAmount);
      await vault.connect(user).deposit(depositAmount, user.address);

      // Transfer all pUSD to attacker
      const pusdBalance = await pusd.balanceOf(user.address);
      await pusd.connect(user).transfer(attacker.address, pusdBalance);

      expect(await pusd.balanceOf(user.address)).to.equal(0);

      const shares = await vault.balanceOf(user.address);
      await pusd.connect(user).approve(await vault.getAddress(), ethers.MaxUint256);

      // Attempting to redeem should revert because user has no pUSD to burn
      await expect(
        vault.connect(user).redeem(shares, user.address, user.address)
      ).to.be.reverted;
    });
  });

  describe("Yield harvest", function () {
    const depositAmount = ethers.parseEther("1000");

    it("should compound rewards and increase totalAssets via harvestYield", async function () {
      await wrapAndApprove(user, depositAmount);
      await vault.connect(user).deposit(depositAmount, user.address);

      await time.increase(30 * 24 * 60 * 60);

      const totalBefore = await vault.totalAssets();
      await vault.connect(owner).harvestYield();
      const totalAfter = await vault.totalAssets();

      expect(totalAfter).to.be.gt(totalBefore);
    });

    it("should increase share price after harvest", async function () {
      await wrapAndApprove(user, depositAmount);
      await vault.connect(user).deposit(depositAmount, user.address);

      const sharesBefore = await vault.balanceOf(user.address);
      const valueBefore = await vault.convertToAssets(sharesBefore);

      await time.increase(30 * 24 * 60 * 60);
      await vault.connect(owner).harvestYield();

      const valueAfter = await vault.convertToAssets(sharesBefore);
      expect(valueAfter).to.be.gt(valueBefore);
    });
  });

  describe("Price Oracle", function () {
    const depositAmount = ethers.parseEther("10");

    it("should use static ratio when no oracle is set", async function () {
      await wrapAndApprove(user, depositAmount);
      await vault.connect(user).deposit(depositAmount, user.address);
      const expectedPusd = depositAmount * 10000n / 15000n;
      expect(await pusd.balanceOf(user.address)).to.equal(expectedPusd);
    });

    it("should use oracle price for pUSD minting", async function () {
      // Set oracle with PAS = $6.50
      const oracleHigh = await (await ethers.getContractFactory("MockPriceOracle")).deploy(owner.address, 6_50000000);
      await oracleHigh.waitForDeployment();
      await vault.setPriceOracle(await oracleHigh.getAddress());

      await wrapAndApprove(user, depositAmount);
      await vault.connect(user).deposit(depositAmount, user.address);

      // pUSD = (assets * price * 10000) / (15000 * 10^8)
      // = (10e18 * 650000000 * 10000) / (15000 * 100000000)
      // = 10e18 * 6.5 / 1.5 ≈ 43.333...e18
      const pusdBalance = await pusd.balanceOf(user.address);
      expect(pusdBalance).to.be.gt(ethers.parseEther("43"));
      expect(pusdBalance).to.be.lt(ethers.parseEther("44"));
    });
  });

  describe("Pausable", function () {
    it("should pause and unpause", async function () {
      await vault.connect(guardian).pause();
      const depositAmount = ethers.parseEther("1");
      await wrapAndApprove(user, depositAmount);

      await expect(
        vault.connect(user).deposit(depositAmount, user.address)
      ).to.be.reverted;

      await vault.connect(guardian).unpause();
      await vault.connect(user).deposit(depositAmount, user.address);
      expect(await vault.balanceOf(user.address)).to.be.gt(0);
    });
  });

  describe("Collateral ratio", function () {
    it("should allow admin to update ratio", async function () {
      await vault.setCollateralRatio(20000);
      expect(await vault.collateralRatioBps()).to.equal(20000);
    });

    it("should reject ratio below 100%", async function () {
      await expect(
        vault.setCollateralRatio(5000)
      ).to.be.revertedWithCustomError(vault, "CollateralRatioTooLow");
    });
  });
});
