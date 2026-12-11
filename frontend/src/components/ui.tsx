import type { InputHTMLAttributes, ReactNode } from 'react';

export function Page({ title, subtitle, stats = [], actions, children }: {
  title: string; subtitle?: string; stats?: [string, ReactNode][]; actions?: ReactNode; children: ReactNode;
}) {
  return (
    <>
      <div className="flex flex-wrap items-center gap-4 border-b border-gray-200 bg-white px-6 py-4">
        <div className="mr-auto">
          {subtitle && <p className="text-xs text-gray-500">{subtitle}</p>}
          <h1 className="text-xl font-semibold">{title}</h1>
        </div>
        {stats.map(([label, value]) => (
          <div key={label} className="border-l border-gray-200 px-4 text-right">
            <p className="text-xs text-gray-500">{label}</p>
            <p className="text-lg font-semibold">{value}</p>
          </div>
        ))}
        {actions}
      </div>
      <div className="p-4 sm:p-6">{children}</div>
    </>
  );
}

export function Notice({ error, success }: { error?: string; success?: string }) {
  if (!error && !success) return null;
  return (
    <p role={error ? 'alert' : 'status'} className={`mb-4 rounded-xl px-4 py-3 text-sm ${error ? 'bg-red-50 text-red-700' : 'bg-green-50 text-green-800'}`}>
      {error || success}
    </p>
  );
}

export function Field({ label, highlight, ...input }: InputHTMLAttributes<HTMLInputElement> & { label: string; highlight?: 'filled' | 'missing' }) {
  const tone = highlight === 'filled' ? '!border-blue-300 !bg-blue-50' : highlight === 'missing' ? '!border-amber-400 !bg-amber-50' : '';
  return (
    <label className="block">
      <span className="label flex justify-between">
        {label}
        {highlight && <span className="text-xs text-gray-600">{highlight === 'filled' ? 'Filled by Buddy' : 'Needs your input'}</span>}
      </span>
      <input className={`input ${tone}`} {...input} />
    </label>
  );
}
