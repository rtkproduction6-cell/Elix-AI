
import React, { useState, useEffect, useRef, useCallback } from 'react';
import { AIApp, ModelType, AIAppCapabilities, Chat, AppVersion, Role, Message } from '../types';
import { generateAppConfig, generateStreamingResponse } from '../services/gemini';
import MessageItem from './MessageItem';

interface AppBuilderProps {
  activeChat: Chat;
  onUpdateChat: (updates: Partial<Chat>) => void;
  onSaveApp: (app: AIApp) => void;
  onClose: () => void;
}

const EMOJIS = ['🤖', '🎨', '💻', '✍️', '🔬', '🧠', '🍳', '🏋️', '🌍', '📊', '🎮', '🔍', '🛡️', '⚡', '🌟', '📁', '🛠️'];

const DEFAULT_CONFIG: AIApp = {
  id: '',
  name: 'New Agent',
  description: 'Autonomous persona.',
  icon: '🤖',
  systemInstruction: 'You are a professional AI assistant.',
  model: ModelType.FLASH,
  color: '#6366f1',
  temperature: 0.7,
  capabilities: {
    webSearch: true,
    imageGeneration: true,
    videoGeneration: false,
    webArchitecture: false,
    gameDesign: false
  },
  updatedAt: Date.now()
};

