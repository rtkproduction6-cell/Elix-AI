
import React, { useState, useEffect, useRef, useMemo } from 'react';
import { 
  AIApp, Role, ModelType, Chat, Message, 
  GenerationMode, WebVersion, GameVersion, Game3DVersion, AppVersion, AIAppCapabilities 
} from '../types';
import { 
  generateAppConfig, generateStreamingResponse, generateWebsiteCode, 
  generateGameCode, generate3DGameCode 
} from '../services/gemini';
import MessageItem from './MessageItem';

interface StudioWorkspaceProps {
  activeChat: Chat;
  initialMode: GenerationMode;
  onUpdateChat: (updates: Partial<Chat>) => void;
  onSaveApp: (app: AIApp) => void;
  onClose: () => void;
}

const MODES = [
  { id: 'chat', name: 'Chat', icon: 'fa-message', color: 'text-indigo-400' },
  { id: 'website', name: 'Web', icon: 'fa-browser', color: 'text-emerald-400' },
  { id: 'game', name: 'Game', icon: 'fa-gamepad', color: 'text-purple-400' },
  { id: '3d_studio', name: '3D', icon: 'fa-cube', color: 'text-red-400' },
  { id: 'agent', name: 'Agent', icon: 'fa-robot', color: 'text-blue-400' }
];

