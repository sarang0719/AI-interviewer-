import React from 'react';
import { LayoutDashboard, FileText, Video, BarChart3, Cpu, LogOut, LogIn, Sparkles, Plus } from 'lucide-react';
import { User } from '../types';

interface NavbarProps { activeTab: string; setActiveTab: (tab: string) => void; currentUser: User | null; onLogout: () => void; onStartInterview: () => void }

export const Navbar: React.FC<NavbarProps> = ({ activeTab, setActiveTab, currentUser, onLogout, onStartInterview }) => {
  const items = [
    { id: 'dashboard', label: 'Dashboard', icon: LayoutDashboard },
    { id: 'interview', label: 'Interview', icon: Video },
    { id: 'resume', label: 'Resume AI', icon: FileText },
    { id: 'progress', label: 'Insights', icon: BarChart3 },
    { id: 'research', label: 'AI Models', icon: Cpu },
  ];
  const isLanding = activeTab === 'landing' || activeTab === 'auth';
  return <header className="topnav">
    <div className="topnav-inner">
      <button className="topnav-brand" onClick={() => setActiveTab('landing')} aria-label="InterviewAI home"><span className="topnav-mark"><Sparkles size={18}/></span><span>Interview<span className="brand-ai">AI</span><small>CAREER STUDIO</small></span></button>
      {!isLanding && <nav className="topnav-links" aria-label="Main navigation">{items.map(({id,label,icon:Icon}) => <button key={id} onClick={() => setActiveTab(id)} className={activeTab === id ? 'is-active' : ''} aria-current={activeTab === id ? 'page' : undefined}><Icon size={16}/><span>{label}</span></button>)}</nav>}
      <div className="topnav-actions">
        {isLanding ? <button className="topnav-primary" onClick={() => setActiveTab(currentUser ? 'dashboard' : 'auth')}>{currentUser ? 'Dashboard' : 'Sign in'}</button> : <><button className="topnav-primary" onClick={onStartInterview}><Plus size={16}/><span>New interview</span></button>{currentUser ? <button className="topnav-profile" onClick={onLogout} title={`Sign out ${currentUser.full_name}`} aria-label="Sign out"><span>{currentUser.full_name?.charAt(0).toUpperCase() || 'U'}</span><LogOut size={15}/></button> : <button className="topnav-profile" onClick={() => setActiveTab('auth')} aria-label="Sign in"><LogIn size={16}/></button>}</>}
      </div>
    </div>
  </header>;
};
