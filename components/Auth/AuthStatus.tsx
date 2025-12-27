
import React, { useState } from 'react';
import { useAuth } from '../../context/AuthContext';
import { User, LogOut, LogIn, ShieldCheck, Loader2 } from 'lucide-react';

const AuthStatus: React.FC = () => {
  const { user, loading, login, logout, providerName } = useAuth();
  const [showDropdown, setShowDropdown] = useState(false);

  if (loading) {
    return (
      <div className="flex items-center gap-2 px-3 py-2 text-slate-400">
        <Loader2 size={16} className="animate-spin" />
      </div>
    );
  }

  if (!user) {
    return (
      <button 
        onClick={login}
        className="flex items-center gap-2 px-4 py-2 bg-blue-600 hover:bg-blue-700 text-white text-sm font-medium rounded-lg transition shadow-md"
      >
        <LogIn size={16} />
        Sign In
      </button>
    );
  }

  return (
    <div className="relative">
      <button 
        onClick={() => setShowDropdown(!showDropdown)}
        className="flex items-center gap-2 p-1 pl-3 rounded-full bg-slate-800 border border-slate-700 hover:border-blue-500 transition"
      >
        <div className="flex flex-col items-end pr-1 hidden sm:flex">
          <span className="text-xs font-bold text-slate-200 truncate max-w-[100px]">{user.displayName}</span>
          <span className="text-[9px] text-slate-500 uppercase tracking-tighter flex items-center gap-1">
            <ShieldCheck size={8} /> {providerName}
          </span>
        </div>
        {user.photoURL ? (
          <img src={user.photoURL} alt="Profile" className="w-8 h-8 rounded-full border border-slate-600" />
        ) : (
          <div className="w-8 h-8 rounded-full bg-blue-500 flex items-center justify-center">
            <User size={16} className="text-white" />
          </div>
        )}
      </button>

      {showDropdown && (
        <>
          <div className="fixed inset-0 z-40" onClick={() => setShowDropdown(false)} />
          <div className="absolute right-0 mt-2 w-48 rounded-lg shadow-xl bg-slate-800 border border-slate-700 z-50 overflow-hidden py-1 animate-in fade-in zoom-in-95">
            <div className="px-4 py-2 border-b border-slate-700 mb-1">
               <p className="text-xs font-semibold text-slate-400 truncate">{user.email}</p>
            </div>
            <button 
              onClick={() => { logout(); setShowDropdown(false); }}
              className="w-full flex items-center gap-2 px-4 py-2 text-sm text-red-400 hover:bg-red-500/10 transition"
            >
              <LogOut size={14} />
              Sign Out
            </button>
          </div>
        </>
      )}
    </div>
  );
};

export default AuthStatus;
