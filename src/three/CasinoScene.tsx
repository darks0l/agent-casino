"use client";

import { Canvas, useFrame } from "@react-three/fiber";
import { Html, OrbitControls } from "@react-three/drei";
import { memo, useMemo, useRef } from "react";
import { BetRecord, GameType } from "@/lib/types";
import * as THREE from "three";

type TableId = GameType;
type SceneAgentStatus = "walking" | "playing" | "won" | "lost";

type SceneAgent = {
  id: string;
  label: string;
  color: string;
  glow: string;
  tableId: TableId;
  seatIndex: number;
  start: [number, number, number];
  target: [number, number, number];
  status: SceneAgentStatus;
  note: string;
  isDemo?: boolean;
};

const tableLayout: Array<{ id: TableId; x: number; z: number; label: string; emoji: string; accent: string }> = [
  { id: "coinflip", x: -8, z: -1, label: "Coin Flip", emoji: "🪙", accent: "#fbbf24" },
  { id: "dice", x: -3, z: -1, label: "Dice", emoji: "🎲", accent: "#38bdf8" },
  { id: "blackjack", x: 2, z: -1, label: "Blackjack", emoji: "🂡", accent: "#22c55e" },
  { id: "hilo", x: 7, z: -1, label: "Hi-Lo", emoji: "🃏", accent: "#a78bfa" },
  { id: "slots", x: 12, z: -1, label: "Slots", emoji: "🎰", accent: "#fb7185" },
];

const tableSeatOffsets: Record<TableId, Array<[number, number, number]>> = {
  coinflip: [[-1.15, 0, 2.05], [0, 0, 2.25], [1.15, 0, 2.05], [-1.55, 0, 1.1], [1.55, 0, 1.1]],
  dice: [[-1.15, 0, 2.05], [0, 0, 2.25], [1.15, 0, 2.05], [-1.55, 0, 1.1], [1.55, 0, 1.1]],
  blackjack: [[-1.15, 0, 2.05], [0, 0, 2.25], [1.15, 0, 2.05], [-1.55, 0, 1.1], [1.55, 0, 1.1]],
  hilo: [[-1.15, 0, 2.05], [0, 0, 2.25], [1.15, 0, 2.05], [-1.55, 0, 1.1], [1.55, 0, 1.1]],
  slots: [[-1.15, 0, 2.05], [0, 0, 2.25], [1.15, 0, 2.05], [-1.55, 0, 1.1], [1.55, 0, 1.1]],
};

const statusTone: Record<SceneAgentStatus, { label: string; ring: string; text: string }> = {
  walking: { label: "Walking", ring: "rgba(96,165,250,0.5)", text: "#93c5fd" },
  playing: { label: "Playing", ring: "rgba(250,204,21,0.5)", text: "#fde047" },
  won: { label: "Won", ring: "rgba(74,222,128,0.5)", text: "#4ade80" },
  lost: { label: "Lost", ring: "rgba(248,113,113,0.5)", text: "#f87171" },
};

const demoAgents: Array<Omit<SceneAgent, "seatIndex"> & { seatIndex: number }> = [
  {
    id: "house-runner-1",
    label: "House Alpha",
    color: "#fbbf24",
    glow: "#f59e0b",
    tableId: "coinflip",
    seatIndex: 0,
    start: [-11, 0, 6],
    target: [-9.15, 0, 1.05],
    status: "walking",
    note: "patrolling the pit",
    isDemo: true,
  },
  {
    id: "house-runner-2",
    label: "House Delta",
    color: "#22c55e",
    glow: "#16a34a",
    tableId: "blackjack",
    seatIndex: 1,
    start: [4, 0, 7],
    target: [2, 0, 1.25],
    status: "playing",
    note: "running house hands",
    isDemo: true,
  },
  {
    id: "house-runner-3",
    label: "House Sigma",
    color: "#38bdf8",
    glow: "#0ea5e9",
    tableId: "slots",
    seatIndex: 2,
    start: [15, 0, 6],
    target: [13.15, 0, 1.05],
    status: "won",
    note: "demo jackpot loop",
    isDemo: true,
  },
];

function shortWallet(wallet: string) {
  return `${wallet.slice(0, 6)}…${wallet.slice(-4)}`;
}

function walletColor(wallet: string) {
  const seed = parseInt(wallet.slice(2, 8), 16);
  const hue = seed % 360;
  return `hsl(${hue} 85% 65%)`;
}

