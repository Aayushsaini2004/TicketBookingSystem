import { useState, type FormEvent } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { Field, Notice } from '../components/ui.tsx';
import { api, saveSession, type Session } from '../lib/api.ts';
import { CATEGORIES } from '../lib/rules.ts';

export function Auth({ mode, onSignedIn }: { mode: 'login' | 'register'; onSignedIn: (s: Session) => void }) {
  const navigate = useNavigate();
  const [error, setError] = useState('');
  const [interests, setInterests] = useState<string[]>([]);
  const [consent, setConsent] = useState(false);
  const registering = mode === 'register';

  async function submit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    const values = Object.fromEntries(new FormData(event.currentTarget));
    try {
      const session = await api<Session>(`/auth/${mode}`, 'POST', values);
      saveSession(session);
      if (registering && consent) {
        await api('/ai/preferences', 'PUT', { categories: interests, cities: [], consent }).catch(() => {});
      }
      onSignedIn(session);
      navigate('/');
    } catch (e) {
      setError((e as Error).message);
    }
  }

  return (
    <div className="grid min-h-screen md:grid-cols-2">
      <section className="flex flex-col justify-center gap-4 bg-gray-900 p-10 text-white">
        <p className="text-xl font-bold">Ticket Ops</p>
        <h1 className="text-4xl leading-tight font-bold">Find it, approve it, you are in.</h1>
        <p className="max-w-md text-gray-300">Buddy fills forms and prepares bookings. Nothing is booked without your approval.</p>
      </section>
      <main className="flex items-center justify-center p-6">
        <form className="flex w-full max-w-sm flex-col gap-4" onSubmit={submit}>
          <h2 className="text-2xl font-bold">{registering ? 'Create your account' : 'Sign in'}</h2>
          <Notice error={error} />
          {registering && <Field label="Full name" name="name" required maxLength={80} autoComplete="name" />}
          <Field label="Email" name="email" type="email" required autoComplete="email" />
          <Field label="Password" name="password" type="password" required minLength={registering ? 8 : 1} autoComplete={registering ? 'new-password' : 'current-password'} />
          {registering && (
            <fieldset>
              <legend className="label">Your interests (optional)</legend>
              <div className="flex flex-wrap gap-2">
                {CATEGORIES.map((c) => (
                  <button key={c} type="button" aria-pressed={interests.includes(c)}
                    className={`btn border capitalize ${interests.includes(c) ? 'border-blue-600 bg-blue-50 text-blue-700' : 'border-gray-300 bg-white'}`}
                    onClick={() => setInterests((list) => (list.includes(c) ? list.filter((x) => x !== c) : [...list, c]))}>
                    {c}
                  </button>
                ))}
              </div>
              <label className="mt-3 flex items-center gap-2 text-sm text-gray-600">
                <input type="checkbox" checked={consent} onChange={(e) => setConsent(e.target.checked)} />
                Let Buddy use my interests for suggestions
              </label>
            </fieldset>
          )}
          <button className="btn-dark">{registering ? 'Create account' : 'Sign in'}</button>
          <p className="text-sm text-gray-600">
            {registering ? 'Already registered? ' : 'New here? '}
            <Link className="font-semibold text-blue-700" to={registering ? '/login' : '/register'}>
              {registering ? 'Sign in' : 'Create an account'}
            </Link>
          </p>
        </form>
      </main>
    </div>
  );
}
