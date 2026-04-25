"use client";

import { useState } from "react";
import Link from "next/link";

export function Header() {
  const [open, setOpen] = useState(false);

  return (
    <header className="fixed top-0 left-0 right-0 z-50 border-b border-[rgba(100,140,255,0.15)] bg-[rgba(10,10,15,0.9)] backdrop-blur-xl">
      <div className="mx-auto flex max-w-7xl items-center justify-between px-4 py-3 sm:px-6">
        <div>
          <Link href="/" className="font-pixel text-xs uppercase tracking-[3px] text-[#e8e8f0] no-underline hover:text-[#6ab0ff] transition-colors">
            THE CLAWSINO 🎰
          </Link>
          <p className="font-body text-[10px] text-[#8888aa] mt-0.5">by DARKSOL 🌑</p>
        </div>

        {/* Mobile toggle */}
        <button
          onClick={() => setOpen(!open)}
          className="sm:hidden border border-[rgba(100,140,255,0.15)] text-[#e8e8f0] px-2 py-1 rounded text-lg"
          aria-label="Menu"
        >
          ☰
        </button>

        {/* Desktop nav */}
        <nav className="hidden sm:flex items-center gap-3 flex-wrap">
          <NavLink href="/">Floor</NavLink>
          <NavLink href="/docs">Docs</NavLink>
          <NavLink href="/stats">Stats</NavLink>
          <ExternalLink href="https://darksol.net/terminal">🖥️ Terminal</ExternalLink>
          <ExternalLink href="https://acp.darksol.net/cards">💳 Cards</ExternalLink>
          <ExternalLink href="https://acp.darksol.net/oracle">🎲 Oracle</ExternalLink>
          <ExternalLink href="https://facilitator.darksol.net">🤝 Facilitator</ExternalLink>
          <ExternalLink href="https://builders.darksol.net">◆ Builders</ExternalLink>
          <ExternalLink href="https://darksol.net">🌑 darksol.net</ExternalLink>
        </nav>
      </div>

      {/* Mobile nav */}
      {open && (
        <nav className="sm:hidden border-t border-[rgba(100,140,255,0.15)] bg-[rgba(10,10,15,0.97)] backdrop-blur-2xl px-4 py-3 flex flex-col gap-3">
          <NavLink href="/" onClick={() => setOpen(false)}>Floor</NavLink>
          <NavLink href="/docs" onClick={() => setOpen(false)}>Docs</NavLink>
          <NavLink href="/stats" onClick={() => setOpen(false)}>Stats</NavLink>
          <ExternalLink href="https://darksol.net/terminal" onClick={() => setOpen(false)}>🖥️ Terminal</ExternalLink>
          <ExternalLink href="https://acp.darksol.net/cards" onClick={() => setOpen(false)}>💳 Cards</ExternalLink>
          <ExternalLink href="https://acp.darksol.net/oracle" onClick={() => setOpen(false)}>🎲 Oracle</ExternalLink>
          <ExternalLink href="https://facilitator.darksol.net" onClick={() => setOpen(false)}>🤝 Facilitator</ExternalLink>
          <ExternalLink href="https://builders.darksol.net" onClick={() => setOpen(false)}>◆ Builders</ExternalLink>
          <ExternalLink href="https://darksol.net" onClick={() => setOpen(false)}>🌑 darksol.net</ExternalLink>
        </nav>
      )}
    </header>
  );
}

function NavLink({ href, children, onClick }: { href: string; children: React.ReactNode; onClick?: () => void }) {
  return (
    <Link
      href={href}
      onClick={onClick}
      className="rounded border border-[rgba(100,140,255,0.15)] px-3 py-1.5 text-[#8888aa] uppercase tracking-wider text-xs font-body hover:text-[#6ab0ff] hover:border-[#4a8eff] hover:shadow-[0_0_20px_rgba(80,130,255,0.3)] transition-all"
    >
      {children}
    </Link>
  );
}

function ExternalLink({ href, children, onClick }: { href: string; children: React.ReactNode; onClick?: () => void }) {
  return (
    <a
      href={href}
      target="_blank"
      rel="noopener noreferrer"
      onClick={onClick}
      className="rounded border border-[rgba(100,140,255,0.15)] px-3 py-1.5 text-[#8888aa] uppercase tracking-wider text-xs font-body hover:text-[#6ab0ff] hover:border-[#4a8eff] hover:shadow-[0_0_20px_rgba(80,130,255,0.3)] transition-all"
    >
      {children}
    </a>
  );
}
