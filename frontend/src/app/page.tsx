'use client';

import { useCallback, useEffect, useState } from 'react';
import { useRouter } from 'next/navigation';
import ApplyModal, { type JobPosting } from '@/components/ApplyModal';
import { apiFetch, getUser } from '@/lib/api';

interface AuthUser {
  id: number;
  role: 'seeker' | 'recruiter';
}

export default function HomePage() {
  const [jobs, setJobs] = useState<JobPosting[]>([]);
  const [q, setQ] = useState('');
  const [location, setLocation] = useState('');
  const [jobType, setJobType] = useState('');
  const [loading, setLoading] = useState(true);
  const [selectedJob, setSelectedJob] = useState<JobPosting | null>(null);
  const [user, setUser] = useState<AuthUser | null>(null);
  const router = useRouter();

  const loadJobs = useCallback(async () => {
    setLoading(true);
    try {
      const params = new URLSearchParams();
      if (q) params.set('q', q);
      if (location) params.set('location', location);
      if (jobType) params.set('job_type', jobType);
      const data = await apiFetch(`/jobs?${params.toString()}`);
      setJobs(Array.isArray(data.jobs) ? data.jobs : []);
    } catch {
      setJobs([]);
    } finally {
      setLoading(false);
    }
  }, [q, location, jobType]);

  useEffect(() => {
    setUser(getUser());
    loadJobs();
  }, [loadJobs]);

  const handleApplyClick = (job: JobPosting) => {
    if (!user) {
      router.push('/auth');
      return;
    }
    if (user.role !== 'seeker') {
      alert('Switch to a Job Seeker account to apply.');
      return;
    }
    setSelectedJob(job);
  };

  return (
    <div className="space-y-6">
      <section className="rounded-2xl border border-slate-800 bg-gradient-to-br from-[#0b1f3a] via-[#102d54] to-[#173d6e] p-6 text-slate-100 shadow-lg sm:p-8">
        <div className="max-w-2xl">
          <p className="text-xs font-semibold uppercase tracking-widest text-sky-300">
            JobPulse-AI • Roles & Internships
          </p>
          <h1 className="mt-2 text-2xl font-bold tracking-tight text-white sm:text-3xl">
            Land roles matched to your actual resume skills.
          </h1>
          <p className="mt-2 text-sm text-slate-300">
            Browse verified openings across engineering, cloud, and product—with instant PDF skill scoring.
          </p>
        </div>

        <form
          onSubmit={(e) => {
            e.preventDefault();
            loadJobs();
          }}
          className="mt-6 grid gap-3 sm:grid-cols-4"
        >
          <input
            value={q}
            onChange={(e) => setQ(e.target.value)}
            placeholder="Role or company (e.g. Razorpay)"
            className="rounded-xl border border-slate-600/80 bg-slate-900/70 px-3.5 py-2.5 text-sm text-white placeholder:text-slate-400 focus:border-sky-400 focus:outline-none"
          />
          <input
            value={location}
            onChange={(e) => setLocation(e.target.value)}
            placeholder="City or Remote"
            className="rounded-xl border border-slate-600/80 bg-slate-900/70 px-3.5 py-2.5 text-sm text-white placeholder:text-slate-400 focus:border-sky-400 focus:outline-none"
          />
          <select
            value={jobType}
            onChange={(e) => setJobType(e.target.value)}
            className="rounded-xl border border-slate-600/80 bg-slate-900/70 px-3.5 py-2.5 text-sm text-white focus:border-sky-400 focus:outline-none"
          >
            <option value="">All Types</option>
            <option value="Internship">Internship</option>
            <option value="Full-time">Full-time</option>
          </select>
          <button
            type="submit"
            className="rounded-xl bg-blue-600 px-4 py-2.5 text-sm font-semibold text-white hover:bg-blue-500"
          >
            Filter Roles
          </button>
        </form>
      </section>

      {loading ? (
        <div className="grid gap-4 md:grid-cols-2">
          {[1, 2, 3, 4].map((n) => (
            <div
              key={n}
              className="h-48 animate-pulse rounded-2xl border border-slate-300 bg-slate-200/70"
            />
          ))}
        </div>
      ) : jobs.length === 0 ? (
        <div className="rounded-2xl border border-slate-300 bg-[#f1f5f9] p-10 text-center text-slate-600">
          No roles match your filters. Run seed.sql or clear filters.
        </div>
      ) : (
        <div className="grid gap-4 md:grid-cols-2">
          {jobs.map((job) => (
            <article
              key={job.id}
              className="flex flex-col justify-between rounded-2xl border border-slate-300/90 bg-[#f8fafc] p-5 shadow-xs transition hover:border-blue-500/60"
            >
              <div>
                <div className="flex items-start justify-between gap-3">
                  <div>
                    <span className="inline-block rounded-md bg-[#0b1f3a] px-2.5 py-0.5 text-xs font-medium text-sky-300">
                      {job.company}
                    </span>
                    <h2 className="mt-2 text-lg font-semibold text-slate-900">{job.title}</h2>
                    <p className="text-xs text-slate-600">
                      {job.location} • {job.job_type}
                    </p>
                  </div>
                  {job.salary_range && (
                    <span className="shrink-0 rounded-lg bg-blue-950/8 px-2.5 py-1 text-xs font-semibold text-blue-900">
                      {job.salary_range}
                    </span>
                  )}
                </div>

                <p className="mt-3 line-clamp-2 text-sm text-slate-700">{job.description}</p>

                <div className="mt-3.5 flex flex-wrap gap-1.5">
                  {(job.required_skills || []).slice(0, 5).map((skill) => (
                    <span
                      key={skill}
                      className="rounded-md border border-slate-300 bg-slate-200/70 px-2 py-0.5 text-xs font-medium text-slate-700"
                    >
                      {skill}
                    </span>
                  ))}
                </div>
              </div>

              <div className="mt-5 flex items-center justify-between border-t border-slate-200 pt-3.5">
                <span className="text-xs text-slate-500">
                  Posted by {job.recruiter_name || 'Pratyusha M'}
                </span>
                <button
                  type="button"
                  onClick={() => handleApplyClick(job)}
                  className="rounded-lg bg-[#0b1f3a] px-4 py-2 text-xs font-semibold text-white hover:bg-blue-700"
                >
                  Apply
                </button>
              </div>
            </article>
          ))}
        </div>
      )}

      {selectedJob && (
        <ApplyModal job={selectedJob} onClose={() => setSelectedJob(null)} onSuccess={loadJobs} />
      )}
    </div>
  );
}
