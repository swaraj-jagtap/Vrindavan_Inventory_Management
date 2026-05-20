'use client';

import { useState } from 'react';
import { useRouter } from 'next/navigation';
import { useApp } from '@/context/AppContext';
import { Leaf, Eye, EyeOff } from 'lucide-react';

const inputStyle = {
  background: '#f8faff',
  borderColor: '#e2e8f0',
  color: '#0f172a',
};

export default function LoginPage() {
  const [username, setUsername] = useState('');
  const [password, setPassword] = useState('');
  const [showPassword, setShowPassword] = useState(false);
  const [error, setError] = useState('');
  const { setUser } = useApp();
  const router = useRouter();

  const handleLogin = (e: React.FormEvent) => {
    e.preventDefault();
    const uname = username.toLowerCase().trim();
    const pass = password.trim();
    if ((uname === 'swaraj' && pass === 'Swaraj@2004') || (uname === 'staff' && pass === 'staff123')) {
      setUser({ name: username.trim().charAt(0).toUpperCase() + username.trim().slice(1), role: uname === 'swaraj' ? 'Admin' : 'Staff' });
      router.push('/');
    } else {
      setError('Invalid credentials. Please try again.');
    }
  };

  return (
    <div className="min-h-screen flex items-center justify-center relative overflow-hidden"
      style={{ background: 'linear-gradient(135deg, #f0f4ff 0%, #faf5ff 50%, #e0f2fe 100%)' }}>

      {/* Decorative blobs */}
      <div className="absolute top-0 left-0 w-80 h-80 rounded-full opacity-30 blur-3xl pointer-events-none"
        style={{ background: 'radial-gradient(circle, #c4b5fd, transparent)' }} />
      <div className="absolute bottom-0 right-0 w-96 h-96 rounded-full opacity-30 blur-3xl pointer-events-none"
        style={{ background: 'radial-gradient(circle, #a5f3fc, transparent)' }} />
      <div className="absolute top-1/2 right-1/4 w-64 h-64 rounded-full opacity-20 blur-3xl pointer-events-none"
        style={{ background: 'radial-gradient(circle, #fbcfe8, transparent)' }} />

      <div className="relative z-10 w-full max-w-md px-6">
        <div className="rounded-3xl border p-8 shadow-xl"
          style={{ background: 'rgba(255,255,255,0.85)', borderColor: '#e2e8f0', backdropFilter: 'blur(20px)' }}>

          {/* Brand */}
          <div className="text-center mb-8">
            <div className="w-20 h-20 bg-white rounded-full mx-auto mb-4 flex items-center justify-center shadow-lg border overflow-hidden p-1" style={{ borderColor: '#e2e8f0' }}>
              <img src="/logo.png" alt="Logo" className="w-full h-full object-contain" onError={(e) => {
                e.currentTarget.style.display = 'none';
                if (e.currentTarget.parentElement) {
                  e.currentTarget.parentElement.innerHTML = '<span class="text-violet-500 font-bold text-2xl">VG</span>';
                }
              }} />
            </div>
            <h1 className="text-3xl font-extrabold tracking-tight gradient-text">Vrindavan</h1>
            <p className="mt-1 text-sm" style={{ color: '#94a3b8' }}>Garden Center — Inventory System</p>
          </div>

          <form onSubmit={handleLogin} className="space-y-5">
            <div>
              <label className="block text-xs font-semibold mb-2 uppercase tracking-wider" style={{ color: '#64748b' }}>Username</label>
              <input type="text" value={username} onChange={e => setUsername(e.target.value)}
                placeholder="e.g. Swaraj or staff"
                className="w-full px-4 py-3 rounded-xl border text-sm transition-all"
                style={inputStyle} />
            </div>

            <div>
              <label className="block text-xs font-semibold mb-2 uppercase tracking-wider" style={{ color: '#64748b' }}>Password</label>
              <div className="relative">
                <input type={showPassword ? 'text' : 'password'} value={password} onChange={e => setPassword(e.target.value)}
                  placeholder="Enter your password"
                  className="w-full px-4 py-3 pr-12 rounded-xl border text-sm transition-all"
                  style={inputStyle} />
                <button type="button" onClick={() => setShowPassword(!showPassword)}
                  className="absolute right-3 top-1/2 -translate-y-1/2 transition-opacity opacity-40 hover:opacity-80"
                  style={{ color: '#64748b' }}>
                  {showPassword ? <EyeOff size={18} /> : <Eye size={18} />}
                </button>
              </div>
            </div>

            {error && (
              <div className="rounded-xl px-4 py-3 text-sm border"
                style={{ background: '#fef2f2', borderColor: '#fca5a5', color: '#b91c1c' }}>
                {error}
              </div>
            )}

            <button type="submit"
              className="w-full py-3 rounded-xl text-sm font-bold text-white transition-all hover:opacity-90 active:scale-[0.98] shadow-md"
              style={{ background: 'linear-gradient(135deg, #7c3aed, #06b6d4)' }}>
              Sign In
            </button>
          </form>

          <p className="mt-6 text-center text-xs" style={{ color: '#94a3b8' }}>
            Demo: <span style={{ color: '#7c3aed' }}>Swaraj / Swaraj@2004</span> &nbsp;|&nbsp; <span style={{ color: '#0891b2' }}>staff / staff123</span>
          </p>
        </div>
      </div>
    </div>
  );
}
