'use client';

import { useEffect, useState } from 'react';
import { useRouter } from 'next/navigation';
import { apiFetch, FILE_BASE, getUser } from '@/lib/api';

interface ApplicationItem {
  id: number;
  title: string;
  company: string;
  location: string;
  job_type: string;
  resume_url: string;
  match_score: number;
  status: string;
  applied_at: string;
}

const STATUS_STYLE: Record<string, string> = {
  Applied: 'bg-slate-200 text-slate-800',
  Shortlisted: 'bg-sky-100 text-sky-900',
  Interview: 'bg-indigo-100 text-indigo-900',
  Offered: 'bg-emerald-100 text-emerald-900',
  Rejected: 'bg-rose-100 text-rose-900',
};

export default function SeekerDashboard() {
  const [applications, setApplications] = useState<ApplicationItem[]>([]);
  const [loading, setLoading] = useState(true);
  const router = useRouter();

  useEffect(() => {
    const user = getUser();
    if (!user) {
      router.push('/auth');
      return;
    }
    if (user.role !== 'seeker') {
      router.push('/dashboard/recruiter');
      return;
    }

    apiFetch('/jobs/my-applications')
      .then((data) => setApplications(data.applications || []))
      .catch(() => setApplications([]))
      .finally(() => setLoading(false));
  }, [router]);

  return (
    <div className="space-y-6">
      <section className="rounded-2xl border border-slate-800 bg-[#0b1f3a] p-6 text-slate-100">
        <p className="text-xs font-semibold uppercase tracking-widest text-sky-300">Candidate Tracker</p>
        <h1 className="mt-1 text-2xl font-bold text-white">My Applications</h1>
        <p className="mt-1 text-sm text-slate-300">
          Review your PDF match scores, uploaded resumes, and live hiring stages.
        </p>
      </section>

      {loading ? (
        <div className="h-40 animate-pulse rounded-2xl bg-slate-200/80" />
      ) : applications.length === 0 ? (
        <div className="rounded-2xl border border-slate-300 bg-[#f8fafc] p-10 text-center text-slate-600">
          No applications yet. Head back to Roles & Internships to apply with a PDF resume.
        </div>
      ) : (
        <div className="overflow-hidden rounded-2xl border border-slate-300 bg-[#f8fafc] shadow-xs">
          <div className="overflow-x-auto">
            <table className="w-full text-left text-sm">
              <thead className="border-b border-slate-200 bg-[#0b1f3a] text-xs uppercase text-slate-200">
                <tr>
                  <th className="px-5 py-3.5">Role & Company</th>
                  <th className="px-5 py-3.5">Match Score</th>
                  <th className="px-5 py-3.5">Status</th>
                  <th className="px-5 py-3.5">Resume</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-200">
                {applications.map((app) => (
                  <tr key={app.id} className="hover:bg-slate-100/80">
                    <td className="px-5 py-4">
                      <p className="font-semibold text-slate-900">{app.title}</p>
                      <p className="text-xs text-slate-600">
                        {app.company} • {app.location}
                      </p>
                    </td>
                    <td className="px-5 py-4 font-bold text-blue-800">{app.match_score}%</td>
                    <td className="px-5 py-4">
                      <span
                        className={`rounded-full px-3 py-1 text-xs font-semibold ${
                          STATUS_STYLE[app.status] || 'bg-slate-200 text-slate-800'
                        }`}
                      >
                        {app.status}
                      </span>
                    </td>
                    <td className="px-5 py-4">
                      <a
                        href={`${FILE_BASE}${app.resume_url}`}
                        target="_blank"
                        rel="noreferrer"
                        className="text-xs font-semibold text-blue-700 underline hover:text-blue-900"
                      >
                        View PDF
                      </a>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>
      )}
    </div>
  );
}