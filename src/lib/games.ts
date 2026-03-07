import { randomBytes } from "node:crypto";
import { BetParams, GameType } from "@/lib/types";

const BET_AMOUNT = 1;
const HOUSE_EDGE = 0.05;
const SLOT_SYMBOLS = ["SUN", "MOON", "SKULL", "CROWN", "GEM", "RING"] as const;

type GameResult = {
  result: string;
  won: boolean;
  payout: number;
};

/**
 * Cryptographically secure uniform random integer in [min, max].
 * Uses rejection sampling to eliminate modulo bias that occurs when
 * the random source range isn't evenly divisible by the target range.
 * A single byte (0-255) mod 6 gives ~1.6% bias — unacceptable for a casino.
 */
function randomInt(min: number, max: number): number {
  const range = max - min + 1;
  if (range <= 0 || range > 0x100000000) {
    throw new Error(`randomInt: invalid range [${min}, ${max}]`);
  }
  // Largest multiple of `range` that fits in 32 bits
  const limit = 0x100000000 - (0x100000000 % range);
  let value: number;
  do {
    value = randomBytes(4).readUInt32BE(0);
  } while (value >= limit);
  return min + (value % range);
}

export function resolveGame(gameType: GameType, betParams: BetParams): GameResult {
  switch (gameType) {
    case "coinflip":
      return resolveCoinFlip(betParams as { choice: "heads" | "tails" });
    case "dice":
      return resolveDice(
        betParams as { direction: "over" | "under"; threshold: 2 | 3 | 4 | 5 }
      );
    case "hilo":
      return resolveHiLo(betParams as { choice: "higher" | "lower" });
    case "slots":
      return resolveSlots();
    default:
      return { result: "unsupported", won: false, payout: 0 };
  }
}

function resolveCoinFlip(params: { choice: "heads" | "tails" }): GameResult {
  const flip = randomInt(0, 1) === 0 ? "heads" : "tails";
  const won = flip === params.choice;
  return {
    result: `flip:${flip}`,
    won,
    payout: won ? 1.9 : 0
  };
}

function resolveDice(params: {
  direction: "over" | "under";
  threshold: 2 | 3 | 4 | 5;
}): GameResult {
  const roll = randomInt(1, 6);
  let win = false;
  if (params.direction === "over") {
    win = roll > params.threshold;
  } else {
    win = roll < params.threshold;
  }

  const winningOutcomes =
    params.direction === "over" ? 6 - params.threshold : params.threshold - 1;
  const fairMultiplier = 6 / Math.max(1, winningOutcomes);
  const payoutMultiplier = fairMultiplier * (1 - HOUSE_EDGE);

  return {
    result: `roll:${roll}`,
    won: win,
    payout: win ? Number(payoutMultiplier.toFixed(4)) : 0
  };
}

function resolveHiLo(params: { choice: "higher" | "lower" }): GameResult {
  const card = randomInt(1, 13);
  let win = false;

  if (params.choice === "higher") {
    win = card > 7;
  } else {
    win = card < 7;
  }

  const fairMultiplier = 13 / 6;
  const payoutMultiplier = fairMultiplier * (1 - HOUSE_EDGE);

  return {
    result: `card:${card}`,
    won: win,
    payout: win ? Number(payoutMultiplier.toFixed(4)) : 0
  };
}

function resolveSlots(): GameResult {
  const symbols = [randomInt(0, 5), randomInt(0, 5), randomInt(0, 5)] as [
    number,
    number,
    number
  ];
  const [a, b, c] = symbols;

  const uniqueCount = new Set(symbols).size;
  const match3 = uniqueCount === 1;
  const match2 = uniqueCount === 2;

  const payout = match3 ? 5 : match2 ? 1.5 : 0;
  const text = `${SLOT_SYMBOLS[a]}-${SLOT_SYMBOLS[b]}-${SLOT_SYMBOLS[c]}`;
  return { result: `slots:${text}`, won: payout > 0, payout };
}

export function getBetAmountUsdc(): number {
  return BET_AMOUNT;
}
