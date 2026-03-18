"use client";

import { useWallet } from "@/hooks/useWallet";
import { useVault } from "@/hooks/useVault";
import { useStablecoin } from "@/hooks/useStablecoin";
import { Header } from "@/components/Header";
import { Footer } from "@/components/Footer";
import { VaultCard } from "@/components/VaultCard";
import { StatsPanel } from "@/components/StatsPanel";

export default function VaultPage() {
  const { wallet, isConnecting, connect, switchChain } = useWallet();
  const { stats, position, txPending, wrapAndDeposit, redeemAll, redeemShares } = useVault(wallet.address);
  const { totalSupply } = useStablecoin();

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
          <h1 className="text-3xl font-bold mb-2">Vault</h1>
          <p className="text-gray-400">
            Deposit PAS to earn staking yield and mint pUSD stablecoin.
          </p>
        </div>

        <div className="mb-8">
          <StatsPanel stats={stats} pusdTotalSupply={totalSupply} />
        </div>

        <VaultCard
          position={position}
          isConnected={wallet.isConnected && wallet.isCorrectChain}
          txPending={txPending}
          onDeposit={wrapAndDeposit}
          onRedeem={redeemAll}
          onRedeemShares={redeemShares}
        />
      </main>

      <Footer />
    </>
  );
}
