import { ethers } from "ethers";
import { getProvider } from "@/lib/chain";

const USDC_ADDRESS = "0x833589fCD6eDb6E08f4c7C32D4f71b54bdA02913";
const HOUSE_CONTRACT = process.env.HOUSE_CONTRACT_ADDRESS || "0x7B0a6330121B26100D47BCcd5640cc6617F8adA7";
const REQUIRED_AMOUNT = BigInt(1_000_000); // 1 USDC (6 decimals)

// ERC-20 Transfer event topic
const TRANSFER_TOPIC = ethers.id("Transfer(address,address,uint256)");

// Track used payment tx hashes to prevent replay
const usedPayments = new Set<string>();

/**
 * Verify an x402 payment by checking the on-chain USDC transfer.
 * 
 * Requirements:
 * 1. Transaction exists and succeeded
 * 2. Contains a USDC Transfer event
 * 3. Transfer is TO the house contract
 * 4. Amount >= 1 USDC
 * 5. Payment tx hasn't been used for a previous bet (no replay)
 * 6. Transaction is recent (within last 10 minutes)
 */
export async function verifyX402Payment(
  paymentTxHash: string,
  agentWallet: string
): Promise<{ valid: boolean; error?: string }> {
  // Basic validation
  if (!paymentTxHash || !paymentTxHash.startsWith("0x") || paymentTxHash.length !== 66) {
    return { valid: false, error: "Invalid payment tx hash format" };
  }

  // Check replay
  const txKey = paymentTxHash.toLowerCase();
  if (usedPayments.has(txKey)) {
    return { valid: false, error: "Payment tx already used for a previous bet" };
  }

  try {
    const provider = getProvider();
    const receipt = await provider.getTransactionReceipt(paymentTxHash);

    if (!receipt) {
      return { valid: false, error: "Payment transaction not found. It may not be confirmed yet." };
    }

    if (receipt.status !== 1) {
      return { valid: false, error: "Payment transaction failed on-chain" };
    }

    // Check age — must be within last 10 minutes
    const block = await provider.getBlock(receipt.blockNumber);
    if (block) {
      const ageSec = Math.floor(Date.now() / 1000) - block.timestamp;
      if (ageSec > 600) {
        return { valid: false, error: "Payment transaction is too old (>10 minutes)" };
      }
    }

    // Find USDC Transfer event to house contract
    let paymentVerified = false;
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

        if (
          to.toLowerCase() === HOUSE_CONTRACT.toLowerCase() &&
          amount >= REQUIRED_AMOUNT
        ) {
          paymentVerified = true;
          break;
        }
      }
    }

    if (!paymentVerified) {
      return {
        valid: false,
        error: `No USDC transfer of >= 1 USDC to house contract (${HOUSE_CONTRACT}) found in transaction`,
      };
    }

    // Verify sender matches agent wallet (optional but recommended)
    if (
      agentWallet &&
      fromAddress &&
      fromAddress.toLowerCase() !== agentWallet.toLowerCase()
    ) {
      return {
        valid: false,
        error: `Payment sender (${fromAddress}) does not match agent wallet (${agentWallet})`,
      };
    }

    // Mark as used
    usedPayments.add(txKey);

    return { valid: true };
  } catch (err) {
    console.error("x402 verification error:", err);
    return {
      valid: false,
      error: "Failed to verify payment on-chain: " + (err instanceof Error ? err.message : "unknown"),
    };
  }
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
