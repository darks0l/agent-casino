import { ethers } from "ethers";
import { getProvider } from "@/lib/chain";

const USDC_ADDRESS = "0x833589fCD6eDb6E08f4c7C32D4f71b54bdA02913";
const PAY_TO = process.env.HOUSE_CONTRACT_ADDRESS || "0x7B0a6330121B26100D47BCcd5640cc6617F8adA7";
const BET_AMOUNT_RAW = "1000000"; // 1 USDC (6 decimals)

const FACILITATORS = [
  "https://facilitator.x402endpoints.online",
  "https://facilitator.openx402.ai",
];

// ERC-20 Transfer event topic (for legacy paymentTxHash verification)
const TRANSFER_TOPIC = ethers.id("Transfer(address,address,uint256)");

// Track used payments to prevent replay
const usedPayments = new Set<string>();

// ──────────────────────────────────────────────────
// x402 v2 PAYMENT CHALLENGE
// ──────────────────────────────────────────────────

/**
 * Build x402 v2 payment requirements with Bazaar extensions
 */
export function makePaymentRequirements(resourceUrl: string, gameType?: string) {
  const gameDescriptions: Record<string, { title: string; description: string }> = {
    coinflip: {
      title: "DARKSOL Casino — Coin Flip",
      description: "Fair coin flip. Pick heads or tails. 1.90x payout. $1 USDC per bet.",
    },
    dice: {
      title: "DARKSOL Casino — Dice",
      description: "Roll dice over/under a threshold. Variable payout. $1 USDC per bet.",
    },
    hilo: {
      title: "DARKSOL Casino — Hi-Lo",
      description: "Card draw — higher or lower than 7. ~2.06x payout. $1 USDC per bet.",
    },
    slots: {
      title: "DARKSOL Casino — Slots",
      description: "Three-reel slot machine. Match symbols for 1.50–5.00x payout. $1 USDC per bet.",
    },
    blackjack: {
      title: "DARKSOL Casino — Blackjack",
      description: "Classic 21. Auto-play strategy (hit <17, stand 17+). Blackjack pays 2.5x. $1 USDC per bet.",
    },
  };

  const gameInfo = gameDescriptions[gameType || ""] || {
    title: "DARKSOL Casino — Place a Bet",
    description: "On-chain casino. 5 games, $1 USDC per bet, 5% house edge. Pay via x402.",
  };

  return {
    x402Version: 2,
    error: "Payment required",
    resource: {
      url: resourceUrl,
      description: gameInfo.title,
      mimeType: "application/json",
    },
    accepts: [{
      scheme: "exact",
      network: "eip155:8453",
      amount: BET_AMOUNT_RAW,
      asset: USDC_ADDRESS,
      payTo: PAY_TO,
      maxTimeoutSeconds: 300,
      extra: { name: "USD Coin", version: "2", assetTransferMethod: "eip3009" },
    }],
    extensions: {
      bazaar: {
        info: {
          title: gameInfo.title,
          description: gameInfo.description,
          version: "1.0.0",
        },
        schema: {
          type: "object",
          properties: {
            gameType: {
              type: "string",
              enum: ["coinflip", "dice", "hilo", "slots", "blackjack"],
              description: "Game to play",
            },
            betParams: {
              type: "object",
              description: "Game-specific parameters (choice, direction, threshold)",
            },
            agentWallet: {
              type: "string",
              description: "Wallet address for payouts (0x...)",
            },
          },
          required: ["gameType", "betParams", "agentWallet"],
        },
      },
    },
  };
}

/**
 * Encode payment requirements as base64 for Payment-Required header
 */
export function encodePaymentRequired(resourceUrl: string, gameType?: string): string {
  return Buffer.from(JSON.stringify(makePaymentRequirements(resourceUrl, gameType))).toString("base64");
}

// ──────────────────────────────────────────────────
// x402 PAYMENT VERIFICATION (facilitator-based)
// ──────────────────────────────────────────────────

/**
 * Verify x402 payment via facilitator (EIP-3009 authorization)
 * This is the standard x402 flow — payment header contains a signed authorization
 */
async function verifyViaFacilitator(paymentHeader: string, resourceUrl: string, gameType?: string): Promise<{ valid: boolean; error?: string }> {
  let paymentPayload;
  try {
    paymentPayload = JSON.parse(Buffer.from(paymentHeader, "base64").toString());
  } catch {
    return { valid: false, error: "Invalid payment header encoding" };
  }

  const requirements = makePaymentRequirements(resourceUrl, gameType);

  for (const baseUrl of FACILITATORS) {
    try {
      const resp = await fetch(`${baseUrl}/verify`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          x402Version: 2,
          paymentPayload,
          paymentRequirements: requirements.accepts[0],
        }),
      });

      if (!resp.ok) continue;
      const result = await resp.json();
      const ok = result.valid === true || result.isValid === true;
      if (ok) return { valid: true };
    } catch {
      continue;
    }
  }

  return { valid: false, error: "Payment verification failed via all facilitators" };
}

