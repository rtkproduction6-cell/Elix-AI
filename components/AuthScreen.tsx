
import React, { useState } from 'react';
import { UserProfile } from '../types';
import { MASTER_PRO_EMAIL, MASTER_PRO_NAME } from '../constants';

const Logo: React.FC<{ className?: string }> = ({ className = "w-16 h-16" }) => (
  <div className={`${className} rounded-[2.5rem] relative overflow-hidden shadow-[0_30px_60px_rgba(0,0,0,0.5)] group transition-all duration-1000 border border-white/10`}>
    <div className="absolute inset-0 bg-[#020617]"></div>
    
    {/* Blue/White Grainy Gradients */}
    <div className="absolute inset-0 opacity-70 bg-[radial-gradient(circle_at_0%_0%,#1d4ed8_0%,transparent_80%)]"></div>
    <div className="absolute inset-0 opacity-40 bg-[radial-gradient(circle_at_20%_95%,#f8fafc_0%,transparent_60%)]"></div>
    
    {/* Noise Texture */}
    <div className="absolute inset-0 opacity-25 mix-blend-overlay pointer-events-none bg-[url('data:image/svg+xml,%3Csvg viewBox=\'0 0 256 256\' xmlns=\'http://www.w3.org/2000/svg\'%3E%3Cfilter id=\'n\'%3E%3CfeTurbulence type=\'fractalNoise\' baseFrequency=\'0.85\' numOctaves=\'4\' stitchTiles=\'stitch\'/%3E%3C/filter%3E%3Crect width=\'100%25\' height=\'100%25\' filter=\'url(%23n)\'/%3E%3C/svg%3E')]"></div>

    <div className="absolute inset-0 flex items-center justify-center">
      <div className="w-1/2 h-1/2 border-2 border-white/30 rounded-xl rotate-45 group-hover:rotate-[225deg] transition-transform duration-1000 shadow-[0_0_30px_rgba(255,255,255,0.1)]"></div>
    </div>
  </div>
);

interface AuthScreenProps {
  onLogin: (user: UserProfile) => void;
}

