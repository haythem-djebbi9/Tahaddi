import { ReactNode } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { useAuth } from '../auth';
import { Mascot } from './Mascot';

export function DashboardShell({
  title, accent = 'pink', children, right,
}: { title: string; accent?: 'pink' | 'blue' | 'purple'; children: ReactNode; right?: ReactNode }) {
  const { user, logout } = useAuth();
  const nav = useNavigate();
  const bar = { pink: 'from-pink-500 to-rose-400', blue: 'from-blue-500 to-sky-400', purple: 'from-purple-500 to-fuchsia-400' }[accent];

  return (
    <div className="min-h-screen bg-slate-50">
      <header className={`bg-gradient-to-l ${bar} text-white`}>
        <div className="mx-auto max-w-7xl px-4 h-16 flex items-center justify-between">
          <Link to="/" className="flex items-center gap-2">
            <div className="bg-white rounded-full p-1"><Mascot size={34} /></div>
            <span className="font-black">TAHADDI</span>
          </Link>
          <div className="font-black hidden md:block">{title}</div>
          <div className="flex items-center gap-3">
            {right}
            <div className="text-sm font-bold hidden sm:block">{user?.fullName}</div>
            <button onClick={() => { logout(); nav('/'); }} className="bg-white/20 hover:bg-white/30 rounded-full px-3 py-1.5 text-sm font-bold">خروج</button>
          </div>
        </div>
      </header>
      <div className="mx-auto max-w-7xl px-4 py-6">{children}</div>
    </div>
  );
}
