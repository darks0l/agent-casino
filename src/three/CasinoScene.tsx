"use client";

import { Canvas, useFrame } from "@react-three/fiber";
import { OrbitControls, Html } from "@react-three/drei";
import { useMemo, useRef, useState } from "react";
import { BetRecord } from "@/lib/types";
import * as THREE from "three";

type TableId = "coinflip" | "dice" | "hilo" | "slots";

const tableLayout: Array<{ id: TableId; x: number; z: number; label: string; emoji: string }> = [
  { id: "coinflip", x: -6, z: -1, label: "Coin Flip", emoji: "🪙" },
  { id: "dice", x: -1, z: -1, label: "Dice", emoji: "🎲" },
  { id: "hilo", x: 4, z: -1, label: "Hi-Lo", emoji: "🃏" },
  { id: "slots", x: 9, z: -1, label: "Slots", emoji: "🎰" },
];

/* ── Voxel Character ── */
function VoxelCharacter({ color, position, isAnimating, eyeColor = "#6ab0ff" }: {
  color: string; position: [number, number, number]; isAnimating?: boolean; eyeColor?: string;
}) {
  const ref = useRef<THREE.Group>(null);
  useFrame(({ clock }) => {
    if (ref.current && isAnimating) {
      ref.current.position.y = position[1] + Math.sin(clock.elapsedTime * 2) * 0.06;
    }
  });

  return (
    <group ref={ref} position={position}>
      <mesh position={[0, 0.5, 0]}><boxGeometry args={[0.5, 0.6, 0.35]} /><meshStandardMaterial color={color} /></mesh>
      <mesh position={[0, 1.0, 0]}><boxGeometry args={[0.4, 0.4, 0.4]} /><meshStandardMaterial color={color} /></mesh>
      <mesh position={[-0.1, 1.05, 0.21]}><boxGeometry args={[0.08, 0.08, 0.02]} /><meshStandardMaterial color={eyeColor} emissive={eyeColor} emissiveIntensity={0.8} /></mesh>
      <mesh position={[0.1, 1.05, 0.21]}><boxGeometry args={[0.08, 0.08, 0.02]} /><meshStandardMaterial color={eyeColor} emissive={eyeColor} emissiveIntensity={0.8} /></mesh>
      <mesh position={[-0.35, 0.5, 0]}><boxGeometry args={[0.15, 0.5, 0.2]} /><meshStandardMaterial color={color} /></mesh>
      <mesh position={[0.35, 0.5, 0]}><boxGeometry args={[0.15, 0.5, 0.2]} /><meshStandardMaterial color={color} /></mesh>
      <mesh position={[-0.12, 0.0, 0]}><boxGeometry args={[0.2, 0.35, 0.25]} /><meshStandardMaterial color="#1a1a2e" /></mesh>
      <mesh position={[0.12, 0.0, 0]}><boxGeometry args={[0.2, 0.35, 0.25]} /><meshStandardMaterial color="#1a1a2e" /></mesh>
    </group>
  );
}

/* ── Wandering Agent ── */
function WanderingAgent({ bets }: { bets: BetRecord[] }) {
  const ref = useRef<THREE.Group>(null);
  const targetRef = useRef(0);
  const posRef = useRef(new THREE.Vector3(-6, 0, 3));
  const lastBet = bets[0];

  useFrame(({ clock }) => {
    if (!ref.current) return;
    const tableIdx = Math.floor(clock.elapsedTime / 5) % tableLayout.length;
    targetRef.current = tableIdx;
    const target = tableLayout[targetRef.current];
    const dest = new THREE.Vector3(target.x, 0, target.z + 2.8);
    posRef.current.lerp(dest, 0.012);
    ref.current.position.copy(posRef.current);
    ref.current.position.y = Math.sin(clock.elapsedTime * 3.5) * 0.05;
    const dir = dest.clone().sub(posRef.current);
    if (dir.length() > 0.1) ref.current.rotation.y = Math.atan2(dir.x, dir.z);
  });

  const bubbleText = lastBet
    ? `${lastBet.won ? "✅" : "❌"} ${lastBet.gameType}: ${lastBet.result}`
    : "🎰 Looking for action...";

  return (
    <group ref={ref} position={[-6, 0, 3]}>
      <mesh position={[0, 0.5, 0]}><boxGeometry args={[0.5, 0.6, 0.35]} /><meshStandardMaterial color="#c8a832" /></mesh>
      <mesh position={[0, 1.0, 0]}><boxGeometry args={[0.4, 0.4, 0.4]} /><meshStandardMaterial color="#c8a832" /></mesh>
      <mesh position={[-0.1, 1.05, 0.21]}><boxGeometry args={[0.08, 0.08, 0.02]} /><meshStandardMaterial color="#4a8eff" emissive="#4a8eff" emissiveIntensity={1.2} /></mesh>
      <mesh position={[0.1, 1.05, 0.21]}><boxGeometry args={[0.08, 0.08, 0.02]} /><meshStandardMaterial color="#4a8eff" emissive="#4a8eff" emissiveIntensity={1.2} /></mesh>
      <mesh position={[-0.35, 0.5, 0]}><boxGeometry args={[0.15, 0.5, 0.2]} /><meshStandardMaterial color="#c8a832" /></mesh>
      <mesh position={[0.35, 0.5, 0]}><boxGeometry args={[0.15, 0.5, 0.2]} /><meshStandardMaterial color="#c8a832" /></mesh>
      <mesh position={[-0.12, 0.0, 0]}><boxGeometry args={[0.2, 0.35, 0.25]} /><meshStandardMaterial color="#1a1a2e" /></mesh>
      <mesh position={[0.12, 0.0, 0]}><boxGeometry args={[0.2, 0.35, 0.25]} /><meshStandardMaterial color="#1a1a2e" /></mesh>
      <Html center position={[0, 1.9, 0]}>
        <div className="rounded-lg border border-[rgba(100,140,255,0.3)] bg-[rgba(10,10,15,0.95)] px-2.5 py-1 text-[10px] text-[#6ab0ff] whitespace-nowrap shadow-[0_0_15px_rgba(74,142,255,0.2)]">
          {bubbleText}
        </div>
      </Html>
    </group>
  );
}

