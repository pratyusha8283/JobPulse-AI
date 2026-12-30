'use client';

import { useEffect, useState } from 'react';
import { apiFetch, getUser } from '@/lib/api';

export interface JobPosting {
  id: number;
  title: string;
  company: string;
  location: string;
  job_type: string;
  salary_range?: string | null;
  description: string;
  required_skills?: string[];
  recruiter_name?: string;
}

interface AiAnalysis {
  match_score: number;
  matched_skills?: string[];
  missing_skills?: string[];
}

interface ApplyModalProps {
  job: JobPosting;
  onClose: () => void;
  onSuccess?: () => void;
}

export default function ApplyModal({ job, onClose, onSuccess }: ApplyModalProps) {
  const [fullName, setFullName] = useState('');
  const [email, setEmail] = useState('');
  const [phone, setPhone] = useState('');
  const [portfolioUrl, setPortfolioUrl] = useState('');
  const [coverNote, setCoverNote] = useState('');
  const [file, setFile] = useState<File | null>(null);

  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');
  const [analysis, setAnalysis] = useState<AiAnalysis | null>(null);

  useEffect(() => {
    const u = getUser() as { full_name?: string; email?: string } | null;
    if (u?.full_name) setFullName(u.full_name);
    if (u?.email) setEmail(u.email);
  }, []);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!fullName.trim() || !email.trim()) {
      setError('Please enter your name and email.');
      return;
    }
    if (!file) {
      setError('Please attach your resume (PDF).');
      return;
    }

    setError('');
    setLoading(true);
    try {
      const formData = new FormData();
      formData.append('resume', file);
      formData.append('full_name', fullName.trim());
      formData.append('email', email.trim());
      if (phone.trim()) formData.append('phone', phone.trim());
      if (portfolioUrl.trim()) formData.append('portfolio_url', portfolioUrl.trim());
      if (coverNote.trim()) formData.append('cover_note', coverNote.trim());

      const data = await apiFetch(`/jobs/${job.id}/apply`, {
        method: 'POST',
        body: formData,
      });

      setAnalysis(data.ai_analysis || { match_score: 0 });
      onSuccess?.();
    } catch (err: unknown) {
      setError(err instanceof Error ? err.message : 'Failed to submit application');
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-slate-950/75 p-4 backdrop-blur-xs">
      <div className="max-h-[92vh] w-full max-w-lg overflow-y-auto rounded-2xl border border-slate-700 bg-[#0f2544] p-6 text-slate-100 shadow-2xl">
        <div className="flex items-start justify-between gap-4">
          <div>
            <p className="text-xs font-semibold uppercase tracking-wider text-sky-300">
              {job.company} • {job.job_type}
            </p>
            <h3 className="mt-1 text-lg font-semibold text-white">{job.title}</h3>
          </div>
          <button
            type="button"
            onClick={onClose}
            className="rounded-lg px-2 py-1 text-slate-400 hover:bg-slate-800 hover:text-white"
          >
            ✕
          </button>
        </div>

        {!analysis ? (
          <form onSubmit={handleSubmit} className="mt-5 space-y-3.5">
            <div className="grid gap-3 sm:grid-cols-2">
              <div>
                <label className="block text-xs font-medium text-slate-300">Full Name</label>
                <input
                  required
                  value={fullName}
                  onChange={(e) => setFullName(e.target.value)}
                  placeholder="Enter your name"
                  className="mt-1 w-full rounded-xl border border-slate-700 bg-slate-900/80 px-3 py-2 text-sm text-white placeholder:text-slate-500 focus:border-sky-400 focus:outline-none"
                />
              </div>
              <div>
                <label className="block text-xs font-medium text-slate-300">Email</label>
                <input
                  type="email"
                  required
                  value={email}
                  onChange={(e) => setEmail(e.target.value)}
                  placeholder="you@example.com"
                  className="mt-1 w-full rounded-xl border border-slate-700 bg-slate-900/80 px-3 py-2 text-sm text-white placeholder:text-slate-500 focus:border-sky-400 focus:outline-none"
                />
              </div>
            </div>

            <div className="grid gap-3 sm:grid-cols-2">
              <div>
                <label className="block text-xs font-medium text-slate-300">Phone (Optional)</label>
                <input
                  value={phone}
                  onChange={(e) => setPhone(e.target.value)}
                  placeholder="+91 98765 43210"
                  className="mt-1 w-full rounded-xl border border-slate-700 bg-slate-900/80 px-3 py-2 text-sm text-white placeholder:text-slate-500 focus:border-sky-400 focus:outline-none"
                />
              </div>
              <div>
                <label className="block text-xs font-medium text-slate-300">
                  Portfolio / LinkedIn (Optional)
                </label>
                <input
                  value={portfolioUrl}
                  onChange={(e) => setPortfolioUrl(e.target.value)}
                  placeholder="https://github.com/..."
                  className="mt-1 w-full rounded-xl border border-slate-700 bg-slate-900/80 px-3 py-2 text-sm text-white placeholder:text-slate-500 focus:border-sky-400 focus:outline-none"
                />
              </div>
            </div>

            <div className="rounded-xl border border-dashed border-slate-600 bg-slate-900/60 p-4">
              <label className="block text-xs font-semibold uppercase tracking-wider text-sky-300">
                Resume (PDF, max 5MB)
              </label>
              <input
                type="file"
                accept="application/pdf"
                onChange={(e) => setFile(e.target.files?.[0] || null)}
                className="mt-2 block w-full text-sm text-slate-300 file:mr-3 file:rounded-lg file:border-0 file:bg-blue-600 file:px-3 py-1.5 file:text-xs file:font-semibold file:text-white hover:file:bg-blue-500"
              />
            </div>

            <div>
              <label className="block text-xs font-medium text-slate-300">
                Short Note for Recruiter (Optional)
              </label>
              <textarea
                rows={2}
                value={coverNote}
                onChange={(e) => setCoverNote(e.target.value)}
                placeholder="Mention relevant projects or availability..."
                className="mt-1 w-full rounded-xl border border-slate-700 bg-slate-900/80 px-3 py-2 text-sm text-white placeholder:text-slate-500 focus:border-sky-400 focus:outline-none"
              />
            </div>

            {error && (
              <p className="rounded-xl bg-rose-950/80 px-3.5 py-2 text-sm text-rose-200">{error}</p>
            )}

            <div className="flex justify-end gap-2 pt-1">
              <button
                type="button"
                onClick={onClose}
                className="rounded-lg px-4 py-2 text-sm text-slate-300 hover:bg-slate-800"
              >
                Cancel
              </button>
              <button
                type="submit"
                disabled={loading}
                className="rounded-lg bg-blue-600 px-5 py-2 text-sm font-semibold text-white hover:bg-blue-500 disabled:opacity-50"
              >
                {loading ? 'Submitting...' : 'Submit Application'}
              </button>
            </div>
          </form>
        ) : (
          <div className="mt-5 space-y-4">
            <div className="rounded-xl border border-sky-500/35 bg-slate-900/75 p-4">
              <div className="flex items-center justify-between gap-3">
                <div>
                  <p className="text-xs font-semibold uppercase tracking-wider text-sky-300">
                    Estimated AI Match Score
                  </p>
                  <p className="mt-0.5 text-xs text-slate-400">
                    Your resume & score are now visible to the recruiter.
                  </p>
                </div>
                <span className="text-3xl font-bold text-sky-300">{analysis.match_score}%</span>
              </div>

              {(analysis.matched_skills?.length || analysis.missing_skills?.length) ? (
                <div className="mt-3.5 flex flex-wrap gap-1.5">
                  {analysis.matched_skills?.map((skill) => (
                    <span
                      key={skill}
                      className="rounded-md bg-emerald-500/20 px-2 py-0.5 text-xs text-emerald-200"
                    >
                      ✓ {skill}
                    </span>
                  ))}
                  {analysis.missing_skills?.map((skill) => (
                    <span
                      key={skill}
                      className="rounded-md bg-slate-700/80 px-2 py-0.5 text-xs text-slate-300"
                    >
                      + {skill}
                    </span>
                  ))}
                </div>
              ) : null}
            </div>

            <button
              type="button"
              onClick={onClose}
              className="w-full rounded-xl bg-blue-600 py-2.5 text-sm font-semibold text-white hover:bg-blue-500"
            >
              Done
            </button>
          </div>
        )}
      </div>
    </div>
  );
}