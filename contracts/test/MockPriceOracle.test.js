const { expect } = require("chai");
const { ethers } = require("hardhat");

describe("MockPriceOracle", function () {
  let oracle, owner, other;

  beforeEach(async function () {
    [owner, other] = await ethers.getSigners();
    const Oracle = await ethers.getContractFactory("MockPriceOracle");
    oracle = await Oracle.deploy(owner.address, 6_50000000);
    await oracle.waitForDeployment();
  });

  it("should return initial price", async function () {
    expect(await oracle.getPrice()).to.equal(6_50000000);
  });

  it("should return 8 decimals", async function () {
    expect(await oracle.decimals()).to.equal(8);
  });

  it("should expose latestRoundData", async function () {
    const [, answer] = await oracle.latestRoundData();
    expect(answer).to.equal(6_50000000);
  });

  it("should allow admin to update price", async function () {
    await oracle.setPrice(7_00000000);
    expect(await oracle.getPrice()).to.equal(7_00000000);
  });

  it("should reject zero/negative price", async function () {
    await expect(oracle.setPrice(0)).to.be.revertedWithCustomError(oracle, "PriceMustBePositive");
  });

  it("should reject non-admin price updates", async function () {
    await expect(oracle.connect(other).setPrice(8_00000000)).to.be.reverted;
  });
});