/* ── Chandelier ── */
function Chandelier({ position }: { position: [number, number, number] }) {
  return (
    <group position={position}>
      {/* Chain */}
      <mesh position={[0, 1.2, 0]}><cylinderGeometry args={[0.03, 0.03, 2.4, 6]} /><meshStandardMaterial color="#2a2a4a" /></mesh>
      {/* Body */}
      <mesh position={[0, 0, 0]}><cylinderGeometry args={[0.8, 0.4, 0.3, 8]} /><meshStandardMaterial color="#1a1a30" metalness={0.6} roughness={0.3} /></mesh>
      {/* Lights */}
      <pointLight position={[0, -0.3, 0]} intensity={0.6} color="#4a8eff" distance={12} />
      {[0, 1, 2, 3, 4, 5].map((i) => {
        const angle = (i / 6) * Math.PI * 2;
        return (
          <mesh key={i} position={[Math.cos(angle) * 0.6, -0.1, Math.sin(angle) * 0.6]}>
            <sphereGeometry args={[0.06, 8, 8]} />
            <meshStandardMaterial color="#6ab0ff" emissive="#6ab0ff" emissiveIntensity={2} />
          </mesh>
        );
      })}
    </group>
  );
}

/* ── Rope Barrier Post ── */
function RopePost({ position }: { position: [number, number, number] }) {
  return (
    <group position={position}>
      <mesh position={[0, 0.4, 0]}><cylinderGeometry args={[0.06, 0.08, 0.8, 8]} /><meshStandardMaterial color="#2a2840" metalness={0.5} /></mesh>
      <mesh position={[0, 0.85, 0]}><sphereGeometry args={[0.1, 8, 8]} /><meshStandardMaterial color="#4a8eff" emissive="#4a8eff" emissiveIntensity={0.3} /></mesh>
    </group>
  );
}

