'use client';

import { useState } from 'react';
import { ChevronDown, Bell, User, LogOut, Menu } from 'lucide-react';
import { useApp } from '@/context/AppContext';
import { useRouter } from 'next/navigation';

interface HeaderProps {
  onMenuClick: () => void;
}

export default function Header({ onMenuClick }: HeaderProps) {
  const { user, setUser } = useApp();
  const [dropdownOpen, setDropdownOpen] = useState(false);
  const router = useRouter();

  return (
    <header className="no-print px-4 py-3 flex justify-between items-center border-b flex-shrink-0"
      style={{ background: 'var(--bg-secondary)', borderColor: 'var(--border)' }}>

      {/* Left: Hamburger (mobile) + Title */}
      <div className="flex items-center gap-3">
        <button onClick={onMenuClick}
          className="lg:hidden p-2 rounded-xl hover:bg-slate-100 transition-all"
          style={{ color: 'var(--text-secondary)' }}>
          <Menu size={20} />
        </button>
        <div className="lg:hidden">
          <span className="font-extrabold tracking-tight gradient-text text-sm">Vrindavan GC</span>
        </div>
      </div>

      {/* Right */}
      <div className="flex items-center gap-2 ml-auto">
        <button className="relative p-2 rounded-xl transition-all hover:bg-slate-100"
          style={{ color: 'var(--text-secondary)' }}>
          <Bell size={18} />
          <span className="absolute top-1.5 right-1.5 h-1.5 w-1.5 rounded-full" style={{ background: '#7c3aed' }} />
        </button>

        <div className="relative">
          <button onClick={() => setDropdownOpen(!dropdownOpen)}
            className="flex items-center gap-2 py-1.5 px-2 rounded-xl transition-all hover:bg-slate-100">
            <div className="w-8 h-8 rounded-lg flex items-center justify-center text-sm font-bold text-white"
              style={{ background: 'linear-gradient(135deg, #7c3aed, #06b6d4)' }}>
              {user?.name?.charAt(0)}
            </div>
            <div className="hidden sm:block text-left">
              <p className="text-sm font-semibold leading-none" style={{ color: 'var(--text-primary)' }}>{user?.name}</p>
              <p className="text-xs mt-0.5" style={{ color: 'var(--text-muted)' }}>{user?.role}</p>
            </div>
            <ChevronDown size={14} className={`transition-transform hidden sm:block ${dropdownOpen ? 'rotate-180' : ''}`}
              style={{ color: 'var(--text-muted)' }} />
          </button>

          {dropdownOpen && (
            <div className="absolute right-0 mt-2 w-48 rounded-2xl shadow-lg py-2 z-50 border"
              style={{ background: 'var(--bg-secondary)', borderColor: 'var(--border)' }}>
              <div className="px-4 py-2.5 border-b mb-1" style={{ borderColor: 'var(--border)' }}>
                <p className="font-semibold text-sm" style={{ color: 'var(--text-primary)' }}>{user?.name}</p>
                <p className="text-xs" style={{ color: 'var(--text-muted)' }}>{user?.role}</p>
              </div>
              <button className="w-full flex items-center gap-2 px-4 py-2 text-sm hover:bg-slate-50 transition-all"
                style={{ color: 'var(--text-secondary)' }}>
                <User size={14} /> Profile
              </button>
              <button onClick={() => { setDropdownOpen(false); setUser(null); router.push('/login'); }}
                className="w-full flex items-center gap-2 px-4 py-2 text-sm hover:bg-red-50 transition-all"
                style={{ color: '#ef4444' }}>
                <LogOut size={14} /> Logout
              </button>
            </div>
          )}
        </div>
      </div>
    </header>
  );
}
