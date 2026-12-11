import { useState } from 'react';
import { Navigate, NavLink, Route, Routes } from 'react-router-dom';
import { loadSession, saveSession } from './lib/api.ts';
import { Admin } from './pages/Admin.tsx';
import { Agent } from './pages/Agent.tsx';
import { Auth } from './pages/Auth.tsx';
import { Bookings } from './pages/Bookings.tsx';
import { Events } from './pages/Events.tsx';

export function App() {
  const [session, setSession] = useState(loadSession);

  if (!session) {
    return (
      <Routes>
        <Route path="/login" element={<Auth mode="login" onSignedIn={setSession} />} />
        <Route path="/register" element={<Auth mode="register" onSignedIn={setSession} />} />
        <Route path="*" element={<Navigate to="/login" replace />} />
      </Routes>
    );
  }

  const isAdmin = session.user.role === 'admin';
  const links = [['/', 'Events'], ['/bookings', 'My bookings'], ['/agent', 'Booking agent'], ...(isAdmin ? [['/admin', 'Admin']] : [])];

  return (
    <div className="min-h-screen">
      <header className="flex flex-wrap items-center gap-2 border-b border-gray-200 bg-white px-4 py-3">
        <span className="mr-4 text-lg font-bold">Ticket Ops</span>
        <nav className="mr-auto flex flex-wrap gap-1">
          {links.map(([to, label]) => (
            <NavLink key={to} to={to!} end className={({ isActive }) => `btn ${isActive ? 'bg-gray-900 text-white' : 'text-gray-600 hover:bg-gray-100'}`}>
              {label}
            </NavLink>
          ))}
        </nav>
        <span className="text-sm text-gray-600">{session.user.name}</span>
        <button className="btn-light" onClick={() => { saveSession(null); setSession(null); }}>Sign out</button>
      </header>
      <main>
        <Routes>
          <Route path="/" element={<Events />} />
          <Route path="/bookings" element={<Bookings />} />
          <Route path="/agent" element={<Agent />} />
          {isAdmin && <Route path="/admin" element={<Admin />} />}
          <Route path="*" element={<Navigate to="/" replace />} />
        </Routes>
      </main>
    </div>
  );
}