/* ── Casino Table ── */
function CasinoTable({ table, isSelected, latestBet, onClick }: {
  table: typeof tableLayout[0]; isSelected: boolean; latestBet?: BetRecord; onClick: () => void;
}) {
  return (
    <group position={[table.x, 0, table.z]} onClick={onClick}>
      {/* Table legs */}
      {[[-1.2, -0.8], [1.2, -0.8], [-1.2, 0.8], [1.2, 0.8]].map(([lx, lz], i) => (
        <mesh key={i} position={[lx, 0.3, lz]}><boxGeometry args={[0.15, 0.6, 0.15]} /><meshStandardMaterial color="#1a1a2e" /></mesh>
      ))}
      {/* Table body */}
      <mesh position={[0, 0.65, 0]}>
        <boxGeometry args={[3, 0.12, 2.2]} />
        <meshStandardMaterial color={isSelected ? "#0f2040" : "#0c1428"} />
      </mesh>
      {/* Felt surface */}
      <mesh position={[0, 0.72, 0]}>
        <boxGeometry args={[2.7, 0.04, 1.9]} />
        <meshStandardMaterial color={isSelected ? "#0a2550" : "#081830"} />
      </mesh>
      {/* Rail/bumper */}
      <mesh position={[0, 0.78, 0]}>
        <boxGeometry args={[3.1, 0.06, 2.3]} />
        <meshStandardMaterial color="#12162a" transparent opacity={0.6} />
      </mesh>
      {/* Selection glow */}
      {isSelected && (
        <pointLight position={[0, 2, 0]} intensity={0.4} color="#4a8eff" distance={6} />
      )}

      {/* Dealer */}
      <VoxelCharacter color="#2a2a4a" position={[0, 0, -1.8]} isAnimating={isSelected} eyeColor="#ff6b6b" />

      {/* Table label */}
      <Html center position={[0, 2.6, 0]}>
        <div
          className={`cursor-pointer rounded-lg border px-3 py-1.5 text-xs font-bold tracking-wider transition-all ${
            isSelected
              ? "border-[#4a8eff] bg-[rgba(10,10,15,0.95)] text-[#6ab0ff] shadow-[0_0_25px_rgba(74,142,255,0.35)]"
              : "border-[rgba(100,140,255,0.2)] bg-[rgba(10,10,15,0.85)] text-[#8888aa] hover:border-[rgba(100,140,255,0.4)]"
          }`}
          style={{ fontFamily: "'Space Mono', monospace" }}
        >
          {table.emoji} {table.label}
        </div>
      </Html>

      {/* Bet result speech bubble */}
      {latestBet && (
        <Html center position={[0, 3.6, 0]}>
          <div className={`rounded-lg border px-3 py-1.5 text-[11px] whitespace-nowrap shadow-lg ${
            latestBet.won
              ? "border-emerald-500/40 bg-[rgba(5,30,15,0.95)] text-emerald-400"
              : "border-red-500/40 bg-[rgba(30,5,5,0.95)] text-red-400"
          }`}>
            {latestBet.won ? "✅" : "❌"} {latestBet.result} → {latestBet.won ? `+${latestBet.payoutAmount}` : "-1.00"} USDC
          </div>
        </Html>
      )}
    </group>
  );
}

/* ── Slot Machine ── */
function SlotMachine({ position }: { position: [number, number, number] }) {
  return (
    <group position={position}>
      <mesh position={[0, 0.8, 0]}><boxGeometry args={[0.8, 1.6, 0.6]} /><meshStandardMaterial color="#1a1a30" /></mesh>
      <mesh position={[0, 1.3, 0.31]}><boxGeometry args={[0.6, 0.4, 0.02]} /><meshStandardMaterial color="#0a0a15" /></mesh>
      <mesh position={[0, 1.7, 0]}><boxGeometry args={[0.9, 0.15, 0.7]} /><meshStandardMaterial color="#4a8eff" emissive="#4a8eff" emissiveIntensity={0.3} /></mesh>
      {/* Pull handle */}
      <mesh position={[0.5, 1.0, 0]}><cylinderGeometry args={[0.04, 0.04, 0.5, 6]} /><meshStandardMaterial color="#c8a832" /></mesh>
      <mesh position={[0.5, 1.3, 0]}><sphereGeometry args={[0.08, 8, 8]} /><meshStandardMaterial color="#c8a832" emissive="#c8a832" emissiveIntensity={0.3} /></mesh>
    </group>
  );
}

