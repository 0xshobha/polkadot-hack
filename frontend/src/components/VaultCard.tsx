"use client";

import { useState, useMemo } from "react";
import { parsePAS, formatPAS, COLLATERAL_RATIO_DISPLAY } from "@/utils/constants";
import type { UserPosition } from "@/types";

interface VaultCardProps {
  position: UserPosition;
  isConnected: boolean;
  txPending: boolean;
  onDeposit: (amount: bigint) => Promise<string | undefined>;
  onRedeem: () => Promise<string | undefined>;
  onRedeemShares: (shares: bigint) => Promise<string | undefined>;
}

export function VaultCard({
  position,
  isConnected,
  txPending,
  onDeposit,
  onRedeem,
  onRedeemShares,
}: VaultCardProps) {
  const [depositAmount, setDepositAmount] = useState("");
  const [withdrawAmount, setWithdrawAmount] = useState("");
  const [activeTab, setActiveTab] = useState<"deposit" | "withdraw">("deposit");
  const [txHash, setTxHash] = useState<string | null>(null);
  const [withdrawMode, setWithdrawMode] = useState<"all" | "partial">("all");

  const handleDeposit = async () => {
    if (!depositAmount || txPending) return;
    const amount = parsePAS(depositAmount);
    const hash = await onDeposit(amount);
    if (hash) {
      setTxHash(hash);
      setDepositAmount("");
    }
  };

  const handleRedeem = async () => {
    if (txPending || position.shares <= BigInt(0)) return;
    let hash: string | undefined;
    if (withdrawMode === "partial" && withdrawAmount) {
      const sharesToRedeem = parsePAS(withdrawAmount);
      if (sharesToRedeem > position.shares) return;
      hash = await onRedeemShares(sharesToRedeem);
    } else {
      hash = await onRedeem();
    }
    if (hash) {
      setTxHash(hash);
      setWithdrawAmount("");
    }
  };

  const withdrawPct = useMemo(() => {
    if (withdrawMode !== "partial" || !withdrawAmount || position.shares <= BigInt(0)) return 100;
    try {
      const requested = parsePAS(withdrawAmount);
      if (requested >= position.shares) return 100;
      return Number((requested * BigInt(100)) / position.shares);
    } catch {
      return 0;
    }
  }, [withdrawMode, withdrawAmount, position.shares]);

  const estimatedPusd = depositAmount
    ? formatPAS((parsePAS(depositAmount) * BigInt(10000)) / BigInt(15000))
    : "0.0000";

  return (
    <div className="w-full max-w-md mx-auto rounded-2xl bg-polkadot-card border border-polkadot-border overflow-hidden">
      <div className="flex border-b border-polkadot-border" role="tablist" aria-label="Vault actions">
        <button
          role="tab"
          aria-selected={activeTab === "deposit"}
          aria-controls="panel-deposit"
          onClick={() => setActiveTab("deposit")}
          className={`flex-1 py-3 text-sm font-medium transition-colors ${
            activeTab === "deposit"
              ? "text-white bg-polkadot-dark"
              : "text-gray-500 hover:text-gray-300"
          }`}
        >
          Deposit
        </button>
        <button
          role="tab"
          aria-selected={activeTab === "withdraw"}
          aria-controls="panel-withdraw"
          onClick={() => setActiveTab("withdraw")}
          className={`flex-1 py-3 text-sm font-medium transition-colors ${
            activeTab === "withdraw"
              ? "text-white bg-polkadot-dark"
              : "text-gray-500 hover:text-gray-300"
          }`}
        >
          Withdraw
        </button>
      </div>

      <div className="p-6">
        {!isConnected ? (
          <div className="text-center py-8 space-y-4">
            <p className="text-gray-500">Connect your wallet to get started</p>
            <button
              onClick={() => {
                const navBtn = document.querySelector('button[aria-label="Connect MetaMask wallet"]') as HTMLButtonElement;
                if (navBtn) navBtn.click();
              }}
              className="px-6 py-2 rounded-lg bg-gradient-polkadot text-white text-sm font-medium hover:opacity-90 transition-opacity"
            >
              Connect Wallet
            </button>
          </div>
        ) : activeTab === "deposit" ? (
          <div id="panel-deposit" role="tabpanel" className="space-y-4">
            <div>
              <label htmlFor="deposit-amount" className="block text-xs text-gray-500 mb-1.5">
                Amount (PAS)
              </label>
              <div className="relative">
                <input
                  id="deposit-amount"
                  type="text"
                  inputMode="decimal"
                  value={depositAmount}
                  onChange={(e) => setDepositAmount(e.target.value.replace(/[^0-9.]/g, ""))}
                  placeholder="0.0"
                  aria-label="PAS amount to deposit"
                  className="w-full px-4 py-3 rounded-lg bg-polkadot-darker border border-polkadot-border text-white text-lg focus:outline-none focus:border-polkadot-pink focus:ring-1 focus:ring-polkadot-pink"
                />
                <div className="absolute right-3 top-1/2 -translate-y-1/2 text-xs text-gray-500">
                  Balance: {formatPAS(position.nativeBalance)} PAS
                </div>
              </div>
            </div>

            <div className="p-3 rounded-lg bg-polkadot-darker/50 text-xs text-gray-400 space-y-1">
              <div className="flex justify-between">
                <span>You receive (pUSD)</span>
                <span className="text-white">{estimatedPusd}</span>
              </div>
              <div className="flex justify-between">
                <span>Collateral ratio</span>
                <span>{COLLATERAL_RATIO_DISPLAY}%</span>
              </div>
              <div className="flex justify-between">
                <span>Vault shares</span>
                <span>1:1 (initial)</span>
              </div>
            </div>

            <button
              onClick={handleDeposit}
              disabled={!depositAmount || txPending}
              aria-label="Deposit PAS and mint pUSD stablecoin"
              className="w-full py-3 rounded-lg bg-gradient-polkadot text-white font-medium hover:opacity-90 transition-opacity disabled:opacity-50 disabled:cursor-not-allowed"
            >
              {txPending ? "Processing..." : "Deposit & Mint pUSD"}
            </button>
          </div>
        ) : (
          <div id="panel-withdraw" role="tabpanel" className="space-y-4">
            <div className="p-4 rounded-lg bg-polkadot-darker/50 space-y-2">
              <div className="flex justify-between text-sm">
                <span className="text-gray-500">Your shares</span>
                <span className="text-white">{formatPAS(position.shares)} pyxDOT</span>
              </div>
              <div className="flex justify-between text-sm">
                <span className="text-gray-500">Share value</span>
                <span className="text-white">{formatPAS(position.shareValue)} PAS</span>
              </div>
              <div className="flex justify-between text-sm">
                <span className="text-gray-500">pUSD to burn</span>
                <span className="text-white">{formatPAS(position.pusdBalance)} pUSD</span>
              </div>
            </div>

            <div className="flex gap-2">
              <button
                onClick={() => setWithdrawMode("all")}
                className={`flex-1 py-2 text-xs rounded-lg border transition-colors ${
                  withdrawMode === "all"
                    ? "border-polkadot-pink text-white bg-polkadot-pink/10"
                    : "border-polkadot-border text-gray-500 hover:text-gray-300"
                }`}
              >
                Withdraw All
              </button>
              <button
                onClick={() => setWithdrawMode("partial")}
                className={`flex-1 py-2 text-xs rounded-lg border transition-colors ${
                  withdrawMode === "partial"
                    ? "border-polkadot-pink text-white bg-polkadot-pink/10"
                    : "border-polkadot-border text-gray-500 hover:text-gray-300"
                }`}
              >
                Partial
              </button>
            </div>

            {withdrawMode === "partial" && (
              <div>
                <label htmlFor="withdraw-shares" className="block text-xs text-gray-500 mb-1.5">
                  Shares to redeem (pyxDOT)
                </label>
                <input
                  id="withdraw-shares"
                  type="text"
                  inputMode="decimal"
                  value={withdrawAmount}
                  onChange={(e) => setWithdrawAmount(e.target.value.replace(/[^0-9.]/g, ""))}
                  placeholder="0.0"
                  aria-label="Number of vault shares to redeem"
                  className="w-full px-4 py-3 rounded-lg bg-polkadot-darker border border-polkadot-border text-white text-lg focus:outline-none focus:border-polkadot-pink focus:ring-1 focus:ring-polkadot-pink"
                />
                <div className="mt-1 text-xs text-gray-500">
                  {withdrawPct}% of position
                </div>
              </div>
            )}

            <button
              onClick={handleRedeem}
              disabled={
                position.shares <= BigInt(0) ||
                txPending ||
                (withdrawMode === "partial" && !withdrawAmount)
              }
              aria-label={withdrawMode === "all" ? "Withdraw all vault shares" : "Withdraw partial vault shares"}
              className="w-full py-3 rounded-lg bg-gradient-polkadot text-white font-medium hover:opacity-90 transition-opacity disabled:opacity-50 disabled:cursor-not-allowed"
            >
              {txPending
                ? "Processing..."
                : withdrawMode === "all"
                ? "Withdraw All"
                : "Withdraw Partial"}
            </button>
          </div>
        )}

        {txHash && (
          <div className="mt-4 p-3 rounded-lg bg-green-900/20 border border-green-700/30 text-xs" role="alert">
            <p className="text-green-400">Transaction confirmed</p>
            <a
              href={`https://blockscout-testnet.polkadot.io/tx/${txHash}`}
              target="_blank"
              rel="noopener noreferrer"
              className="text-green-500 hover:underline break-all"
            >
              View on Blockscout
            </a>
          </div>
        )}
      </div>
    </div>
  );
}
