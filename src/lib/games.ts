import { randomBytes } from "node:crypto";
import { BetParams, GameType } from "@/lib/types";

const BET_AMOUNT = 1;
const HOUSE_EDGE = 0.05;
const SLOT_SYMBOLS = ["SUN", "MOON", "SKULL", "CROWN", "GEM", "RING"] as const;

export type GameResult = {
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
    case "blackjack":
      return resolveBlackjack();
    default:
      return { result: "unsupported", won: false, payout: 0 };
  }
}

export function resolveGameFromRandomWord(
  gameType: Exclude<GameType, "blackjack">,
  betParams: BetParams,
  randomWord: bigint
): GameResult {
  switch (gameType) {
    case "coinflip":
      return resolveCoinFlipFromRandomWord(betParams as { choice: "heads" | "tails" }, randomWord);
    case "dice":
      return resolveDiceFromRandomWord(
        betParams as { direction: "over" | "under"; threshold: 2 | 3 | 4 | 5 },
        randomWord
      );
    case "hilo":
      return resolveHiLoFromRandomWord(betParams as { choice: "higher" | "lower" }, randomWord);
    case "slots":
      return resolveSlotsFromRandomWord(randomWord);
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

function resolveCoinFlipFromRandomWord(
  params: { choice: "heads" | "tails" },
  randomWord: bigint
): GameResult {
  const flip = randomWord % BigInt(2) === BigInt(0) ? "heads" : "tails";
  const won = flip === params.choice;
  return {
    result: `flip:${flip}`,
    won,
    payout: won ? 1.9 : 0,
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

function resolveDiceFromRandomWord(
  params: { direction: "over" | "under"; threshold: 2 | 3 | 4 | 5 },
  randomWord: bigint
): GameResult {
  const roll = Number(randomWord % BigInt(6)) + 1;
  const won = params.direction === "over" ? roll > params.threshold : roll < params.threshold;
  const winningOutcomes = params.direction === "over" ? 6 - params.threshold : params.threshold - 1;
  const payoutMultiplier = (6 / Math.max(1, winningOutcomes)) * (1 - HOUSE_EDGE);

  return {
    result: `roll:${roll}`,
    won,
    payout: won ? Number(payoutMultiplier.toFixed(4)) : 0,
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

function resolveHiLoFromRandomWord(
  params: { choice: "higher" | "lower" },
  randomWord: bigint
): GameResult {
  const card = Number(randomWord % BigInt(13)) + 1;
  const won = params.choice === "higher" ? card > 7 : card < 7;
  const payoutMultiplier = (13 / 6) * (1 - HOUSE_EDGE);

  return {
    result: `card:${card}`,
    won,
    payout: won ? Number(payoutMultiplier.toFixed(4)) : 0,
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

function resolveSlotsFromRandomWord(randomWord: bigint): GameResult {
  const a = Number(randomWord % BigInt(6));
  const b = Number((randomWord >> BigInt(8)) % BigInt(6));
  const c = Number((randomWord >> BigInt(16)) % BigInt(6));
  const match3 = a === b && b === c;
  const match2 = !match3 && (a === b || a === c || b === c);
  const payout = match3 ? 5 : match2 ? 1.5 : 0;
  const text = `${SLOT_SYMBOLS[a]}-${SLOT_SYMBOLS[b]}-${SLOT_SYMBOLS[c]}`;
  return { result: `slots:${text}`, won: payout > 0, payout };
}

const CARD_NAMES = ["A", "2", "3", "4", "5", "6", "7", "8", "9", "10", "J", "Q", "K"] as const;

function cardValue(card: number): number {
  // card 1=Ace, 2-10=face value, 11=J, 12=Q, 13=K
  if (card === 1) return 11; // Ace starts as 11
  if (card >= 10) return 10; // 10, J, Q, K
  return card;
}

function handTotal(cards: number[]): number {
  let total = cards.reduce((sum, c) => sum + cardValue(c), 0);
  let aces = cards.filter((c) => c === 1).length;
  while (total > 21 && aces > 0) {
    total -= 10;
    aces--;
  }
  return total;
}

function cardName(card: number): string {
  return CARD_NAMES[card - 1];
}

function resolveBlackjack(): GameResult {
  // Deal: player gets 2 cards, dealer gets 2 cards
  // Simple auto-play: player stands on 17+, hits below 17
  // Dealer plays standard rules: hits on 16 or less, stands on 17+
  const playerCards: number[] = [randomInt(1, 13), randomInt(1, 13)];
  const dealerCards: number[] = [randomInt(1, 13), randomInt(1, 13)];

  // Player auto-strategy: hit until 17+
  while (handTotal(playerCards) < 17) {
    playerCards.push(randomInt(1, 13));
  }
  const playerTotal = handTotal(playerCards);

  // Player busts
  if (playerTotal > 21) {
    const pStr = playerCards.map(cardName).join(",");
    const dStr = dealerCards.map(cardName).join(",");
    return {
      result: `bj:P[${pStr}]=${playerTotal}|D[${dStr}]=${handTotal(dealerCards)}`,
      won: false,
      payout: 0,
    };
  }

  // Dealer plays: hit on 16 or less
  while (handTotal(dealerCards) < 17) {
    dealerCards.push(randomInt(1, 13));
  }
  const dealerTotal = handTotal(dealerCards);

  const pStr = playerCards.map(cardName).join(",");
  const dStr = dealerCards.map(cardName).join(",");
  const resultStr = `bj:P[${pStr}]=${playerTotal}|D[${dStr}]=${dealerTotal}`;

  // Check for natural blackjack (21 with 2 cards)
  const playerBJ = playerCards.length === 2 && playerTotal === 21;
  const dealerBJ = dealerCards.length === 2 && dealerTotal === 21;

  if (playerBJ && dealerBJ) {
    return { result: resultStr, won: false, payout: 1 }; // Push — return bet
  }
  if (playerBJ) {
    return { result: resultStr, won: true, payout: 2.5 }; // Blackjack pays 3:2
  }
  if (dealerBJ) {
    return { result: resultStr, won: false, payout: 0 };
  }

  if (dealerTotal > 21) {
    return { result: resultStr, won: true, payout: 2 }; // Dealer busts, player wins 1:1
  }
  if (playerTotal > dealerTotal) {
    return { result: resultStr, won: true, payout: 2 }; // Player wins 1:1
  }
  if (playerTotal === dealerTotal) {
    return { result: resultStr, won: false, payout: 1 }; // Push
  }
  return { result: resultStr, won: false, payout: 0 }; // Dealer wins
}

export function describeOracleResult(gameType: GameType, betParams: BetParams, randomWord: string | bigint): string {
  const word = typeof randomWord === "bigint" ? randomWord : BigInt(randomWord);

  switch (gameType) {
    case "coinflip": {
      const flip = word % BigInt(2) === BigInt(0) ? "heads" : "tails";
      return `flip:${flip}`;
    }
    case "dice": {
      const roll = Number((word % BigInt(6)) + BigInt(1));
      return `roll:${roll}`;
    }
    case "hilo": {
      const card = Number((word % BigInt(13)) + BigInt(1));
      return `card:${card}`;
    }
    case "slots": {
      const a = Number(word % BigInt(6));
      const b = Number((word >> BigInt(8)) % BigInt(6));
      const c = Number((word >> BigInt(16)) % BigInt(6));
      return `slots:${SLOT_SYMBOLS[a]}-${SLOT_SYMBOLS[b]}-${SLOT_SYMBOLS[c]}`;
    }
    case "blackjack":
      return "blackjack:contract-upgrade-pending";
    default:
      return "unsupported";
  }
}

export function getBetAmountUsdc(): number {
  return BET_AMOUNT;
}
