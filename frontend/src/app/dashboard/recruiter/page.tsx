'use client';

import { useCallback, useEffect, useState } from 'react';
import { useRouter } from 'next/navigation';
import StatusSelect from '@/components/StatusSelect';
import { apiFetch, FILE_BASE, getUser } from '@/lib/api';

interface JobItem {
  id: number;
  title: string;
  company: string;
  location: string;
  job_type: string;
  salary_range?: string | null;
  required_skills?: string[];
  recruiter_name?: string;
  applicants_count?: number;
}

interface ApplicantItem {
  id: number;
  full_name: string;
  email: string;
  resume_url: string;
  match_score: number;
  status: string;
  applicant_phone?: string | null;
  portfolio_url?: string | null;
  cover_note?: string | null;
}

export default function RecruiterDashboard() {
  const [jobs, setJobs] = useState<JobItem[]>([]);
  const [selectedJobId, setSelectedJobId] = useState<number | null>(null);
  const [applicants, setApplicants] = useState<ApplicantItem[]>([]);
  const [loadingApplicants, setLoadingApplicants] = useState(false);
  const [updatingId, setUpdatingId] = useState<number | null>(null);
  const [submitting, setSubmitting] = useState(false);

  const [title, setTitle] = useState('');
  const [company, setCompany] = useState('');
  const [location, setLocation] = useState('');
  const [jobType, setJobType] = useState('Internship');
  const [salaryRange, setSalaryRange] = useState('');
  const [skills, setSkills] = useState('react, node.js, postgresql, sql');
  const [description, setDescription] = useState('');
  const [msg, setMsg] = useState('');
  const [error, setError] = useState('');
  const router = useRouter();

  const openApplicants = useCallback(async (jobId: number) => {
    setSelectedJobId(jobId);
    setLoadingApplicants(true);
    setError('');
    try {
      const data = await apiFetch(`/jobs/${jobId}/applicants`);
      setApplicants(Array.isArray(data.applicants) ? data.applicants : []);
    } catch (err: unknown) {
      setApplicants([]);
      setError(err instanceof Error ? err.message : 'Failed to load applicants');
    } finally {
      setLoadingApplicants(false);
    }
  }, []);

  const loadJobs = useCallback(async () => {
    setError('');
    try {
      const data = await apiFetch('/jobs');
      const list: JobItem[] = Array.isArray(data.jobs) ? data.jobs : [];
      setJobs(list);

      const withApps = list.find((j) => (j.applicants_count || 0) > 0) || list[0];
      if (withApps && selectedJobId === null) {
        await openApplicants(withApps.id);
      }
    } catch (err: unknown) {
      setError(err instanceof Error ? err.message : 'Failed to load jobs');
    }
  }, [openApplicants, selectedJobId]);

  useEffect(() => {
    const user = getUser();
    if (!user) {
      router.push('/auth');
      return;
    }
    if (user.role !== 'recruiter') {
      router.push('/dashboard/seeker');
      return;
    }
    setCompany(user.company_name || 'JobPulse-AI');
    loadJobs();
  }, [router, loadJobs]);

  const handleCreateJob = async (e: React.FormEvent) => {
    e.preventDefault();
    setMsg('');
    setError('');
    setSubmitting(true);
    try {
      await apiFetch('/jobs', {
        method: 'POST',
        body: JSON.stringify({
          title,
          company,
          location,
          job_type: jobType,
          salary_range: salaryRange,
          required_skills: skills,
          description,
        }),
      });
      setTitle('');
      setLocation('');
      setSalaryRange('');
      setDescription('');
      setMsg('Role published to the JobPulse-AI feed.');
      await loadJobs();
    } catch (err: unknown) {
      setError(err instanceof Error ? err.message : 'Failed to post role');
    } finally {
      setSubmitting(false);
    }
  };

  const handleStatusChange = async (appId: number, status: string) => {
    setUpdatingId(appId);
    setMsg('');
    setError('');
    try {
      await apiFetch(`/jobs/applications/${appId}/status`, {
        method: 'PATCH',
        body: JSON.stringify({ status }),
      });
      setApplicants((prev) => prev.map((a) => (a.id === appId ? { ...a, status } : a)));
      setMsg(`Status updated to ${status}.`);
    } catch (err: unknown) {
      setError(err instanceof Error ? err.message : 'Failed to update status');
    } finally {
      setUpdatingId(null);
    }
  };

  return (
    <div className="space-y-8">
      <section className="rounded-2xl border border-slate-800 bg-[#0b1f3a] p-6 text-slate-100 shadow-lg">
        <p className="text-xs font-semibold uppercase tracking-widest text-sky-300">
          JobPulse-AI • Recruiter Studio
        </p>
        <h1 className="mt-1 text-2xl font-bold text-white">Post Roles & Rank Applicants</h1>

        <form onSubmit={handleCreateJob} className="mt-5 grid gap-3 sm:grid-cols-2">
          <input
            required
            value={title}
            onChange={(e) => setTitle(e.target.value)}
            placeholder="Role Title (e.g. Full-Stack Intern)"
            className="rounded-xl border border-slate-700 bg-slate-900/80 px-3.5 py-2.5 text-sm text-white placeholder:text-slate-400 focus:border-sky-400 focus:outline-none"
          />
          <input
            required
            value={company}
            onChange={(e) => setCompany(e.target.value)}
            placeholder="Company Name"
            className="rounded-xl border border-slate-700 bg-slate-900/80 px-3.5 py-2.5 text-sm text-white placeholder:text-slate-400 focus:border-sky-400 focus:outline-none"
          />
          <input
            required
            value={location}
            onChange={(e) => setLocation(e.target.value)}
            placeholder="Location (e.g. Bengaluru / Remote)"
            className="rounded-xl border border-slate-700 bg-slate-900/80 px-3.5 py-2.5 text-sm text-white placeholder:text-slate-400 focus:border-sky-400 focus:outline-none"
          />
          <div className="grid grid-cols-2 gap-2">
            <select
              value={jobType}
              onChange={(e) => setJobType(e.target.value)}
              className="rounded-xl border border-slate-700 bg-slate-900/80 px-3 py-2.5 text-sm text-white focus:border-sky-400 focus:outline-none"
            >
              <option value="Internship">Internship</option>
              <option value="Full-time">Full-time</option>
            </select>
            <input
              value={salaryRange}
              onChange={(e) => setSalaryRange(e.target.value)}
              placeholder="₹30k/mo or 10 LPA"
              className="rounded-xl border border-slate-700 bg-slate-900/80 px-3 py-2.5 text-sm text-white placeholder:text-slate-400 focus:border-sky-400 focus:outline-none"
            />
          </div>
          <input
            value={skills}
            onChange={(e) => setSkills(e.target.value)}
            placeholder="Required skills (comma separated)"
            className="rounded-xl border border-slate-700 bg-slate-900/80 px-3.5 py-2.5 text-sm text-white placeholder:text-slate-400 focus:border-sky-400 focus:outline-none sm:col-span-2"
          />
          <textarea
            required
            rows={3}
            value={description}
            onChange={(e) => setDescription(e.target.value)}
            placeholder="Role summary and deliverables..."
            className="rounded-xl border border-slate-700 bg-slate-900/80 px-3.5 py-2.5 text-sm text-white placeholder:text-slate-400 focus:border-sky-400 focus:outline-none sm:col-span-2"
          />
          <div className="flex flex-wrap items-center justify-between gap-3 sm:col-span-2">
            <span className="text-sm text-sky-300">{msg}</span>
            <button
              type="submit"
              disabled={submitting}
              className="rounded-xl bg-blue-600 px-5 py-2.5 text-sm font-semibold text-white hover:bg-blue-500 disabled:opacity-50"
            >
              {submitting ? 'Publishing...' : 'Publish Role'}
            </button>
          </div>
        </form>
      </section>

      {error && (
        <div className="rounded-xl border border-rose-300 bg-rose-50 px-4 py-3 text-sm text-rose-800">
          {error}
        </div>
      )}

      <section className="grid gap-6 lg:grid-cols-2">
        <div className="space-y-3">
          <div className="flex items-center justify-between">
            <h2 className="text-lg font-bold text-slate-900">Active Listings ({jobs.length})</h2>
            <button
              type="button"
              onClick={() => {
                loadJobs();
                if (selectedJobId) openApplicants(selectedJobId);
              }}
              className="rounded-lg border border-slate-300 bg-white px-3 py-1.5 text-xs font-semibold text-slate-700 hover:bg-slate-100"
            >
              Refresh
            </button>
          </div>

          {jobs.map((job) => {
            const isSelected = selectedJobId === job.id;
            return (
              <div
                key={job.id}
                className={`flex items-center justify-between gap-3 rounded-2xl border p-4 transition ${
                  isSelected
                    ? 'border-blue-600 bg-blue-50/70'
                    : 'border-slate-300 bg-[#f8fafc]'
                }`}
              >
                <div>
                  <p className="font-semibold text-slate-900">{job.title}</p>
                  <p className="text-xs text-slate-600">
                    {job.company} • {job.location} • {job.job_type}
                  </p>
                  <p className="mt-0.5 text-[11px] text-slate-500">
                    Posted by {job.recruiter_name || 'Pratyusha M'}
                  </p>
                </div>
                <button
                  type="button"
                  onClick={() => openApplicants(job.id)}
                  className="shrink-0 rounded-lg bg-[#0b1f3a] px-3.5 py-2 text-xs font-semibold text-white hover:bg-blue-700"
                >
                  Applicants ({job.applicants_count ?? 0})
                </button>
              </div>
            );
          })}
        </div>

        <div className="rounded-2xl border border-slate-300 bg-[#f8fafc] p-5">
          <h2 className="text-lg font-bold text-slate-900">
            {selectedJobId
              ? `Ranked Applicants (Job #${selectedJobId})`
              : 'Select a Role to Inspect Applicants'}
          </h2>

          {loadingApplicants ? (
            <div className="mt-4 h-28 animate-pulse rounded-xl bg-slate-200" />
          ) : selectedJobId && applicants.length === 0 ? (
            <p className="mt-4 text-sm text-slate-600">
              No candidates have applied to this role yet.
            </p>
          ) : (
            <div className="mt-4 space-y-3">
              {applicants.map((app) => (
                <div
                  key={app.id}
                  className="rounded-xl border border-slate-200 bg-white p-4 shadow-2xs"
                >
                  <div className="flex items-start justify-between gap-2">
                    <div>
                      <p className="font-semibold text-slate-900">{app.full_name}</p>
                      <p className="text-xs text-slate-600">{app.email}</p>
                      {app.applicant_phone && (
                        <p className="text-xs text-slate-500">{app.applicant_phone}</p>
                      )}
                    </div>
                    <span className="rounded-lg bg-[#0b1f3a] px-2.5 py-1 text-xs font-bold text-sky-300">
                      {app.match_score}% Match
                    </span>
                  </div>

                  {app.portfolio_url && (
                    <a
                      href={app.portfolio_url}
                      target="_blank"
                      rel="noreferrer"
                      className="mt-2 inline-block text-xs font-medium text-sky-700 underline"
                    >
                      Portfolio / LinkedIn
                    </a>
                  )}
                  {app.cover_note && (
                    <p className="mt-2 rounded-lg bg-slate-50 p-2.5 text-xs text-slate-700">
                      {app.cover_note}
                    </p>
                  )}

                  <div className="mt-3.5 flex flex-wrap items-center justify-between gap-3 border-t border-slate-100 pt-3">
                    <a
                      href={`${FILE_BASE}${app.resume_url}`}
                      target="_blank"
                      rel="noreferrer"
                      className="text-xs font-semibold text-blue-700 underline hover:text-blue-900"
                    >
                      Download PDF
                    </a>
                    <StatusSelect
                      value={app.status}
                      disabled={updatingId === app.id}
                      onChange={(nextStatus) => handleStatusChange(app.id, nextStatus)}
                    />
                  </div>
                </div>
              ))}
            </div>
          )}
        </div>
      </section>
    </div>
  );
}