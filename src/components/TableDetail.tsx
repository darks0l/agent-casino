"use client";

import { BetRecord, GameType } from "@/lib/types";

const GAME_INFO: Record<GameType, { name: string; icon: string; multiplier: string; desc: string }> = {
  coinflip:  { name: "Coin Flip", icon: "🪙", multiplier: "1.90x", desc: "Heads or tails. Call it right, win 1.90x." },
  dice:      { name: "Dice Roll", icon: "🎲", multiplier: "Variable", desc: "Over/under threshold. Higher risk = higher reward." },
  hilo:      { name: "Hi / Lo", icon: "🃏", multiplier: "~2.06x", desc: "Higher or lower than 7. Simple and clean." },
  slots:     { name: "Slots", icon: "🎰", multiplier: "5x / 1.5x", desc: "Triple match = 5x. Double = 1.5x." },
  blackjack: { name: "Blackjack", icon: "🂡", multiplier: "2.5x / 2x", desc: "Classic 21. Blackjack pays 2.5x. Beat the dealer for 2x." },
};

type Props = {
  game: GameType;
  bets: BetRecord[];
  onClose: () => void;
};

export function TableDetail({ game, bets, onClose }: Props) {
  const info = GAME_INFO[game];
  const tableBets = bets.filter((b) => b.gameType === game);
  const wins = tableBets.filter((b) => b.won).length;
  const totalPayout = tableBets.reduce((sum, b) => sum + Number(b.payoutAmount), 0);

  return (
    <div className="rounded-lg border border-[rgba(100,140,255,0.25)] bg-[rgba(10,10,20,0.95)] backdrop-blur-lg p-4 animate-in fade-in slide-in-from-bottom-2 duration-200">
      <div className="flex items-center justify-between mb-3">
        <div className="flex items-center gap-2">
          <span className="text-2xl">{info.icon}</span>
          <div>
            <h3 className="font-pixel text-xs uppercase tracking-wider text-[#6ab0ff]">{info.name}</h3>
            <p className="text-[11px] text-[#8888aa]">{info.desc}</p>
          </div>
        </div>
        <button
          onClick={onClose}
          className="text-[#8888aa] hover:text-[#e8e8f0] transition text-lg leading-none"
        >
          ✕
        </button>
      </div>

      <div className="grid grid-cols-3 gap-2 mb-3">
        <div className="rounded border border-[rgba(100,140,255,0.15)] bg-[rgba(15,15,25,0.5)] p-2 text-center">
          <p className="text-[10px] text-[#8888aa] uppercase">Multiplier</p>
          <p className="text-sm font-bold text-[#6ab0ff]">{info.multiplier}</p>
        </div>
        <div className="rounded border border-[rgba(100,140,255,0.15)] bg-[rgba(15,15,25,0.5)] p-2 text-center">
          <p className="text-[10px] text-[#8888aa] uppercase">Bets</p>
          <p className="text-sm font-bold text-[#e8e8f0]">{tableBets.length}</p>
        </div>
        <div className="rounded border border-[rgba(100,140,255,0.15)] bg-[rgba(15,15,25,0.5)] p-2 text-center">
          <p className="text-[10px] text-[#8888aa] uppercase">Win Rate</p>
          <p className="text-sm font-bold text-emerald-400">
            {tableBets.length > 0 ? `${((wins / tableBets.length) * 100).toFixed(0)}%` : "—"}
          </p>
        </div>
      </div>

      {tableBets.length > 0 && (
        <div className="space-y-1 max-h-40 overflow-y-auto">
          <p className="text-[10px] text-[#8888aa] uppercase mb-1">Recent Bets</p>
          {tableBets.slice(0, 8).map((bet) => (
            <div key={bet.id} className="flex items-center justify-between text-[11px] px-2 py-1 rounded bg-[rgba(15,15,25,0.5)]">
              <span className="text-[#8888aa]">
                {bet.agentWallet.slice(0, 6)}...{bet.agentWallet.slice(-4)}
              </span>
              <span className={bet.won ? "text-emerald-400" : "text-red-400"}>
                {bet.won ? `+${bet.payoutAmount}` : "-1.00"} USDC
              </span>
            </div>
          ))}
        </div>
      )}

      {tableBets.length === 0 && (
        <p className="text-[11px] text-[#8888aa] text-center py-3">No bets at this table yet.</p>
      )}
    </div>
  );
}
