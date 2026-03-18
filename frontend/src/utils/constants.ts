export const POLKADOT_HUB_TESTNET = {
  id: 420420417,
  name: "Polkadot Hub TestNet",
  nativeCurrency: {
    name: "PAS",
    symbol: "PAS",
    decimals: 18,
  },
  rpcUrl: "https://eth-rpc-testnet.polkadot.io/",
  blockExplorer: "https://blockscout-testnet.polkadot.io/",
  faucet: "https://faucet.polkadot.io/",
};

// Update these after deploying contracts
export const CONTRACT_ADDRESSES = {
  WPAS: "0x10325B903F600AB474D4dF833b23a8EE4002803D" as `0x${string}`,
  PUSDStablecoin: "0x68c6CD3C3d35692A94289ddb8c04b2e993d983B0" as `0x${string}`,
  StakingManager: "0x53d4256dc94B1ba9d336045E8Bc76fA0AeE41CC1" as `0x${string}`,
  PolkaYieldXVault: "0xa46493675333fa7E80235833D3ebAfD2D857E3B9" as `0x${string}`,
  YieldRouter: "0x6f1E9b9De3a8D3691342D14D758d8333f6fE1C07" as `0x${string}`,
  YieldOptimizer: "0x33E3fD31eaCf3E8C6b7E1c7d4430eFEf8102509d" as `0x${string}`,
  MockPriceOracle: "" as `0x${string}`,
};

export const COLLATERAL_RATIO_DISPLAY = 150; // percent
export const MOCK_APY = 12.0; // percent

export const formatPAS = (value: bigint): string => {
  const whole = value / BigInt(1e18);
  const fraction = value % BigInt(1e18);
  const fractionStr = fraction.toString().padStart(18, "0").slice(0, 4);
  return `${whole}.${fractionStr}`;
};

export const parsePAS = (value: string): bigint => {
  const [whole, fraction = ""] = value.split(".");
  const paddedFraction = fraction.padEnd(18, "0").slice(0, 18);
  return BigInt(whole || "0") * BigInt(1e18) + BigInt(paddedFraction);
};
