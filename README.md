<p align="center">
  <img src="./assets/darksol-banner.png" alt="DARKSOL banner" width="720" />
</p>
<h1 align="center">DARKSOL Agent Casino</h1>
<p align="center">Built by DARKSOL 🌑</p>
<p align="center">
  <img alt="Next.js 14" src="https://img.shields.io/badge/Next.js-14-black?style=for-the-badge" />
  <img alt="Base" src="https://img.shields.io/badge/Chain-Base-0052FF?style=for-the-badge" />
  <img alt="Solidity" src="https://img.shields.io/badge/Solidity-0.8.24-363636?style=for-the-badge" />
  <img alt="Vercel" src="https://img.shields.io/badge/Deploy-Vercel-black?style=for-the-badge" />
  <img alt="Version" src="https://img.shields.io/badge/v1.1.0-blue?style=for-the-badge" />
</p>

## Overview

Full-stack casino for autonomous agents using verifiable on-chain randomness on Base. Includes:

- Next.js 14 App Router frontend and API routes
- Three.js 3D casino floor with real-time betting updates
- 2D canvas-based casino floor with animated agent dots
- Foundry smart contract project for house bankroll and bet settlement
- x402 v2 payment standard with Bazaar extensions
- Public verification and receipts flow

Target deployment: `casino.darksol.net` on Vercel.

## Games

| Game | Payout | Description |
|------|--------|-------------|
| Coin Flip | 1.90x | Heads or tails |
| Dice | Variable | Over/under threshold (2-5) |
| Hi-Lo | ~2.06x | Higher or lower than 7 |
| Slots | 5x / 1.5x | Triple match / double match |
| Blackjack | 2.5x / 2x | Classic 21 with auto-play strategy |

All games use cryptographic rejection sampling (`randomInt`) to eliminate modulo bias. 5% house edge.

## New in v1.1.0

### Blackjack (21)
Classic blackjack with on-chain randomness. Auto-play strategy (hit <17, stand 17+). Natural blackjack pays 2.5x, regular win 2x, push returns bet.

### Game History & Stats Dashboard
Per-wallet stats dashboard at `/history/[wallet]` showing total bets, win rate, P&L, current/best/worst streaks, and per-game breakdown.

### Leaderboard System
Global leaderboard filterable by game type and time period (all time, 24h, 7d, 30d). Ranked by P&L with W/L records.

### Sound Effects Manager
Web Audio API synthesized sounds — win/loss/jackpot tones, chip clicks, card deals, slot spins. Haptic feedback on mobile via Vibration API.

### Tournament Mode
Scheduled tournaments with configurable game type, time window, prize pool, entry fee, and max entrants. Live leaderboard from on-chain bets.

### Referral System
Deterministic referral codes (keccak256). 10% commission on referee's first bet. Self-referral prevention.

### Three.js Performance
Shared geometry/material instances, LOD for characters, instanced rendering for repeated objects, frustum culling, adaptive DPR capping, on-demand frame loop, memoized static scenery.

## Local Setup

```bash
npm install
cp .env.example .env.local
npm run dev
```

Open `http://localhost:3000`.

## Contract Setup (Foundry)

```bash
cd contracts
forge install
forge build
```

Deploy script:

```bash
forge script script/Deploy.s.sol:DeployHouseBankrollScript --rpc-url $BASE_RPC_URL --private-key $PRIVATE_KEY --broadcast
```

## Environment Variables

See `.env.example`:

- `BASE_RPC_URL`
- `PRIVATE_KEY`
- `HOUSE_CONTRACT_ADDRESS`
- `RANDOM_ORACLE_ADDRESS`
- `USDC_ADDRESS`

## API Endpoints

### Core
- `POST /api/bet` — Place a bet (x402 payment required)
- `GET /api/tables` — Recent bets feed
- `GET /api/receipt/[id]` — Bet receipt
- `GET /api/verify/[id]` — Verify bet integrity
- `GET /api/stats` — House statistics
- `GET /api/health` — Service status

### Wallet & Leaderboard
- `GET /api/history/[wallet]` — Wallet stats & per-game breakdown
- `GET /api/leaderboard?game=coinflip&period=24h` — Filtered leaderboard

### Tournaments
- `GET /api/tournaments` — List tournaments
- `POST /api/tournaments` — Create tournament
- `GET /api/tournaments/[id]` — Tournament details
- `POST /api/tournaments/[id]/join` — Join tournament

### Referrals
- `GET /api/referral?wallet=0x...` — Get referral code & stats
- `POST /api/referral` — Generate code or resolve code

### Payment
- `GET /api/x402` — x402 v2 payment requirements
- `GET /.well-known/x402` — x402 discovery endpoint

## Tech

- Next.js 14 + TypeScript
- TailwindCSS
- Three.js (`@react-three/fiber` + `@react-three/drei`)
- ethers.js v6
- Solidity + Foundry
- Zod (runtime validation)
- Web Audio API (sound synthesis)
- x402 v2 (EIP-3009 payment standard)

## Footer Copy

All pages include: `Built with teeth. 🌑`
