"use client";

import { Canvas } from "@react-three/fiber";
import { OrbitControls, Html } from "@react-three/drei";
import { useMemo, useState } from "react";
import { BetRecord } from "@/lib/types";

type TableId = "coinflip" | "dice" | "hilo" | "slots";

const tableLayout: Array<{ id: TableId; x: number; z: number; label: string }> = [
  { id: "coinflip", x: -5, z: -2, label: "Coin Flip" },
  { id: "dice", x: 0, z: -2, label: "Dice" },
  { id: "hilo", x: 5, z: -2, label: "Hi-Lo" },
  { id: "slots", x: 0, z: 4, label: "Slots" }
];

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

  const cameraPos =
    selected === "slots" ? [5, 14, 15] : selected === "hilo" ? [11, 13, 11] : [8, 12, 16];

  return (
    <div className="hidden h-[560px] overflow-hidden rounded-lg border border-amber-700/30 bg-[#00131a] lg:block">
      <Canvas camera={{ position: cameraPos as [number, number, number], fov: 45 }}>
        <ambientLight intensity={0.8} />
        <directionalLight position={[8, 10, 5]} intensity={1.2} color="#ffd36b" />
        <directionalLight position={[-8, 6, -4]} intensity={0.4} color="#88a4aa" />

        <mesh rotation-x={-Math.PI / 2} position={[0, -0.5, 0]} receiveShadow>
          <planeGeometry args={[35, 24]} />
          <meshStandardMaterial color="#08232b" />
        </mesh>

        {tableLayout.map((table) => (
          <group
            key={table.id}
            position={[table.x, 0, table.z]}
            onClick={() => {
              setSelected(table.id);
            }}
          >
            <mesh position={[0, 0.6, 0]}>
              <boxGeometry args={[3.4, 1.2, 2.4]} />
              <meshStandardMaterial color={selected === table.id ? "#b58900" : "#36535c"} />
            </mesh>
            <mesh position={[0, 1.3, 0]}>
              <boxGeometry args={[3, 0.1, 2]} />
              <meshStandardMaterial color="#152e35" />
            </mesh>
            <Html center position={[0, 2.2, 0]}>
              <div className="rounded border border-amber-700/40 bg-[#00131a]/90 px-2 py-1 text-[10px] text-amber-300">
                {table.label}
              </div>
            </Html>
            {latestByGame.get(table.id) ? (
              <Html center position={[0, 3.2, 0]}>
                <div className="max-w-[180px] rounded border border-amber-600/35 bg-black/80 px-2 py-1 text-[10px] text-slate-100">
                  {latestByGame.get(table.id)?.result} |{" "}
                  {latestByGame.get(table.id)?.won ? "WIN" : "LOSS"}
                </div>
              </Html>
            ) : null}
          </group>
        ))}

        {bets.slice(0, 8).map((bet, idx) => {
          const table = tableLayout.find((t) => t.id === bet.gameType) ?? tableLayout[0];
          const offset = (idx % 3) - 1;
          return (
            <group key={bet.id} position={[table.x + offset * 0.9, 0.25, table.z + 3 + idx * 0.35]}>
              <mesh>
                <boxGeometry args={[0.55, 0.8, 0.55]} />
                <meshStandardMaterial color={bet.won ? "#b58900" : "#7a2f2f"} />
              </mesh>
              <Html center position={[0, 1.2, 0]}>
                <div className="rounded border border-amber-700/30 bg-black/80 px-2 py-1 text-[10px] text-slate-100">
                  {bet.gameType}: {bet.won ? "+" : ""}
                  {bet.payoutAmount}
                </div>
              </Html>
            </group>
          );
        })}

        <mesh position={[0, 1.1, 8]}>
          <boxGeometry args={[8, 2.5, 0.5]} />
          <meshStandardMaterial color="#1d2f36" />
        </mesh>
        <mesh position={[0, 2.2, 7.8]}>
          <boxGeometry args={[6.8, 0.9, 0.1]} />
          <meshStandardMaterial color="#b58900" />
        </mesh>
        <OrbitControls enablePan={false} minDistance={8} maxDistance={20} maxPolarAngle={1.25} />
      </Canvas>
    </div>
  );
}