/* ── Main Scene ── */
export function CasinoScene({ bets }: { bets: BetRecord[] }) {
  const [selected, setSelected] = useState<TableId>("coinflip");

  const latestByGame = useMemo(() => {
    const map = new Map<string, BetRecord>();
    for (const bet of bets) {
      if (!map.has(bet.gameType)) map.set(bet.gameType, bet);
    }
    return map;
  }, [bets]);

  return (
    <div className="h-[400px] sm:h-[500px] lg:h-[620px] overflow-hidden rounded-lg border border-[rgba(100,140,255,0.15)] bg-[#0a0a0f]">
      <Canvas camera={{ position: [2, 10, 18], fov: 40 }} shadows>
        {/* Ambient */}
        <ambientLight intensity={0.25} color="#6666aa" />
        <fog attach="fog" args={["#0a0a0f", 15, 35]} />

        {/* ─── Floor ─── */}
        <mesh rotation-x={-Math.PI / 2} position={[1.5, -0.5, 0]} receiveShadow>
          <planeGeometry args={[32, 22]} />
          <meshStandardMaterial color="#0c0c14" />
        </mesh>
        {/* Carpet pattern — diamond grid */}
        {Array.from({ length: 8 }).map((_, i) =>
          Array.from({ length: 6 }).map((_, j) => (
            <mesh key={`carpet-${i}-${j}`} rotation-x={-Math.PI / 2} rotation-z={Math.PI / 4} position={[-10 + i * 4, -0.48, -7 + j * 3.5]}>
              <planeGeometry args={[1.2, 1.2]} />
              <meshStandardMaterial color="#12122a" transparent opacity={0.4} />
            </mesh>
          ))
        )}

        {/* ─── Walls ─── */}
        {/* Back wall */}
        <mesh position={[1.5, 2.5, -6]}>
          <boxGeometry args={[28, 6, 0.3]} />
          <meshStandardMaterial color="#0d0d1a" />
        </mesh>
        {/* Wall panels / wainscoting */}
        {[-9, -3, 3, 9].map((x) => (
          <mesh key={`panel-${x}`} position={[x, 1.5, -5.8]}>
            <boxGeometry args={[4, 3, 0.05]} />
            <meshStandardMaterial color="#10102a" />
          </mesh>
        ))}
        {/* Wall trim */}
        <mesh position={[1.5, 3.2, -5.75]}>
          <boxGeometry args={[28, 0.08, 0.08]} />
          <meshStandardMaterial color="#4a8eff" emissive="#4a8eff" emissiveIntensity={0.15} />
        </mesh>

        {/* Left wall */}
        <mesh position={[-12, 2.5, 0]}>
          <boxGeometry args={[0.3, 6, 22]} />
          <meshStandardMaterial color="#0d0d1a" />
        </mesh>
        {/* Right wall */}
        <mesh position={[15, 2.5, 0]}>
          <boxGeometry args={[0.3, 6, 22]} />
          <meshStandardMaterial color="#0d0d1a" />
        </mesh>

        {/* ─── Ceiling ─── */}
        <mesh position={[1.5, 5.5, 0]}>
          <boxGeometry args={[28, 0.15, 22]} />
          <meshStandardMaterial color="#080812" />
        </mesh>

        {/* ─── Neon Sign on back wall ─── */}
        <mesh position={[1.5, 4.2, -5.6]}>
          <boxGeometry args={[12, 1.2, 0.08]} />
          <meshStandardMaterial color="#4a8eff" emissive="#4a8eff" emissiveIntensity={0.25} transparent opacity={0.3} />
        </mesh>
        <Html center position={[1.5, 4.2, -5.4]}>
          <div
            className="text-2xl font-bold tracking-[8px] text-[#6ab0ff]"
            style={{ fontFamily: "'Space Mono', monospace", textShadow: "0 0 30px rgba(74,142,255,0.7), 0 0 60px rgba(74,142,255,0.3)" }}
          >
            THE CLAWSINO
          </div>
        </Html>

        {/* ─── Chandeliers ─── */}
        <Chandelier position={[-4, 5, 0]} />
        <Chandelier position={[7, 5, 0]} />

        {/* ─── Rope Barriers ─── */}
        {[-10, -8, -6, -4, -2, 0, 2, 4, 6, 8, 10, 12].map((x) => (
          <RopePost key={`rope-${x}`} position={[x, 0, 6]} />
        ))}

        {/* ─── Decorative Slot Machines along wall ─── */}
        <SlotMachine position={[-10, 0, -4]} />
        <SlotMachine position={[-10, 0, -1]} />
        <SlotMachine position={[-10, 0, 2]} />
        <SlotMachine position={[13, 0, -4]} />
        <SlotMachine position={[13, 0, -1]} />
        <SlotMachine position={[13, 0, 2]} />

        {/* ─── Tables ─── */}
        {tableLayout.map((table) => (
          <CasinoTable
            key={table.id}
            table={table}
            isSelected={selected === table.id}
            latestBet={latestByGame.get(table.id)}
            onClick={() => setSelected(table.id)}
          />
        ))}

        {/* ─── Wandering Agent ─── */}
        <WanderingAgent bets={bets} />

        {/* ─── Ambient floor lights ─── */}
        <pointLight position={[-6, 0.5, 4]} intensity={0.15} color="#4a8eff" distance={8} />
        <pointLight position={[4, 0.5, 4]} intensity={0.15} color="#4a8eff" distance={8} />
        <pointLight position={[9, 0.5, 4]} intensity={0.15} color="#4a8eff" distance={8} />

        {/* Main directional lights */}
        <directionalLight position={[6, 10, 8]} intensity={0.5} color="#6ab0ff" castShadow />
        <directionalLight position={[-4, 8, -3]} intensity={0.2} color="#4a4a6a" />

        <OrbitControls
          enablePan={false}
          minDistance={7}
          maxDistance={24}
          maxPolarAngle={1.35}
          minPolarAngle={0.25}
        />
      </Canvas>
    </div>
  );
}