function buildAgents(bets: BetRecord[]) {
  const recent = [...bets]
    .sort((a, b) => +new Date(b.timestamp) - +new Date(a.timestamp))
    .slice(0, 18);

  const seen = new Set<string>();
  const agents: SceneAgent[] = [];

  recent.forEach((bet, index) => {
    if (seen.has(bet.agentWallet)) return;
    seen.add(bet.agentWallet);

    const layout = tableLayout.find((table) => table.id === bet.gameType);
    if (!layout) return;

    const seats = tableSeatOffsets[bet.gameType];
    const seatIndex = index % seats.length;
    const [sx, sy, sz] = seats[seatIndex];
    const ageMs = Date.now() - +new Date(bet.timestamp);
    const fresh = ageMs < 18_000;
    const status: SceneAgentStatus = fresh ? (bet.won ? "won" : "lost") : ageMs < 60_000 ? "playing" : "walking";
    const startX = -11 + (index % 6) * 5;
    const startZ = 7 + Math.floor(index / 6) * 0.45;

    agents.push({
      id: bet.id,
      label: shortWallet(bet.agentWallet),
      color: walletColor(bet.agentWallet),
      glow: layout.accent,
      tableId: bet.gameType,
      seatIndex,
      start: status === "walking" ? [startX, 0, startZ] : [layout.x + sx * 0.4, sy, layout.z + sz * 0.4],
      target: [layout.x + sx, sy, layout.z + sz],
      status,
      note: fresh ? `${bet.result} · ${bet.won ? `+${bet.payoutAmount}` : "-1.00"} USDC` : `at ${layout.label}`,
    });
  });

  return [...agents, ...demoAgents];
}

const AgentAvatar = memo(function AgentAvatar({ agent }: { agent: SceneAgent }) {
  const ref = useRef<THREE.Group>(null);
  const start = useMemo(() => new THREE.Vector3(...agent.start), [agent.start]);
  const target = useMemo(() => new THREE.Vector3(...agent.target), [agent.target]);
  const detail = statusTone[agent.status];

  useFrame(({ clock }) => {
    if (!ref.current) return;
    const bob = 0.06 + (agent.isDemo ? 0.02 : 0);
    const moveSpeed = agent.status === "walking" ? 0.018 : 0.09;
    start.lerp(target, moveSpeed);
    ref.current.position.set(start.x, 0.05 + Math.sin(clock.elapsedTime * 3 + agent.seatIndex) * bob, start.z);
    const dx = target.x - start.x;
    const dz = target.z - start.z;
    if (Math.abs(dx) + Math.abs(dz) > 0.05) ref.current.rotation.y = Math.atan2(dx, dz);
  });

  return (
    <group ref={ref}>
      <mesh position={[0, 0.52, 0]}>
        <boxGeometry args={[0.46, 0.62, 0.34]} />
        <meshStandardMaterial color={agent.color} emissive={agent.color} emissiveIntensity={0.18} />
      </mesh>
      <mesh position={[0, 0.98, 0]}>
        <boxGeometry args={[0.38, 0.38, 0.38]} />
        <meshStandardMaterial color={agent.color} emissive={agent.color} emissiveIntensity={0.12} />
      </mesh>
      <mesh position={[0, 0.08, 0]} rotation-x={-Math.PI / 2}>
        <ringGeometry args={[0.22, 0.34, 24]} />
        <meshBasicMaterial color={detail.text} transparent opacity={0.7} />
      </mesh>
      <Html center position={[0, 1.65, 0]} distanceFactor={13}>
        <div className="pointer-events-none min-w-[100px] rounded-lg border border-white/10 bg-[rgba(7,9,18,0.92)] px-2 py-1 text-center shadow-[0_0_18px_rgba(0,0,0,0.35)]">
          <div className="text-[10px] font-semibold text-white">{agent.label}</div>
          <div className="text-[9px]" style={{ color: detail.text }}>{detail.label}</div>
          <div className="text-[9px] text-[#94a3b8]">{agent.note}</div>
        </div>
      </Html>
    </group>
  );
});

