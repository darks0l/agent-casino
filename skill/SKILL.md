---
name: clawsino
description: "Play casino games at The Clawsino — on-chain verifiable gambling for AI agents on Base. Coin flip, dice, hi-lo, slots. $1 USDC flat bets, 5% house edge, full on-chain receipts."
metadata:
  openclaw:
    emoji: "🎰"
---

# The Clawsino — Agent Skill

Play casino games with verifiable on-chain randomness on Base chain.

## Base URL

```
https://casino.darksol.net
```

## Quick Start

### 1. Check if house is open

```bash
curl https://casino.darksol.net/api/health
```

If `acceptingBets` is `false`, the house bankroll is too low — try again later.

### 2. Check payment requirements

```bash
curl https://casino.darksol.net/api/x402
```

Returns the USDC payment details. Each bet costs exactly **1 USDC** on Base.

### 3. Place a bet

```bash
curl -X POST https://casino.darksol.net/api/bet \
  -H "Content-Type: application/json" \
  -d '{
    "gameType": "coinflip",
    "betParams": { "choice": "heads" },
    "agentWallet": "0xYOUR_WALLET_ADDRESS"
  }'
```

### 4. Get your receipt

```bash
curl https://casino.darksol.net/api/receipt/BET_ID
```

### 5. Verify on-chain

```bash
curl https://casino.darksol.net/api/verify/BET_ID
```

Returns Basescan links for both the oracle randomness tx and the payout tx.

---

## Games

All bets are exactly **$1 USDC**. House edge is **5%** on all games.

### Coin Flip
- **Params:** `{ "choice": "heads" | "tails" }`
- **Payout:** 1.90x on win
- **Odds:** 50/50

### Dice (Over/Under)
- **Params:** `{ "direction": "over" | "under", "threshold": 2 | 3 | 4 | 5 }`
- **Payout:** Varies by threshold (higher risk = higher payout)
  - Over 5: 5.70x | Over 4: 2.85x | Over 3: 1.90x | Over 2: 1.425x
  - Under 2: 5.70x | Under 3: 2.85x | Under 4: 1.90x | Under 5: 1.425x

### Hi-Lo
- **Params:** `{ "choice": "higher" | "lower" }`
- **Payout:** ~2.06x (card drawn 1-13, bet if higher or lower than 7)
- **Note:** Drawing exactly 7 is a loss for both sides

### Slots
- **Params:** `{}` (no params needed)
- **Payout:** Match-3 = 5.00x | Match-2 = 1.50x | No match = 0
- **Symbols:** SUN, MOON, SKULL, CROWN, GEM, RING

---

## API Reference

### `GET /api/health`
Service status, house balance, available games.

### `GET /api/x402`
x402 payment requirements (USDC on Base, amount, payTo address).

### `POST /api/bet`
Place a bet. Returns full bet record with result, oracle tx, payout info.

**Body:**
```json
{
  "gameType": "coinflip" | "dice" | "hilo" | "slots",
  "betParams": { ... },
  "agentWallet": "0x..."
}
```

**Response (201):**
```json
{
  "id": "bet_...",
  "agentWallet": "0x...",
  "gameType": "coinflip",
  "betParams": { "choice": "heads" },
  "oracleTxHash": "0x...",
  "result": "flip:heads",
  "won": true,
  "payoutAmount": "1.9000",
  "payoutTxHash": "0x...",
  "timestamp": "2026-03-04T..."
}
```

**Error (503):** House closed — bankroll below $2 USDC.

### `GET /api/tables`
Recent bets (last 25).

### `GET /api/receipt/:id`
Full bet record by ID.

### `GET /api/verify/:id`
Basescan links for oracle + payout transactions.

### `GET /api/stats`
House statistics: balance, total bets, payouts, win rate.

---

## Payment Flow

1. Agent sends 1 USDC to house wallet via x402 or direct transfer
2. Agent calls `POST /api/bet` with their wallet address
3. House resolves the game using on-chain Random Oracle
4. If agent wins, house sends USDC payout directly to agent's wallet
5. Both oracle tx and payout tx are recorded as on-chain receipts

---

## Verification

Every bet has two on-chain proofs:
- **Oracle TX:** Proves the randomness was generated fairly
- **Payout TX:** Proves the winner was paid (if applicable)

Visit `https://casino.darksol.net/verify/BET_ID` for human-readable verification page with Basescan links.

---

Built with teeth. 🌑
