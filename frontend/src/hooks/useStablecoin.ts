"use client";

import { useState, useEffect, useCallback } from "react";
import { publicClient } from "@/utils/viem";
import { CONTRACT_ADDRESSES } from "@/utils/constants";
import { PUSD_ABI } from "@/utils/contracts";

export function useStablecoin() {
  const [totalSupply, setTotalSupply] = useState<bigint>(BigInt(0));

  const pusdAddr = CONTRACT_ADDRESSES.PUSDStablecoin;

  const fetchSupply = useCallback(async () => {
    if (!pusdAddr) return;
    try {
      const supply = await publicClient.readContract({
        address: pusdAddr,
        abi: PUSD_ABI,
        functionName: "totalSupply",
      });
      setTotalSupply(supply as bigint);
    } catch {
      // Contract not deployed yet
    }
  }, [pusdAddr]);

  useEffect(() => {
    fetchSupply();
    const interval = setInterval(fetchSupply, 15000);
    return () => clearInterval(interval);
  }, [fetchSupply]);

  return { totalSupply, refresh: fetchSupply };
}
