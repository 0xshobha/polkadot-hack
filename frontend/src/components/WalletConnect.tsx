"use client";

import { useState, useEffect } from "react";
import type { WalletState } from "@/types";

interface WalletConnectProps {
  wallet: WalletState;
  isConnecting: boolean;
  onConnect: () => void;
  onSwitchChain: () => void;
}

export function WalletConnect({ wallet, isConnecting, onConnect, onSwitchChain }: WalletConnectProps) {
  const [mounted, setMounted] = useState(false);
  useEffect(() => setMounted(true), []);

  if (!mounted) {
    return (
      <div className="px-4 py-2 rounded-lg bg-polkadot-card border border-polkadot-border text-sm text-gray-500">
        Loading...
      </div>
    );
  }

  if (!wallet.isConnected) {
    return (
      <button
        onClick={onConnect}
        disabled={isConnecting}
        aria-label="Connect MetaMask wallet"
        className="px-4 py-2 rounded-lg bg-gradient-polkadot text-white text-sm font-medium hover:opacity-90 transition-opacity disabled:opacity-50"
      >
        {isConnecting ? "Connecting..." : "Connect Wallet"}
      </button>
    );
  }

  if (!wallet.isCorrectChain) {
    return (
      <button
        onClick={onSwitchChain}
        aria-label="Switch network to Polkadot Hub TestNet"
        className="px-4 py-2 rounded-lg bg-yellow-600 text-white text-sm font-medium hover:bg-yellow-700 transition-colors"
      >
        Switch to Polkadot Hub
      </button>
    );
  }

  const shortAddr = wallet.address
    ? `${wallet.address.slice(0, 6)}...${wallet.address.slice(-4)}`
    : "";

  return (
    <div className="flex items-center gap-3">
      <span
        className="px-3 py-1.5 rounded-full bg-green-900/30 border border-green-700/50 text-green-400 text-xs"
        role="status"
        aria-label="Connected to Polkadot Hub TestNet"
      >
        Polkadot Hub TestNet
      </span>
      <span
        className="px-3 py-1.5 rounded-lg bg-polkadot-card border border-polkadot-border text-sm text-gray-300"
        aria-label={`Connected wallet address: ${wallet.address}`}
      >
        {shortAddr}
      </span>
    </div>
  );
}
