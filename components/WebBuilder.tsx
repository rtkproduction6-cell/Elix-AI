
import React, { useState, useEffect, useRef } from 'react';
import { generateWebsiteCode } from '../services/gemini';
import { Chat, WebVersion, Role } from '../types';
import MessageItem from './MessageItem';

interface WebBuilderProps {
  activeChat: Chat;
  onUpdateChat: (updates: Partial<Chat>) => void;
  onNewChat: () => void;
  onClose: () => void;
}

export default function WebBuilder({ activeChat, onUpdateChat, onNewChat, onClose }: WebBuilderProps) {
  const [popupView, setPopupView] = useState<'preview' | 'code' | null>(null);
  const [responsive, setResponsive] = useState<'desktop' | 'mobile'>('mobile');
  const [prompt, setPrompt] = useState('');
  const [isGenerating, setIsGenerating] = useState(false);
  const [iframeKey, setIframeKey] = useState(0);
  
  const [currentVersion, setCurrentVersion] = useState<WebVersion | null>(
    activeChat.webVersions && activeChat.webVersions.length > 0 
      ? activeChat.webVersions[activeChat.webVersions.length - 1] 
      : null
  );

  const scrollRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    if (activeChat.webVersions && activeChat.webVersions.length > 0) {
      setCurrentVersion(activeChat.webVersions[activeChat.webVersions.length - 1]);
    }
  }, [activeChat.id, activeChat.webVersions?.length]);

  useEffect(() => {
    scrollRef.current?.scrollTo({ top: scrollRef.current.scrollHeight, behavior: 'smooth' });
  }, [activeChat.messages, isGenerating]);

  const handleGenerate = async (e?: React.FormEvent) => {
    e?.preventDefault();
    if (!prompt.trim() || isGenerating) return;

    setIsGenerating(true);
    const userPrompt = prompt;
    setPrompt('');

    try {
      const code = await generateWebsiteCode(userPrompt, activeChat.messages, currentVersion?.code || null);
      const newVersion: WebVersion = { id: Date.now().toString(), code, timestamp: Date.now(), prompt: userPrompt };
      onUpdateChat({ 
        webVersions: [...(activeChat.webVersions || []), newVersion], 
        messages: [
          ...activeChat.messages, 
          { id: Date.now().toString(), role: Role.USER, content: userPrompt, timestamp: Date.now(), type: 'text' }, 
          { id: (Date.now() + 1).toString(), role: Role.ASSISTANT, content: "Neural architecture evolved. Build staged for preview.", timestamp: Date.now(), type: 'code' }
        ] 
      });
    } catch (err) { console.error(err); } finally { setIsGenerating(false); }
  };

  return (
    <div className="fixed inset-0 z-[100] bg-[#020617] flex flex-col fade-in overflow-hidden text-slate-200">
      {/* Header */}
      <header className="h-14 bg-[#0a0a0f] border-b border-white/5 flex items-center justify-between px-4 sm:px-6 shrink-0 z-20 shadow-xl">
        <div className="flex items-center space-x-3">
          <button onClick={onClose} className="w-9 h-9 rounded-xl hover:bg-white/5 text-slate-500 hover:text-white transition-all flex items-center justify-center border border-white/5"><i className="fas fa-arrow-left text-[10px]"></i></button>
          <div className="flex flex-col text-left">
            <h2 className="text-[10px] font-black text-white uppercase tracking-[0.2em]">Web Studio</h2>
            <span className="text-[8px] text-blue-500 font-bold uppercase tracking-widest">Architect Terminal</span>
          </div>
        </div>

        <div className="flex items-center space-x-2">
           {currentVersion && (
            <>
              <button onClick={() => setPopupView('preview')} className="px-4 py-2 rounded-xl text-[9px] font-black uppercase tracking-widest bg-blue-600 text-white shadow-lg flex items-center space-x-2 hover:bg-blue-500 transition-all">
                <i className="fas fa-rocket text-[8px]"></i>
                <span className="hidden sm:inline">Launch Build</span>
              </button>
              <button onClick={() => setPopupView('code')} className="w-9 h-9 rounded-xl bg-slate-800 text-slate-400 border border-white/5 flex items-center justify-center hover:text-white transition-colors" title="Inspect Logic">
                <i className="fas fa-code text-[10px]"></i>
              </button>
            </>
           )}
        </div>
      </header>

      <div className="flex-1 flex flex-col md:flex-row overflow-hidden">
        {/* Logs Sidebar */}
        <aside className="w-full md:w-[380px] bg-[#08080c] border-b md:border-b-0 md:border-r border-white/5 flex flex-col shrink-0 overflow-hidden">
          <div className="p-3 border-b border-white/5 bg-black/20 flex items-center justify-between">
            <span className="text-[8px] font-black text-slate-600 uppercase tracking-widest">Neural Interaction Logs</span>
            <div className="flex space-x-1">
              <div className="w-1.5 h-1.5 rounded-full bg-slate-800"></div>
              <div className="w-1.5 h-1.5 rounded-full bg-slate-800"></div>
              <div className="w-1.5 h-1.5 rounded-full bg-slate-800"></div>
            </div>
          </div>
          <div ref={scrollRef} className="flex-1 overflow-y-auto p-4 custom-scrollbar space-y-4">
            {activeChat.messages.length === 0 ? (
               <div className="h-full flex flex-col items-center justify-center text-center opacity-10 p-10">
                  <i className="fas fa-terminal text-4xl mb-4"></i>
                  <p className="text-[9px] font-black uppercase tracking-[0.2em]">Awaiting Link...</p>
               </div>
            ) : activeChat.messages.map(msg => (
              <div key={msg.id} className="scale-[0.85] origin-top-left -mb-6">
                <MessageItem message={msg} />
              </div>
            ))}
            {isGenerating && <div className="text-[9px] font-black text-blue-400 uppercase tracking-widest animate-pulse ml-12">Compiling Logic...</div>}
          </div>
        </aside>

        {/* Staging Dashboard */}
        <main className="flex-1 bg-[#020617] flex flex-col items-center justify-center p-8 relative overflow-hidden">
           <div className="absolute inset-0 opacity-[0.02] pointer-events-none" style={{ backgroundImage: `radial-gradient(#fff 1px, transparent 1px)`, backgroundSize: '30px 30px' }}></div>
           
           {currentVersion ? (
             <div className="max-w-md w-full space-y-10 text-center fade-in z-10">
               <div className="relative inline-block group">
                 <div className="absolute inset-0 bg-blue-600 blur-[80px] opacity-20 animate-pulse group-hover:opacity-40 transition-opacity"></div>
                 <div className="w-32 h-32 rounded-[3rem] bg-slate-900 border border-white/5 flex items-center justify-center mx-auto shadow-2xl relative">
                    <i className="fas fa-microchip text-blue-500 text-5xl"></i>
                 </div>
               </div>
               <div className="space-y-4">
                 <h3 className="text-2xl font-black text-white uppercase tracking-widest">Neural Manifest Staged</h3>
                 <p className="text-[11px] text-slate-500 font-bold uppercase tracking-[0.2em] leading-relaxed px-6">The architectural blueprint has been synthesized and compiled into the staging environment.</p>
               </div>
               <div className="flex flex-col space-y-3 px-10">
                  <button onClick={() => setPopupView('preview')} className="w-full py-5 bg-blue-600 hover:bg-blue-500 text-white rounded-2xl text-[10px] font-black uppercase tracking-[0.3em] shadow-[0_20px_40px_rgba(37,99,235,0.2)] transition-all transform hover:-translate-y-1 active:scale-95 flex items-center justify-center space-x-3">
                    <i className="fas fa-play text-[8px]"></i>
                    <span>Initialize Build</span>
                  </button>
                  <button onClick={() => setPopupView('code')} className="w-full py-5 bg-white/5 hover:bg-white/10 text-slate-400 hover:text-white border border-white/10 rounded-2xl text-[10px] font-black uppercase tracking-[0.3em] transition-all flex items-center justify-center space-x-3">
                    <i className="fas fa-code text-[8px]"></i>
                    <span>Inspect Source</span>
                  </button>
               </div>
             </div>
           ) : (
             <div className="text-center space-y-6 opacity-20">
                <div className="w-24 h-24 rounded-full border border-white/10 flex items-center justify-center mx-auto">
                   <i className="fas fa-drafting-compass text-5xl"></i>
                </div>
                <div className="space-y-2">
                   <p className="text-xs font-black uppercase tracking-[0.5em]">Engine Offline</p>
                   <p className="text-[9px] max-w-xs mx-auto uppercase tracking-widest">Input architectural directives below to start synthesis</p>
                </div>
             </div>
           )}
        </main>
      </div>

      {/* COMMAND CENTER (Bottom Input Area) */}
      <footer className="p-4 sm:p-6 bg-[#0a0a0f] border-t border-white/5 relative z-20">
         <div className="max-w-4xl mx-auto">
            <form onSubmit={handleGenerate} className="relative bg-[#1a1a1a] border border-white/10 rounded-2xl p-3 shadow-[0_10px_30px_rgba(0,0,0,0.5)] focus-within:ring-1 focus-within:ring-blue-500/30 transition-all flex items-center space-x-3 pr-4">
              <div className="pl-3 text-slate-600">
                <i className="fas fa-chevron-right text-[10px]"></i>
              </div>
              <textarea 
                value={prompt} 
                onChange={e => setPrompt(e.target.value)} 
                onKeyDown={e => { if(e.key === 'Enter' && !e.shiftKey) { e.preventDefault(); handleGenerate(); }}}
                placeholder="Instruct the Web Architect (e.g., 'Add a sleek hero section with glassmorphism')..." 
                className="flex-1 bg-transparent border-none focus:ring-0 text-xs py-2 px-1 resize-none max-h-32 text-slate-100 placeholder-slate-700 leading-relaxed font-mono" 
                rows={1} 
              />
              <button type="submit" disabled={!prompt.trim() || isGenerating} className={`w-10 h-10 rounded-xl text-white shadow-xl transition-all flex items-center justify-center shrink-0 ${isGenerating ? 'bg-slate-800' : 'bg-blue-600 hover:bg-blue-500 hover:shadow-blue-500/20 active:scale-95'}`}>
                <i className={`fas ${isGenerating ? 'fa-circle-notch fa-spin' : 'fa-paper-plane'} text-[11px]`}></i>
              </button>
            </form>
         </div>
      </footer>

      {/* PREVIEW POP-UP MODAL */}
      {popupView && (
        <div className="fixed inset-0 z-[110] flex items-center justify-center md:p-12 fade-in">
          <div className="absolute inset-0 bg-[#020617]/98 backdrop-blur-3xl" onClick={() => setPopupView(null)}></div>
          <div className="w-full h-full bg-[#0a0a0f] md:rounded-[2.5rem] shadow-2xl border border-white/10 overflow-hidden flex flex-col relative z-[120] scale-in">
            <header className="h-14 bg-slate-900/40 border-b border-white/5 flex items-center justify-between px-4 sm:px-8 shrink-0">
              <span className="text-[10px] font-black text-white uppercase tracking-[0.3em]">{popupView === 'preview' ? 'Runtime Environment' : 'Manifest Source'}</span>
              <div className="flex items-center space-x-3">
                {popupView === 'preview' && (
                  <div className="hidden sm:flex bg-black/40 p-1 rounded-xl border border-white/5 mr-4">
                     {(['desktop', 'mobile'] as const).map(m => (
                       <button key={m} onClick={() => setResponsive(m)} className={`px-4 py-1.5 rounded-lg text-[9px] font-black uppercase tracking-widest transition-all ${responsive === m ? 'bg-slate-700 text-white shadow-lg' : 'text-slate-500 hover:text-slate-300'}`}>{m}</button>
                     ))}
                  </div>
                )}
                <button onClick={() => setIframeKey(k => k + 1)} className="w-9 h-9 rounded-xl bg-slate-800 text-white flex items-center justify-center border border-white/5 hover:bg-slate-700 transition-all"><i className="fas fa-redo-alt text-[10px]"></i></button>
                <button onClick={() => setPopupView(null)} className="w-9 h-9 rounded-xl bg-slate-800 hover:bg-red-600 text-white flex items-center justify-center transition-all shadow-xl border border-white/5"><i className="fas fa-times text-[10px]"></i></button>
              </div>
            </header>

            <div className="flex-1 overflow-hidden bg-black flex flex-col items-center justify-center relative">
               {popupView === 'preview' ? (
                 <div className={`transition-all duration-700 w-full h-full relative ${responsive === 'mobile' ? 'max-w-[375px] max-h-[667px] rounded-3xl border-[12px] border-slate-900 shadow-2xl' : ''}`}>
                    {currentVersion && <iframe key={iframeKey} srcDoc={currentVersion.code} className="w-full h-full border-none pointer-events-auto bg-white" allow="autoplay" />}
                    <div className="absolute top-4 left-4 glass px-3 py-1.5 rounded-full border border-white/10 text-[8px] font-black text-slate-900 uppercase tracking-widest opacity-40">Staging Build active</div>
                 </div>
               ) : (
                 <div className="w-full h-full bg-[#050505] overflow-hidden flex flex-col">
                    <pre className="flex-1 p-6 md:p-10 text-[11px] font-mono text-slate-400 overflow-auto custom-scrollbar leading-relaxed">
                      <code>{currentVersion?.code}</code>
                    </pre>
                 </div>
               )}
            </div>
          </div>
        </div>
      )}
      <style>{`
        .scale-in { animation: scaleIn 0.5s cubic-bezier(0.16, 1, 0.3, 1) forwards; }
        @keyframes scaleIn { from { opacity: 0; transform: scale(0.95) translateY(20px); } to { opacity: 1; transform: scale(1) translateY(0); } }
      `}</style>
    </div>
  );
}
