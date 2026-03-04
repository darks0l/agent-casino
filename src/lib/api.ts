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
    default:
      return 0;
  }
}

export function encodeBetParams(gameType: GameType, betParams: Record<string, unknown>): string {
  const serialized = JSON.stringify({ gameType, betParams });
  return ethers.hexlify(ethers.toUtf8Bytes(serialized));
}

export function genBetId(): string {
  return `bet_${Date.now()}_${Math.random().toString(16).slice(2, 10)}`;
}
