
import React, { useState, useMemo } from 'react';
import { UserProfile, Chat } from '../types';
import { MASTER_PRO_EMAIL } from '../constants';

interface AccountManagerProps {
  user: UserProfile;
  chats: Chat[];
  onUpdate: (user: UserProfile) => void;
  onClose: () => void;
  onLogout: () => void;
  onShowUpgrade?: () => void;
}

const AVATARS = ['👤', '🤖', '🦊', '🐱', '🐼', '🦁', '🚀', '🧠', '✨', '⚡', '👑'];

const AccountManager: React.FC<AccountManagerProps> = ({ user, chats, onUpdate, onClose, onLogout, onShowUpgrade }) => {
  const [activeTab, setActiveTab] = useState<'profile' | 'stats' | 'security' | 'subscription'>('profile');
  const [editName, setEditName] = useState(user.name);
  const [editEmail, setEditEmail] = useState(user.email);
  const [editAvatar, setEditAvatar] = useState(user.avatar);
  const [isLinking, setIsLinking] = useState(false);
  const [googleEmailInput, setGoogleEmailInput] = useState('');

  const isMasterPro = useMemo(() => user.email.toLowerCase() === MASTER_PRO_EMAIL.toLowerCase(), [user.email]);
  const isPro = user.tier === 'Pro' || isMasterPro;

  const handleSave = () => {
    onUpdate({
      ...user,
      name: editName,
      email: editEmail,
      avatar: editAvatar
    });
    setActiveTab('profile');
  };

  const handleLinkGoogle = (e: React.FormEvent) => {
    e.preventDefault();
    if (!googleEmailInput) return;
    setIsLinking(true);
    setTimeout(() => {
      const isNewMasterPro = googleEmailInput.toLowerCase() === MASTER_PRO_EMAIL.toLowerCase();
      onUpdate({
        ...user,
        isGoogleLinked: true,
        email: googleEmailInput,
        tier: isNewMasterPro ? 'Pro' : user.tier
      });
      setIsLinking(false);
      setGoogleEmailInput('');
    }, 1500);
  };

  const handleUnlinkGoogle = () => {
    if (confirm("Are you sure you want to unlink your Google account?")) {
      onUpdate({ ...user, isGoogleLinked: false });
    }
  };

  const totalMessages = chats.reduce((acc, chat) => acc + chat.messages.length, 0);
  const totalGenerations = chats.reduce((acc, chat) => {
    return acc + chat.messages.filter(m => m.type === 'image' || m.type === 'video').length;
  }, 0);

  return (
    <div className="fixed inset-0 z-[110] bg-slate-950/90 backdrop-blur-md flex items-center justify-center p-4">
      <div className="bg-slate-900 border border-slate-800 w-full max-w-xl rounded-[2.5rem] shadow-2xl flex flex-col max-h-[85vh] fade-in overflow-hidden">
        {/* Header */}
        <div className="p-8 pb-4 flex items-center justify-between">
          <div className="flex items-center space-x-4">
            <div className="w-12 h-12 rounded-2xl bg-blue-600/10 border border-blue-500/20 flex items-center justify-center text-blue-400 shadow-xl">
              <i className="fas fa-id-card text-2xl"></i>
            </div>
            <div>
              <h2 className="text-xl font-bold text-white">Neural Hub</h2>
              <p className="text-[10px] text-slate-500 uppercase tracking-widest font-black">Identity & Workspace</p>
            </div>
          </div>
          <button onClick={onClose} className="w-10 h-10 rounded-full bg-slate-800 text-slate-400 hover:text-white flex items-center justify-center transition-all border border-white/5">
            <i className="fas fa-times"></i>
          </button>
        </div>

        {/* Tabs */}
        <div className="px-8 mb-6">
          <div className="flex bg-slate-800/50 p-1 rounded-2xl border border-white/5">
            {(['profile', 'stats', 'security', 'subscription'] as const).map(tab => (
              <button
                key={tab}
                onClick={() => setActiveTab(tab)}
                className={`flex-1 py-2.5 rounded-xl text-[10px] font-black uppercase tracking-wider transition-all ${
                  activeTab === tab ? 'bg-blue-600 text-white shadow-lg shadow-blue-600/20' : 'text-slate-500 hover:text-slate-300'
                }`}
              >
                {tab}
              </button>
            ))}
          </div>
        </div>

        {/* Content */}
        <div className="flex-1 overflow-y-auto px-8 pb-8 custom-scrollbar">
          {activeTab === 'profile' && (
            <div className="space-y-8 animate-in slide-in-from-bottom-2 duration-300">
              <div className="flex flex-col items-center py-4">
                <div className="relative group">
                  <div className="w-24 h-24 rounded-[2.5rem] bg-slate-800 border-2 border-slate-700 flex items-center justify-center text-5xl shadow-2xl mb-4 transition-transform group-hover:scale-105 transform rotate-3">
                    {editAvatar}
                  </div>
                  <div className="absolute -bottom-1 -right-1 flex flex-wrap gap-1 justify-center max-w-[120px] bg-slate-900/90 backdrop-blur-md p-2 rounded-xl border border-white/10 opacity-0 group-hover:opacity-100 transition-opacity z-10 shadow-2xl">
                    {AVATARS.map(a => (
                      <button 
                        key={a} 
                        onClick={() => setEditAvatar(a)}
                        className={`text-lg hover:scale-125 transition-transform ${editAvatar === a ? 'grayscale-0' : 'grayscale opacity-50'}`}
                      >
                        {a}
                      </button>
                    ))}
                  </div>
                </div>
                <div className="text-center flex flex-col items-center space-y-3">
                  <span className={`px-4 py-1.5 rounded-full border text-[10px] font-black uppercase tracking-[0.2em] shadow-lg ${isPro ? 'bg-indigo-500/10 border-indigo-500/30 text-indigo-400 animate-pulse' : 'bg-slate-500/10 border-slate-500/20 text-slate-400'}`}>
                    {user.tier} Access
                  </span>
                  {!isPro && onShowUpgrade && (
                    <button 
                      onClick={onShowUpgrade}
                      className="px-8 py-2.5 bg-gradient-to-r from-blue-600 to-indigo-600 hover:from-blue-500 hover:to-indigo-500 text-white rounded-xl text-[10px] font-black uppercase tracking-widest shadow-[0_10px_20px_rgba(59,130,246,0.3)] transition-all active:scale-95"
                    >
                      <i className="fas fa-crown mr-2"></i>Upgrade to Pro
                    </button>
                  )}
                </div>
              </div>

              <div className="space-y-4">
                <div className="space-y-2">
                  <label className="text-[10px] font-black text-slate-500 uppercase tracking-widest ml-2 flex items-center"><i className="fas fa-user-edit mr-2 opacity-50"></i>Display Name</label>
                  <input 
                    type="text" 
                    value={editName}
                    onChange={(e) => setEditName(e.target.value)}
                    className="w-full bg-slate-800/50 border border-white/5 rounded-2xl px-6 py-4 text-sm text-slate-200 outline-none focus:border-blue-500/50 transition-all shadow-inner"
                  />
                </div>
                <div className="space-y-2">
                  <label className="text-[10px] font-black text-slate-500 uppercase tracking-widest ml-2 flex items-center"><i className="fas fa-envelope mr-2 opacity-50"></i>Neural ID (Email)</label>
                  <input 
                    type="email" 
                    value={isMasterPro ? 'Verified System Admin' : editEmail}
                    readOnly={isMasterPro}
                    onChange={(e) => setEditEmail(e.target.value)}
                    className={`w-full bg-slate-800/50 border border-white/5 rounded-2xl px-6 py-4 text-sm outline-none focus:border-blue-500/50 transition-all ${isMasterPro ? 'text-indigo-400 font-bold italic opacity-80 cursor-not-allowed' : 'text-slate-200'}`}
                  />
                </div>
                <button 
                  onClick={handleSave}
                  className="w-full py-5 bg-white text-slate-900 rounded-2xl text-xs font-black uppercase tracking-widest transition-all shadow-2xl active:scale-95 mt-4"
                >
                  Update Workspace
                </button>
              </div>
            </div>
          )}

          {activeTab === 'subscription' && (
            <div className="space-y-8 animate-in slide-in-from-bottom-2 duration-300">
               <div className={`p-8 rounded-[2.5rem] border-2 relative overflow-hidden ${isPro ? 'bg-indigo-600/5 border-indigo-500/30' : 'bg-slate-800/30 border-white/5'}`}>
                  <div className="absolute top-0 right-0 p-4">
                     <i className={`fas ${isPro ? 'fa-crown text-indigo-500 text-3xl opacity-30' : 'fa-star text-slate-700 text-3xl opacity-20'}`}></i>
                  </div>
                  <h3 className="text-xl font-black text-white mb-1 uppercase tracking-tight">{user.tier} Plan</h3>
                  <p className="text-xs text-slate-500 font-bold uppercase tracking-widest mb-6">{isPro ? 'Active Subscription' : 'Free Limited Version'}</p>
                  
                  {isPro ? (
                    <div className="space-y-4 pt-6 border-t border-white/5">
                       <div className="flex items-center justify-between">
                          <span className="text-[10px] text-slate-400 font-black uppercase tracking-widest">Billing Cycle</span>
                          <span className="text-[10px] text-white font-bold uppercase">Monthly Neural Pass</span>
                       </div>
                       <div className="flex items-center justify-between">
                          <span className="text-[10px] text-slate-400 font-black uppercase tracking-widest">Next Renewal</span>
                          <span className="text-[10px] text-indigo-400 font-bold uppercase">{new Date(Date.now() + 30 * 24 * 60 * 60 * 1000).toLocaleDateString()}</span>
                       </div>
                       <div className="flex items-center justify-between">
                          <span className="text-[10px] text-slate-400 font-black uppercase tracking-widest">Status</span>
                          <span className="px-2 py-0.5 bg-emerald-500/10 text-emerald-500 rounded border border-emerald-500/20 text-[8px] font-black uppercase">Auto-Renew On</span>
                       </div>
                    </div>
                  ) : (
                    <div className="space-y-6">
                       <p className="text-sm text-slate-400 leading-relaxed italic">You are currently using the limited free version. Upgrade to Pro for unlimited creative capabilities.</p>
                       <button 
                        onClick={onShowUpgrade}
                        className="w-full py-4 bg-blue-600 hover:bg-blue-500 text-white rounded-2xl text-[10px] font-black uppercase tracking-widest shadow-xl transition-all"
                       >
                         Upgrade Now
                       </button>
                    </div>
                  )}
               </div>

               {isPro && (
                 <div className="space-y-3">
                    <button className="w-full py-4 bg-slate-800/50 hover:bg-slate-800 text-slate-400 hover:text-white border border-white/5 rounded-2xl text-[10px] font-black uppercase tracking-widest transition-all">Download Invoices</button>
                    <button className="w-full py-4 bg-red-500/5 hover:bg-red-500/10 text-red-500/70 hover:text-red-500 border border-red-500/10 rounded-2xl text-[10px] font-black uppercase tracking-widest transition-all">Cancel Subscription</button>
                 </div>
               )}
            </div>
          )}

          {activeTab === 'stats' && (
            <div className="space-y-6 animate-in slide-in-from-bottom-2 duration-300">
              <div className="grid grid-cols-2 gap-4">
                <div className="bg-slate-800/40 border border-white/5 p-6 rounded-[2rem] text-center shadow-lg">
                  <div className="text-3xl font-black text-white mb-1 tracking-tighter">{chats.length}</div>
                  <div className="text-[9px] text-slate-500 font-black uppercase tracking-[0.2em]">Archived Chains</div>
                </div>
                <div className="bg-slate-800/40 border border-white/5 p-6 rounded-[2rem] text-center shadow-lg">
                  <div className="text-3xl font-black text-white mb-1 tracking-tighter">{totalMessages}</div>
                  <div className="text-[9px] text-slate-500 font-black uppercase tracking-[0.2em]">Neural Queries</div>
                </div>
                <div className="bg-slate-800/40 border border-white/5 p-6 rounded-[2rem] text-center shadow-lg">
                  <div className="text-3xl font-black text-white mb-1 tracking-tighter">{totalGenerations}</div>
                  <div className="text-[9px] text-slate-500 font-black uppercase tracking-[0.2em]">Media Assets</div>
                </div>
                <div className="bg-slate-800/40 border border-white/5 p-6 rounded-[2rem] text-center shadow-lg">
                  <div className="text-3xl font-black text-white mb-1 tracking-tighter">{Math.ceil((Date.now() - user.joinedDate) / (1000 * 60 * 60 * 24))}</div>
                  <div className="text-[9px] text-slate-500 font-black uppercase tracking-[0.2em]">Active Tenure</div>
                </div>
              </div>

              <div className="bg-gradient-to-br from-blue-600/5 to-indigo-600/5 border border-white/5 p-8 rounded-[2.5rem] shadow-inner">
                <div className="flex items-center justify-between mb-4">
                  <h4 className="text-[10px] font-black text-white uppercase tracking-[0.2em]">Neural Storage</h4>
                  <span className="text-[10px] text-blue-400 font-black font-mono">24.8 GB used</span>
                </div>
                <div className="h-2 w-full bg-slate-800 rounded-full overflow-hidden p-0.5">
                  <div className="h-full bg-blue-500 rounded-full w-[12%] shadow-[0_0_10px_rgba(59,130,246,0.5)]" />
                </div>
              </div>
            </div>
          )}

          {activeTab === 'security' && (
            <div className="space-y-10 animate-in slide-in-from-bottom-2 duration-300 py-2">
              <div className="space-y-5">
                <div className="flex items-center space-x-3 px-1">
                  <div className="w-8 h-8 rounded-lg bg-blue-500/10 flex items-center justify-center text-blue-500 border border-blue-500/20">
                    <i className="fas fa-link text-sm"></i>
                  </div>
                  <h3 className="text-[10px] font-black text-white uppercase tracking-[0.2em]">Verified Anchors</h3>
                </div>
                
                <div className="bg-slate-800/30 border border-white/5 rounded-[2rem] p-8 shadow-2xl">
                  <div className="flex items-center justify-between">
                    <div className="flex items-center space-x-4">
                      <div className="w-12 h-12 bg-white rounded-xl flex items-center justify-center shrink-0 shadow-lg">
                        <img src="https://www.gstatic.com/firebasejs/ui/2.0.0/images/auth/google.svg" className="w-6 h-6" alt="Google" />
                      </div>
                      <div className="overflow-hidden">
                        <p className="text-sm font-black text-white truncate tracking-tight">Google Identity</p>
                        <p className="text-[10px] text-slate-500 uppercase font-black tracking-widest">
                          {user.isGoogleLinked ? 'System Connected' : 'Not Anchored'}
                        </p>
                      </div>
                    </div>
                    {user.isGoogleLinked ? (
                      <button 
                        onClick={handleUnlinkGoogle}
                        className="px-5 py-2.5 bg-red-500/10 text-red-500 hover:bg-red-500 hover:text-white rounded-xl text-[10px] font-black uppercase tracking-wider transition-all border border-red-500/20 shadow-lg"
                      >
                        Disconnect
                      </button>
                    ) : (
                      <span className="text-[10px] font-black text-slate-600 uppercase tracking-widest mr-4">Cloud Sync Ready</span>
                    )}
                  </div>

                  {!user.isGoogleLinked && (
                    <form onSubmit={handleLinkGoogle} className="mt-8 space-y-4 pt-8 border-t border-white/5">
                      <p className="text-[10px] text-slate-500 font-bold leading-relaxed italic uppercase tracking-tighter">
                        Link your Google identity to persist neural history across multidimensional environments.
                      </p>
                      <input 
                        type="email" 
                        required
                        placeholder="Neural ID (alex@gmail.com)"
                        value={googleEmailInput}
                        onChange={(e) => setGoogleEmailInput(e.target.value)}
                        className="w-full bg-slate-900 border border-white/10 rounded-2xl px-6 py-4 text-sm text-slate-200 outline-none focus:border-blue-500/50 transition-all shadow-inner"
                      />
                      <button 
                        type="submit"
                        disabled={isLinking || !googleEmailInput}
                        className="w-full py-4 bg-white text-slate-900 hover:bg-slate-100 rounded-2xl text-[10px] font-black uppercase tracking-widest transition-all shadow-2xl active:scale-95 disabled:opacity-50"
                      >
                        {isLinking ? <i className="fas fa-circle-notch fa-spin"></i> : 'Establish Cloud Anchor'}
                      </button>
                    </form>
                  )}
                </div>
              </div>

              <div className="pt-8 space-y-6">
                <div className="h-px bg-white/5 mx-1"></div>
                <button 
                  onClick={onLogout}
                  className="w-full py-5 bg-red-500/10 hover:bg-red-500/20 text-red-400 border border-red-500/20 rounded-[1.5rem] text-[10px] font-black uppercase tracking-[0.2em] transition-all shadow-lg flex items-center justify-center space-x-3 active:scale-95"
                >
                  <i className="fas fa-power-off text-xs"></i>
                  <span>Terminate Neural Session</span>
                </button>
              </div>
            </div>
          )}
        </div>
      </div>
    </div>
  );
};

export default AccountManager;
