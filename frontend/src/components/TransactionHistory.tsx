"use client";

export function TransactionHistory() {
  // In production, this would fetch events from the blockchain.
  // For the hackathon demo, we show a placeholder.
  return (
    <div className="rounded-xl bg-polkadot-card border border-polkadot-border p-6">
      <h3 className="text-lg font-semibold text-white mb-4">Recent Activity</h3>
      <div className="text-center py-8 text-gray-500 text-sm">
        <p>Transaction history will appear here after interacting with the vault.</p>
        <p className="mt-2 text-xs text-gray-600">
          Events are indexed from on-chain Deposit and Withdraw logs.
        </p>
      </div>
    </div>
  );
}