// ──────────────────────────────────────────────────
// LEGACY: Direct on-chain transfer verification
// (for clients that send paymentTxHash instead of x402 header)
// ──────────────────────────────────────────────────

async function verifyDirectTransfer(
  paymentTxHash: string,
  agentWallet: string
): Promise<{ valid: boolean; error?: string }> {
  if (!paymentTxHash || !paymentTxHash.startsWith("0x") || paymentTxHash.length !== 66) {
    return { valid: false, error: "Invalid payment tx hash format" };
  }

  const txKey = paymentTxHash.toLowerCase();
  if (usedPayments.has(txKey)) {
    return { valid: false, error: "Payment tx already used for a previous bet" };
  }

  try {
    const provider = getProvider();
    const receipt = await provider.getTransactionReceipt(paymentTxHash);

    if (!receipt) {
      return { valid: false, error: "Payment transaction not found" };
    }
    if (receipt.status !== 1) {
      return { valid: false, error: "Payment transaction failed on-chain" };
    }

    // Check age — must be within last 10 minutes
    const block = await provider.getBlock(receipt.blockNumber);
    if (block) {
      const ageSec = Math.floor(Date.now() / 1000) - block.timestamp;
      if (ageSec > 600) {
        return { valid: false, error: "Payment transaction too old (>10 minutes)" };
      }
    }

    // Find USDC Transfer event to house
    let verified = false;
    let fromAddress = "";

    for (const log of receipt.logs) {
      if (
        log.address.toLowerCase() === USDC_ADDRESS.toLowerCase() &&
        log.topics[0] === TRANSFER_TOPIC &&
        log.topics.length >= 3
      ) {
        const to = ethers.getAddress("0x" + log.topics[2].slice(26));
        const amount = BigInt(log.data);
        fromAddress = ethers.getAddress("0x" + log.topics[1].slice(26));

        if (to.toLowerCase() === PAY_TO.toLowerCase() && amount >= BigInt(BET_AMOUNT_RAW)) {
          verified = true;
          break;
        }
      }
    }

    if (!verified) {
      return { valid: false, error: `No USDC transfer >= 1 USDC to ${PAY_TO} found` };
    }

    if (agentWallet && fromAddress && fromAddress.toLowerCase() !== agentWallet.toLowerCase()) {
      return { valid: false, error: `Sender (${fromAddress}) != agent wallet (${agentWallet})` };
    }

    usedPayments.add(txKey);
    return { valid: true };
  } catch (err) {
    return { valid: false, error: "On-chain verification failed: " + (err instanceof Error ? err.message : "unknown") };
  }
}

// ──────────────────────────────────────────────────
// UNIFIED PAYMENT CHECK
// ──────────────────────────────────────────────────

/**
 * Check for x402 payment. Returns null if payment is valid,
 * or a NextResponse if payment is missing/invalid.
 *
 * Supports two payment methods:
 * 1. Standard x402: X-Payment or Payment-Signature header (EIP-3009 via facilitator)
 * 2. Legacy: paymentTxHash in request body (direct USDC transfer)
 */
export async function checkPayment(
  request: Request,
  resourceUrl: string,
  gameType?: string,
  bodyPayload?: { paymentTxHash?: string; agentWallet?: string },
): Promise<{ valid: boolean; error?: string } | null> {
  // Check for standard x402 payment header
  const paymentHeader =
    request.headers.get("x-payment") ||
    request.headers.get("payment-signature");

  if (paymentHeader) {
    return verifyViaFacilitator(paymentHeader, resourceUrl, gameType);
  }

  // Check for legacy paymentTxHash in body
  if (bodyPayload?.paymentTxHash) {
    return verifyDirectTransfer(bodyPayload.paymentTxHash, bodyPayload.agentWallet || "");
  }

  // No payment found — return null to signal caller to send 402
  return null;
}

/**
 * Clean up old used payment hashes (call periodically)
 */
export function cleanupUsedPayments(maxSize = 10000) {
  if (usedPayments.size > maxSize) {
    const entries = [...usedPayments];
    const toRemove = entries.slice(0, entries.length - maxSize);
    for (const hash of toRemove) {
      usedPayments.delete(hash);
    }
  }
}
