'use client';

import { useState } from 'react';
import { useRouter } from 'next/navigation';
import { apiFetch, setAuthSession } from '@/lib/api';

export default function AuthPage() {
  const [mode, setMode] = useState<'login' | 'register'>('login');
  const [role, setRole] = useState<'seeker' | 'recruiter'>('seeker');
  const [fullName, setFullName] = useState('');
  const [companyName, setCompanyName] = useState('');
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');
  const router = useRouter();

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError('');
    setLoading(true);

    try {
      const endpoint = mode === 'login' ? '/auth/login' : '/auth/register';
      const payload =
        mode === 'login'
          ? { email, password }
          : {
              full_name: fullName,
              email,
              password,
              role,
              company_name: role === 'recruiter' ? companyName : undefined,
            };

      const data = await apiFetch(endpoint, {
        method: 'POST',
        body: JSON.stringify(payload),
      });

      setAuthSession(data.token, data.user);
      router.push(data.user.role === 'recruiter' ? '/dashboard/recruiter' : '/dashboard/seeker');
    } catch (err: unknown) {
      setError(err instanceof Error ? err.message : 'Authentication failed');
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="mx-auto max-w-md rounded-2xl border border-slate-800 bg-[#0b1f3a] p-6 text-slate-100 shadow-xl sm:p-8">
      <div className="flex rounded-xl bg-slate-900/90 p-1">
        <button
          type="button"
          onClick={() => setMode('login')}
          className={`flex-1 rounded-lg py-2 text-sm font-medium transition ${
            mode === 'login' ? 'bg-blue-600 text-white' : 'text-slate-400 hover:text-white'
          }`}
        >
          Sign In
        </button>
        <button
          type="button"
          onClick={() => setMode('register')}
          className={`flex-1 rounded-lg py-2 text-sm font-medium transition ${
            mode === 'register' ? 'bg-blue-600 text-white' : 'text-slate-400 hover:text-white'
          }`}
        >
          Create Account
        </button>
      </div>

      <h1 className="mt-6 text-2xl font-bold text-white">
        {mode === 'login' ? 'Welcome back' : 'Join JobPulse-AI'}
      </h1>
      <p className="mt-1 text-sm text-slate-300">
        {mode === 'login'
          ? 'Sign in to track applications or manage hiring.'
          : 'Choose your role to apply with PDF match scoring or post roles.'}
      </p>

      <form onSubmit={handleSubmit} className="mt-5 space-y-4">
        {mode === 'register' && (
          <>
            <div>
              <label className="block text-xs font-medium uppercase tracking-wider text-slate-300">
                Account Role
              </label>
              <div className="mt-1.5 grid grid-cols-2 gap-2">
                {(['seeker', 'recruiter'] as const).map((r) => (
                  <button
                    key={r}
                    type="button"
                    onClick={() => setRole(r)}
                    className={`rounded-xl border py-2 text-sm font-medium capitalize ${
                      role === r
                        ? 'border-sky-400 bg-blue-600/30 text-white'
                        : 'border-slate-700 bg-slate-900/60 text-slate-300'
                    }`}
                  >
                    {r === 'seeker' ? 'Job Seeker' : 'Recruiter'}
                  </button>
                ))}
              </div>
            </div>

            <div>
              <label className="block text-sm text-slate-200">Full Name</label>
              <input
                required
                value={fullName}
                onChange={(e) => setFullName(e.target.value)}
                placeholder="Enter your name"
                className="mt-1 w-full rounded-xl border border-slate-700 bg-slate-900/80 px-3.5 py-2.5 text-sm text-white placeholder:text-slate-400 focus:border-sky-400 focus:outline-none"
              />
            </div>

            {role === 'recruiter' && (
              <div>
                <label className="block text-sm text-slate-200">Company Name</label>
                <input
                  required
                  value={companyName}
                  onChange={(e) => setCompanyName(e.target.value)}
                  placeholder="Enter company name"
                  className="mt-1 w-full rounded-xl border border-slate-700 bg-slate-900/80 px-3.5 py-2.5 text-sm text-white placeholder:text-slate-400 focus:border-sky-400 focus:outline-none"
                />
              </div>
            )}
          </>
        )}

        <div>
          <label className="block text-sm text-slate-200">Email</label>
          <input
            type="email"
            required
            value={email}
            onChange={(e) => setEmail(e.target.value)}
            placeholder="name@example.com"
            className="mt-1 w-full rounded-xl border border-slate-700 bg-slate-900/80 px-3.5 py-2.5 text-sm text-white placeholder:text-slate-400 focus:border-sky-400 focus:outline-none"
          />
        </div>

        <div>
          <label className="block text-sm text-slate-200">Password</label>
          <input
            type="password"
            required
            value={password}
            onChange={(e) => setPassword(e.target.value)}
            placeholder="••••••••"
            className="mt-1 w-full rounded-xl border border-slate-700 bg-slate-900/80 px-3.5 py-2.5 text-sm text-white placeholder:text-slate-400 focus:border-sky-400 focus:outline-none"
          />
        </div>

        {error && (
          <p className="rounded-xl bg-rose-950/80 px-3.5 py-2.5 text-sm text-rose-200">{error}</p>
        )}

        <button
          type="submit"
          disabled={loading}
          className="w-full rounded-xl bg-blue-600 py-2.5 text-sm font-semibold text-white hover:bg-blue-500 disabled:opacity-50"
        >
          {loading ? 'Please wait...' : mode === 'login' ? 'Sign In' : 'Create Account'}
        </button>
      </form>
    </div>
  );
}