import { POLKADOT_HUB_TESTNET } from "@/utils/constants";

export function Footer() {
  return (
    <footer className="border-t border-polkadot-border mt-auto py-6">
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
        <div className="flex flex-col sm:flex-row items-center justify-between gap-4 text-sm text-gray-500">
          <p>PolkaYieldX -- Polkadot Solidity Hackathon 2026</p>
          <div className="flex items-center gap-4">
            <a
              href={POLKADOT_HUB_TESTNET.blockExplorer}
              target="_blank"
              rel="noopener noreferrer"
              className="hover:text-gray-300 transition-colors"
            >
              Block Explorer
            </a>
            <a
              href={POLKADOT_HUB_TESTNET.faucet}
              target="_blank"
              rel="noopener noreferrer"
              className="hover:text-gray-300 transition-colors"
            >
              Faucet
            </a>
            <a
              href="https://docs.polkadot.com/reference/polkadot-hub/smart-contracts/"
              target="_blank"
              rel="noopener noreferrer"
              className="hover:text-gray-300 transition-colors"
            >
              Docs
            </a>
          </div>
        </div>
      </div>
    </footer>
  );
}
