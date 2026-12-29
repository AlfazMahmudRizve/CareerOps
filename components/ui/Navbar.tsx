'use client';

import { useState } from 'react';
import Link from 'next/link';
import Image from 'next/image';
import { Menu, X } from 'lucide-react';

const NAV_LINKS = [
  { href: '/optimize', label: 'ATS Scanner' },
  { href: '/build', label: 'Resume Builder' },
  { href: '/templates', label: 'Templates' },
  { href: '/vs/jobscan-alternative', label: 'vs. Jobscan' },
  { href: '/blog', label: 'Blog' },
];

export function Navbar() {
  const [mobileOpen, setMobileOpen] = useState(false);

  return (
    <header className="sticky top-0 z-50 w-full border-b border-white/10 bg-zinc-950/85 backdrop-blur-xl">
      <div className="container flex h-16 items-center justify-between px-4 md:px-6">
        <Link
          href="/"
          onClick={() => setMobileOpen(false)}
          className="flex items-center gap-2.5 transition-opacity hover:opacity-85"
        >
          <Image
            src="/logo.png"
            alt="CareerOps Logo"
            width={32}
            height={32}
            priority
            className="h-8 w-8 rounded-sm object-cover"
          />
          <span className="font-bold text-xl tracking-tight text-white">
            Career<span className="text-emerald-400">Ops</span>
          </span>
        </Link>

        {/* Desktop Nav */}
        <nav aria-label="Main navigation" className="hidden md:flex items-center gap-6 text-sm font-medium text-zinc-300">
          {NAV_LINKS.map((item) => (
            <Link
              key={item.href}
              href={item.href}
              className="hover:text-emerald-400 transition-colors"
            >
              {item.label}
            </Link>
          ))}
          <Link
            href="/optimize"
            className="ml-2 inline-flex items-center justify-center rounded-lg bg-emerald-500 px-4 py-2 text-xs font-bold text-zinc-950 hover:bg-emerald-400 transition-colors"
          >
            Scan Resume Free
          </Link>
        </nav>

        {/* Mobile Menu Button */}
        <button
          type="button"
          aria-label={mobileOpen ? 'Close navigation menu' : 'Open navigation menu'}
          aria-expanded={mobileOpen}
          aria-controls="mobile-nav-drawer"
          onClick={() => setMobileOpen((prev) => !prev)}
          className="md:hidden inline-flex items-center justify-center p-2 rounded-lg border border-zinc-800 text-zinc-200 hover:bg-zinc-900 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-emerald-500"
        >
          {mobileOpen ? <X className="h-5 w-5" /> : <Menu className="h-5 w-5" />}
        </button>
      </div>

      {/* Mobile Navigation Drawer */}
      {mobileOpen && (
        <nav
          id="mobile-nav-drawer"
          aria-label="Mobile navigation"
          className="md:hidden border-t border-zinc-800 bg-zinc-950 px-4 py-4 space-y-2"
        >
          {NAV_LINKS.map((item) => (
            <Link
              key={item.href}
              href={item.href}
              onClick={() => setMobileOpen(false)}
              className="block rounded-lg px-3 py-2.5 text-sm font-medium text-zinc-200 hover:bg-zinc-900 hover:text-emerald-400"
            >
              {item.label}
            </Link>
          ))}
          <Link
            href="/optimize"
            onClick={() => setMobileOpen(false)}
            className="mt-2 block w-full text-center rounded-lg bg-emerald-500 px-4 py-2.5 text-sm font-bold text-zinc-950 hover:bg-emerald-400"
          >
            Scan Resume Free
          </Link>
        </nav>
      )}
    </header>
  );
}
