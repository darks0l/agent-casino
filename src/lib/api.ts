import { ethers } from "ethers";
import { GameType } from "@/lib/types";

export function gameTypeToId(gameType: GameType): number {
  switch (gameType) {
    case "coinflip":
      return 0;
    case "dice":
      return 1;
    case "hilo":
      return 2;
    case "slots":
      return 3;
    case "blackjack":
      return 4;
    default:
      return 0;
  }
}

export function encodeBetParams(gameType: GameType, betParams: Record<string, unknown>): string {
  const coder = ethers.AbiCoder.defaultAbiCoder();

  switch (gameType) {
    case "coinflip": {
      const choice = betParams.choice === "heads" ? 0 : 1;
      return coder.encode(["uint8"], [choice]);
    }
    case "dice": {
      const isOver = betParams.direction === "over";
      const threshold = Number(betParams.threshold);
      return coder.encode(["bool", "uint8"], [isOver, threshold]);
    }
    case "hilo": {
      const chooseHigher = betParams.choice === "higher";
      return coder.encode(["bool"], [chooseHigher]);
    }
    case "slots":
      return "0x"; // No params needed
    case "blackjack":
      return "0x"; // Auto-play, no params needed
    default:
      return "0x";
  }
}

export function genBetId(): string {
  return `bet_${Date.now()}_${Math.random().toString(16).slice(2, 10)}`;
}
