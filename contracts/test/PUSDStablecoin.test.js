const { expect } = require("chai");
const { ethers } = require("hardhat");

describe("PUSDStablecoin", function () {
  let pusd, owner, minter, user;
  const MINTER_ROLE = ethers.keccak256(ethers.toUtf8Bytes("MINTER_ROLE"));

  beforeEach(async function () {
    [owner, minter, user] = await ethers.getSigners();
    const PUSD = await ethers.getContractFactory("PUSDStablecoin");
    pusd = await PUSD.deploy(owner.address);
    await pusd.waitForDeployment();
    await pusd.grantRole(MINTER_ROLE, minter.address);
  });

  describe("Deployment", function () {
    it("should set correct name and symbol", async function () {
      expect(await pusd.name()).to.equal("PolkaYieldX USD");
      expect(await pusd.symbol()).to.equal("pUSD");
    });

    it("should grant DEFAULT_ADMIN_ROLE to deployer", async function () {
      const DEFAULT_ADMIN = ethers.ZeroHash;
      expect(await pusd.hasRole(DEFAULT_ADMIN, owner.address)).to.be.true;
    });

    it("should revert on zero admin address", async function () {
      const PUSD = await ethers.getContractFactory("PUSDStablecoin");
      await expect(PUSD.deploy(ethers.ZeroAddress)).to.be.revertedWithCustomError(pusd, "ZeroAddress");
    });
  });

  describe("Minting", function () {
    it("should allow MINTER_ROLE to mint", async function () {
      await pusd.connect(minter).mint(user.address, ethers.parseEther("100"));
      expect(await pusd.balanceOf(user.address)).to.equal(ethers.parseEther("100"));
    });

    it("should reject mint from non-minter", async function () {
      await expect(
        pusd.connect(user).mint(user.address, ethers.parseEther("100"))
      ).to.be.reverted;
    });
  });

  describe("Burning", function () {
    beforeEach(async function () {
      await pusd.connect(minter).mint(user.address, ethers.parseEther("100"));
    });

    it("should allow holder to burn own tokens", async function () {
      await pusd.connect(user).burn(ethers.parseEther("50"));
      expect(await pusd.balanceOf(user.address)).to.equal(ethers.parseEther("50"));
    });

    it("should allow burnFrom with approval", async function () {
      await pusd.connect(user).approve(minter.address, ethers.parseEther("30"));
      await pusd.connect(minter).burnFrom(user.address, ethers.parseEther("30"));
      expect(await pusd.balanceOf(user.address)).to.equal(ethers.parseEther("70"));
    });
  });
});
