import type { Metadata } from "next";
import { Toaster } from "sonner";
import "./globals.css";

const siteUrl = process.env.NEXT_PUBLIC_SITE_URL || "https://polkayieldx.vercel.app";

export const metadata: Metadata = {
  title: "PolkaYieldX - Hybrid Yield-Bearing Stablecoin Vault",
  description:
    "The first yield-bearing stablecoin on Polkadot Hub backed by auto-staked native DOT, tokenized as ERC4626 shares, with XCM for cross-parachain yield optimization.",
  metadataBase: new URL(siteUrl),
  openGraph: {
    title: "PolkaYieldX - Yield-Bearing pUSD on Polkadot Hub",
    description:
      "Deposit DOT, earn 12% staking yield, mint pUSD stablecoin. Native Staking + XCM + ERC4626 on Polkadot Hub.",
    url: siteUrl,
    siteName: "PolkaYieldX",
    type: "website",
    locale: "en_US",
  },
  twitter: {
    card: "summary_large_image",
    title: "PolkaYieldX - Yield-Bearing pUSD on Polkadot Hub",
    description:
      "Deposit DOT, earn 12% staking yield, mint pUSD stablecoin. Native Staking + XCM + ERC4626.",
  },
  icons: {
    icon: "/favicon.svg",
  },
  robots: {
    index: true,
    follow: true,
  },
};

export default function RootLayout({ children }: { children: React.ReactNode }) {
  return (
    <html lang="en" suppressHydrationWarning>
      <body className="min-h-screen flex flex-col bg-polkadot-darker text-white antialiased" suppressHydrationWarning>
        {children}
        <Toaster
          theme="dark"
          position="bottom-right"
          toastOptions={{
            style: {
              background: "#1a1b2e",
              border: "1px solid rgba(230,0,122,0.3)",
              color: "#fff",
            },
          }}
        />
      </body>
    </html>
  );
}
