'use client';

import Link from 'next/link';
import { useEffect, useState } from 'react';
import { usePathname, useRouter } from 'next/navigation';
import { clearAuthSession, getUser } from '@/lib/api';

interface AuthUser {
  id: number;
  full_name: string;
  email: string;
  role: 'seeker' | 'recruiter';
  company_name?: string | null;
}

export default function Navbar() {
  const [user, setUser] = useState<AuthUser | null>(null);
  const pathname = usePathname();
  const router = useRouter();

  useEffect(() => {
    setUser(getUser());
  }, [pathname]);

  const handleLogout = () => {
    clearAuthSession();
    setUser(null);
    router.push('/auth');
  };

  return (
    <header className="sticky top-0 z-30 border-b border-slate-800/80 bg-[#0b1f3a] text-slate-100 shadow-sm">
      <div className="mx-auto flex max-w-6xl flex-wrap items-center justify-between gap-4 px-4 py-3.5 sm:px-6">
        <Link href="/" className="flex items-center gap-2.5">
          <span className="flex h-9 w-9 items-center justify-center rounded-lg bg-blue-500/20 text-sm font-bold text-sky-300 ring-1 ring-sky-400/40">
            JP
          </span>
          <div>
            <span className="text-base font-semibold tracking-tight text-white">JobPulse-AI</span>
            <span className="ml-2 hidden rounded bg-slate-800 px-1.5 py-0.5 text-[10px] font-medium text-sky-300 sm:inline">
              AI MATCH
            </span>
          </div>
        </Link>

        <nav className="flex flex-wrap items-center gap-2 text-sm">
          <Link
            href="/"
            className={`rounded-lg px-3 py-1.5 transition ${
              pathname === '/' ? 'bg-blue-600 text-white' : 'text-slate-300 hover:bg-slate-800'
            }`}
          >
            Roles & Internships
          </Link>

          {user?.role === 'seeker' && (
            <Link
              href="/dashboard/seeker"
              className={`inline-flex items-center gap-1.5 rounded-lg border px-3.5 py-1.5 font-medium transition ${
                pathname === '/dashboard/seeker'
                  ? 'border-sky-400 bg-sky-500/20 text-sky-200'
                  : 'border-sky-400/40 bg-slate-900/70 text-sky-300 hover:bg-slate-800'
              }`}
            >
              <span>My Applications</span>
            </Link>
          )}

          {user?.role === 'recruiter' && (
            <Link
              href="/dashboard/recruiter"
              className={`rounded-lg px-3 py-1.5 transition ${
                pathname.startsWith('/dashboard') ? 'bg-blue-600 text-white' : 'text-slate-300 hover:bg-slate-800'
              }`}
            >
              Recruiter Studio
            </Link>
          )}

          {user ? (
            <button
              type="button"
              onClick={handleLogout}
              className="ml-1 rounded-lg border border-slate-600 px-3 py-1.5 text-slate-200 hover:bg-slate-800"
            >
              Sign out
            </button>
          ) : (
            <Link
              href="/auth"
              className="ml-1 rounded-lg bg-blue-600 px-3.5 py-1.5 font-medium text-white hover:bg-blue-500"
            >
              Sign in
            </Link>
          )}
        </nav>
      </div>
    </header>
  );
}