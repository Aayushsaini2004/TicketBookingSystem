import { useState, type ReactNode } from 'react';

/** The assistant box. It hands text to the page and shows what came back. */
export function Buddy({ placeholder, onSend, children }: {
  placeholder: string; onSend: (text: string) => Promise<string>; children?: ReactNode;
}) {
  const [text, setText] = useState('');
  const [log, setLog] = useState<{ me: boolean; text: string }[]>([]);
  const [busy, setBusy] = useState(false);

  async function send() {
    const message = text.trim();
    if (!message) return;
    setText('');
    setBusy(true);
    setLog((l) => [...l, { me: true, text: message }]);
    const reply = await onSend(message).catch((e: Error) => e.message);
    setLog((l) => [...l, { me: false, text: reply }]);
    setBusy(false);
  }

  return (
    <aside className="card flex flex-col gap-3">
      <h2 className="flex items-center justify-between font-semibold">
        <span>✦ Buddy</span>
        <span className="chip">Asks before booking</span>
      </h2>
      <div aria-live="polite" className="flex max-h-80 flex-col gap-2 overflow-y-auto">
        {log.map((m, i) => (
          <p key={i} className={`max-w-[90%] rounded-xl px-3 py-2 text-sm ${m.me ? 'self-end bg-gray-900 text-white' : 'bg-slate-100'}`}>
            {m.text}
          </p>
        ))}
      </div>
      {children}
      <form className="flex gap-2" onSubmit={(e) => { e.preventDefault(); void send(); }}>
        <input className="input" aria-label="Message Buddy" placeholder={placeholder} maxLength={500} value={text} onChange={(e) => setText(e.target.value)} />
        <button className="btn-dark" disabled={busy}>{busy ? '…' : 'Send'}</button>
      </form>
    </aside>
  );
}
