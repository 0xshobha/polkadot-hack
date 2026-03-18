import { createPublicClient, createWalletClient, custom, http, defineChain } from "viem";
import { POLKADOT_HUB_TESTNET } from "./constants";

export const polkadotHubTestnet = defineChain({
  id: POLKADOT_HUB_TESTNET.id,
  name: POLKADOT_HUB_TESTNET.name,
  nativeCurrency: POLKADOT_HUB_TESTNET.nativeCurrency,
  rpcUrls: {
    default: { http: [POLKADOT_HUB_TESTNET.rpcUrl] },
  },
  blockExplorers: {
    default: {
      name: "Blockscout",
      url: POLKADOT_HUB_TESTNET.blockExplorer,
    },
  },
});

export const publicClient = createPublicClient({
  chain: polkadotHubTestnet,
  transport: http(),
});

export function getWalletClient() {
  if (typeof window === "undefined" || !window.ethereum) return null;
  return createWalletClient({
    chain: polkadotHubTestnet,
    transport: custom(window.ethereum),
  });
}

export async function switchToPolkadotHub(): Promise<boolean> {
  if (!window.ethereum) return false;
  const chainIdHex = `0x${POLKADOT_HUB_TESTNET.id.toString(16)}`;
  try {
    await window.ethereum.request({
      method: "wallet_switchEthereumChain",
      params: [{ chainId: chainIdHex }],
    });
    return true;
  } catch (switchError: unknown) {
    const err = switchError as { code?: number };
    if (err.code === 4902) {
      try {
        await window.ethereum.request({
          method: "wallet_addEthereumChain",
          params: [
            {
              chainId: chainIdHex,
              chainName: POLKADOT_HUB_TESTNET.name,
              nativeCurrency: POLKADOT_HUB_TESTNET.nativeCurrency,
              rpcUrls: [POLKADOT_HUB_TESTNET.rpcUrl],
              blockExplorerUrls: [POLKADOT_HUB_TESTNET.blockExplorer],
            },
          ],
        });
        return true;
      } catch (addError) {
        console.error("Failed to add Polkadot Hub network:", addError);
        return false;
      }
    }
    console.error("Failed to switch to Polkadot Hub:", switchError);
    return false;
  }
}