const AuthScreen: React.FC<AuthScreenProps> = ({ onLogin }) => {
  const [view, setView] = useState<'landing' | 'login' | 'signup' | 'google-setup'>('landing');
  const [isProcessing, setIsProcessing] = useState(false);
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [googleName, setGoogleName] = useState('');
  const [googleEmail, setGoogleEmail] = useState('');

  const handleSimulatedAuth = (type: 'google' | 'email') => {
    setIsProcessing(true);
    setTimeout(() => {
      const finalEmail = type === 'google' ? (googleEmail || 'user@gmail.com') : (email || 'user@elix.ai');
      const isMasterPro = finalEmail.toLowerCase() === MASTER_PRO_EMAIL.toLowerCase();

      const simulatedUser: UserProfile = {
        name: isMasterPro ? MASTER_PRO_NAME : (type === 'google' ? (googleName || 'New User') : (email.split('@')[0] || 'New User')),
        avatar: isMasterPro ? '👑' : (type === 'google' ? '✨' : '👤'),
        email: finalEmail,
        tier: isMasterPro ? 'Pro' : 'Free',
        joinedDate: Date.now(),
        provider: type,
        isGoogleLinked: type === 'google'
      };
      onLogin(simulatedUser);
      setIsProcessing(false);
    }, 1500);
  };

  return (
    <div className="fixed inset-0 z-[200] bg-[#020617] flex items-center justify-center overflow-hidden">
      {/* Immersive background nodes */}
      <div className="absolute top-0 left-0 w-full h-full overflow-hidden pointer-events-none">
        <div className="absolute top-[-20%] left-[-10%] w-[60%] h-[60%] bg-blue-600/10 blur-[150px] rounded-full animate-pulse"></div>
        <div className="absolute bottom-[-20%] right-[-10%] w-[60%] h-[60%] bg-indigo-600/10 blur-[150px] rounded-full animate-pulse delay-700"></div>
        <div className="absolute top-[20%] right-[-5%] w-[40%] h-[40%] bg-purple-600/5 blur-[120px] rounded-full"></div>
      </div>

      <div className="relative z-10 w-full max-w-lg p-10 text-center fade-in">
        <Logo className="w-28 h-28 mx-auto mb-12 transform hover:rotate-6 active:scale-95 duration-500" />
        
        {view === 'landing' && (
          <div className="space-y-12 animate-in fade-in slide-in-from-bottom-6 duration-700">
            <div className="space-y-4">
              <h1 className="text-5xl font-black text-white tracking-tighter uppercase mb-2">Elix Intelligence</h1>
              <p className="text-slate-500 text-lg leading-relaxed px-8 font-medium">
                Sovereign reasoning. Generative mastery. <br/>The terminal for the next age of thought.
              </p>
            </div>

            <div className="space-y-5 max-w-sm mx-auto">
              <button 
                onClick={() => setView('google-setup')}
                className="w-full flex items-center justify-center space-x-4 bg-white hover:bg-slate-100 text-slate-950 py-5 rounded-[2rem] font-black uppercase tracking-widest text-[11px] transition-all shadow-[0_20px_40px_rgba(255,255,255,0.1)] transform hover:-translate-y-1 active:translate-y-0"
              >
                <img src="https://www.gstatic.com/firebasejs/ui/2.0.0/images/auth/google.svg" className="w-5 h-5" alt="Google" />
                <span>Continue with Google</span>
              </button>

              <div className="flex items-center space-x-6 text-slate-800 py-2">
                <div className="h-px flex-1 bg-white/5"></div>
                <span className="text-[10px] uppercase font-black tracking-[0.3em]">Protocol Bypass</span>
                <div className="h-px flex-1 bg-white/5"></div>
              </div>

              <button 
                onClick={() => setView('signup')}
                className="w-full bg-slate-900 hover:bg-slate-800 text-white py-5 rounded-[2rem] font-black uppercase tracking-widest text-[11px] transition-all border border-white/5 transform hover:-translate-y-1 active:translate-y-0 shadow-2xl"
              >
                Initialize Account
              </button>
              
              <p className="text-slate-600 text-[10px] font-black uppercase tracking-widest pt-4">
                Active chain? <button onClick={() => setView('login')} className="text-indigo-400 hover:text-indigo-300 transition-colors underline decoration-2 underline-offset-4 ml-1">Establish Link</button>
              </p>
            </div>
          </div>
        )}

        {view === 'google-setup' && (
          <div className="space-y-10 animate-in slide-in-from-bottom-6 duration-700 max-w-sm mx-auto">
            <div className="text-left">
              <button onClick={() => setView('landing')} className="text-slate-600 hover:text-white mb-8 flex items-center space-x-3 group font-black uppercase tracking-widest text-[9px]">
                <i className="fas fa-arrow-left-long transition-transform group-hover:-translate-x-2"></i>
                <span>Return to Origin</span>
              </button>
              <h2 className="text-3xl font-black text-white mb-2 uppercase tracking-tight">Identity Anchor</h2>
              <p className="text-slate-500 text-sm font-medium">Verify your Google credentials to continue.</p>
            </div>

            <div className="space-y-5">
               <div className="text-left space-y-3">
                <label className="text-[10px] font-black text-slate-600 uppercase tracking-[0.2em] ml-4">Full Identity Name</label>
                <input 
                  type="text" 
                  value={googleName}
                  onChange={(e) => setGoogleName(e.target.value)}
                  placeholder="Subject name..."
                  className="w-full bg-slate-900/50 border border-white/5 rounded-[1.5rem] px-8 py-5 text-sm text-white placeholder-slate-700 outline-none focus:border-indigo-500/50 transition-all shadow-inner"
                />
              </div>
              <div className="text-left space-y-3">
                <label className="text-[10px] font-black text-slate-600 uppercase tracking-[0.2em] ml-4">Verification Email</label>
                <input 
                  type="email" 
                  value={googleEmail}
                  onChange={(e) => setGoogleEmail(e.target.value)}
                  placeholder="id@nexus.com"
                  className="w-full bg-slate-900/50 border border-white/5 rounded-[1.5rem] px-8 py-5 text-sm text-white placeholder-slate-700 outline-none focus:border-indigo-500/50 transition-all shadow-inner"
                />
              </div>
              <button 
                onClick={() => handleSimulatedAuth('google')}
                disabled={!googleEmail || isProcessing}
                className="w-full bg-indigo-600 hover:bg-indigo-500 text-white py-5 rounded-[2rem] font-black uppercase tracking-widest text-[11px] transition-all shadow-[0_20px_40px_rgba(99,102,241,0.2)] active:scale-[0.98] disabled:opacity-50 mt-6"
              >
                {isProcessing ? <i className="fas fa-sync fa-spin"></i> : 'Confirm Google Sync'}
              </button>
            </div>
          </div>
        )}

        {(view === 'login' || view === 'signup') && (
          <div className="space-y-10 animate-in slide-in-from-bottom-6 duration-700 max-w-sm mx-auto">
            <div className="text-left">
              <button onClick={() => setView('landing')} className="text-slate-600 hover:text-white mb-8 flex items-center space-x-3 group font-black uppercase tracking-widest text-[9px]">
                <i className="fas fa-arrow-left-long transition-transform group-hover:-translate-x-2"></i>
                <span>Backtrack</span>
              </button>
              <h2 className="text-3xl font-black text-white mb-2 uppercase tracking-tight">{view === 'login' ? 'Nexus Re-entry' : 'Identity Genesis'}</h2>
              <p className="text-slate-500 text-sm font-medium">Input terminal credentials to access core logic.</p>
            </div>

            <div className="space-y-5">
              <div className="text-left space-y-3">
                <label className="text-[10px] font-black text-slate-600 uppercase tracking-[0.2em] ml-4">Neural Address</label>
                <input 
                  type="email" 
                  value={email}
                  onChange={(e) => setEmail(e.target.value)}
                  placeholder="address@elix.ai"
                  className="w-full bg-slate-900/50 border border-white/5 rounded-[1.5rem] px-8 py-5 text-sm text-white placeholder-slate-700 outline-none focus:border-indigo-500/50 transition-all shadow-inner"
                />
              </div>
              <div className="text-left space-y-3">
                <label className="text-[10px] font-black text-slate-600 uppercase tracking-[0.2em] ml-4">Secure Passkey</label>
                <input 
                  type="password" 
                  value={password}
                  onChange={(e) => setPassword(e.target.value)}
                  placeholder="••••••••"
                  className="w-full bg-slate-900/50 border border-white/5 rounded-[1.5rem] px-8 py-5 text-sm text-white placeholder-slate-700 outline-none focus:border-indigo-500/50 transition-all shadow-inner"
                />
              </div>
              
              <button 
                onClick={() => handleSimulatedAuth('email')}
                disabled={!email || !password || isProcessing}
                className="w-full bg-indigo-600 hover:bg-indigo-500 text-white py-5 rounded-[2rem] font-black uppercase tracking-widest text-[11px] transition-all shadow-[0_20px_40px_rgba(99,102,241,0.2)] active:scale-[0.98] disabled:opacity-50 mt-6"
              >
                {isProcessing ? <i className="fas fa-sync fa-spin"></i> : (view === 'login' ? 'Establish Link' : 'Initialize Identity')}
              </button>
            </div>
          </div>
        )}

        <footer className="mt-24">
          <p className="text-slate-800 text-[10px] uppercase tracking-[0.4em] font-black">
            Powered by Gemini Multi-Modal Engine
          </p>
        </footer>
      </div>
    </div>
  );
};

export default AuthScreen;