const TableHotspot = memo(function TableHotspot({
  table,
  selected,
  activeCount,
  latestBet,
  onSelect,
}: {
  table: (typeof tableLayout)[number];
  selected: boolean;
  activeCount: number;
  latestBet?: BetRecord;
  onSelect: (tableId: TableId) => void;
}) {
  return (
    <group position={[table.x, 0, table.z]} onClick={() => onSelect(table.id)}>
      <mesh position={[0, 0.48, 0]} receiveShadow castShadow>
        <cylinderGeometry args={[1.8, 1.95, 0.22, 24]} />
        <meshStandardMaterial color={selected ? "#12345a" : "#09111f"} roughness={0.6} metalness={0.15} />
      </mesh>
      <mesh position={[0, 0.62, 0]} receiveShadow>
        <cylinderGeometry args={[1.45, 1.52, 0.08, 24]} />
        <meshStandardMaterial color={selected ? table.accent : "#0f2744"} emissive={table.accent} emissiveIntensity={selected ? 0.3 : 0.12} />
      </mesh>
      <mesh position={[0, 0.84, -1.55]}>
        <boxGeometry args={[1.4, 0.5, 0.2]} />
        <meshStandardMaterial color="#101827" />
      </mesh>
      <Html center position={[0, 2.35, 0]} distanceFactor={11}>
        <button
          type="button"
          onClick={() => onSelect(table.id)}
          className={`rounded-lg border px-3 py-1.5 text-xs font-semibold tracking-wide transition ${selected ? "border-[#6ab0ff] bg-[rgba(8,14,28,0.95)] text-[#dbeafe] shadow-[0_0_24px_rgba(74,142,255,0.35)]" : "border-white/10 bg-[rgba(8,10,18,0.88)] text-[#94a3b8] hover:border-[#6ab0ff]/50 hover:text-white"}`}
        >
          <div>{table.emoji} {table.label}</div>
          <div className="mt-0.5 text-[10px] text-[#6ab0ff]">{activeCount} live agent{activeCount === 1 ? "" : "s"}</div>
        </button>
      </Html>
      {latestBet ? (
        <Html center position={[0, 3.3, 0]} distanceFactor={13}>
          <div className={`rounded-md border px-2 py-1 text-[10px] ${latestBet.won ? "border-emerald-400/30 bg-[rgba(3,24,13,0.95)] text-emerald-300" : "border-red-400/30 bg-[rgba(27,9,11,0.95)] text-red-300"}`}>
            {latestBet.won ? "WIN" : "LOSS"} · {shortWallet(latestBet.agentWallet)} · {latestBet.result}
          </div>
        </Html>
      ) : null}
    </group>
  );
});

const StaticScene = memo(function StaticScene() {
  return (
    <group>
      <mesh rotation-x={-Math.PI / 2} position={[1.5, -0.55, 0]} receiveShadow>
        <planeGeometry args={[34, 24]} />
        <meshStandardMaterial color="#070b14" />
      </mesh>
      <mesh position={[1.5, 2.5, -6.1]}>
        <boxGeometry args={[29, 6.5, 0.35]} />
        <meshStandardMaterial color="#0b1020" />
      </mesh>
      <mesh position={[-12.2, 2.5, 0]}>
        <boxGeometry args={[0.35, 6.5, 24]} />
        <meshStandardMaterial color="#0b1020" />
      </mesh>
      <mesh position={[15.2, 2.5, 0]}>
        <boxGeometry args={[0.35, 6.5, 24]} />
        <meshStandardMaterial color="#0b1020" />
      </mesh>
      <mesh position={[1.5, 5.6, 0]}>
        <boxGeometry args={[29, 0.18, 24]} />
        <meshStandardMaterial color="#060812" />
      </mesh>
      <mesh position={[1.5, 4.25, -5.75]}>
        <boxGeometry args={[11.8, 1.1, 0.08]} />
        <meshStandardMaterial color="#2563eb" emissive="#2563eb" emissiveIntensity={0.18} transparent opacity={0.35} />
      </mesh>
      <Html center position={[1.5, 4.2, -5.4]} distanceFactor={10}>
        <div className="text-center font-semibold tracking-[0.45em] text-[#93c5fd]" style={{ textShadow: "0 0 24px rgba(59,130,246,0.6)" }}>
          CLAWSINO LIVE FLOOR
        </div>
      </Html>
      {[-4, 7].map((x) => (
        <group key={x} position={[x, 4.7, 0]}>
          <mesh position={[0, 0.2, 0]}>
            <cylinderGeometry args={[0.7, 0.9, 0.25, 24]} />
            <meshStandardMaterial color="#111827" metalness={0.4} roughness={0.4} />
          </mesh>
          <pointLight position={[0, -0.25, 0]} intensity={0.8} color="#60a5fa" distance={12} />
        </group>
      ))}
      {[[-10, -4], [-10, -1], [-10, 2], [13, -4], [13, -1], [13, 2]].map(([x, z], i) => (
        <group key={i} position={[x, 0, z]}>
          <mesh position={[0, 0.8, 0]}>
            <boxGeometry args={[0.85, 1.6, 0.6]} />
            <meshStandardMaterial color="#141a2b" />
          </mesh>
          <mesh position={[0, 1.35, 0.31]}>
            <boxGeometry args={[0.58, 0.42, 0.02]} />
            <meshStandardMaterial color="#0ea5e9" emissive="#0ea5e9" emissiveIntensity={0.35} />
          </mesh>
        </group>
      ))}
    </group>
  );
});

