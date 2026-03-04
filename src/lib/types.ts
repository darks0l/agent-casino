export type GameType = "coinflip" | "dice" | "hilo" | "slots";

export type CoinFlipParams = {
  choice: "heads" | "tails";
};

export type DiceParams = {
  direction: "over" | "under";
  threshold: 2 | 3 | 4 | 5;
  roll?: number;
};

export type HiLoParams = {
  choice: "higher" | "lower";
  card?: number;
};

export type SlotsParams = {
  symbols?: [number, number, number];
};

export type BetParams = CoinFlipParams | DiceParams | HiLoParams | SlotsParams;

export type BetRecord = {
  id: string;
  agentWallet: string;
  gameType: GameType;
  betParams: BetParams;
  oracleTxHash: string;
  result: string;
  won: boolean;
  payoutAmount: string;
  payoutTxHash: string;
  timestamp: string;
};

export type HouseStats = {
  bankrollUsdc: string;
  totalBets: number;
  totalPayoutsUsdc: string;
  totalWageredUsdc: string;
  winRate: string;
  houseBalanceUsdc?: string;
  acceptingBets?: boolean;
};
