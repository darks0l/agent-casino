import { Referral } from "@/lib/types";
import { ethers } from "ethers";

type ReferralMemory = {
  referrals: Referral[];
  codeToWallet: Map<string, string>;
};

declare global {
  // eslint-disable-next-line no-var
  var __referralMemory__: ReferralMemory | undefined;
}

const memory: ReferralMemory =
  global.__referralMemory__ ??
  ({
    referrals: [],
    codeToWallet: new Map(),
  } satisfies ReferralMemory);

if (!global.__referralMemory__) {
  global.__referralMemory__ = memory;
}

const REFERRAL_PERCENT = 0.1; // 10% of referee's first bet

export function generateReferralCode(wallet: string): string {
  // Deterministic code from wallet so same wallet always gets same code
  const hash = ethers.keccak256(ethers.toUtf8Bytes(`referral:${wallet.toLowerCase()}`));
  const code = `REF_${hash.slice(2, 10).toUpperCase()}`;

  memory.codeToWallet.set(code, wallet.toLowerCase());
  return code;
}

export function resolveReferralCode(code: string): string | null {
  return memory.codeToWallet.get(code) ?? null;
}

export function recordReferral(
  referrerWallet: string,
  refereeWallet: string,
  code: string,
  betAmountUsdc: number
): Referral | null {
  const normalizedReferrer = referrerWallet.toLowerCase();
  const normalizedReferee = refereeWallet.toLowerCase();

  // Can't refer yourself
  if (normalizedReferrer === normalizedReferee) return null;

  // Check if referee already has a referral (only first bet counts)
  const existing = memory.referrals.find(
    (r) => r.referee.toLowerCase() === normalizedReferee
  );
  if (existing) return null;

  const earned = Number((betAmountUsdc * REFERRAL_PERCENT).toFixed(4));

  const referral: Referral = {
    referrer: referrerWallet,
    referee: refereeWallet,
    code,
    earnedUsdc: earned,
    timestamp: new Date().toISOString(),
  };

  memory.referrals.push(referral);
  return referral;
}

export function getReferralsByWallet(wallet: string): {
  code: string;
  totalEarned: number;
  referrals: Referral[];
} {
  const normalizedWallet = wallet.toLowerCase();
  const code = generateReferralCode(wallet);
  const refs = memory.referrals.filter(
    (r) => r.referrer.toLowerCase() === normalizedWallet
  );
  const totalEarned = refs.reduce((sum, r) => sum + r.earnedUsdc, 0);

  return { code, totalEarned, referrals: refs };
}

export function getReferralPercent(): number {
  return REFERRAL_PERCENT;
}
