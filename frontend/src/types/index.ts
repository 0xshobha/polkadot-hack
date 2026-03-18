export interface VaultStats {
  totalAssets: bigint;
  totalSupply: bigint;
  totalStaked: bigint;
  totalPUSDMinted: bigint;
  collateralRatioBps: bigint;
  projectedTotalValue: bigint;
}

export interface UserPosition {
  shares: bigint;
  pusdBalance: bigint;
  wpasBalance: bigint;
  nativeBalance: bigint;
  shareValue: bigint;
}

export interface TransactionEvent {
  type: "deposit" | "withdraw" | "mint" | "burn";
  amount: string;
  txHash: string;
  timestamp: number;
}

export interface WalletState {
  address: string | null;
  chainId: number | null;
  isConnected: boolean;
  isCorrectChain: boolean;
}
