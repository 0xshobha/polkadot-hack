"use client";

import { useWallet } from "@/hooks/useWallet";
import { useVault } from "@/hooks/useVault";
import { useStablecoin } from "@/hooks/useStablecoin";
import { Header } from "@/components/Header";
import { Footer } from "@/components/Footer";
import { StatsPanel } from "@/components/StatsPanel";
import { TransactionHistory } from "@/components/TransactionHistory";
import { formatPAS, MOCK_APY } from "@/utils/constants";

export default function DashboardPage() {
  const { wallet, isConnecting, connect, switchChain } = useWallet();
  const { stats, position, isLoading } = useVault(wallet.address);
  const { totalSupply } = useStablecoin();

  const isConnected = wallet.isConnected && wallet.isCorrectChain;

  return (
    <>
      <Header
        wallet={wallet}
        isConnecting={isConnecting}
        onConnect={connect}
        onSwitchChain={switchChain}
      />

      <main className="flex-1 max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-8">
        <div className="mb-8">
          <h1 className="text-3xl font-bold mb-2">Dashboard</h1>
          <p className="text-gray-400">
            Your portfolio overview and protocol statistics.
          </p>
        </div>

        <div className="mb-8">
          <StatsPanel stats={stats} pusdTotalSupply={totalSupply} />
        </div>

        {!isConnected ? (
          <div className="text-center py-16 rounded-xl bg-polkadot-card border border-polkadot-border">
            <p className="text-gray-500 mb-4">Connect your wallet to view your positions.</p>
            <button
              onClick={connect}
              className="px-6 py-2.5 rounded-lg bg-gradient-polkadot text-white text-sm font-medium hover:opacity-90 transition-opacity"
            >
              Connect Wallet
            </button>
          </div>
        ) : (
          <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
            {/* Position Card */}
            <div className="rounded-xl bg-polkadot-card border border-polkadot-border p-6">
              <h3 className="text-lg font-semibold text-white mb-4">Your Position</h3>
              {isLoading ? (
                <div className="animate-pulse space-y-3">
                  {[1, 2, 3, 4].map((i) => (
                    <div key={i} className="h-6 bg-polkadot-dark rounded" />
                  ))}
                </div>
              ) : (
                <div className="space-y-3">
                  <div className="flex justify-between py-2 border-b border-polkadot-border">
                    <span className="text-gray-400">Vault Shares</span>
                    <span className="text-white font-medium">
                      {formatPAS(position.shares)} pyxDOT
                    </span>
                  </div>
                  <div className="flex justify-between py-2 border-b border-polkadot-border">
                    <span className="text-gray-400">Share Value</span>
                    <span className="text-white font-medium">
                      {formatPAS(position.shareValue)} PAS
                    </span>
                  </div>
                  <div className="flex justify-between py-2 border-b border-polkadot-border">
                    <span className="text-gray-400">pUSD Balance</span>
                    <span className="text-white font-medium">
                      {formatPAS(position.pusdBalance)} pUSD
                    </span>
                  </div>
                  <div className="flex justify-between py-2 border-b border-polkadot-border">
                    <span className="text-gray-400">WPAS Balance</span>
                    <span className="text-white font-medium">
                      {formatPAS(position.wpasBalance)} WPAS
                    </span>
                  </div>
                  <div className="flex justify-between py-2">
                    <span className="text-gray-400">Native Balance</span>
                    <span className="text-white font-medium">
                      {formatPAS(position.nativeBalance)} PAS
                    </span>
                  </div>
                </div>
              )}
            </div>

            {/* Yield Info Card */}
            <div className="rounded-xl bg-polkadot-card border border-polkadot-border p-6">
              <h3 className="text-lg font-semibold text-white mb-4">Yield Information</h3>
              <div className="space-y-3">
                <div className="flex justify-between py-2 border-b border-polkadot-border">
                  <span className="text-gray-400">Current APY</span>
                  <span className="text-green-400 font-medium">{MOCK_APY}%</span>
                </div>
                <div className="flex justify-between py-2 border-b border-polkadot-border">
                  <span className="text-gray-400">Yield Source</span>
                  <span className="text-white font-medium">Native DOT Staking</span>
                </div>
                <div className="flex justify-between py-2 border-b border-polkadot-border">
                  <span className="text-gray-400">Projected Total Value</span>
                  <span className="text-white font-medium">
                    {formatPAS(stats.projectedTotalValue)} PAS
                  </span>
                </div>
                <div className="flex justify-between py-2 border-b border-polkadot-border">
                  <span className="text-gray-400">Optimizer Status</span>
                  <span className="text-yellow-400 font-medium">Active</span>
                </div>
                <div className="flex justify-between py-2">
                  <span className="text-gray-400">XCM Routes</span>
                  <span className="text-gray-400 font-medium">Configurable</span>
                </div>
              </div>
            </div>

            {/* Transaction History */}
            <div className="lg:col-span-2">
              <TransactionHistory />
            </div>
          </div>
        )}
      </main>

      <Footer />
    </>
  );
}
