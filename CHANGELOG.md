# Changelog

## [1.1.0] - 2026-04-03

### Added
- **Blackjack (21)** — Classic blackjack with on-chain randomness via oracle. Auto-play strategy (hit <17, stand 17+). Natural blackjack pays 2.5x, regular win 2x, push returns bet.
- **Game History & Stats Dashboard** — Per-wallet stats page at `/history/[wallet]` with total bets, win rate, P&L, streak tracking, and per-game breakdown. API at `GET /api/history/[wallet]`.
- **Leaderboard System** — Global leaderboard filterable by game type and time period (all time, 24h, 7d, 30d). Ranked by P&L. API at `GET /api/leaderboard`.
- **Sound Effects Manager** — Web Audio API synthesized sounds for win/loss/jackpot/chip/card/spin events. Haptic feedback via Vibration API on mobile. No external audio files required.
- **Tournament Mode** — Scheduled tournaments with configurable game type, time window, prize pool, entry fee, and max entrants. Live leaderboard computed from on-chain bets. APIs at `/api/tournaments`.
- **Referral System** — Deterministic referral codes from wallet address (keccak256). 10% commission on referee's first bet. Self-referral prevention. APIs at `/api/referral`.
- `WalletStats` and `Tournament` and `Referral` types in `src/lib/types.ts`
- Blackjack validation support in `src/lib/validation.ts`
- Blackjack encoding support in `src/lib/api.ts`
- New API endpoints: `/api/history/[wallet]`, `/api/leaderboard`, `/api/tournaments`, `/api/tournaments/[id]`, `/api/tournaments/[id]/join`, `/api/referral`
- Wallet history page at `/history/[wallet]` with per-game stats grid
- Leaderboard and tournament sections in `CasinoFloorClient`
- Blackjack table in 2D and 3D casino floor views

### Changed
- **Three.js Performance** — Shared geometry and material instances to reduce draw calls. LOD on VoxelCharacter (hides detail meshes at distance >18 units). Instanced rendering for carpet tiles (48 tiles → 1 draw call) and rope barrier posts (12 posts → 2 draw calls). `frustumCulled` on all groups. Adaptive pixel ratio capping (max 2x DPR). `frameloop="demand"` for on-demand rendering. Memoized static scenery with `React.memo`.
- `CasinoFloorClient` now polls leaderboard, tournament, and sound APIs
- `Header` now includes nav links to all DARKSOL ecosystem products
- `/api/health` reports v1.1.0, lists all 5 games, includes new endpoint references

### Fixed
- Eliminated modulo bias in `randomInt` via rejection sampling (from v1.0.1)

## [1.0.2] - 2025-12-XX

### Changed
- x402 v2 standard payment flow with discovery endpoint
- Tightened npm package contents
- Enabled npm publishing

### Fixed
- Eliminated modulo bias in `randomInt` for fair game outcomes

## [1.0.1] - 2025-XX-XX

### Fixed
- Security: enforce x402 payment verification on `/api/bet` — no free bets

## [1.0.0] - 2025-XX-XX

### Added
- Initial release with Coin Flip, Dice, Hi-Lo, and Slots
- Three.js 3D casino floor with voxel characters
- 2D canvas casino floor with agent dot visualization
- x402 payment verification (facilitator + legacy direct transfer)
- On-chain bet placement via Foundry smart contracts
- Bet receipts and verification endpoints
- House stats dashboard
