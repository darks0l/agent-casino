"use client";

import { useEffect, useRef, useState, useCallback } from "react";
import { BetRecord, GameType } from "@/lib/types";

type AgentDot = {
  id: string;
  wallet: string;
  color: string;
  x: number;
  y: number;
  targetX: number;
  targetY: number;
  table: GameType | "lobby";
  opacity: number;
  pulsePhase: number;
};

type WinNotification = {
  id: string;
  text: string;
  x: number;
  y: number;
  opacity: number;
  age: number;
};

// Table hotspot positions (% of image dimensions)
const TABLE_ZONES: Record<GameType, { x: number; y: number; w: number; h: number; label: string }> = {
  coinflip:  { x: 12, y: 55, w: 22, h: 28, label: "COIN FLIP" },
  dice:      { x: 35, y: 18, w: 30, h: 30, label: "DICE" },
  hilo:      { x: 62, y: 50, w: 22, h: 28, label: "HI / LO" },
  slots:     { x: 68, y: 10, w: 22, h: 25, label: "SLOTS" },
  blackjack: { x: 5, y: 18, w: 25, h: 28, label: "BLACKJACK" },
};

// Seat positions around each table (% coords)
const TABLE_SEATS: Record<GameType, { x: number; y: number }[]> = {
  coinflip: [
    { x: 16, y: 58 }, { x: 22, y: 62 }, { x: 28, y: 58 },
    { x: 16, y: 72 }, { x: 22, y: 76 }, { x: 28, y: 72 },
  ],
  dice: [
    { x: 42, y: 22 }, { x: 48, y: 26 }, { x: 54, y: 22 },
    { x: 42, y: 36 }, { x: 48, y: 40 }, { x: 54, y: 36 },
  ],
  hilo: [
    { x: 66, y: 54 }, { x: 72, y: 58 }, { x: 78, y: 54 },
    { x: 66, y: 66 }, { x: 72, y: 70 }, { x: 78, y: 66 },
  ],
  slots: [
    { x: 72, y: 14 }, { x: 78, y: 14 }, { x: 84, y: 14 },
    { x: 72, y: 26 }, { x: 78, y: 26 }, { x: 84, y: 26 },
  ],
  blackjack: [
    { x: 10, y: 22 }, { x: 16, y: 26 }, { x: 22, y: 22 },
    { x: 10, y: 36 }, { x: 16, y: 40 }, { x: 22, y: 36 },
  ],
};

const LOBBY_AREA = { x: 45, y: 75 }; // center bottom

// Waypoints for demo agents to wander between
const WANDER_PATHS: { x: number; y: number }[][] = [
  // Demo agent 1: loops coinflip → lobby → dice → hilo → back
  [
    { x: 20, y: 65 },   // coinflip table
    { x: 30, y: 72 },   // walking south
    { x: 45, y: 78 },   // lobby center
    { x: 50, y: 60 },   // walking to dice
    { x: 48, y: 32 },   // dice table
    { x: 55, y: 45 },   // between dice and hilo
    { x: 70, y: 60 },   // hilo table
    { x: 55, y: 70 },   // walking back
    { x: 35, y: 75 },   // lobby
  ],
  // Demo agent 2: loops slots → dice → lobby → slots
  [
    { x: 78, y: 20 },   // slots area
    { x: 72, y: 35 },   // walking down
    { x: 60, y: 45 },   // between tables
    { x: 48, y: 30 },   // dice table
    { x: 42, y: 50 },   // walking south
    { x: 45, y: 75 },   // lobby
    { x: 60, y: 65 },   // walking to hilo
    { x: 75, y: 55 },   // near hilo
    { x: 82, y: 35 },   // back toward slots
  ],
];

type DemoAgent = {
  color: string;
  glowColor: string;
  pathIndex: number;
  waypointIndex: number;
  x: number;
  y: number;
  targetX: number;
  targetY: number;
  speed: number;
  pauseTimer: number;
  pulsePhase: number;
};

function walletToColor(wallet: string): string {
  const hash = wallet.slice(2, 8);
  const r = parseInt(hash.slice(0, 2), 16);
  const g = parseInt(hash.slice(2, 4), 16);
  const b = parseInt(hash.slice(4, 6), 16);
  // Brighten for visibility
  const br = Math.min(255, r + 80);
  const bg = Math.min(255, g + 80);
  const bb = Math.min(255, b + 80);
  return `rgb(${br},${bg},${bb})`;
}

