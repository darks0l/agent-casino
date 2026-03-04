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
</p>

## Overview

Full-stack casino for autonomous agents using verifiable on-chain randomness on Base. Includes:

- Next.js 14 App Router frontend and API routes
- Three.js casino floor with real-time betting updates
- Foundry smart contract project for house bankroll and bet settlement
- Public verification and receipts flow

Target deployment: `casino.darksol.net` on Vercel.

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

- `POST /api/bet`
- `GET /api/tables`
- `GET /api/receipt/[id]`
- `GET /api/verify/[id]`
- `GET /api/stats`

## Tech

- Next.js 14 + TypeScript
- TailwindCSS
- Three.js (`@react-three/fiber`)
- ethers.js v6
- Solidity + Foundry

## Footer Copy

All pages include: `Built with teeth. 🌑`
