'use client';

import { useEffect } from 'react';
import { X, CheckCircle, AlertCircle, Info } from 'lucide-react';

interface NotificationProps {
  message: string;
  type: string;
  onClose: () => void;
}

export default function Notification({ message, type, onClose }: NotificationProps) {
  useEffect(() => {
    if (!message) return;
    const timer = setTimeout(() => onClose(), 4000);
    return () => clearTimeout(timer);
  }, [message, onClose]);

  if (!message) return null;

  const config: Record<string, { bg: string; border: string; text: string; icon: React.ReactNode }> = {
    success: {
      bg: '#f0fdf4', border: '#22c55e', text: '#15803d',
      icon: <CheckCircle size={18} color="#22c55e" />,
    },
    error: {
      bg: '#fef2f2', border: '#ef4444', text: '#b91c1c',
      icon: <AlertCircle size={18} color="#ef4444" />,
    },
    info: {
      bg: '#eff6ff', border: '#3b82f6', text: '#1d4ed8',
      icon: <Info size={18} color="#3b82f6" />,
    },
  };

  const c = config[type] || config.info;

  return (
    <div
      className="fixed top-5 right-5 z-[200] flex items-center gap-3 px-5 py-3.5 rounded-2xl shadow-lg animate-slide-in-right border-l-4 text-sm font-medium"
      style={{ background: c.bg, borderColor: c.border, color: c.text, minWidth: '280px' }}
    >
      {c.icon}
      <p className="flex-1">{message}</p>
      <button onClick={onClose} className="ml-2 opacity-50 hover:opacity-100 transition-opacity">
        <X size={15} />
      </button>
    </div>
  );
}
