"use client";

import { Canvas, useFrame } from "@react-three/fiber";
import { OrbitControls, Html } from "@react-three/drei";
import { useMemo, useRef, useState } from "react";
import { BetRecord } from "@/lib/types";
import * as THREE from "three";

type TableId = "coinflip" | "dice" | "hilo" | "slots";

const tableLayout: Array<{ id: TableId; x: number; z: number; label: string; emoji: string }> = [
  { id: "coinflip", x: -6, z: -2, label: "Coin Flip", emoji: "🪙" },
  { id: "dice", x: -1, z: -2, label: "Dice", emoji: "🎲" },
  { id: "hilo", x: 4, z: -2, label: "Hi-Lo", emoji: "🃏" },
  { id: "slots", x: 9, z: -2, label: "Slots", emoji: "🎰" },
];

/* ── Voxel character (pixel block figure) ── */
function VoxelCharacter({ color, position, isAnimating }: { color: string; position: [number, number, number]; isAnimating?: boolean }) {
  const ref = useRef<THREE.Group>(null);

  useFrame(({ clock }) => {
    if (ref.current && isAnimating) {
      // Gentle bobbing animation
      ref.current.position.y = position[1] + Math.sin(clock.elapsedTime * 2) * 0.08;
    }
  });

  return (
    <group ref={ref} position={position}>
      {/* Body */}
      <mesh position={[0, 0.5, 0]}>
        <boxGeometry args={[0.5, 0.6, 0.35]} />
        <meshStandardMaterial color={color} />
      </mesh>
      {/* Head */}
      <mesh position={[0, 1.0, 0]}>
        <boxGeometry args={[0.4, 0.4, 0.4]} />
        <meshStandardMaterial color={color} />
      </mesh>
      {/* Eyes */}
      <mesh position={[-0.1, 1.05, 0.21]}>
        <boxGeometry args={[0.08, 0.08, 0.02]} />
        <meshStandardMaterial color="#6ab0ff" emissive="#6ab0ff" emissiveIntensity={0.8} />
      </mesh>
      <mesh position={[0.1, 1.05, 0.21]}>
        <boxGeometry args={[0.08, 0.08, 0.02]} />
        <meshStandardMaterial color="#6ab0ff" emissive="#6ab0ff" emissiveIntensity={0.8} />
      </mesh>
      {/* Arms */}
      <mesh position={[-0.35, 0.5, 0]}>
        <boxGeometry args={[0.15, 0.5, 0.2]} />
        <meshStandardMaterial color={color} />
      </mesh>
      <mesh position={[0.35, 0.5, 0]}>
        <boxGeometry args={[0.15, 0.5, 0.2]} />
        <meshStandardMaterial color={color} />
      </mesh>
      {/* Legs */}
      <mesh position={[-0.12, 0.0, 0]}>
        <boxGeometry args={[0.2, 0.35, 0.25]} />
        <meshStandardMaterial color="#1a1a2e" />
      </mesh>
      <mesh position={[0.12, 0.0, 0]}>
        <boxGeometry args={[0.2, 0.35, 0.25]} />
        <meshStandardMaterial color="#1a1a2e" />
      </mesh>
    </group>
  );
}

