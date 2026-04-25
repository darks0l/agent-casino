export type GameType = "coinflip" | "dice" | "hilo" | "slots" | "blackjack";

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

export type BlackjackParams = {
  action?: "hit" | "stand";
};

export type BetParams = CoinFlipParams | DiceParams | HiLoParams | SlotsParams | BlackjackParams;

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

export type WalletStats = {
  wallet: string;
  totalBets: number;
  wins: number;
  losses: number;
  pnl: number;
  winRate: string;
  currentStreak: number;
  streakType: "win" | "loss" | "none";
  bestStreak: number;
  worstStreak: number;
  byGame: Record<GameType, { bets: number; wins: number; losses: number; pnl: number }>;
};

export type Tournament = {
  id: string;
  name: string;
  gameType: GameType | "all";
  startTime: string;
  endTime: string;
  prizePoolUsdc: number;
  entryFeeUsdc: number;
  maxEntrants: number;
  entrants: string[];
  leaderboard: { wallet: string; pnl: number; bets: number }[];
  status: "upcoming" | "active" | "completed";
};

export type Referral = {
  referrer: string;
  referee: string;
  code: string;
  earnedUsdc: number;
  timestamp: string;
};
