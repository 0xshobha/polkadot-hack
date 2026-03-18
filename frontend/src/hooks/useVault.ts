"use client";

import { useState, useEffect, useCallback } from "react";
import { toast } from "sonner";
import { publicClient, getWalletClient } from "@/utils/viem";
import { CONTRACT_ADDRESSES } from "@/utils/constants";
import { VAULT_ABI, WPAS_ABI, PUSD_ABI } from "@/utils/contracts";
import type { VaultStats, UserPosition } from "@/types";

const ZERO = BigInt(0);
const MAX_UINT256 = BigInt("0xffffffffffffffffffffffffffffffffffffffffffffffffffffffffffffffff");

export function useVault(userAddress: string | null) {
  const [stats, setStats] = useState<VaultStats>({
    totalAssets: ZERO,
    totalSupply: ZERO,
    totalStaked: ZERO,
    totalPUSDMinted: ZERO,
    collateralRatioBps: BigInt(15000),
    projectedTotalValue: ZERO,
  });

  const [position, setPosition] = useState<UserPosition>({
    shares: ZERO,
    pusdBalance: ZERO,
    wpasBalance: ZERO,
    nativeBalance: ZERO,
    shareValue: ZERO,
  });

  const [isLoading, setIsLoading] = useState(false);
  const [txPending, setTxPending] = useState(false);

  const vaultAddr = CONTRACT_ADDRESSES.PolkaYieldXVault;
  const wpasAddr = CONTRACT_ADDRESSES.WPAS;
  const pusdAddr = CONTRACT_ADDRESSES.PUSDStablecoin;

  const hasContracts = vaultAddr && wpasAddr && pusdAddr;

  const fetchStats = useCallback(async () => {
    if (!hasContracts) return;
    try {
      const [totalAssets, totalSupply, totalStaked, totalPUSDMinted, collateralRatioBps, projectedTotalValue] =
        await Promise.all([
          publicClient.readContract({ address: vaultAddr, abi: VAULT_ABI, functionName: "totalAssets" }),
          publicClient.readContract({ address: vaultAddr, abi: VAULT_ABI, functionName: "totalSupply" }),
          publicClient.readContract({ address: vaultAddr, abi: VAULT_ABI, functionName: "totalStaked" }),
          publicClient.readContract({ address: vaultAddr, abi: VAULT_ABI, functionName: "totalPUSDMinted" }),
          publicClient.readContract({ address: vaultAddr, abi: VAULT_ABI, functionName: "collateralRatioBps" }),
          publicClient.readContract({ address: vaultAddr, abi: VAULT_ABI, functionName: "projectedTotalValue" }),
        ]);
      setStats({
        totalAssets: totalAssets as bigint,
        totalSupply: totalSupply as bigint,
        totalStaked: totalStaked as bigint,
        totalPUSDMinted: totalPUSDMinted as bigint,
        collateralRatioBps: collateralRatioBps as bigint,
        projectedTotalValue: projectedTotalValue as bigint,
      });
    } catch {
      // Contracts not deployed yet or read error
    }
  }, [hasContracts, vaultAddr]);

  const fetchPosition = useCallback(async () => {
    if (!hasContracts || !userAddress) return;
    const addr = userAddress as `0x${string}`;
    try {
      const [shares, pusdBalance, wpasBalance, nativeBalance] = await Promise.all([
        publicClient.readContract({ address: vaultAddr, abi: VAULT_ABI, functionName: "balanceOf", args: [addr] }),
        publicClient.readContract({ address: pusdAddr, abi: PUSD_ABI, functionName: "balanceOf", args: [addr] }),
        publicClient.readContract({ address: wpasAddr, abi: WPAS_ABI, functionName: "balanceOf", args: [addr] }),
        publicClient.getBalance({ address: addr }),
      ]);

      let shareValue = ZERO;
      if ((shares as bigint) > ZERO) {
        shareValue = (await publicClient.readContract({
          address: vaultAddr,
          abi: VAULT_ABI,
          functionName: "convertToAssets",
          args: [shares as bigint],
        })) as bigint;
      }

      setPosition({
        shares: shares as bigint,
        pusdBalance: pusdBalance as bigint,
        wpasBalance: wpasBalance as bigint,
        nativeBalance: nativeBalance as bigint,
        shareValue,
      });
    } catch {
      // Read error
    }
  }, [hasContracts, userAddress, vaultAddr, wpasAddr, pusdAddr]);

  const refresh = useCallback(async () => {
    setIsLoading(true);
    await Promise.all([fetchStats(), fetchPosition()]);
    setIsLoading(false);
  }, [fetchStats, fetchPosition]);

  useEffect(() => {
    refresh();
    const interval = setInterval(refresh, 15000);
    return () => clearInterval(interval);
  }, [refresh]);

  const wrapAndDeposit = useCallback(
    async (amountWei: bigint) => {
      if (!hasContracts || !userAddress) return;
      const walletClient = getWalletClient();
      if (!walletClient) return;

      setTxPending(true);
      const toastId = toast.loading("Wrapping PAS...");
      try {
        const addr = userAddress as `0x${string}`;

        const wrapHash = await walletClient.writeContract({
          address: wpasAddr,
          abi: WPAS_ABI,
          functionName: "deposit",
          value: amountWei,
          account: addr,
        });
        await publicClient.waitForTransactionReceipt({ hash: wrapHash });
        toast.loading("Approving WPAS...", { id: toastId });

        const approveHash = await walletClient.writeContract({
          address: wpasAddr,
          abi: WPAS_ABI,
          functionName: "approve",
          args: [vaultAddr, amountWei],
          account: addr,
        });
        await publicClient.waitForTransactionReceipt({ hash: approveHash });
        toast.loading("Approving pUSD burn...", { id: toastId });

        const pusdApproveHash = await walletClient.writeContract({
          address: pusdAddr,
          abi: PUSD_ABI,
          functionName: "approve",
          args: [vaultAddr, MAX_UINT256],
          account: addr,
        });
        await publicClient.waitForTransactionReceipt({ hash: pusdApproveHash });
        toast.loading("Depositing into vault...", { id: toastId });

        const depositHash = await walletClient.writeContract({
          address: vaultAddr,
          abi: VAULT_ABI,
          functionName: "deposit",
          args: [amountWei, addr],
          account: addr,
        });
        await publicClient.waitForTransactionReceipt({ hash: depositHash });

        toast.success("Deposit confirmed!", { id: toastId });
        await refresh();
        return depositHash;
      } catch (err) {
        const msg = err instanceof Error ? err.message : "Transaction failed";
        toast.error(msg.length > 100 ? "Transaction failed or rejected" : msg, { id: toastId });
      } finally {
        setTxPending(false);
      }
    },
    [hasContracts, userAddress, wpasAddr, vaultAddr, pusdAddr, refresh]
  );

  const redeemShares = useCallback(
    async (sharesToRedeem: bigint) => {
      if (!hasContracts || !userAddress) return;
      const walletClient = getWalletClient();
      if (!walletClient) return;
      if (sharesToRedeem <= ZERO) return;

      setTxPending(true);
      const toastId = toast.loading("Approving pUSD burn...");
      try {
        const addr = userAddress as `0x${string}`;

        const pusdBalance = position.pusdBalance;
        if (pusdBalance > ZERO) {
          const approveHash = await walletClient.writeContract({
            address: pusdAddr,
            abi: PUSD_ABI,
            functionName: "approve",
            args: [vaultAddr, MAX_UINT256],
            account: addr,
          });
          await publicClient.waitForTransactionReceipt({ hash: approveHash });
        }
        toast.loading("Redeeming shares...", { id: toastId });

        const redeemHash = await walletClient.writeContract({
          address: vaultAddr,
          abi: VAULT_ABI,
          functionName: "redeem",
          args: [sharesToRedeem, addr, addr],
          account: addr,
        });
        await publicClient.waitForTransactionReceipt({ hash: redeemHash });

        toast.success("Withdrawal confirmed!", { id: toastId });
        await refresh();
        return redeemHash;
      } catch (err) {
        const msg = err instanceof Error ? err.message : "Transaction failed";
        toast.error(msg.length > 100 ? "Transaction failed or rejected" : msg, { id: toastId });
      } finally {
        setTxPending(false);
      }
    },
    [hasContracts, userAddress, vaultAddr, pusdAddr, position.pusdBalance, refresh]
  );

  const redeemAll = useCallback(async () => {
    return redeemShares(position.shares);
  }, [redeemShares, position.shares]);

  return { stats, position, isLoading, txPending, refresh, wrapAndDeposit, redeemAll, redeemShares };
}