/* ── Wandering agent that moves between tables ── */
function WanderingAgent({ bets }: { bets: BetRecord[] }) {
  const ref = useRef<THREE.Group>(null);
  const targetRef = useRef(0);
  const posRef = useRef(new THREE.Vector3(-6, 0, 2));

  useFrame(({ clock }) => {
    if (!ref.current) return;

    // Switch target table every 4 seconds
    const tableIdx = Math.floor(clock.elapsedTime / 4) % tableLayout.length;
    if (tableIdx !== targetRef.current) {
      targetRef.current = tableIdx;
    }

    const target = tableLayout[targetRef.current];
    const dest = new THREE.Vector3(target.x, 0, target.z + 2.5);

    // Lerp toward target
    posRef.current.lerp(dest, 0.015);
    ref.current.position.copy(posRef.current);

    // Bob while walking
    ref.current.position.y = Math.sin(clock.elapsedTime * 4) * 0.06;

    // Face direction of movement
    const dir = dest.clone().sub(posRef.current);
    if (dir.length() > 0.1) {
      ref.current.rotation.y = Math.atan2(dir.x, dir.z);
    }
  });

  return (
    <group ref={ref} position={[-6, 0, 2]}>
      {/* Agent body — gold (DARKSOL branded) */}
      <mesh position={[0, 0.5, 0]}>
        <boxGeometry args={[0.5, 0.6, 0.35]} />
        <meshStandardMaterial color="#c8a832" />
      </mesh>
      <mesh position={[0, 1.0, 0]}>
        <boxGeometry args={[0.4, 0.4, 0.4]} />
        <meshStandardMaterial color="#c8a832" />
      </mesh>
      {/* Blue glowing eyes */}
      <mesh position={[-0.1, 1.05, 0.21]}>
        <boxGeometry args={[0.08, 0.08, 0.02]} />
        <meshStandardMaterial color="#4a8eff" emissive="#4a8eff" emissiveIntensity={1.2} />
      </mesh>
      <mesh position={[0.1, 1.05, 0.21]}>
        <boxGeometry args={[0.08, 0.08, 0.02]} />
        <meshStandardMaterial color="#4a8eff" emissive="#4a8eff" emissiveIntensity={1.2} />
      </mesh>
      {/* Arms */}
      <mesh position={[-0.35, 0.5, 0]}>
        <boxGeometry args={[0.15, 0.5, 0.2]} />
        <meshStandardMaterial color="#c8a832" />
      </mesh>
      <mesh position={[0.35, 0.5, 0]}>
        <boxGeometry args={[0.15, 0.5, 0.2]} />
        <meshStandardMaterial color="#c8a832" />
      </mesh>
      <mesh position={[-0.12, 0.0, 0]}>
        <boxGeometry args={[0.2, 0.35, 0.25]} />
        <meshStandardMaterial color="#1a1a2e" />
      </mesh>
      <mesh position={[0.12, 0.0, 0]}>
        <boxGeometry args={[0.2, 0.35, 0.25]} />
        <meshStandardMaterial color="#1a1a2e" />
      </mesh>

      {/* Speech bubble */}
      <Html center position={[0, 1.8, 0]}>
        <div className="animate-pulse rounded-lg border border-[rgba(100,140,255,0.3)] bg-[rgba(10,10,15,0.95)] px-2 py-1 text-[10px] text-[#6ab0ff] whitespace-nowrap shadow-[0_0_15px_rgba(74,142,255,0.2)]">
          🎰 Looking for a table...
        </div>
      </Html>
    </group>
  );
}

