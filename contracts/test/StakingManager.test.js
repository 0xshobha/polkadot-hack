const { expect } = require("chai");
const { ethers } = require("hardhat");
const { time } = require("@nomicfoundation/hardhat-toolbox/network-helpers");

describe("StakingManager", function () {
  let stakingManager, owner, vault;
  const VAULT_ROLE = ethers.keccak256(ethers.toUtf8Bytes("VAULT_ROLE"));
  const APY_BPS = 1200; // 12%

  beforeEach(async function () {
    [owner, vault] = await ethers.getSigners();
    const SM = await ethers.getContractFactory("StakingManager");
    stakingManager = await SM.deploy(owner.address, APY_BPS);
    await stakingManager.waitForDeployment();
    await stakingManager.grantRole(VAULT_ROLE, vault.address);
  });

  describe("Deployment", function () {
    it("should set correct APY", async function () {
      expect(await stakingManager.apyBps()).to.equal(APY_BPS);
    });

    it("should start with zero staked balance", async function () {
      expect(await stakingManager.getStakedBalance()).to.equal(0);
    });
  });

  describe("Staking", function () {
    it("should track staked balance", async function () {
      await stakingManager.connect(vault).stake(ethers.parseEther("100"));
      expect(await stakingManager.getStakedBalance()).to.equal(ethers.parseEther("100"));
    });

    it("should reject zero stake", async function () {
      await expect(
        stakingManager.connect(vault).stake(0)
      ).to.be.revertedWithCustomError(stakingManager, "ZeroAmount");
    });

    it("should reject stake from non-vault", async function () {
      await expect(
        stakingManager.connect(owner).stake(ethers.parseEther("100"))
      ).to.be.reverted;
    });
  });

  describe("Unstaking", function () {
    beforeEach(async function () {
      await stakingManager.connect(vault).stake(ethers.parseEther("100"));
    });

    it("should reduce staked balance", async function () {
      await stakingManager.connect(vault).unstake(ethers.parseEther("50"));
      expect(await stakingManager.getStakedBalance()).to.equal(ethers.parseEther("50"));
    });

    it("should reject unstake exceeding balance", async function () {
      await expect(
        stakingManager.connect(vault).unstake(ethers.parseEther("200"))
      ).to.be.revertedWithCustomError(stakingManager, "InsufficientStakedBalance");
    });
  });

  describe("Reward accrual", function () {
    it("should accrue rewards over time", async function () {
      await stakingManager.connect(vault).stake(ethers.parseEther("1000"));

      // Advance 1 year
      await time.increase(365 * 24 * 60 * 60);

      const rewards = await stakingManager.getRewards();
      // 1000 * 12% = 120 (approximately, accounting for time precision)
      const expected = ethers.parseEther("120");
      const tolerance = ethers.parseEther("1"); // within 1 token
      expect(rewards).to.be.closeTo(expected, tolerance);
    });

    it("should return total value including rewards", async function () {
      await stakingManager.connect(vault).stake(ethers.parseEther("1000"));
      await time.increase(365 * 24 * 60 * 60);

      const total = await stakingManager.getTotalValue();
      const expected = ethers.parseEther("1120");
      const tolerance = ethers.parseEther("1");
      expect(total).to.be.closeTo(expected, tolerance);
    });

    it("should claim rewards and reset accumulator", async function () {
      await stakingManager.connect(vault).stake(ethers.parseEther("1000"));
      await time.increase(365 * 24 * 60 * 60);

      await stakingManager.connect(vault).claimRewards();
      expect(await stakingManager.accumulatedRewards()).to.equal(0);
    });
  });

  describe("Admin", function () {
    it("should allow admin to update APY", async function () {
      await stakingManager.setApyBps(1500);
      expect(await stakingManager.apyBps()).to.equal(1500);
    });
  });
});
