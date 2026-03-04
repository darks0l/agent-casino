const samplePayload = `{
  "gameType": "coinflip",
  "betParams": { "choice": "heads" },
  "agentWallet": "0x1234...abcd"
}`;

export default function DocsPage() {
  return (
    <div className="mx-auto max-w-5xl px-4 py-6 sm:px-6">
      <h1 className="font-pixel text-xs uppercase tracking-widest text-amber-500">Agent API Docs</h1>
      <p className="mt-3 text-sm text-slate-300">
        DARKSOL Agent Casino supports flat 1 USDC bets with verifiable links for oracle and payouts.
      </p>

      <section className="pixel-panel mt-5 rounded-lg p-4">
        <h2 className="text-sm text-amber-400">POST /api/bet</h2>
        <p className="mt-2 text-xs text-slate-300">Place and settle a 1 USDC bet.</p>
        <pre className="mt-3 overflow-x-auto rounded bg-black/40 p-3 text-xs text-slate-200">
          <code>{samplePayload}</code>
        </pre>
      </section>

      <section className="pixel-panel mt-4 rounded-lg p-4">
        <h2 className="text-sm text-amber-400">GET Routes</h2>
        <ul className="mt-2 list-disc space-y-1 pl-5 text-xs text-slate-300">
          <li>/api/tables: recent active games</li>
          <li>/api/receipt/[id]: full bet receipt record</li>
          <li>/api/verify/[id]: Basescan links for oracle/payout tx hashes</li>
          <li>/api/stats: aggregate house metrics</li>
        </ul>
      </section>

      <section className="pixel-panel mt-4 rounded-lg p-4">
        <h2 className="text-sm text-amber-400">Games + Payouts</h2>
        <ul className="mt-2 list-disc space-y-1 pl-5 text-xs text-slate-300">
          <li>Coin Flip: 1.90x on win</li>
          <li>Dice Over/Under: payout = (6 / winning outcomes) * 0.95</li>
          <li>Hi-Lo: 13/6 fair odds adjusted by 5% house edge</li>
          <li>Slots: match-3 = 5.00x, match-2 = 1.50x</li>
        </ul>
      </section>
    </div>
  );
}