/* ── Casino Table ── */
function CasinoTable({ table, isSelected, latestBet, onClick }: {
  table: typeof tableLayout[0];
  isSelected: boolean;
  latestBet?: BetRecord;
  onClick: () => void;
}) {
  return (
    <group position={[table.x, 0, table.z]} onClick={onClick}>
      {/* Table base */}
      <mesh position={[0, 0.4, 0]}>
        <boxGeometry args={[3, 0.8, 2.2]} />
        <meshStandardMaterial color={isSelected ? "#1a2a4a" : "#12162a"} />
      </mesh>
      {/* Table top — felt */}
      <mesh position={[0, 0.85, 0]}>
        <boxGeometry args={[2.8, 0.08, 2]} />
        <meshStandardMaterial color={isSelected ? "#0d2847" : "#0a1a30"} />
      </mesh>
      {/* Blue glow edge when selected */}
      {isSelected && (
        <mesh position={[0, 0.4, 0]}>
          <boxGeometry args={[3.1, 0.82, 2.3]} />
          <meshStandardMaterial color="#4a8eff" transparent opacity={0.08} />
        </mesh>
      )}

      {/* Dealer character behind table */}
      <VoxelCharacter
        color="#2a2a4a"
        position={[0, 0, -1.8]}
        isAnimating={isSelected}
      />

      {/* Table label */}
      <Html center position={[0, 2.4, 0]}>
        <div
          className={`cursor-pointer rounded border px-3 py-1.5 text-xs font-bold tracking-wider transition-all ${
            isSelected
              ? "border-[#4a8eff] bg-[rgba(10,10,15,0.95)] text-[#6ab0ff] shadow-[0_0_20px_rgba(74,142,255,0.3)]"
              : "border-[rgba(100,140,255,0.2)] bg-[rgba(10,10,15,0.85)] text-[#8888aa]"
          }`}
          style={{ fontFamily: "'Space Mono', monospace" }}
        >
          {table.emoji} {table.label}
        </div>
      </Html>

      {/* Latest bet result bubble */}
      {latestBet && (
        <Html center position={[0, 3.4, 0]}>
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

/* ── Main Scene ── */
export function CasinoScene({ bets }: { bets: BetRecord[] }) {
  const [selected, setSelected] = useState<TableId>("coinflip");

  const latestByGame = useMemo(() => {
    const map = new Map<string, BetRecord>();
    for (const bet of bets) {
      if (!map.has(bet.gameType)) {
        map.set(bet.gameType, bet);
      }
    }
    return map;
  }, [bets]);

  return (
    <div className="h-[500px] sm:h-[560px] lg:h-[620px] overflow-hidden rounded-lg border border-[rgba(100,140,255,0.15)] bg-[#0a0a0f]">
      <Canvas camera={{ position: [4, 12, 16], fov: 42 }} shadows>
        {/* Lighting — cool blue ambient + warm directional */}
        <ambientLight intensity={0.4} color="#8888cc" />
        <directionalLight position={[8, 12, 6]} intensity={0.9} color="#6ab0ff" castShadow />
        <directionalLight position={[-6, 8, -4]} intensity={0.3} color="#4a4a6a" />
        <pointLight position={[0, 6, 0]} intensity={0.5} color="#4a8eff" distance={20} />

        {/* Floor */}
        <mesh rotation-x={-Math.PI / 2} position={[1.5, -0.5, 0]} receiveShadow>
          <planeGeometry args={[30, 20]} />
          <meshStandardMaterial color="#08080d" />
        </mesh>

        {/* Floor grid lines for style */}
        {Array.from({ length: 7 }).map((_, i) => (
          <mesh key={`gridh-${i}`} rotation-x={-Math.PI / 2} position={[1.5, -0.49, -8 + i * 3]}>
            <planeGeometry args={[30, 0.02]} />
            <meshStandardMaterial color="#4a8eff" transparent opacity={0.08} />
          </mesh>
        ))}
        {Array.from({ length: 11 }).map((_, i) => (
          <mesh key={`gridv-${i}`} rotation-x={-Math.PI / 2} position={[-12 + i * 3, -0.49, 0]}>
            <planeGeometry args={[0.02, 20]} />
            <meshStandardMaterial color="#4a8eff" transparent opacity={0.08} />
          </mesh>
        ))}

        {/* Tables */}
        {tableLayout.map((table) => (
          <CasinoTable
            key={table.id}
            table={table}
            isSelected={selected === table.id}
            latestBet={latestByGame.get(table.id)}
            onClick={() => setSelected(table.id)}
          />
        ))}

        {/* Wandering agent */}
        <WanderingAgent bets={bets} />

        {/* Back wall */}
        <mesh position={[1.5, 2, -5]}>
          <boxGeometry args={[24, 5, 0.3]} />
          <meshStandardMaterial color="#0d0d18" />
        </mesh>
        {/* Neon sign on wall */}
        <mesh position={[1.5, 3.5, -4.8]}>
          <boxGeometry args={[10, 1, 0.05]} />
          <meshStandardMaterial color="#4a8eff" emissive="#4a8eff" emissiveIntensity={0.4} transparent opacity={0.6} />
        </mesh>
        <Html center position={[1.5, 3.5, -4.6]}>
          <div
            className="text-xl font-bold tracking-[6px] text-[#6ab0ff]"
            style={{ fontFamily: "'Space Mono', monospace", textShadow: "0 0 20px rgba(74,142,255,0.6)" }}
          >
            THE CLAWSINO
          </div>
        </Html>

        <OrbitControls
          enablePan={false}
          minDistance={8}
          maxDistance={22}
          maxPolarAngle={1.3}
          minPolarAngle={0.3}
        />
      </Canvas>
    </div>
  );
}
