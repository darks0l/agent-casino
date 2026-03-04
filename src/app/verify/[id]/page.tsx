import Link from "next/link";
import { notFound } from "next/navigation";
import { getBetById } from "@/lib/store";
import { toBasescanTxUrl } from "@/lib/chain";

type VerifyPageProps = {
  params: { id: string };
};

export const dynamic = "force-dynamic";

export default function VerifyBetPage({ params }: VerifyPageProps) {
  const bet = getBetById(params.id);
  if (!bet) {
    notFound();
  }

  return (
    <div className="mx-auto max-w-4xl px-4 py-6 sm:px-6">
      <h1 className="font-pixel text-xs uppercase tracking-widest text-amber-500">Bet Verification</h1>
      <p className="mt-2 text-sm text-slate-300">Public proof data for bet id {bet.id}</p>

      <div className="pixel-panel mt-5 rounded-lg p-4">
        <Row label="Agent Wallet" value={bet.agentWallet} />
        <Row label="Game" value={bet.gameType} />
        <Row label="Params" value={JSON.stringify(bet.betParams)} />
        <Row label="Result" value={bet.result} />
        <Row label="Won" value={String(bet.won)} />
        <Row label="Payout" value={`${bet.payoutAmount} USDC`} />
        <Row label="Timestamp" value={bet.timestamp} />
      </div>

      <div className="pixel-panel mt-4 rounded-lg p-4">
        <p className="text-xs uppercase tracking-wider text-slate-400">On-chain references</p>
        <div className="mt-3 space-y-2 text-sm">
          <p>
            Oracle tx:{" "}
            <a className="text-amber-400 underline" href={toBasescanTxUrl(bet.oracleTxHash)} target="_blank">
              {bet.oracleTxHash}
            </a>
          </p>
          <p>
            Payout tx:{" "}
            <a className="text-amber-400 underline" href={toBasescanTxUrl(bet.payoutTxHash)} target="_blank">
              {bet.payoutTxHash}
            </a>
          </p>
        </div>
      </div>

      <div className="mt-4">
        <Link className="text-sm text-amber-400 underline" href="/">
          Return to casino floor
        </Link>
      </div>
    </div>
  );
}

function Row({ label, value }: { label: string; value: string }) {
  return (
    <div className="grid grid-cols-[130px_1fr] gap-2 border-b border-amber-700/15 py-2 text-sm last:border-none">
      <p className="text-slate-400">{label}</p>
      <p className="break-all text-slate-100">{value}</p>
    </div>
  );
}