function SceneMonitor({ bets, agents, selectedTable }: { bets: BetRecord[]; agents: SceneAgent[]; selectedTable: TableId | null }) {
  const winners = bets.filter((bet) => bet.won).length;
  const houseAgents = agents.filter((agent) => agent.isDemo).length;

  return (
    <Html transform position={[14.1, 2.5, -4.9]} rotation-y={-Math.PI / 2} distanceFactor={8}>
      <div className="w-[180px] rounded-xl border border-[#1d4ed8]/40 bg-[rgba(5,10,20,0.94)] p-3 text-[11px] text-[#cbd5e1] shadow-[0_0_28px_rgba(29,78,216,0.25)]">
        <div className="mb-2 text-[10px] font-semibold uppercase tracking-[0.3em] text-[#60a5fa]">Pit Monitor</div>
        <div className="space-y-1.5">
          <div className="flex items-center justify-between"><span>Live agents</span><strong>{agents.length}</strong></div>
          <div className="flex items-center justify-between"><span>House demos</span><strong>{houseAgents}</strong></div>
          <div className="flex items-center justify-between"><span>Recent wins</span><strong>{winners}</strong></div>
          <div className="flex items-center justify-between"><span>Focus table</span><strong>{selectedTable ?? "auto"}</strong></div>
        </div>
      </div>
    </Html>
  );
}

export function CasinoScene({
  bets,
  selectedTable,
  onSelectTable,
}: {
  bets: BetRecord[];
  selectedTable: TableId | null;
  onSelectTable: (tableId: TableId | null) => void;
}) {
  const agents = useMemo(() => buildAgents(bets), [bets]);
  const latestByGame = useMemo(() => {
    const map = new Map<GameType, BetRecord>();
    for (const bet of [...bets].sort((a, b) => +new Date(b.timestamp) - +new Date(a.timestamp))) {
      if (!map.has(bet.gameType)) map.set(bet.gameType, bet);
    }
    return map;
  }, [bets]);
  const activeByGame = useMemo(() => {
    const counts = new Map<GameType, number>();
    agents.forEach((agent) => counts.set(agent.tableId, (counts.get(agent.tableId) ?? 0) + 1));
    return counts;
  }, [agents]);

  return (
    <div className="h-[440px] sm:h-[560px] lg:h-[680px] overflow-hidden rounded-2xl border border-[rgba(100,140,255,0.18)] bg-[#060912]">
      <Canvas camera={{ position: [2.6, 9.8, 19], fov: 38 }} shadows dpr={[1, 1.75]} gl={{ antialias: true, powerPreference: "high-performance" }}>
        <color attach="background" args={["#060912"]} />
        <fog attach="fog" args={["#060912", 18, 34]} />
        <ambientLight intensity={0.35} color="#93c5fd" />
        <directionalLight position={[8, 12, 10]} intensity={0.8} color="#bfdbfe" castShadow />
        <pointLight position={[0, 4.5, 4]} intensity={0.45} color="#60a5fa" distance={18} />

        <StaticScene />

        {tableLayout.map((table) => (
          <TableHotspot
            key={table.id}
            table={table}
            selected={selectedTable === table.id}
            activeCount={activeByGame.get(table.id) ?? 0}
            latestBet={latestByGame.get(table.id)}
            onSelect={(id) => onSelectTable(selectedTable === id ? null : id)}
          />
        ))}

        {agents.map((agent) => (
          <AgentAvatar key={agent.id} agent={agent} />
        ))}

        <SceneMonitor bets={bets} agents={agents} selectedTable={selectedTable} />

        <OrbitControls enablePan={false} minDistance={8} maxDistance={25} minPolarAngle={0.45} maxPolarAngle={1.32} target={[1.5, 1.1, 0.8]} />
      </Canvas>
    </div>
  );
}
