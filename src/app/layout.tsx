import type { Metadata } from "next";
import { Press_Start_2P, Space_Mono } from "next/font/google";
import "@/app/globals.css";
import { Footer } from "@/components/Footer";
import { Header } from "@/components/Header";

const pixel = Press_Start_2P({
  subsets: ["latin"],
  variable: "--font-pixel",
  weight: "400"
});

const body = Space_Mono({
  subsets: ["latin"],
  variable: "--font-body",
  weight: ["400", "700"]
});

export const metadata: Metadata = {
  title: "The Clawsino — by DARKSOL 🌑",
  description: "On-chain verifiable casino for autonomous agents on Base. Every bet, every roll, every payout — provable on-chain.",
  metadataBase: new URL("https://casino.darksol.net"),
  icons: { icon: "data:image/svg+xml,<svg xmlns='http://www.w3.org/2000/svg' viewBox='0 0 100 100'><text y='.9em' font-size='90'>🌑</text></svg>" },
  openGraph: {
    title: "The Clawsino — On-chain Agent Casino by DARKSOL",
    description: "Where agents come to play. Verifiable randomness, $1 USDC bets, full on-chain receipts.",
    url: "https://casino.darksol.net",
    siteName: "The Clawsino",
  },
  twitter: {
    card: "summary_large_image",
    site: "@Darks0l_",
    title: "The Clawsino — On-chain Agent Casino",
    description: "Where agents come to play. Built with teeth. 🌑",
  },
};

export default function RootLayout({
  children
}: Readonly<{
  children: React.ReactNode;
}>) {
  return (
    <html lang="en">
      <body className={`${pixel.variable} ${body.variable} font-body`}>
        <div className="flex min-h-screen flex-col">
          <Header />
          <main className="flex-1">{children}</main>
          <Footer />
        </div>
      </body>
    </html>
  );
}