export default function AppBuilder({ activeChat, onUpdateChat, onSaveApp, onClose }: AppBuilderProps) {
  const [popupView, setPopupView] = useState<'playground' | 'manifest' | null>(null);
  const [prompt, setPrompt] = useState('');
  const [isGenerating, setIsGenerating] = useState(false);
  const [playgroundMessages, setPlaygroundMessages] = useState<Message[]>([]);
  const [isPlaygroundTyping, setIsPlaygroundTyping] = useState(false);
  const [playgroundInput, setPlaygroundInput] = useState('');
  
  const [config, setConfig] = useState<AIApp>(
    activeChat.appVersions && activeChat.appVersions.length > 0 
      ? activeChat.appVersions[activeChat.appVersions.length - 1].config 
      : { ...DEFAULT_CONFIG, id: Date.now().toString() }
  );

  const scrollRef = useRef<HTMLDivElement>(null);
  const playgroundEndRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    if (activeChat.appVersions && activeChat.appVersions.length > 0) {
      setConfig(activeChat.appVersions[activeChat.appVersions.length - 1].config);
    }
  }, [activeChat.id, activeChat.appVersions?.length]);

  useEffect(() => {
    scrollRef.current?.scrollTo({ top: scrollRef.current.scrollHeight, behavior: 'smooth' });
  }, [activeChat.messages, isGenerating]);

  useEffect(() => {
    if (playgroundEndRef.current) {
      playgroundEndRef.current.scrollIntoView({ behavior: 'smooth' });
    }
  }, [playgroundMessages, isPlaygroundTyping]);

  const handleArchitect = async (e?: React.FormEvent) => {
    e?.preventDefault();
    if (!prompt.trim() || isGenerating) return;

    setIsGenerating(true);
    const userPrompt = prompt;
    setPrompt('');

    try {
      const partialConfig = await generateAppConfig(userPrompt, activeChat.messages);
      const newConfig: AIApp = { ...config, ...partialConfig, id: config.id, updatedAt: Date.now() };
      const newVersion: AppVersion = { id: Date.now().toString(), config: newConfig, timestamp: Date.now(), prompt: userPrompt };

      setConfig(newConfig);
      onUpdateChat({ 
        appVersions: [...(activeChat.appVersions || []), newVersion],
        messages: [
          ...activeChat.messages, 
          { id: Date.now().toString(), role: Role.USER, content: `Architect Directive: ${userPrompt}`, timestamp: Date.now(), type: 'text' }, 
          { id: (Date.now() + 1).toString(), role: Role.ASSISTANT, content: "Neural architecture evolved. Agent protocol updated.", timestamp: Date.now(), type: 'text' }
        ]
      });
    } catch (err) { 
      console.error(err); 
    } finally { 
      setIsGenerating(false); 
    }
  };

  const handleTestInPlayground = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!playgroundInput.trim() || isPlaygroundTyping) return;

    const userMsg: Message = { id: Date.now().toString(), role: Role.USER, content: playgroundInput, timestamp: Date.now(), type: 'text' };
    setPlaygroundMessages(prev => [...prev, userMsg]);
    setPlaygroundInput('');
    setIsPlaygroundTyping(true);

    try {
      let streamContent = "";
      const assistantId = (Date.now() + 1).toString();
      setPlaygroundMessages(prev => [...prev, { id: assistantId, role: Role.ASSISTANT, content: "", timestamp: Date.now(), type: 'text' }]);

      await generateStreamingResponse(playgroundInput, playgroundMessages, config.model, config.capabilities.webSearch, (chunk) => {
        streamContent += chunk;
        setPlaygroundMessages(prev => prev.map(m => m.id === assistantId ? { ...m, content: streamContent } : m));
      }, config.systemInstruction);
    } catch (err) { 
      console.error(err); 
    } finally { 
      setIsPlaygroundTyping(false); 
    }
  };

  const toggleCap = (key: keyof AIAppCapabilities) => {
    setConfig(prev => ({ ...prev, capabilities: { ...prev.capabilities, [key]: !prev.capabilities[key] } }));
  };

  return (
    <div className="fixed inset-0 z-[60] bg-[#020617] flex flex-col fade-in overflow-hidden text-slate-200">
      {/* Header */}
      <header className="h-14 bg-[#0a0a0f] border-b border-white/5 flex items-center justify-between px-4 sm:px-6 shrink-0 z-20 shadow-xl">
        <div className="flex items-center space-x-3">
          <button onClick={onClose} className="w-9 h-9 rounded-xl hover:bg-white/5 text-slate-500 hover:text-white transition-all flex items-center justify-center border border-white/5"><i className="fas fa-arrow-left text-[10px]"></i></button>
          <div className="flex flex-col text-left">
            <h2 className="text-[10px] font-black text-white uppercase tracking-[0.2em]">Agent Lab</h2>
            <span className="text-[8px] text-blue-500 font-bold uppercase tracking-widest">Logic Terminal</span>
          </div>
        </div>

        <div className="flex items-center space-x-2">
           <button onClick={() => setPopupView('playground')} className="px-4 py-2 rounded-xl text-[9px] font-black uppercase tracking-widest bg-blue-600 text-white shadow-lg flex items-center space-x-2 hover:bg-blue-500 transition-all">
             <i className="fas fa-vial text-[8px]"></i>
             <span className="hidden sm:inline">Validate Build</span>
           </button>
           <button onClick={() => setPopupView('manifest')} className="w-9 h-9 rounded-xl bg-slate-800 text-slate-400 border border-white/5 flex items-center justify-center hover:text-white transition-colors" title="Inspect Manifest">
             <i className="fas fa-file-code text-[10px]"></i>
           </button>
           <button onClick={() => onSaveApp(config)} className="px-4 py-2 bg-white text-slate-950 rounded-xl text-[9px] font-black uppercase tracking-widest hover:bg-slate-100 transition-all shadow-xl active:scale-95">Deploy</button>
        </div>
      </header>

      <div className="flex-1 flex flex-col md:flex-row overflow-hidden">
        {/* Interaction Sidebar */}
        <aside className="w-full md:w-[380px] bg-[#08080c] border-b md:border-b-0 md:border-r border-white/5 flex flex-col shrink-0 overflow-hidden">
          <div className="p-3 border-b border-white/5 bg-black/20 flex items-center justify-between">
            <span className="text-[8px] font-black text-slate-600 uppercase tracking-widest">Architect Interaction Logs</span>
          </div>
          <div ref={scrollRef} className="flex-1 overflow-y-auto p-4 custom-scrollbar space-y-4">
            {activeChat.messages.length === 0 ? (
               <div className="h-full flex flex-col items-center justify-center text-center opacity-10 p-10">
                  <i className="fas fa-robot text-4xl mb-4"></i>
                  <p className="text-[9px] font-black uppercase tracking-[0.2em]">Awaiting Architect directives...</p>
               </div>
            ) : activeChat.messages.map(msg => (
              <div key={msg.id} className="scale-[0.85] origin-top-left -mb-6">
                <MessageItem message={msg} />
              </div>
            ))}
            {isGenerating && <div className="text-[9px] font-black text-blue-400 uppercase tracking-widest animate-pulse ml-12">Synthesizing Logic...</div>}
          </div>
        </aside>

        {/* Staging Dashboard */}
        <main className="flex-1 bg-[#020617] flex flex-col overflow-hidden relative">
          <div className="flex-1 overflow-y-auto custom-scrollbar p-6 md:p-10 space-y-12">
               {/* Visual Identity Staging */}
               <div className="max-w-3xl mx-auto flex flex-col items-center py-8">
                  <div className="relative group">
                    <div className="absolute inset-0 bg-blue-600 blur-[60px] opacity-10 group-hover:opacity-20 transition-opacity"></div>
                    <div className="w-24 h-24 rounded-[2.5rem] bg-slate-900 border border-white/10 flex items-center justify-center text-5xl shadow-[0_20px_50px_rgba(0,0,0,0.5)] mb-6 transition-transform group-hover:scale-105" style={{ borderTop: `4px solid ${config.color}` }}>
                      {config.icon}
                    </div>
                  </div>
                  <div className="flex flex-wrap gap-1.5 justify-center max-w-sm px-4">
                      {EMOJIS.map(e => <button key={e} onClick={() => setConfig(prev => ({ ...prev, icon: e }))} className={`w-8 h-8 flex items-center justify-center rounded-xl text-sm hover:bg-white/5 transition-all ${config.icon === e ? 'bg-white/10 border border-white/10' : 'opacity-40 grayscale hover:grayscale-0 hover:opacity-100'}`}>{e}</button>)}
                  </div>
                  <div className="mt-8 text-center space-y-2">
                    <h3 className="text-xl font-black text-white uppercase tracking-widest">{config.name}</h3>
                    <p className="text-[10px] text-slate-500 font-bold uppercase tracking-[0.2em] max-w-md">{config.description}</p>
                  </div>
               </div>

               {/* Core Config Staging */}
               <div className="max-w-3xl mx-auto grid grid-cols-1 md:grid-cols-2 gap-6">
                  <div className="space-y-4 bg-slate-900/40 p-6 rounded-[2rem] border border-white/5 shadow-xl">
                     <label className="text-[9px] font-black text-slate-500 uppercase tracking-widest flex items-center"><i className="fas fa-brain mr-2"></i> Logic Nucleus</label>
                     <div className="flex p-0.5 bg-black/40 rounded-xl border border-white/5">
                        <button onClick={() => setConfig(prev => ({ ...prev, model: ModelType.FLASH }))} className={`flex-1 py-2 rounded-lg text-[9px] font-black uppercase tracking-widest transition-all ${config.model === ModelType.FLASH ? 'bg-slate-700 text-white shadow-lg' : 'text-slate-600 hover:text-slate-400'}`}>Flash-L</button>
                        <button onClick={() => setConfig(prev => ({ ...prev, model: ModelType.PRO }))} className={`flex-1 py-2 rounded-lg text-[9px] font-black uppercase tracking-widest transition-all ${config.model === ModelType.PRO ? 'bg-blue-600 text-white shadow-lg' : 'text-slate-600 hover:text-slate-400'}`}>Ultra-H</button>
                     </div>
                  </div>
                  <div className="space-y-4 bg-slate-900/40 p-6 rounded-[2rem] border border-white/5 shadow-xl">
                     <div className="flex items-center justify-between">
                        <label className="text-[9px] font-black text-slate-500 uppercase tracking-widest flex items-center"><i className="fas fa-wind mr-2"></i> Creative Entropy</label>
                        <span className="text-[10px] font-mono font-black text-blue-400">{config.temperature.toFixed(1)}</span>
                     </div>
                     <input type="range" min="0" max="2" step="0.1" value={config.temperature} onChange={e => setConfig(prev => ({ ...prev, temperature: parseFloat(e.target.value) }))} className="w-full h-1 bg-slate-800 rounded-full appearance-none cursor-pointer accent-blue-500" />
                  </div>
               </div>

               {/* Capability Staging */}
               <div className="max-w-3xl mx-auto space-y-4">
                  <label className="text-[9px] font-black text-slate-500 uppercase tracking-widest ml-4 flex items-center"><i className="fas fa-bolt mr-2 text-blue-500"></i> Active Capabilities</label>
                  <div className="grid grid-cols-2 sm:grid-cols-5 gap-3">
                    {[
                      { key: 'webSearch', label: 'Search', icon: 'fa-globe' },
                      { key: 'imageGeneration', label: 'Images', icon: 'fa-image' },
                      { key: 'videoGeneration', label: 'Videos', icon: 'fa-film' },
                      { key: 'webArchitecture', label: 'Web', icon: 'fa-code' },
                      { key: 'gameDesign', label: 'Games', icon: 'fa-gamepad' }
                    ].map(cap => (
                      <button 
                        key={cap.key} 
                        onClick={() => toggleCap(cap.key as keyof AIAppCapabilities)}
                        className={`p-4 rounded-2xl border transition-all flex flex-col items-center space-y-2 group ${config.capabilities[cap.key as keyof AIAppCapabilities] ? 'bg-blue-600/10 border-blue-500/50 shadow-lg' : 'bg-slate-900 border-white/5 opacity-50 grayscale hover:grayscale-0'}`}
                      >
                        <i className={`fas ${cap.icon} text-sm ${config.capabilities[cap.key as keyof AIAppCapabilities] ? 'text-blue-400' : 'text-slate-600 group-hover:text-slate-300'}`}></i>
                        <span className={`text-[8px] font-black uppercase tracking-widest ${config.capabilities[cap.key as keyof AIAppCapabilities] ? 'text-white' : 'text-slate-600'}`}>{cap.label}</span>
                      </button>
                    ))}
                  </div>
               </div>

               {/* Persona Staging */}
               <div className="max-w-3xl mx-auto space-y-4">
                  <label className="text-[9px] font-black text-slate-500 uppercase tracking-widest ml-4 flex items-center"><i className="fas fa-scroll mr-2"></i> Agent Protocol (System)</label>
                  <textarea 
                    value={config.systemInstruction} 
                    onChange={e => setConfig(prev => ({ ...prev, systemInstruction: e.target.value }))} 
                    placeholder="Input persona definition or use the Architect to generate..."
                    className="w-full bg-slate-900/60 border border-white/5 rounded-[2rem] p-8 text-[12px] text-slate-200 h-64 outline-none focus:border-blue-500/40 transition-all resize-none leading-relaxed font-mono shadow-inner" 
                  />
               </div>
          </div>

          {/* Version Ribbon */}
          {activeChat.appVersions && activeChat.appVersions.length > 0 && (
            <div className="h-28 bg-[#0a0a0f] border-t border-white/5 flex flex-col shrink-0">
               <div className="px-6 py-2 border-b border-white/5 flex items-center justify-between">
                  <span className="text-[8px] font-black text-slate-600 uppercase tracking-widest">Genetic History Ribbon</span>
               </div>
               <div className="flex-1 flex items-center space-x-3 px-6 overflow-x-auto no-scrollbar py-3">
                  {activeChat.appVersions.slice().reverse().map((v, idx) => (
                    <button 
                      key={v.id} 
                      onClick={() => setConfig(v.config)} 
                      className={`h-full min-w-[160px] max-w-[160px] p-4 rounded-2xl border transition-all text-left flex flex-col justify-between shrink-0 group ${config.updatedAt === v.config.updatedAt ? 'bg-blue-600/10 border-blue-500/40 shadow-inner' : 'bg-slate-900 border-white/5 hover:border-white/20'}`}
                    >
                       <div className="flex items-center justify-between">
                          <span className="text-[7px] text-slate-600 font-bold uppercase">v{activeChat.appVersions!.length - idx}.0</span>
                          {config.updatedAt === v.config.updatedAt && <div className="w-1.5 h-1.5 rounded-full bg-blue-500 shadow-[0_0_8px_rgba(59,130,246,1)]"></div>}
                       </div>
                       <p className="text-[9px] text-slate-400 font-medium truncate italic leading-tight group-hover:text-white transition-colors">"{v.prompt}"</p>
                       <span className="text-[7px] text-slate-700 font-black uppercase mt-1">{new Date(v.timestamp).toLocaleTimeString([], {hour:'2-digit', minute:'2-digit'})}</span>
                    </button>
                  ))}
               </div>
            </div>
          )}
        </main>
      </div>

      {/* Command Center */}
      <footer className="p-4 sm:p-6 bg-[#0a0a0f] border-t border-white/5 relative z-20">
         <div className="max-w-4xl mx-auto">
            <form onSubmit={handleArchitect} className="relative bg-[#1a1a1a] border border-white/10 rounded-2xl p-3 shadow-[0_10px_30px_rgba(0,0,0,0.5)] focus-within:ring-1 focus-within:ring-blue-500/30 transition-all flex items-center space-x-3 pr-4">
              <div className="pl-3 text-slate-600">
                <i className="fas fa-terminal text-[10px]"></i>
              </div>
              <textarea 
                value={prompt} 
                onChange={e => setPrompt(e.target.value)} 
                onKeyDown={e => { if(e.key === 'Enter' && !e.shiftKey) { e.preventDefault(); handleArchitect(); }}}
                placeholder="Instruct the Agent Architect (e.g., 'Make a specialized coding mentor agent')..." 
                className="flex-1 bg-transparent border-none focus:ring-0 text-xs py-2 px-1 resize-none max-h-32 text-slate-100 placeholder-slate-700 leading-relaxed font-mono" 
                rows={1} 
              />
              <button type="submit" disabled={!prompt.trim() || isGenerating} className={`w-10 h-10 rounded-xl text-white shadow-xl transition-all flex items-center justify-center shrink-0 ${isGenerating ? 'bg-slate-800' : 'bg-blue-600 hover:bg-blue-500 active:scale-95'}`}>
                <i className={`fas ${isGenerating ? 'fa-circle-notch fa-spin' : 'fa-dna'} text-[11px]`}></i>
              </button>
            </form>
         </div>
      </footer>

      {/* Popup Views */}
      {popupView && (
        <div className="fixed inset-0 z-[110] flex items-center justify-center md:p-12 fade-in">
          <div className="absolute inset-0 bg-[#020617]/98 backdrop-blur-3xl" onClick={() => setPopupView(null)}></div>
          <div className="w-full h-full bg-[#0a0a0f] md:rounded-[2.5rem] shadow-[0_0_150px_rgba(0,0,0,1)] border border-white/10 overflow-hidden flex flex-col relative z-[120] scale-in">
            <header className="h-14 bg-slate-900/40 border-b border-white/5 flex items-center justify-between px-4 sm:px-8 shrink-0">
              <div className="flex items-center space-x-3">
                 <div className={`w-2.5 h-2.5 rounded-full ${popupView === 'playground' ? 'bg-blue-500 animate-pulse shadow-[0_0_10px_rgba(59,130,246,0.8)]' : 'bg-slate-500'}`}></div>
                 <span className="text-[10px] font-black text-white uppercase tracking-[0.3em]">{popupView === 'playground' ? 'Behavioral Staging' : 'Manifest data'}</span>
              </div>
              <button onClick={() => setPopupView(null)} className="w-9 h-9 rounded-xl bg-slate-800 hover:bg-red-600 text-white flex items-center justify-center transition-all shadow-xl border border-white/5"><i className="fas fa-times"></i></button>
            </header>

            <div className="flex-1 overflow-hidden bg-black flex flex-col">
              {popupView === 'playground' ? (
                <div className="flex-1 flex flex-col bg-[#050505]">
                  <div className="flex-1 overflow-y-auto p-6 md:p-12 custom-scrollbar space-y-8">
                    {playgroundMessages.length === 0 ? (
                      <div className="h-full flex flex-col items-center justify-center text-center space-y-6 opacity-20">
                         <div className="w-20 h-20 rounded-[2rem] border border-white/10 flex items-center justify-center">
                            <i className="fas fa-vial text-4xl"></i>
                         </div>
                         <p className="text-[10px] font-black uppercase tracking-[0.4em]">Validation Runtime Ready</p>
                      </div>
                    ) : (
                      <div className="max-w-2xl mx-auto space-y-8">
                        {playgroundMessages.map(m => <div key={m.id} className="scale-95 origin-top-left -mb-6"><MessageItem message={m} /></div>)}
                        {isPlaygroundTyping && <div className="text-[9px] font-black text-blue-400 uppercase tracking-widest animate-pulse ml-16">Agent Reasoning...</div>}
                      </div>
                    )}
                    <div ref={playgroundEndRef} />
                  </div>
                  <div className="p-6 bg-[#0a0a0f] border-t border-white/5">
                     <form onSubmit={handleTestInPlayground} className="max-w-xl mx-auto flex items-center bg-[#121218] border border-white/5 rounded-2xl p-2 pr-3 space-x-3 shadow-2xl">
                       <input value={playgroundInput} onChange={e => setPlaygroundInput(e.target.value)} placeholder={`Input to ${config.name}...`} className="flex-1 bg-transparent border-none focus:ring-0 text-[12px] py-2 px-3 text-slate-100 placeholder-slate-800" />
                       <button type="submit" disabled={!playgroundInput.trim() || isPlaygroundTyping} className="w-9 h-9 bg-blue-600 hover:bg-blue-500 text-white rounded-xl flex items-center justify-center shadow-lg transition-all active:scale-95"><i className="fas fa-paper-plane text-[10px]"></i></button>
                     </form>
                  </div>
                </div>
              ) : (
                <div className="w-full h-full bg-[#050505] overflow-hidden flex flex-col">
                   <div className="h-10 border-b border-white/5 bg-white/5 flex items-center justify-between px-6 shrink-0">
                      <span className="text-[9px] font-mono text-slate-600">agent_manifest.json</span>
                      <button onClick={() => { navigator.clipboard.writeText(JSON.stringify(config, null, 2)); alert("Manifest copied."); }} className="px-3 py-1 rounded-md bg-blue-600/10 hover:bg-blue-600 text-blue-400 hover:text-white text-[9px] font-black uppercase tracking-widest transition-all">Copy</button>
                   </div>
                   <pre className="flex-1 p-10 text-[12px] font-mono text-blue-400/60 overflow-auto custom-scrollbar italic leading-relaxed">
                      <code>{JSON.stringify(config, null, 4)}</code>
                   </pre>
                </div>
              )}
            </div>
          </div>
        </div>
      )}
      <style>{`
        .no-scrollbar::-webkit-scrollbar { display: none; }
        .no-scrollbar { -ms-overflow-style: none; scrollbar-width: none; }
        input[type=range]::-webkit-slider-thumb { -webkit-appearance: none; height: 14px; width: 14px; border-radius: 50%; background: #ffffff; cursor: pointer; border: 2px solid #3b82f6; box-shadow: 0 0 10px rgba(59,130,246,0.3); }
        .scale-in { animation: scaleIn 0.5s cubic-bezier(0.16, 1, 0.3, 1) forwards; }
        @keyframes scaleIn { from { opacity: 0; transform: scale(0.95) translateY(20px); } to { opacity: 1; transform: scale(1) translateY(0); } }
      `}</style>
    </div>
  );
}
