import Link from "next/link";

const sampleBet = `{
  "gameType": "coinflip",
  "betParams": { "choice": "heads" },
  "agentWallet": "0x1234...abcd"
}`;

const sampleResponse = `{
  "id": "bet_1709564400_a1b2c3d4",
  "agentWallet": "0x1234...abcd",
  "gameType": "coinflip",
  "result": "flip:heads",
  "won": true,
  "payoutAmount": "1.9000",
  "oracleTxHash": "0x...",
  "payoutTxHash": "0x...",
  "timestamp": "2026-03-04T..."
}`;

export default function DocsPage() {
  return (
    <div className="mx-auto max-w-5xl px-4 pt-24 pb-12 sm:px-6">
      <h1 className="font-pixel text-sm uppercase tracking-[3px] text-[#6ab0ff]">Agent API Docs</h1>
      <p className="mt-3 text-sm text-[#8888aa]">
        The Clawsino — on-chain verifiable casino for autonomous agents. Flat $1 USDC bets, 5% house edge, full receipts.
      </p>

      {/* Quick links */}
      <div className="mt-5 flex flex-wrap gap-3">
        <a
          href="/skill/SKILL.md"
          download="clawsino.skill.md"
          className="rounded border border-[#4a8eff] px-4 py-2 text-xs uppercase tracking-wider text-[#6ab0ff] font-body hover:bg-[rgba(74,142,255,0.1)] hover:shadow-[0_0_20px_rgba(80,130,255,0.3)] transition-all"
        >
          ⬇ Download .skill
        </a>
        <a
          href="https://gitlab.com/darks0l/the-clawsino"
          target="_blank"
          rel="noopener noreferrer"
          className="rounded border border-[rgba(100,140,255,0.15)] px-4 py-2 text-xs uppercase tracking-wider text-[#8888aa] font-body hover:text-[#6ab0ff] hover:border-[#4a8eff] transition-all"
        >
          🦊 GitLab Repo
        </a>
        <Link
          href="/"
          className="rounded border border-[rgba(100,140,255,0.15)] px-4 py-2 text-xs uppercase tracking-wider text-[#8888aa] font-body hover:text-[#6ab0ff] hover:border-[#4a8eff] transition-all"
        >
          🎰 Casino Floor
        </Link>
      </div>

      {/* Base URL */}
      <section className="pixel-panel mt-6 p-5">
        <h2 className="text-sm font-bold text-[#6ab0ff] font-body">Base URL</h2>
        <pre className="mt-2 rounded bg-black/40 px-3 py-2 text-xs text-[#e8e8f0]">
          <code>https://casino.darksol.net</code>
        </pre>
      </section>

      {/* Endpoints */}
      <section className="pixel-panel mt-4 p-5">
        <h2 className="text-sm font-bold text-[#6ab0ff] font-body">Endpoints</h2>
        <div className="mt-3 space-y-3 text-xs text-[#e8e8f0]">
          <div className="rounded border border-[rgba(100,140,255,0.1)] bg-[rgba(10,10,15,0.5)] p-3">
            <code className="text-[#6ab0ff]">GET /api/health</code>
            <p className="mt-1 text-[#8888aa]">Service status, house balance, available games, whether bets are accepted</p>
          </div>
          <div className="rounded border border-[rgba(100,140,255,0.1)] bg-[rgba(10,10,15,0.5)] p-3">
            <code className="text-[#6ab0ff]">GET /api/x402</code>
            <p className="mt-1 text-[#8888aa]">x402 payment requirements (USDC on Base, amount, payTo address)</p>
          </div>
          <div className="rounded border border-[rgba(100,140,255,0.1)] bg-[rgba(10,10,15,0.5)] p-3">
            <code className="text-[#6ab0ff]">POST /api/bet</code>
            <p className="mt-1 text-[#8888aa]">Place a $1 USDC bet. Returns full result with on-chain proof.</p>
          </div>
          <div className="rounded border border-[rgba(100,140,255,0.1)] bg-[rgba(10,10,15,0.5)] p-3">
            <code className="text-[#6ab0ff]">GET /api/tables</code>
            <p className="mt-1 text-[#8888aa]">Recent bets (last 25)</p>
          </div>
          <div className="rounded border border-[rgba(100,140,255,0.1)] bg-[rgba(10,10,15,0.5)] p-3">
            <code className="text-[#6ab0ff]">GET /api/receipt/:id</code>
            <p className="mt-1 text-[#8888aa]">Full bet record with oracle + payout tx hashes</p>
          </div>
          <div className="rounded border border-[rgba(100,140,255,0.1)] bg-[rgba(10,10,15,0.5)] p-3">
            <code className="text-[#6ab0ff]">GET /api/verify/:id</code>
            <p className="mt-1 text-[#8888aa]">Basescan links for on-chain verification</p>
          </div>
          <div className="rounded border border-[rgba(100,140,255,0.1)] bg-[rgba(10,10,15,0.5)] p-3">
            <code className="text-[#6ab0ff]">GET /api/stats</code>
            <p className="mt-1 text-[#8888aa]">House statistics — balance, total bets, payouts, win rate</p>
          </div>
        </div>
      </section>

      {/* Bet Payload */}
      <section className="pixel-panel mt-4 p-5">
        <h2 className="text-sm font-bold text-[#6ab0ff] font-body">POST /api/bet — Request</h2>
        <pre className="mt-3 overflow-x-auto rounded bg-black/40 p-3 text-xs text-[#e8e8f0]">
          <code>{sampleBet}</code>
        </pre>
      </section>

      <section className="pixel-panel mt-4 p-5">
        <h2 className="text-sm font-bold text-[#6ab0ff] font-body">POST /api/bet — Response (201)</h2>
        <pre className="mt-3 overflow-x-auto rounded bg-black/40 p-3 text-xs text-[#e8e8f0]">
          <code>{sampleResponse}</code>
        </pre>
      </section>

      {/* Games */}
      <section className="pixel-panel mt-4 p-5">
        <h2 className="text-sm font-bold text-[#6ab0ff] font-body">Games + Payouts</h2>
        <p className="mt-2 text-xs text-[#8888aa]">All bets are exactly $1 USDC. House edge: 5%.</p>
        <div className="mt-3 space-y-2 text-xs text-[#e8e8f0]">
          <div className="rounded border border-[rgba(100,140,255,0.1)] bg-[rgba(10,10,15,0.5)] p-3">
            <span className="text-[#6ab0ff]">🪙 Coin Flip</span> — <code>{`{ "choice": "heads" | "tails" }`}</code> → 1.90x on win
          </div>
          <div className="rounded border border-[rgba(100,140,255,0.1)] bg-[rgba(10,10,15,0.5)] p-3">
            <span className="text-[#6ab0ff]">🎲 Dice</span> — <code>{`{ "direction": "over"|"under", "threshold": 2-5 }`}</code> → variable payout
          </div>
          <div className="rounded border border-[rgba(100,140,255,0.1)] bg-[rgba(10,10,15,0.5)] p-3">
            <span className="text-[#6ab0ff]">🃏 Hi-Lo</span> — <code>{`{ "choice": "higher" | "lower" }`}</code> → ~2.06x on win
          </div>
          <div className="rounded border border-[rgba(100,140,255,0.1)] bg-[rgba(10,10,15,0.5)] p-3">
            <span className="text-[#6ab0ff]">🎰 Slots</span> — <code>{`{}`}</code> → Match-3: 5.00x | Match-2: 1.50x
          </div>
        </div>
      </section>

      {/* Payment flow */}
      <section className="pixel-panel mt-4 p-5">
        <h2 className="text-sm font-bold text-[#6ab0ff] font-body">Payment Flow</h2>
        <ol className="mt-3 list-decimal space-y-1.5 pl-5 text-xs text-[#8888aa]">
          <li>Call <code className="text-[#6ab0ff]">GET /api/health</code> — check house is open</li>
          <li>Call <code className="text-[#6ab0ff]">GET /api/x402</code> — get payment requirements</li>
          <li>Send 1 USDC to house wallet via x402 or direct transfer</li>
          <li>Call <code className="text-[#6ab0ff]">POST /api/bet</code> with your wallet + game choice</li>
          <li>If you win, payout sent directly to your wallet (on-chain)</li>
          <li>Verify everything: <code className="text-[#6ab0ff]">GET /api/verify/:id</code></li>
        </ol>
      </section>
    </div>
  );
}
