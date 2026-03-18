"use client";

import { useState } from "react";
import Link from "next/link";
import Image from "next/image";
import { WalletConnect } from "./WalletConnect";
import type { WalletState } from "@/types";

interface HeaderProps {
  wallet: WalletState;
  isConnecting: boolean;
  onConnect: () => void;
  onSwitchChain: () => void;
}

export function Header({ wallet, isConnecting, onConnect, onSwitchChain }: HeaderProps) {
  const [mobileOpen, setMobileOpen] = useState(false);

  return (
    <header className="border-b border-polkadot-border bg-polkadot-darker/80 backdrop-blur-sm sticky top-0 z-50">
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
        <div className="flex items-center justify-between h-16">
          <div className="flex items-center gap-8">
            <Link href="/" className="flex items-center gap-2" aria-label="PolkaYieldX home">
              <Image
                src="/favicon.svg"
                alt="PolkaYieldX logo"
                width={32}
                height={32}
                className="rounded-lg"
                priority
              />
              <span className="text-xl font-bold text-gradient">PolkaYieldX</span>
            </Link>
            <nav className="hidden md:flex items-center gap-6" aria-label="Main navigation">
              <Link
                href="/vault"
                className="text-sm text-gray-400 hover:text-white transition-colors"
              >
                Vault
              </Link>
              <Link
                href="/dashboard"
                className="text-sm text-gray-400 hover:text-white transition-colors"
              >
                Dashboard
              </Link>
            </nav>
          </div>

          <div className="hidden md:block">
            <WalletConnect
              wallet={wallet}
              isConnecting={isConnecting}
              onConnect={onConnect}
              onSwitchChain={onSwitchChain}
            />
          </div>

          {/* Mobile hamburger */}
          <button
            onClick={() => setMobileOpen(!mobileOpen)}
            className="md:hidden p-2 rounded-lg text-gray-400 hover:text-white hover:bg-polkadot-card transition-colors"
            aria-label={mobileOpen ? "Close menu" : "Open menu"}
            aria-expanded={mobileOpen}
          >
            <svg className="w-6 h-6" fill="none" stroke="currentColor" viewBox="0 0 24 24" aria-hidden="true">
              {mobileOpen ? (
                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M6 18L18 6M6 6l12 12" />
              ) : (
                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M4 6h16M4 12h16M4 18h16" />
              )}
            </svg>
          </button>
        </div>

        {/* Mobile menu */}
        {mobileOpen && (
          <nav className="md:hidden border-t border-polkadot-border py-4 space-y-3" aria-label="Mobile navigation">
            <Link
              href="/vault"
              className="block px-2 py-2 text-sm text-gray-400 hover:text-white transition-colors"
              onClick={() => setMobileOpen(false)}
            >
              Vault
            </Link>
            <Link
              href="/dashboard"
              className="block px-2 py-2 text-sm text-gray-400 hover:text-white transition-colors"
              onClick={() => setMobileOpen(false)}
            >
              Dashboard
            </Link>
            <div className="pt-2">
              <WalletConnect
                wallet={wallet}
                isConnecting={isConnecting}
                onConnect={onConnect}
                onSwitchChain={onSwitchChain}
              />
            </div>
          </nav>
        )}
      </div>
    </header>
  );
}
