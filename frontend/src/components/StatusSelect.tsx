'use client';

interface StatusSelectProps {
  value: string;
  onChange: (nextStatus: string) => void;
  disabled?: boolean;
}

const OPTIONS = ['Applied', 'Shortlisted', 'Interview', 'Offered', 'Rejected'] as const;

const DOT_STYLES: Record<string, string> = {
  Applied: 'bg-slate-500',
  Shortlisted: 'bg-sky-500',
  Interview: 'bg-indigo-600',
  Offered: 'bg-emerald-600',
  Rejected: 'bg-rose-600',
};

export default function StatusSelect({ value, onChange, disabled }: StatusSelectProps) {
  return (
    <div className="relative inline-flex items-center">
      <span
        className={`pointer-events-none absolute left-3 h-2 w-2 rounded-full ${
          DOT_STYLES[value] || 'bg-slate-500'
        }`}
      />
      <select
        value={value}
        disabled={disabled}
        onChange={(e) => onChange(e.target.value)}
        aria-label="Application status"
        className="appearance-none rounded-xl border border-slate-300 bg-white py-2 pl-7 pr-9 text-xs font-semibold text-slate-800 shadow-2xs transition hover:border-blue-500 focus:border-blue-600 focus:outline-none focus:ring-2 focus:ring-blue-500/20 disabled:opacity-60"
      >
        {OPTIONS.map((opt) => (
          <option key={opt} value={opt}>
            {opt}
          </option>
        ))}
      </select>
      <svg
        className="pointer-events-none absolute right-2.5 h-4 w-4 text-slate-500"
        viewBox="0 0 20 20"
        fill="currentColor"
        aria-hidden="true"
      >
        <path
          fillRule="evenodd"
          d="M5.23 7.21a.75.75 0 011.06.02L10 11.168l3.71-3.938a.75.75 0 111.08 1.04l-4.25 4.5a.75.75 0 01-1.08 0l-4.25-4.5a.75.75 0 01.02-1.06z"
          clipRule="evenodd"
        />
      </svg>
    </div>
  );
}