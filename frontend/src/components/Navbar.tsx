import React from 'react';
import { Sparkles, FileText, PlayCircle, BarChart3, Binary, LogOut, User as UserIcon } from 'lucide-react';
import { User } from '../types';

interface NavbarProps {
  activeTab: string;
  setActiveTab: (tab: string) => void;
  currentUser: User | null;
  onLogout: () => void;
  onStartInterview: () => void;
}

export const Navbar: React.FC<NavbarProps> = ({
  activeTab,
  setActiveTab,
  currentUser,
  onLogout,
  onStartInterview
}) => {
  const navItems = [
    { id: 'dashboard', label: 'Dashboard', icon: Sparkles },
    { id: 'resume', label: 'Resume Analyzer', icon: FileText },
    { id: 'interview', label: 'Mock Interview', icon: PlayCircle },
    { id: 'progress', label: 'Progress Tracking', icon: BarChart3 },
    { id: 'research', label: 'Model Research', icon: Binary },
  ];

  return (
    <header className="sticky top-0 z-50 border-b border-white/[0.07] bg-[#08090d]/80 backdrop-blur-2xl">
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 h-16 flex items-center justify-between">
        {/* Brand Logo */}
        <div 
          onClick={() => setActiveTab('dashboard')}
          className="flex items-center gap-3 cursor-pointer group"
        >
          <div className="relative">
            <div className="absolute -inset-0.5 bg-gradient-to-r from-cyan-500 via-blue-500 to-indigo-500 rounded-xl blur-[6px] opacity-70 group-hover:opacity-100 transition duration-200" />
            <div className="relative w-10 h-10 rounded-xl bg-[#0b0e17] border border-white/20 flex items-center justify-center shadow-lg">
              <Sparkles className="w-5 h-5 text-cyan-400 group-hover:scale-110 group-hover:text-cyan-200 transition-all duration-200" />
            </div>
          </div>
          <div>
            <div className="text-sm font-bold tracking-tight text-white flex items-center gap-2">
              <span>Antigravity</span>
              <span className="text-[10px] uppercase font-bold px-1.5 py-0.5 rounded bg-cyan-500/20 text-cyan-300 border border-cyan-500/40 font-mono">AI Studio</span>
            </div>
            <div className="text-[10px] font-medium text-zinc-400 tracking-wide">
              Interview Intelligence Suite
            </div>
          </div>
        </div>

        {/* Navigation Tabs */}
        <nav className="hidden md:flex items-center gap-1 bg-[#0f121d]/90 p-1 rounded-2xl border border-white/[0.08] shadow-inner shadow-black/40">
          {navItems.map((item) => {
            const Icon = item.icon;
            const isActive = activeTab === item.id;
            return (
              <button
                key={item.id}
                onClick={() => setActiveTab(item.id)}
                className={`flex items-center gap-2 px-3.5 py-1.5 rounded-xl text-xs font-medium transition-colors duration-75 ${
                  isActive
                    ? 'bg-gradient-to-r from-cyan-600 via-blue-600 to-indigo-600 text-white shadow-lg shadow-cyan-600/25 border border-cyan-400/40 font-bold'
                    : 'text-zinc-400 hover:text-zinc-200 hover:bg-white/[0.05]'
                }`}
              >
                <Icon className={`w-3.5 h-3.5 ${isActive ? 'text-cyan-200' : 'text-zinc-400'}`} />
                {item.label}
              </button>
            );
          })}
        </nav>

        {/* Action Controls & User Profile */}
        <div className="flex items-center gap-3">
          <button
            onClick={onStartInterview}
            className="hidden sm:flex items-center gap-2 px-4 py-1.5 bg-gradient-to-r from-cyan-500 via-blue-600 to-indigo-600 hover:from-cyan-400 hover:to-blue-500 text-white text-xs font-bold rounded-xl shadow-[0_0_20px_rgba(6,182,212,0.35)] border border-cyan-400/40 transition-colors duration-75 active:scale-[0.98]"
          >
            <PlayCircle className="w-4 h-4 text-cyan-200" />
            New Interview
          </button>

          {currentUser ? (
            <div className="flex items-center gap-3 pl-3 border-l border-white/[0.08]">
              <div className="hidden lg:block text-right">
                <div className="flex items-center justify-end gap-1.5">
                  <span className="text-xs font-semibold text-zinc-200">{currentUser.full_name}</span>
                  {currentUser.is_admin && (
                    <span className="text-[9px] uppercase tracking-wider font-bold px-1.5 py-0.5 rounded bg-gradient-to-r from-amber-500/25 to-amber-600/20 text-amber-300 border border-amber-500/40 shadow-sm shadow-amber-500/20">
                      Admin
                    </span>
                  )}
                </div>
                <div className="text-[10px] text-zinc-500 truncate max-w-[140px] font-mono">{currentUser.email}</div>
              </div>
              <button
                onClick={onLogout}
                title="Sign out"
                className="p-2 rounded-xl bg-white/[0.04] hover:bg-rose-500/10 text-zinc-400 hover:text-rose-400 border border-white/[0.08] hover:border-rose-500/30 transition-all duration-200"
              >
                <LogOut className="w-4 h-4" />
              </button>
            </div>
          ) : (
            <button
              onClick={() => setActiveTab('auth')}
              className="flex items-center gap-1.5 px-3.5 py-1.5 bg-white/[0.04] hover:bg-white/[0.08] text-zinc-300 hover:text-white text-xs font-medium rounded-xl border border-white/[0.09] transition-all duration-200"
            >
              <UserIcon className="w-3.5 h-3.5 text-zinc-400" />
              Sign In
            </button>
          )}
        </div>
      </div>
    </header>
  );
};