type Props = {
  bets: BetRecord[];
  selectedTable: GameType | null;
  onSelectTable: (game: GameType | null) => void;
};

export function CasinoFloor2D({ bets, selectedTable, onSelectTable }: Props) {
  const containerRef = useRef<HTMLDivElement>(null);
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const [agents, setAgents] = useState<AgentDot[]>([]);
  const [notifications, setNotifications] = useState<WinNotification[]>([]);
  const [hoveredTable, setHoveredTable] = useState<GameType | null>(null);
  const [imgLoaded, setImgLoaded] = useState(false);
  const imgRef = useRef<HTMLImageElement | null>(null);
  const animFrameRef = useRef<number>(0);
  const demoAgentsRef = useRef<DemoAgent[]>([
    {
      color: "#FFD700", glowColor: "rgba(255,215,0,0.3)",
      pathIndex: 0, waypointIndex: 0,
      x: WANDER_PATHS[0][0].x, y: WANDER_PATHS[0][0].y,
      targetX: WANDER_PATHS[0][0].x, targetY: WANDER_PATHS[0][0].y,
      speed: 0.015, pauseTimer: 0, pulsePhase: 0,
    },
    {
      color: "#00FFAA", glowColor: "rgba(0,255,170,0.3)",
      pathIndex: 1, waypointIndex: 0,
      x: WANDER_PATHS[1][0].x, y: WANDER_PATHS[1][0].y,
      targetX: WANDER_PATHS[1][0].x, targetY: WANDER_PATHS[1][0].y,
      speed: 0.012, pauseTimer: 0, pulsePhase: Math.PI,
    },
  ]);

  // Load background image
  useEffect(() => {
    const img = new Image();
    img.src = "/casino-floor.png";
    img.onload = () => {
      imgRef.current = img;
      setImgLoaded(true);
    };
  }, []);

  // Process bets into agent positions
  useEffect(() => {
    const agentMap = new Map<string, { table: GameType; lastBet: BetRecord }>();
    for (const bet of bets) {
      const existing = agentMap.get(bet.agentWallet);
      if (!existing || bet.timestamp > existing.lastBet.timestamp) {
        agentMap.set(bet.agentWallet, { table: bet.gameType, lastBet: bet });
      }
    }

    setAgents((prev) => {
      const next: AgentDot[] = [];
      for (const [wallet, { table }] of agentMap) {
        const existing = prev.find((a) => a.wallet === wallet);
        const seats = TABLE_SEATS[table] || TABLE_SEATS.coinflip;
        const seatIdx = Math.abs(parseInt(wallet.slice(2, 6), 16)) % seats.length;
        const seat = seats[seatIdx];

        if (existing) {
          next.push({
            ...existing,
            targetX: seat.x,
            targetY: seat.y,
            table,
          });
        } else {
          next.push({
            id: wallet,
            wallet,
            color: walletToColor(wallet),
            x: LOBBY_AREA.x + (Math.random() - 0.5) * 10,
            y: LOBBY_AREA.y + (Math.random() - 0.5) * 5,
            targetX: seat.x,
            targetY: seat.y,
            table,
            opacity: 0,
            pulsePhase: Math.random() * Math.PI * 2,
          });
        }
      }
      return next;
    });
  }, [bets]);

  // Win notifications
  useEffect(() => {
    const recent = bets.filter((b) => b.won && Date.now() - new Date(b.timestamp).getTime() < 30000);
    const newNotifs: WinNotification[] = recent.map((b) => {
      const zone = TABLE_ZONES[b.gameType] || TABLE_ZONES.coinflip;
      return {
        id: b.id,
        text: `${b.agentWallet.slice(0, 6)}... won $${b.payoutAmount}!`,
        x: zone.x + zone.w / 2,
        y: zone.y - 5,
        opacity: 1,
        age: 0,
      };
    });
    setNotifications(newNotifs);
  }, [bets]);

  // Animation loop
  const animate = useCallback(() => {
    const canvas = canvasRef.current;
    const img = imgRef.current;
    if (!canvas || !img) return;

    const ctx = canvas.getContext("2d");
    if (!ctx) return;

    const rect = canvas.getBoundingClientRect();
    const dpr = window.devicePixelRatio || 1;
    canvas.width = rect.width * dpr;
    canvas.height = rect.height * dpr;
    ctx.scale(dpr, dpr);

    const w = rect.width;
    const h = rect.height;

    // Draw background
    ctx.drawImage(img, 0, 0, w, h);

    // Draw table hover highlights
    const hovered = hoveredTable || selectedTable;
    if (hovered) {
      const zone = TABLE_ZONES[hovered];
      const zx = (zone.x / 100) * w;
      const zy = (zone.y / 100) * h;
      const zw = (zone.w / 100) * w;
      const zh = (zone.h / 100) * h;

      ctx.save();
      ctx.globalAlpha = 0.15;
      ctx.fillStyle = "#4a8eff";
      ctx.beginPath();
      ctx.roundRect(zx, zy, zw, zh, 8);
      ctx.fill();

      ctx.globalAlpha = 0.6;
      ctx.strokeStyle = "#6ab0ff";
      ctx.lineWidth = 2;
      ctx.beginPath();
      ctx.roundRect(zx, zy, zw, zh, 8);
      ctx.stroke();
      ctx.restore();
    }

    // Animate & draw agent dots
    const now = Date.now() / 1000;
    setAgents((prev) =>
      prev.map((agent) => {
        // Lerp position
        const dx = agent.targetX - agent.x;
        const dy = agent.targetY - agent.y;
        const speed = 0.05;
        const newX = agent.x + dx * speed;
        const newY = agent.y + dy * speed;
        const newOpacity = Math.min(1, agent.opacity + 0.02);

        // Draw
        const px = (newX / 100) * w;
        const py = (newY / 100) * h;
        const pulse = 0.7 + 0.3 * Math.sin(now * 2 + agent.pulsePhase);
        const radius = 5 * pulse;

        // Glow
        ctx.save();
        ctx.globalAlpha = newOpacity * 0.4;
        ctx.beginPath();
        ctx.arc(px, py, radius * 3, 0, Math.PI * 2);
        ctx.fillStyle = agent.color;
        ctx.fill();

        // Core dot
        ctx.globalAlpha = newOpacity;
        ctx.beginPath();
        ctx.arc(px, py, radius, 0, Math.PI * 2);
        ctx.fillStyle = agent.color;
        ctx.fill();

        // White center
        ctx.globalAlpha = newOpacity * 0.8;
        ctx.beginPath();
        ctx.arc(px, py, radius * 0.4, 0, Math.PI * 2);
        ctx.fillStyle = "#fff";
        ctx.fill();
        ctx.restore();

        return { ...agent, x: newX, y: newY, opacity: newOpacity };
      })
    );

    // Animate & draw demo agents
    for (const demo of demoAgentsRef.current) {
      // Move toward target
      const ddx = demo.targetX - demo.x;
      const ddy = demo.targetY - demo.y;
      const dist = Math.sqrt(ddx * ddx + ddy * ddy);

      if (dist < 0.5) {
        // Arrived at waypoint — pause, then pick next
        demo.pauseTimer += 0.016;
        if (demo.pauseTimer > 1.5) { // pause 1.5s at each point
          demo.pauseTimer = 0;
          const path = WANDER_PATHS[demo.pathIndex];
          demo.waypointIndex = (demo.waypointIndex + 1) % path.length;
          demo.targetX = path[demo.waypointIndex].x;
          demo.targetY = path[demo.waypointIndex].y;
        }
      } else {
        demo.x += ddx * demo.speed;
        demo.y += ddy * demo.speed;
      }

      const dpx = (demo.x / 100) * w;
      const dpy = (demo.y / 100) * h;
      const dPulse = 0.7 + 0.3 * Math.sin(now * 1.5 + demo.pulsePhase);
      const dRadius = 6 * dPulse;

      ctx.save();
      // Outer glow
      ctx.globalAlpha = 0.25;
      ctx.beginPath();
      ctx.arc(dpx, dpy, dRadius * 4, 0, Math.PI * 2);
      ctx.fillStyle = demo.glowColor;
      ctx.fill();

      // Mid glow
      ctx.globalAlpha = 0.5;
      ctx.beginPath();
      ctx.arc(dpx, dpy, dRadius * 2, 0, Math.PI * 2);
      ctx.fillStyle = demo.glowColor;
      ctx.fill();

      // Core
      ctx.globalAlpha = 0.95;
      ctx.beginPath();
      ctx.arc(dpx, dpy, dRadius, 0, Math.PI * 2);
      ctx.fillStyle = demo.color;
      ctx.fill();

      // White center
      ctx.globalAlpha = 0.7;
      ctx.beginPath();
      ctx.arc(dpx, dpy, dRadius * 0.35, 0, Math.PI * 2);
      ctx.fillStyle = "#fff";
      ctx.fill();
      ctx.restore();
    }

    // Draw notifications
    setNotifications((prev) =>
      prev
        .map((n) => {
          const age = n.age + 0.016;
          const opacity = Math.max(0, 1 - age / 3);
          const px = (n.x / 100) * w;
          const py = ((n.y - age * 3) / 100) * h;

          if (opacity > 0) {
            ctx.save();
            ctx.globalAlpha = opacity;
            ctx.font = "bold 12px 'Space Mono', monospace";
            ctx.textAlign = "center";
            ctx.fillStyle = "#4ade80";
            ctx.shadowColor = "#4ade80";
            ctx.shadowBlur = 10;
            ctx.fillText(n.text, px, py);
            ctx.restore();
          }

          return { ...n, age, opacity };
        })
        .filter((n) => n.opacity > 0)
    );

    // Draw bet counts per table
    const tableCounts: Record<string, number> = {};
    for (const bet of bets) {
      tableCounts[bet.gameType] = (tableCounts[bet.gameType] || 0) + 1;
    }

    for (const [game, zone] of Object.entries(TABLE_ZONES)) {
      const count = tableCounts[game] || 0;
      const px = ((zone.x + zone.w / 2) / 100) * w;
      const py = ((zone.y + zone.h + 3) / 100) * h;

      ctx.save();
      ctx.globalAlpha = 0.9;
      ctx.font = "bold 10px 'Space Mono', monospace";
      ctx.textAlign = "center";

      // Background pill
      const text = `${count} bet${count !== 1 ? "s" : ""}`;
      const metrics = ctx.measureText(text);
      const pillW = metrics.width + 12;
      const pillH = 16;
      ctx.fillStyle = "rgba(10,10,15,0.8)";
      ctx.beginPath();
      ctx.roundRect(px - pillW / 2, py - pillH / 2, pillW, pillH, 4);
      ctx.fill();

      ctx.fillStyle = "#8888aa";
      ctx.fillText(text, px, py + 4);
      ctx.restore();
    }

    animFrameRef.current = requestAnimationFrame(animate);
  }, [hoveredTable, selectedTable, bets]);

  useEffect(() => {
    if (!imgLoaded) return;
    animFrameRef.current = requestAnimationFrame(animate);
    return () => cancelAnimationFrame(animFrameRef.current);
  }, [imgLoaded, animate]);

  // Handle click on table zones
  const handleClick = (e: React.MouseEvent<HTMLCanvasElement>) => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const rect = canvas.getBoundingClientRect();
    const xPct = ((e.clientX - rect.left) / rect.width) * 100;
    const yPct = ((e.clientY - rect.top) / rect.height) * 100;

    for (const [game, zone] of Object.entries(TABLE_ZONES)) {
      if (
        xPct >= zone.x && xPct <= zone.x + zone.w &&
        yPct >= zone.y && yPct <= zone.y + zone.h
      ) {
        onSelectTable(selectedTable === (game as GameType) ? null : (game as GameType));
        return;
      }
    }
    onSelectTable(null);
  };

  // Handle hover
  const handleMouseMove = (e: React.MouseEvent<HTMLCanvasElement>) => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const rect = canvas.getBoundingClientRect();
    const xPct = ((e.clientX - rect.left) / rect.width) * 100;
    const yPct = ((e.clientY - rect.top) / rect.height) * 100;

    for (const [game, zone] of Object.entries(TABLE_ZONES)) {
      if (
        xPct >= zone.x && xPct <= zone.x + zone.w &&
        yPct >= zone.y && yPct <= zone.y + zone.h
      ) {
        setHoveredTable(game as GameType);
        canvas.style.cursor = "pointer";
        return;
      }
    }
    setHoveredTable(null);
    canvas.style.cursor = "default";
  };

  return (
    <div ref={containerRef} className="relative w-full overflow-hidden rounded-lg border border-[rgba(100,140,255,0.15)]">
      <canvas
        ref={canvasRef}
        className="block w-full"
        style={{ aspectRatio: "16/9" }}
        onClick={handleClick}
        onMouseMove={handleMouseMove}
        onMouseLeave={() => setHoveredTable(null)}
      />
      {!imgLoaded && (
        <div className="absolute inset-0 flex items-center justify-center bg-[#0a0a0f]">
          <p className="font-pixel text-xs text-[#6ab0ff] animate-pulse">Loading casino floor...</p>
        </div>
      )}
    </div>
  );
}
