"use client";

import Link from "next/link";
import { useWallet } from "@/hooks/useWallet";
import { useVault } from "@/hooks/useVault";
import { useStablecoin } from "@/hooks/useStablecoin";
import { Header } from "@/components/Header";
import { Footer } from "@/components/Footer";
import { StatsPanel } from "@/components/StatsPanel";
import { MOCK_APY } from "@/utils/constants";

export default function Home() {
  const { wallet, isConnecting, connect, switchChain } = useWallet();
  const { stats } = useVault(wallet.address);
  const { totalSupply } = useStablecoin();

  return (
    <>
      <Header
        wallet={wallet}
        isConnecting={isConnecting}
        onConnect={connect}
        onSwitchChain={switchChain}
      />

      <main className="flex-1">
        {/* Hero */}
        <section className="relative overflow-hidden">
          <div className="absolute inset-0 bg-gradient-to-b from-polkadot-pink/5 via-transparent to-transparent" />
          <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-24 relative">
            <div className="max-w-3xl mx-auto text-center">
              <h1 className="text-5xl sm:text-6xl font-bold mb-6">
                <span className="text-gradient">Yield-Bearing</span>
                <br />
                Stablecoin Vault
              </h1>
              <p className="text-lg text-gray-400 mb-8 max-w-2xl mx-auto">
                Deposit DOT into the first hybrid ERC4626 vault on Polkadot Hub.
                Earn {MOCK_APY}% staking yield while minting pUSD stablecoin --
                powered by native precompiles, XCM cross-chain routing, and
                an on-chain yield optimizer.
              </p>
              <div className="flex items-center justify-center gap-4">
                <Link
                  href="/vault"
                  className="px-6 py-3 rounded-lg bg-gradient-polkadot text-white font-medium hover:opacity-90 transition-opacity"
                >
                  Launch App
                </Link>
                <a
                  href="https://docs.polkadot.com/reference/polkadot-hub/smart-contracts/"
                  target="_blank"
                  rel="noopener noreferrer"
                  className="px-6 py-3 rounded-lg border border-polkadot-border text-gray-300 hover:text-white hover:border-gray-500 transition-colors"
                >
                  Documentation
                </a>
              </div>
            </div>
          </div>
        </section>

        {/* Stats */}
        <section className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 pb-16">
          <StatsPanel stats={stats} pusdTotalSupply={totalSupply} />
        </section>

        {/* Features */}
        <section className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 pb-24">
          <h2 className="text-2xl font-bold text-center mb-12">Built on Polkadot Hub</h2>
          <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
            {[
              {
                title: "Native Staking Yield",
                desc: "Deposits are staked via the native staking interface, earning real protocol yield without selling your DOT.",
              },
              {
                title: "XCM Cross-Chain",
                desc: "The YieldRouter uses the XCM precompile to route yield optimization messages across parachains natively.",
              },
              {
                title: "ERC4626 Standard",
                desc: "Fully composable vault shares. Other protocols can build on top of PolkaYieldX as a DeFi primitive.",
              },
              {
                title: "Over-Collateralized pUSD",
                desc: "Stablecoin minted at 150% collateral ratio. Backed by staked DOT with shared security guarantees.",
              },
              {
                title: "On-Chain Optimizer",
                desc: "Heuristic yield strategy engine running fully on-chain. Rebalances across sources when differential exceeds threshold.",
              },
              {
                title: "OpenZeppelin Security",
                desc: "Built with OZ v5: ERC4626, AccessControl, ReentrancyGuard, Pausable, SafeERC20. Production-grade from day one.",
              },
            ].map((feature) => (
              <div
                key={feature.title}
                className="p-6 rounded-xl bg-polkadot-card border border-polkadot-border hover:border-polkadot-pink/30 transition-colors"
              >
                <h3 className="text-lg font-semibold text-white mb-2">{feature.title}</h3>
                <p className="text-sm text-gray-400">{feature.desc}</p>
              </div>
            ))}
          </div>
        </section>
      </main>

      <Footer />
    </>
  );
}