export default function StudioWorkspace({ activeChat, initialMode, onUpdateChat, onSaveApp, onClose }: StudioWorkspaceProps) {
  const [mode, setMode] = useState<GenerationMode>(initialMode);
  const [view, setView] = useState<'playground' | 'preview' | 'code'>('playground');
  const [showPopup, setShowPopup] = useState(false);
  const [isGenerating, setIsGenerating] = useState(false);
  const [prompt, setPrompt] = useState('');
  const [systemInstruction, setSystemInstruction] = useState('');
  const [model, setModel] = useState<ModelType>(activeChat.model || ModelType.FLASH);
  const [temp, setTemp] = useState(0.7);
  const [iframeKey, setIframeKey] = useState(0);
  const [responsive, setResponsive] = useState<'desktop' | 'tablet' | 'mobile'>('mobile');

  // Configuration state for Agent Architect
  const [agentConfig, setAgentConfig] = useState<AIApp>({
    id: Date.now().toString(),
    name: 'New Agent',
    description: 'Autonomous reasoning engine.',
    icon: '🤖',
    systemInstruction: '',
    model: ModelType.FLASH,
    color: '#6366f1',
    temperature: 0.7,
    capabilities: { webSearch: true, imageGeneration: true, videoGeneration: false, webArchitecture: false, gameDesign: false },
    updatedAt: Date.now()
  });

  const scrollRef = useRef<HTMLDivElement>(null);
  const historyRibbonRef = useRef<HTMLDivElement>(null);
  const fileInputRef = useRef<HTMLInputElement>(null);

  const currentBuilds = useMemo(() => {
    if (mode === 'website') return activeChat.webVersions || [];
    if (mode === 'game') return activeChat.gameVersions || [];
    if (mode === '3d_studio') return activeChat.game3DVersions || [];
    if (mode === 'agent') return activeChat.appVersions || [];
    return [];
  }, [mode, activeChat.webVersions, activeChat.gameVersions, activeChat.game3DVersions, activeChat.appVersions]);

  const currentCode = useMemo(() => {
    if (mode === 'website' && activeChat.webVersions?.length) return activeChat.webVersions[activeChat.webVersions.length - 1].code;
    if (mode === 'game' && activeChat.gameVersions?.length) return activeChat.gameVersions[activeChat.gameVersions.length - 1].code;
    if (mode === '3d_studio' && activeChat.game3DVersions?.length) return activeChat.game3DVersions[activeChat.game3DVersions.length - 1].code;
    return null;
  }, [mode, activeChat.webVersions, activeChat.gameVersions, activeChat.game3DVersions]);

  useEffect(() => {
    if (mode === 'agent' && activeChat.appVersions?.length) {
      setAgentConfig(activeChat.appVersions[activeChat.appVersions.length - 1].config);
    }
  }, [mode, activeChat.appVersions]);

  useEffect(() => {
    scrollRef.current?.scrollTo({ top: scrollRef.current.scrollHeight, behavior: 'smooth' });
  }, [activeChat.messages, isGenerating]);

  // Set default responsive mode based on screen size
  useEffect(() => {
    if (window.innerWidth < 768) {
      setResponsive('mobile');
    } else {
      setResponsive('desktop');
    }
  }, []);

  const handleRunBuild = async (e?: React.FormEvent) => {
    e?.preventDefault();
    if (!prompt.trim() || isGenerating) return;

    setIsGenerating(true);
    const userPrompt = prompt;
    setPrompt('');

    try {
      if (mode === 'website') {
        const code = await generateWebsiteCode(userPrompt, activeChat.messages, currentCode);
        const version: WebVersion = { id: Date.now().toString(), code, timestamp: Date.now(), prompt: userPrompt };
        onUpdateChat({ 
          webVersions: [...(activeChat.webVersions || []), version],
          messages: [...activeChat.messages, { id: Date.now().toString(), role: Role.USER, content: `Synthesize: ${userPrompt}`, timestamp: Date.now(), type: 'text' }]
        });
        setShowPopup(true);
      } else if (mode === 'game') {
        const code = await generateGameCode(userPrompt, activeChat.messages, currentCode);
        const version: GameVersion = { id: Date.now().toString(), code, timestamp: Date.now(), prompt: userPrompt };
        onUpdateChat({ 
          gameVersions: [...(activeChat.gameVersions || []), version],
          messages: [...activeChat.messages, { id: Date.now().toString(), role: Role.USER, content: `Architect Game: ${userPrompt}`, timestamp: Date.now(), type: 'text' }]
        });
        setShowPopup(true);
      } else if (mode === '3d_studio') {
        const code = await generate3DGameCode(userPrompt, activeChat.messages, currentCode);
        const version: Game3DVersion = { id: Date.now().toString(), code, timestamp: Date.now(), prompt: userPrompt };
        onUpdateChat({ 
          game3DVersions: [...(activeChat.game3DVersions || []), version],
          messages: [...activeChat.messages, { id: Date.now().toString(), role: Role.USER, content: `World Building: ${userPrompt}`, timestamp: Date.now(), type: 'text' }]
        });
        setShowPopup(true);
      } else if (mode === 'agent') {
        const partial = await generateAppConfig(userPrompt, activeChat.messages);
        const newCfg = { ...agentConfig, ...partial, updatedAt: Date.now() };
        const version: AppVersion = { id: Date.now().toString(), config: newCfg, timestamp: Date.now(), prompt: userPrompt };
        setAgentConfig(newCfg);
        onUpdateChat({ 
          appVersions: [...(activeChat.appVersions || []), version],
          messages: [...activeChat.messages, { id: Date.now().toString(), role: Role.USER, content: `Configure Agent: ${userPrompt}`, timestamp: Date.now(), type: 'text' }]
        });
      } else {
        let streamContent = "";
        const assistantId = (Date.now() + 1).toString();
        onUpdateChat({ messages: [...activeChat.messages, { id: Date.now().toString(), role: Role.USER, content: userPrompt, timestamp: Date.now(), type: 'text' }, { id: assistantId, role: Role.ASSISTANT, content: "", timestamp: Date.now(), type: 'text' }] });
        
        await generateStreamingResponse(userPrompt, activeChat.messages, model, true, (chunk) => {
          streamContent += chunk;
          onUpdateChat({ messages: activeChat.messages.map(m => m.id === assistantId ? { ...m, content: streamContent } : m) });
        }, systemInstruction);
      }
    } catch (err) {
      console.error(err);
    } finally {
      setIsGenerating(false);
    }
  };

  const toggleCapability = (key: keyof AIAppCapabilities) => {
    setAgentConfig(prev => ({
      ...prev,
      capabilities: { ...prev.capabilities, [key]: !prev.capabilities[key] }
    }));
  };

  const switchVersion = (v: any) => {
    if (mode === 'website') onUpdateChat({ webVersions: [...activeChat.webVersions!.filter(x => x.id !== v.id), v] });
    if (mode === 'game') onUpdateChat({ gameVersions: [...activeChat.gameVersions!.filter(x => x.id !== v.id), v] });
    if (mode === '3d_studio') onUpdateChat({ game3DVersions: [...activeChat.game3DVersions!.filter(x => x.id !== v.id), v] });
    if (mode === 'agent') setAgentConfig(v.config);
    setIframeKey(k => k + 1);
  };

  const handleExport = () => {
    if (!currentCode) return;
    const blob = new Blob([currentCode], {type: 'text/html'});
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `elix-build-${Date.now()}.html`;
    a.click();
    URL.revokeObjectURL(url);
  };

  const responsiveClasses = {
    desktop: 'w-full h-full',
    tablet: 'w-[768px] h-[90%]',
    mobile: 'w-[375px] h-[667px]'
  };

  return (
    <div className="fixed inset-0 z-[100] bg-[#020617] flex flex-col font-sans overflow-hidden fade-in text-slate-200">
      {/* Top Header */}
      <header className="h-14 bg-[#0a0f1d] border-b border-white/5 flex items-center justify-between px-6 shrink-0 shadow-2xl z-30">
        <div className="flex items-center space-x-4 min-w-0">
          <button onClick={onClose} className="w-8 h-8 rounded-lg hover:bg-white/5 text-slate-500 hover:text-white transition-all flex items-center justify-center border border-white/5 shrink-0"><i className="fas fa-arrow-left text-xs"></i></button>
          <div className="flex bg-slate-900/50 p-1 rounded-xl border border-white/5 overflow-x-auto custom-scrollbar no-scrollbar scroll-smooth">
            {MODES.map(m => (
              <button key={m.id} onClick={() => setMode(m.id as any)} className={`px-3 py-1.5 rounded-lg text-[9px] font-black uppercase tracking-widest transition-all flex items-center space-x-2 shrink-0 ${mode === m.id ? 'bg-white text-slate-950 shadow-xl' : 'text-slate-500 hover:text-slate-300'}`}>
                <i className={`fas ${m.icon} ${mode === m.id ? '' : m.color}`}></i>
                <span>{m.name}</span>
              </button>
            ))}
          </div>
        </div>

        <div className="flex items-center space-x-3 shrink-0">
          <div className="hidden md:flex items-center bg-slate-900 p-0.5 rounded-lg border border-white/5">
            {(['playground', 'preview', 'code'] as const).map(v => (
              <button key={v} onClick={() => setView(v)} className={`px-3 py-1 rounded-md text-[9px] font-black uppercase tracking-widest transition-all ${view === v ? 'bg-slate-700 text-white' : 'text-slate-500 hover:text-slate-300'}`}>
                {v}
              </button>
            ))}
          </div>
          {currentCode && (
            <button onClick={() => setShowPopup(true)} className="px-4 py-1.5 bg-indigo-600/10 text-indigo-400 hover:bg-indigo-600 hover:text-white border border-indigo-500/20 rounded-lg text-[9px] font-black uppercase tracking-widest transition-all">
               <span className="md:hidden"><i className="fas fa-expand-alt mr-1"></i>View</span>
               <span className="hidden md:inline">Launch Pop-up</span>
            </button>
          )}
          {mode === 'agent' && (
             <button onClick={() => onSaveApp(agentConfig)} className="px-4 py-1.5 bg-indigo-600 hover:bg-indigo-500 text-white rounded-lg text-[9px] font-black uppercase tracking-widest shadow-xl transition-all">Deploy</button>
          )}
          {currentCode && (
             <button onClick={handleExport} className="w-8 h-8 rounded-lg bg-slate-800 text-slate-400 hover:text-white flex items-center justify-center border border-white/5"><i className="fas fa-download text-xs"></i></button>
          )}
        </div>
      </header>

      <div className="flex-1 flex overflow-hidden">
        {/* Left Side: System Instructions & Config */}
        <aside className="hidden lg:flex w-72 bg-[#080b14] border-r border-white/5 flex-col shrink-0 overflow-hidden">
           <div className="p-5 space-y-6 overflow-y-auto custom-scrollbar h-full">
              <section className="space-y-3">
                <label className="text-[9px] font-black text-slate-600 uppercase tracking-[0.2em] flex items-center">
                   <i className="fas fa-scroll mr-2"></i> System Instructions
                </label>
                <textarea 
                  value={mode === 'agent' ? agentConfig.systemInstruction : systemInstruction}
                  onChange={(e) => mode === 'agent' ? setAgentConfig({...agentConfig, systemInstruction: e.target.value}) : setSystemInstruction(e.target.value)}
                  placeholder="Define behavior..."
                  className="w-full h-64 bg-slate-900 border border-white/5 rounded-xl p-4 text-[11px] text-slate-300 font-mono outline-none focus:border-indigo-500/30 transition-all resize-none shadow-inner"
                />
              </section>

              {mode === 'agent' && (
                <section className="space-y-3 animate-in slide-in-from-left-4">
                  <label className="text-[9px] font-black text-slate-600 uppercase tracking-[0.2em]">Identity</label>
                  <div className="space-y-2">
                    <input type="text" value={agentConfig.name} onChange={e => setAgentConfig({...agentConfig, name: e.target.value})} placeholder="Name" className="w-full bg-slate-900 border border-white/5 rounded-lg px-3 py-2 text-[11px] text-white" />
                    <div className="grid grid-cols-2 gap-1.5">
                       {([
                         { k: 'webSearch', l: 'Search' },
                         { k: 'imageGeneration', l: 'Visuals' },
                         { k: 'webArchitecture', l: 'Web' },
                         { k: 'gameDesign', l: 'Games' }
                       ] as const).map(cap => (
                         <button key={cap.k} onClick={() => toggleCapability(cap.k)} className={`py-1.5 rounded-md text-[8px] font-bold uppercase tracking-widest border transition-all ${agentConfig.capabilities[cap.k] ? 'bg-indigo-600/20 border-indigo-500 text-indigo-400' : 'bg-slate-900 border-white/5 text-slate-600'}`}>{cap.l}</button>
                       ))}
                    </div>
                  </div>
                </section>
              )}

              <section className="space-y-4 pt-4 border-t border-white/5">
                <div>
                  <label className="text-[9px] font-black text-slate-600 uppercase tracking-[0.2em] block mb-2">Core</label>
                  <div className="flex p-0.5 bg-slate-900 rounded-lg border border-white/5">
                     <button onClick={() => setModel(ModelType.FLASH)} className={`flex-1 py-1 rounded-md text-[8px] font-black uppercase tracking-widest transition-all ${model === ModelType.FLASH ? 'bg-slate-700 text-white shadow-lg' : 'text-slate-600 hover:text-slate-400'}`}>Flash</button>
                     <button onClick={() => setModel(ModelType.PRO)} className={`flex-1 py-1 rounded-md text-[8px] font-black uppercase tracking-widest transition-all ${model === ModelType.PRO ? 'bg-indigo-600 text-white shadow-lg' : 'text-slate-600 hover:text-slate-400'}`}>Pro</button>
                  </div>
                </div>
                <div>
                  <div className="flex items-center justify-between mb-1.5">
                    <label className="text-[9px] font-black text-slate-600 uppercase tracking-[0.2em]">Temp</label>
                    <span className="text-[9px] font-mono font-bold text-indigo-400">{temp.toFixed(1)}</span>
                  </div>
                  <input type="range" min="0" max="2" step="0.1" value={temp} onChange={e => setTemp(parseFloat(e.target.value))} className="w-full h-1 bg-slate-800 rounded-full appearance-none cursor-pointer accent-indigo-500" />
                </div>
              </section>
           </div>
        </aside>

        {/* Center/Main: Viewport */}
        <main className="flex-1 bg-[#020617] flex flex-col relative overflow-hidden">
           <div className="flex-1 flex flex-col min-h-0">
             {view === 'playground' ? (
               <div className="flex-1 flex flex-col overflow-hidden relative">
                 <div ref={scrollRef} className="flex-1 overflow-y-auto p-4 md:p-10 custom-scrollbar">
                    <div className="max-w-2xl mx-auto space-y-10 pb-32">
                       {activeChat.messages.length === 0 ? (
                         <div className="h-64 flex flex-col items-center justify-center text-center opacity-20">
                            <i className={`fas ${MODES.find(m => m.id === mode)?.icon} text-5xl mb-4`}></i>
                            <p className="text-[10px] font-black uppercase tracking-[0.4em]">Engine Idle</p>
                         </div>
                       ) : activeChat.messages.map(m => <MessageItem key={m.id} message={m} />)}
                       {isGenerating && <div className="text-[9px] font-black text-indigo-400 uppercase tracking-widest animate-pulse ml-14">Compiling build sequence...</div>}
                    </div>
                 </div>
                 <div className="absolute bottom-0 left-0 right-0 p-6 bg-gradient-to-t from-[#020617] via-[#020617]/90 to-transparent">
                    {/* REDESIGNED MINI CHAT BOX FOR STUDIO */}
                    <form onSubmit={handleRunBuild} className="max-w-xl mx-auto flex flex-col bg-[#2f2f2f] border border-white/5 rounded-[1.75rem] p-3 pr-10 shadow-2xl focus-within:ring-1 focus-within:ring-white/10 transition-all min-h-[100px]">
                       <textarea 
                          value={prompt}
                          onChange={e => setPrompt(e.target.value)}
                          onKeyDown={e => { if(e.key === 'Enter' && !e.shiftKey) { e.preventDefault(); handleRunBuild(); }}}
                          placeholder={`Instruct ${MODES.find(m => m.id === mode)?.name}...`}
                          className="flex-1 bg-transparent border-none focus:ring-0 text-[15px] py-1 px-1 resize-none max-h-32 text-slate-100 placeholder-slate-500 font-medium leading-relaxed"
                          rows={1}
                       />
                       <div className="flex items-center justify-end space-x-2 mt-1">
                          <button type="button" className="w-8 h-8 rounded-full text-slate-400 hover:text-white transition-all flex items-center justify-center" title="Voice Input">
                            <i className="fas fa-microphone text-sm"></i>
                          </button>
                          <button type="button" onClick={() => fileInputRef.current?.click()} className="w-8 h-8 rounded-full text-slate-400 hover:text-white transition-all flex items-center justify-center" title="Add Attachments">
                            <i className="fas fa-circle-plus text-base"></i>
                          </button>
                          <input type="file" ref={fileInputRef} className="hidden" />
                          <button type="submit" disabled={!prompt.trim() || isGenerating} className={`w-9 h-9 rounded-xl text-white shadow-xl flex items-center justify-center transition-all disabled:opacity-20 active:scale-95 ${isGenerating ? 'bg-slate-700' : 'bg-[#1a1a1a] hover:bg-[#252525]'}`}>
                            <i className={`fas ${isGenerating ? 'fa-circle-notch fa-spin' : 'fa-arrow-up'} text-xs`}></i>
                          </button>
                       </div>
                    </form>
                 </div>
               </div>
             ) : view === 'preview' ? (
               <div className="flex-1 bg-black flex items-center justify-center relative overflow-hidden">
                 {currentCode ? (
                   <div className="w-full h-full relative">
                      <iframe key={iframeKey} srcDoc={currentCode} className="w-full h-full border-none bg-white" title="Studio Preview" allow="autoplay; fullscreen; pointer-lock" />
                      <div className="absolute top-6 left-6 flex space-x-2 pointer-events-none opacity-40">
                         <div className="px-3 py-1.5 glass rounded-full border border-white/10 text-[9px] font-black uppercase tracking-widest text-white">Production V4.2</div>
                      </div>
                   </div>
                 ) : (
                   <div className="text-[10px] font-black uppercase tracking-[0.4em] text-slate-700 animate-pulse">Establishing Logic Link...</div>
                 )}
               </div>
             ) : (
               <div className="flex-1 bg-[#050505] overflow-hidden flex flex-col">
                  <div className="h-10 border-b border-white/5 bg-white/5 flex items-center justify-between px-6 shrink-0">
                     <span className="text-[9px] font-mono text-slate-600">architect_output_manifest.js</span>
                     <button onClick={() => { navigator.clipboard.writeText(currentCode || ''); alert("Copied."); }} className="px-3 py-1 rounded-md bg-indigo-600/10 hover:bg-indigo-600 text-indigo-400 hover:text-white text-[9px] font-black uppercase tracking-widest transition-all">Copy</button>
                  </div>
                  <pre className="flex-1 p-8 text-[12px] font-mono text-slate-400 overflow-auto custom-scrollbar selection:bg-indigo-500/30 leading-relaxed">
                     <code>{currentCode || (mode === 'agent' ? JSON.stringify(agentConfig, null, 2) : '// No generated logic found.')}</code>
                  </pre>
               </div>
             )}
           </div>

           {/* BUILD HISTORY Side-Scroll Ribbon */}
           {currentBuilds.length > 0 && (
             <div className="h-28 bg-[#0a0f1d] border-t border-white/5 flex flex-col overflow-hidden shrink-0">
                <div className="px-6 py-2 flex items-center justify-between border-b border-white/5">
                   <span className="text-[8px] font-black text-slate-500 uppercase tracking-[0.3em]">Build History (Side Scroll)</span>
                   <span className="text-[8px] font-black text-indigo-400 uppercase tracking-[0.3em]">{currentBuilds.length} Units Staged</span>
                </div>
                <div ref={historyRibbonRef} className="flex-1 flex items-center space-x-3 px-6 overflow-x-auto custom-scrollbar no-scrollbar scroll-smooth py-2">
                   {currentBuilds.slice().reverse().map((v: any, idx: number) => (
                     <button 
                        key={v.id} 
                        onClick={() => switchVersion(v)}
                        className={`h-full min-w-[160px] max-w-[160px] p-3 rounded-xl border transition-all text-left flex flex-col justify-between shrink-0 group relative overflow-hidden ${v.id === (currentBuilds[currentBuilds.length - 1] as any).id ? 'bg-indigo-600/10 border-indigo-500/40 shadow-inner' : 'bg-slate-900 border-white/5 hover:border-white/20'}`}
                      >
                       <div className="flex items-center justify-between mb-1.5">
                          <span className="text-[8px] text-slate-500 font-bold uppercase">Build {currentBuilds.length - idx}</span>
                          {v.id === (currentBuilds[currentBuilds.length - 1] as any).id && <div className="w-1 h-1 rounded-full bg-indigo-500 shadow-[0_0_8px_rgba(99,102,241,1)]"></div>}
                       </div>
                       <p className="text-[9px] text-slate-300 font-medium truncate leading-tight group-hover:text-white transition-colors">{v.prompt || (mode === 'agent' ? v.config.name : 'System Generated')}</p>
                       <div className="text-[7px] text-slate-600 font-black uppercase tracking-widest mt-1.5">{new Date(v.timestamp).toLocaleTimeString([], {hour:'2-digit', minute:'2-digit'})}</div>
                     </button>
                   ))}
                </div>
             </div>
           )}
        </main>
      </div>

      {/* MOBILE OPTIMIZED PREVIEW POP-UP MODAL */}
      {showPopup && (
        <div className="fixed inset-0 z-[120] flex items-center justify-center md:p-12 fade-in">
          <div className="absolute inset-0 bg-[#020617]/95 md:backdrop-blur-3xl" onClick={() => setShowPopup(false)}></div>
          <div className="w-full h-full bg-[#0a0a0f] md:rounded-[3.5rem] shadow-[0_0_150px_rgba(0,0,0,1)] border-white/10 overflow-hidden flex flex-col relative z-[130] scale-in">
            <header className="h-14 md:h-16 bg-slate-900/40 border-b border-white/5 flex items-center justify-between px-4 md:px-10 shrink-0 backdrop-blur-xl">
              <div className="flex items-center space-x-4 md:space-x-8">
                 <div className="flex items-center space-x-2 md:space-x-4">
                    <div className="w-2.5 h-2.5 rounded-full bg-emerald-500 shadow-[0_0_15px_rgba(16,185,129,0.7)] animate-pulse"></div>
                    <span className="text-[9px] md:text-[11px] font-black text-white uppercase tracking-[0.2em] md:tracking-[0.3em]">Live Build Staging</span>
                 </div>
                 
                 <div className="hidden sm:flex items-center bg-black/40 rounded-xl p-1 border border-white/5 space-x-1">
                    {(['desktop', 'tablet', 'mobile'] as const).map(m => (
                      <button key={m} onClick={() => setResponsive(m)} className={`px-2 md:px-4 py-1 rounded-lg text-[8px] md:text-[9px] font-black uppercase tracking-widest transition-all flex items-center space-x-2 ${responsive === m ? 'bg-slate-700 text-white shadow-lg' : 'text-slate-600 hover:text-slate-300'}`}>
                        <i className={`fas ${m === 'desktop' ? 'fa-desktop' : m === 'tablet' ? 'fa-tablet-alt' : 'fa-mobile-alt'} text-[10px]`}></i>
                        <span className="hidden lg:inline">{m}</span>
                      </button>
                    ))}
                 </div>
              </div>
              
              <div className="flex items-center space-x-2 md:space-x-4">
                <button onClick={() => setIframeKey(k => k + 1)} className="w-9 h-9 md:w-auto md:px-6 md:py-2 rounded-xl bg-slate-800/80 hover:bg-slate-700 text-slate-200 text-[10px] font-black uppercase tracking-widest transition-all border border-white/5 flex items-center justify-center md:space-x-3 shadow-xl">
                   <i className="fas fa-redo-alt"></i>
                   <span className="hidden md:inline">Restart</span>
                </button>
                <button onClick={handleExport} className="hidden md:flex px-6 py-2 rounded-xl bg-indigo-600/10 hover:bg-indigo-600 text-indigo-400 hover:text-white text-[10px] font-black uppercase tracking-widest transition-all border border-indigo-500/20">Export</button>
                <button onClick={() => setShowPopup(false)} className="w-9 h-9 md:w-10 md:h-10 rounded-xl md:rounded-2xl bg-slate-800 hover:bg-red-600 text-white flex items-center justify-center transition-all shadow-2xl border border-white/5"><i className="fas fa-times"></i></button>
              </div>
            </header>

            <div className="flex-1 overflow-hidden bg-black flex flex-col items-center justify-center relative">
               {currentCode ? (
                 <div className={`transition-all duration-700 ease-in-out bg-white overflow-hidden shadow-[0_0_100px_rgba(0,0,0,1)] relative ${responsiveClasses[responsive]} ${responsive !== 'desktop' ? 'rounded-[2rem] md:rounded-[3rem] border-[8px] md:border-[12px] border-slate-800' : ''}`}>
                    <iframe key={iframeKey} srcDoc={currentCode} className="w-full h-full border-none pointer-events-auto" title="Staging Build" allow="autoplay; fullscreen; pointer-lock" />
                    
                    {/* Device Decorators for Mobile View */}
                    {responsive === 'mobile' && (
                       <>
                         <div className="absolute top-[2px] left-1/2 -translate-x-1/2 w-20 h-4 bg-slate-800 rounded-b-xl z-20"></div>
                         <div className="absolute top-[8px] left-1/2 -translate-x-1/2 w-8 h-1 bg-slate-700 rounded-full z-20"></div>
                       </>
                    )}

                    {/* Diagnostic HUD Overlay */}
                    <div className="absolute top-4 left-4 md:top-10 md:left-10 p-3 md:p-6 glass rounded-2xl md:rounded-[2rem] border border-white/10 pointer-events-none opacity-60 md:opacity-40 select-none hidden lg:block">
                       <div className="flex items-center space-x-2 md:space-x-3 mb-2 md:mb-4">
                          <div className="w-1.5 h-1.5 md:w-2 md:h-2 rounded-full bg-emerald-500 animate-pulse"></div>
                          <span className="text-[7px] md:text-[9px] font-black text-white uppercase tracking-[0.2em]">Build Runtime Stable</span>
                       </div>
                       <div className="space-y-0.5 md:space-y-1 text-[7px] md:text-[9px] font-mono text-slate-400">
                          <div className="flex justify-between space-x-4 md:space-x-8"><span>MODE</span><span className="text-white uppercase">{mode}</span></div>
                          <div className="flex justify-between space-x-4 md:space-x-8"><span>RESOLVE</span><span className="text-indigo-400">{responsive.toUpperCase()}</span></div>
                       </div>
                    </div>
                 </div>
               ) : (
                 <div className="text-[10px] font-black uppercase tracking-[0.4em] text-slate-700 animate-pulse">Building Logical Fabric...</div>
               )}
            </div>
            
            {/* Mobile Footer (visible on phone screens) */}
            <div className="md:hidden h-14 bg-slate-900 border-t border-white/5 flex items-center justify-around px-4">
               <button onClick={() => setResponsive('mobile')} className={`flex flex-col items-center space-y-1 ${responsive === 'mobile' ? 'text-indigo-400' : 'text-slate-500'}`}>
                 <i className="fas fa-mobile-alt text-lg"></i>
                 <span className="text-[7px] font-black uppercase">Mobile</span>
               </button>
               <button onClick={() => setResponsive('tablet')} className={`flex flex-col items-center space-y-1 ${responsive === 'tablet' ? 'text-indigo-400' : 'text-slate-500'}`}>
                 <i className="fas fa-tablet-alt text-lg"></i>
                 <span className="text-[7px] font-black uppercase">Tablet</span>
               </button>
               <button onClick={() => setResponsive('desktop')} className={`flex flex-col items-center space-y-1 ${responsive === 'desktop' ? 'text-indigo-400' : 'text-slate-500'}`}>
                 <i className="fas fa-desktop text-lg"></i>
                 <span className="text-[7px] font-black uppercase">Desktop</span>
               </button>
            </div>
          </div>
        </div>
      )}

      <style>{`
        .no-scrollbar::-webkit-scrollbar { display: none; }
        .no-scrollbar { -ms-overflow-style: none; scrollbar-width: none; }
        .glass { background: rgba(10, 15, 29, 0.7); backdrop-filter: blur(20px); -webkit-backdrop-filter: blur(20px); }
        .custom-scrollbar::-webkit-scrollbar { width: 4px; height: 4px; }
        .custom-scrollbar::-webkit-scrollbar-thumb { background: rgba(255,255,255,0.05); border-radius: 10px; }
        input[type=range]::-webkit-slider-thumb { -webkit-appearance: none; height: 14px; width: 14px; border-radius: 50%; background: #ffffff; cursor: pointer; border: 2px solid #6366f1; box-shadow: 0 0 10px rgba(99,102,241,0.3); }
        .fade-in { animation: fadeIn 0.5s cubic-bezier(0.16, 1, 0.3, 1) forwards; }
        @keyframes fadeIn { from { opacity: 0; transform: translateY(5px); } to { opacity: 1; transform: translateY(0); } }
        .scale-in { animation: scaleIn 0.5s cubic-bezier(0.16, 1, 0.3, 1) forwards; }
        @keyframes scaleIn { from { opacity: 0; transform: scale(0.92) translateY(60px); } to { opacity: 1; transform: scale(1) translateY(0); } }
      `}</style>
    </div>
  );
}
