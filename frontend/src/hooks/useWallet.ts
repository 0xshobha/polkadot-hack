"use client";

import { useState, useEffect, useCallback } from "react";
import { POLKADOT_HUB_TESTNET } from "@/utils/constants";
import { switchToPolkadotHub } from "@/utils/viem";
import type { WalletState } from "@/types";

declare global {
  interface Window {
    ethereum?: {
      request: (args: { method: string; params?: unknown[] }) => Promise<unknown>;
      on: (event: string, handler: (...args: unknown[]) => void) => void;
      removeListener: (event: string, handler: (...args: unknown[]) => void) => void;
    };
  }
}

export function useWallet() {
  const [wallet, setWallet] = useState<WalletState>({
    address: null,
    chainId: null,
    isConnected: false,
    isCorrectChain: false,
  });
  const [isConnecting, setIsConnecting] = useState(false);

  const updateChain = useCallback((chainIdHex: unknown) => {
    const chainId = parseInt(chainIdHex as string, 16);
    setWallet((prev) => ({
      ...prev,
      chainId,
      isCorrectChain: chainId === POLKADOT_HUB_TESTNET.id,
    }));
  }, []);

  const updateAccounts = useCallback((accounts: unknown) => {
    const accs = accounts as string[];
    if (accs.length === 0) {
      setWallet({ address: null, chainId: null, isConnected: false, isCorrectChain: false });
    } else {
      setWallet((prev) => ({ ...prev, address: accs[0], isConnected: true }));
    }
  }, []);

  useEffect(() => {
    if (!window.ethereum) return;

    window.ethereum
      .request({ method: "eth_accounts" })
      .then((accounts) => {
        const accs = accounts as string[];
        if (accs.length > 0) {
          setWallet((prev) => ({ ...prev, address: accs[0], isConnected: true }));
        }
      })
      .catch(() => {});

    window.ethereum
      .request({ method: "eth_chainId" })
      .then((chainIdHex) => updateChain(chainIdHex))
      .catch(() => {});

    window.ethereum.on("accountsChanged", updateAccounts);
    window.ethereum.on("chainChanged", updateChain);

    return () => {
      window.ethereum?.removeListener("accountsChanged", updateAccounts);
      window.ethereum?.removeListener("chainChanged", updateChain);
    };
  }, [updateAccounts, updateChain]);

  const connect = useCallback(async () => {
    if (!window.ethereum) {
      window.open("https://metamask.io/download/", "_blank");
      return;
    }
    setIsConnecting(true);
    try {
      const accounts = (await window.ethereum.request({
        method: "eth_requestAccounts",
      })) as string[];
      const chainIdHex = (await window.ethereum.request({
        method: "eth_chainId",
      })) as string;
      const chainId = parseInt(chainIdHex, 16);
      const isCorrectChain = chainId === POLKADOT_HUB_TESTNET.id;

      setWallet({
        address: accounts[0],
        chainId,
        isConnected: true,
        isCorrectChain,
      });

      if (!isCorrectChain) {
        await switchToPolkadotHub();
      }
    } catch (err) {
      console.error("Connection failed:", err);
      // If it's a conflict or rejection, let's at least log it
      if ((err as any)?.code === 4001) {
        console.warn("User rejected the request.");
      } else {
        alert("Wallet connection failed. Please check if your wallet extension (MetaMask/Rabby) is unlocked and not in conflict with other extensions.");
      }
    } finally {
      setIsConnecting(false);
    }
  }, []);

  const switchChain = useCallback(async () => {
    await switchToPolkadotHub();
  }, []);

  return { wallet, isConnecting, connect, switchChain };
}
