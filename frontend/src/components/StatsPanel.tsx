"use client";

import { formatPAS, MOCK_APY, COLLATERAL_RATIO_DISPLAY } from "@/utils/constants";
import type { VaultStats } from "@/types";

interface StatsPanelProps {
  stats: VaultStats;
  pusdTotalSupply: bigint;
}

export function StatsPanel({ stats, pusdTotalSupply }: StatsPanelProps) {
  const cards = [
    {
      label: "Total Value Locked",
      value: `${formatPAS(stats.totalAssets)} PAS`,
      sub: "Assets in vault",
    },
    {
      label: "Estimated APY",
      value: `${MOCK_APY}%`,
      sub: "Native staking yield",
    },
    {
      label: "pUSD Supply",
      value: formatPAS(pusdTotalSupply),
      sub: "Stablecoin minted",
    },
    {
      label: "Collateral Ratio",
      value: `${COLLATERAL_RATIO_DISPLAY}%`,
      sub: "Over-collateralized",
    },
  ];

  return (
    <section aria-label="Protocol statistics" className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
      {cards.map((card) => (
        <article
          key={card.label}
          className="p-5 rounded-xl bg-polkadot-card border border-polkadot-border"
          aria-label={`${card.label}: ${card.value}`}
        >
          <p className="text-xs text-gray-500 uppercase tracking-wider mb-1">
            {card.label}
          </p>
          <p className="text-2xl font-bold text-white">{card.value}</p>
          <p className="text-xs text-gray-400 mt-1">{card.sub}</p>
        </article>
      ))}
    </section>
  );
}
