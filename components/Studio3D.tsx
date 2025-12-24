
import React, { useState, useEffect, useRef, useCallback } from 'react';
import { generate3DGameCode } from '../services/gemini';
import { Chat, Game3DVersion, Role } from '../types';
import MessageItem from './MessageItem';

interface Studio3DProps {
  activeChat: Chat;
  onUpdateChat: (updates: Partial<Chat>) => void;
  onClose: () => void;
}

export default function Studio3D({ activeChat, onUpdateChat, onClose }: Studio3DProps) {
  const [popupView, setPopupView] = useState<'render' | 'logic' | null>(null);
  const [sidebarTab, setSidebarTab] = useState<'builds' | 'session'>('builds');
  const [prompt, setPrompt] = useState('');
  const [isGenerating, setIsGenerating] = useState(false);
  const [renderKey, setRenderKey] = useState(0);
  const [showExportOptions, setShowExportOptions] = useState(false);
  
  const [sidebarWidth, setSidebarWidth] = useState(360);
  const [isResizing, setIsResizing] = useState(false);

  const [currentVersion, setCurrentVersion] = useState<Game3DVersion | null>(
    activeChat.game3DVersions && activeChat.game3DVersions.length > 0 
      ? activeChat.game3DVersions[activeChat.game3DVersions.length - 1] 
      : null
  );

  const listEndRef = useRef<HTMLDivElement>(null);
  const textareaRef = useRef<HTMLTextAreaElement>(null);
  const fileInputRef = useRef<HTMLInputElement>(null);
  const iframeRef = useRef<HTMLIFrameElement>(null);

  useEffect(() => {
    if (activeChat.game3DVersions && activeChat.game3DVersions.length > 0) {
      setCurrentVersion(activeChat.game3DVersions[activeChat.game3DVersions.length - 1]);
    }
  }, [activeChat.id, activeChat.game3DVersions?.length]);

  const startResizing = useCallback((e: React.MouseEvent) => { e.preventDefault(); setIsResizing(true); }, []);
  const stopResizing = useCallback(() => setIsResizing(false), []);
  const resize = useCallback((e: MouseEvent) => {
    if (isResizing) {
      const newWidth = e.clientX;
      if (newWidth > 320 && newWidth < 700) setSidebarWidth(newWidth);
    }
  }, [isResizing]);

  useEffect(() => {
    if (isResizing) {
      window.addEventListener('mousemove', resize);
      window.addEventListener('mouseup', stopResizing);
    } else {
      window.removeEventListener('mousemove', resize);
      window.removeEventListener('mouseup', stopResizing);
    }
    return () => {
      window.removeEventListener('mousemove', resize);
      window.removeEventListener('mouseup', stopResizing);
    };
  }, [isResizing, resize, stopResizing]);

  const handleGenerate = async (e?: React.FormEvent, overridePrompt?: string) => {
    e?.preventDefault();
    const finalPrompt = overridePrompt || prompt;
    if (!finalPrompt.trim() || isGenerating) return;

    setIsGenerating(true);
    setPrompt('');

    try {
      const code = await generate3DGameCode(finalPrompt, activeChat.messages, currentVersion?.code || null);
      const newVersion: Game3DVersion = { id: Date.now().toString(), code, timestamp: Date.now(), prompt: finalPrompt };
      onUpdateChat({ 
        game3DVersions: [...(activeChat.game3DVersions || []), newVersion], 
        messages: [
          ...activeChat.messages, 
          { id: Date.now().toString(), role: Role.USER, content: `Synthesize World: ${finalPrompt}`, timestamp: Date.now(), type: 'text' }, 
          { id: (Date.now() + 1).toString(), role: Role.ASSISTANT, content: "World synthesis complete. The 3D environment build is online.", timestamp: Date.now(), type: 'code' }
        ] 
      });
      setSidebarTab('builds');
    } catch (err) { 
      console.error(err); 
    } finally { 
      setIsGenerating(false); 
    }
  };

  const handleExportHTML = () => {
    if (!currentVersion) return;
    const blob = new Blob([currentVersion.code], { type: 'text/html' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `elix-3d-build-${Date.now()}.html`;
    a.click();
    URL.revokeObjectURL(url);
    setShowExportOptions(false);
  };

  const handleExportGLTF = () => {
    const iframe = iframeRef.current;
    if (!iframe || !iframe.contentWindow) return;

    // Direct injection for export
    const script = `
      (function() {
        if (!window.THREE) { alert("Three.js not found in build."); return; }
        const exportScript = document.createElement('script');
        exportScript.src = 'https://cdn.jsdelivr.net/npm/three@0.128.0/examples/js/exporters/GLTFExporter.js';
        exportScript.onload = () => {
          const exporter = new THREE.GLTFExporter();
          // Attempt to find the scene object
          const scene = window.scene || window.scene3d || (window.app && window.app.scene);
          if (!scene) { alert("Could not isolate scene object for export."); return; }
          
          exporter.parse(scene, (gltf) => {
            const blob = new Blob([JSON.stringify(gltf)], { type: 'application/json' });
            const url = URL.createObjectURL(blob);
            const link = document.createElement('a');
            link.href = url;
            link.download = 'elix-scene.gltf';
            link.click();
          });
        };
        document.head.appendChild(exportScript);
      })();
    `;
    
    // Attempting eval via srcDoc is usually safer if the iframe is same-origin enough
    // But since we use srcDoc, we can send a message
    iframe.contentWindow.postMessage({ type: 'CMD_RUN', code: script }, '*');
    // Note: This relies on the system instruction generating a listener for 'CMD_RUN' 
    // or we can just try to execute. Since srcDoc is used, standard browser security might vary.
    // For a robust implementation, the generated code always has a listener.
    setShowExportOptions(false);
  };

  const startNewProject = () => {
    setPrompt('');
    setSidebarTab('session');
    setTimeout(() => textareaRef.current?.focus(), 100);
  };

  const PRESETS = [
    { id: 'city', name: 'Neon City', icon: 'fa-city', prompt: 'Create a dark, atmospheric cyberpunk cityscape in Three.js. Use glowing neon signs, reflective wet roads (using a plane with custom shaders), and a cinematic third-person camera following a hovering vehicle.' },
    { id: 'driving', name: 'Racing Sim', icon: 'fa-car', prompt: 'Architect a high-speed racing environment. Fast-moving desert road using texture offset animation, motion blur effects, and a responsive arcade-style driving controller with smooth camera damping.' },
    { id: 'horror', name: 'Liminal Horror', icon: 'fa-ghost', prompt: 'Synthesize a liminal space horror environment. Infinite yellowish office corridors, flickering volumetric lights (using sprites), and a shaky first-person camera system with footstep logic.' },
    { id: 'sandbox', name: 'Physics Lab', icon: 'fa-shapes', prompt: 'Build a complex 3D physics playground using Three.js and Cannon.js. Include destructible stacks of boxes, gravity manipulation controls, and various material types like bouncy rubber and heavy steel.' }
  ];

  return (
    <div className="fixed inset-0 z-[60] bg-[#020617] flex flex-col fade-in overflow-hidden text-slate-200 font-sans">
      <header className="h-20 bg-[#0a0a0f] border-b border-white/5 flex items-center justify-between px-10 shrink-0 z-20 shadow-[0_4px_30px_rgba(0,0,0,0.5)]">
        <div className="flex items-center space-x-8">
          <button onClick={onClose} className="group relative w-12 h-12 rounded-2xl bg-white/5 hover:bg-white/10 text-slate-500 hover:text-white transition-all flex items-center justify-center border border-white/5 overflow-hidden">
            <div className="absolute inset-0 bg-red-600/0 group-hover:bg-red-600/10 transition-colors"></div>
            <i className="fas fa-arrow-left text-sm relative z-10"></i>
          </button>
          <div className="flex items-center space-x-5">
            <div className="w-10 h-10 bg-red-600 rounded-2xl flex items-center justify-center shadow-[0_0_30px_rgba(220,38,38,0.5)] transform -rotate-6 transition-transform hover:rotate-0"><i className="fas fa-cube text-white text-base"></i></div>
            <div>
              <h2 className="text-xs font-black text-white uppercase tracking-[0.3em]">3D Studio Engine</h2>
              <p className="text-[9px] text-slate-500 font-black uppercase tracking-widest mt-0.5">Neural Synthesis Pipeline v3.1</p>
            </div>
          </div>
        </div>

        <div className="flex items-center space-x-4">
          <button onClick={startNewProject} className="w-10 h-10 rounded-xl bg-white/5 hover:bg-white/10 text-slate-400 hover:text-white flex items-center justify-center transition-all border border-white/5 shadow-lg" title="New Synthesis">
             <i className="fas fa-plus text-xs"></i>
          </button>
          <div className="h-8 w-px bg-white/5 mx-1"></div>
          <button onClick={() => setPopupView('render')} className={`px-8 py-3 rounded-2xl text-[10px] font-black uppercase tracking-[0.2em] transition-all flex items-center space-x-3 shadow-2xl ${popupView === 'render' ? 'bg-red-600 text-white shadow-red-600/20' : 'bg-slate-800 text-slate-400 hover:text-white border border-white/5'}`}>
            <i className="fas fa-vr-cardboard"></i><span>Initialize Environment</span>
          </button>
          <button onClick={() => setPopupView('logic')} className={`px-8 py-3 rounded-2xl text-[10px] font-black uppercase tracking-[0.2em] transition-all flex items-center space-x-3 shadow-2xl ${popupView === 'logic' ? 'bg-white text-slate-950' : 'bg-slate-800 text-slate-400 hover:text-white border border-white/5'}`}>
            <i className="fas fa-microchip"></i><span>Logic Manifest</span>
          </button>
          
          <div className="relative">
            <button 
              onClick={() => setShowExportOptions(!showExportOptions)} 
              disabled={!currentVersion} 
              className={`w-12 h-12 rounded-2xl flex items-center justify-center transition-all border border-white/5 disabled:opacity-20 shadow-xl ${showExportOptions ? 'bg-red-600 text-white' : 'bg-slate-800 text-slate-400 hover:text-white'}`} 
              title="Export Build"
            >
               <i className="fas fa-cloud-arrow-down text-base"></i>
            </button>
            {showExportOptions && (
              <div className="absolute top-full right-0 mt-3 w-48 bg-[#0a0a0f] border border-white/10 rounded-2xl shadow-2xl p-2 z-50 animate-in fade-in slide-in-from-top-2">
                <button onClick={handleExportHTML} className="w-full text-left px-4 py-3 rounded-xl text-[10px] font-black uppercase tracking-widest text-slate-400 hover:bg-white/5 hover:text-white transition-all flex items-center space-x-3">
                  <i className="fas fa-code text-indigo-400"></i>
                  <span>HTML Source</span>
                </button>
                <button onClick={handleExportGLTF} className="w-full text-left px-4 py-3 rounded-xl text-[10px] font-black uppercase tracking-widest text-slate-400 hover:bg-white/5 hover:text-white transition-all flex items-center space-x-3">
                  <i className="fas fa-cube text-red-400"></i>
                  <span>GLTF Model</span>
                </button>
              </div>
            )}
          </div>
        </div>
      </header>

      <div className="flex-1 flex overflow-hidden relative">
        <aside style={{ width: sidebarWidth }} className="bg-[#08080c] border-r border-white/5 flex flex-col overflow-hidden relative shrink-0">
          <div className="px-6 py-5 border-b border-white/5 flex bg-[#0a0a0f]/80 backdrop-blur-md">
            <button onClick={() => setSidebarTab('builds')} className={`flex-1 py-3 rounded-xl text-[9px] font-black uppercase tracking-[0.25em] transition-all relative ${sidebarTab === 'builds' ? 'bg-white/5 text-white shadow-inner' : 'text-slate-600 hover:text-slate-400'}`}>
              Synthesis Logs
              {sidebarTab === 'builds' && <div className="absolute -bottom-1 left-1/2 -translate-x-1/2 w-8 h-0.5 bg-red-600 rounded-full"></div>}
            </button>
            <button onClick={() => setSidebarTab('session')} className={`flex-1 py-3 rounded-xl text-[9px] font-black uppercase tracking-[0.25em] transition-all relative ${sidebarTab === 'session' ? 'bg-white/5 text-white shadow-inner' : 'text-slate-600 hover:text-slate-400'}`}>
              Directive Link
              {sidebarTab === 'session' && <div className="absolute -bottom-1 left-1/2 -translate-x-1/2 w-8 h-0.5 bg-red-600 rounded-full"></div>}
            </button>
          </div>
          
          <div className="flex-1 overflow-y-auto p-6 custom-scrollbar space-y-5">
            {sidebarTab === 'builds' ? (
              activeChat.game3DVersions && activeChat.game3DVersions.length > 0 ? (
                activeChat.game3DVersions.slice().reverse().map(v => (
                  <button key={v.id} onClick={() => setCurrentVersion(v)} className={`w-full p-6 rounded-[2rem] border text-left transition-all group relative overflow-hidden flex flex-col ${currentVersion?.id === v.id ? 'bg-red-600/10 border-red-500/40 shadow-[0_10px_40px_rgba(220,38,38,0.1)]' : 'bg-white/5 border-white/5 hover:border-white/10'}`}>
                    <div className="flex items-center justify-between mb-4">
                       <div className="flex items-center space-x-3">
                         <div className={`w-5 h-5 rounded-lg flex items-center justify-center text-[10px] ${currentVersion?.id === v.id ? 'bg-red-600 text-white animate-pulse' : 'bg-slate-800 text-slate-500'}`}>
                            <i className="fas fa-cube"></i>
                         </div>
                         <span className="text-[10px] text-slate-500 font-black uppercase tracking-[0.15em]">Build ID: {v.id.substring(v.id.length - 4)}</span>
                       </div>
                       <span className="text-[9px] text-slate-600 font-bold">{new Date(v.timestamp).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })}</span>
                    </div>
                    <div className="text-xs text-slate-300 font-medium leading-relaxed line-clamp-3 bg-black/30 p-4 rounded-xl border border-white/5 italic">"{v.prompt}"</div>
                  </button>
                ))
              ) : (
                <div className="h-full flex flex-col items-center justify-center text-center px-4 space-y-6 py-12">
                   <div className="w-16 h-16 rounded-full bg-slate-900 border border-white/5 flex items-center justify-center text-slate-700"><i className="fas fa-layer-group text-2xl"></i></div>
                   <p className="text-[10px] text-slate-600 font-black uppercase tracking-[0.2em] max-w-[180px]">No build history detected in current session.</p>
                </div>
              )
            ) : (
              <div className="space-y-6">
                {activeChat.messages.map(msg => <div key={msg.id} className="scale-90 origin-left -ml-2 opacity-80 hover:opacity-100 transition-opacity"><MessageItem message={msg} /></div>)}
              </div>
            )}
            <div ref={listEndRef} />
          </div>
          
          <div className="p-4 bg-[#0a0a0f] border-t border-white/5 shrink-0 shadow-[0_-10px_40px_rgba(0,0,0,0.5)]">
            <form onSubmit={handleGenerate} className="relative bg-[#2f2f2f] border border-white/10 rounded-[1.75rem] p-3 flex flex-col shadow-2xl group transition-all focus-within:ring-1 focus-within:ring-white/10">
              <textarea 
                ref={textareaRef}
                value={prompt} 
                onChange={e => setPrompt(e.target.value)} 
                onKeyDown={e => { if(e.key === 'Enter' && !e.shiftKey) { e.preventDefault(); handleGenerate(); }}}
                placeholder="Expand or refine world..." 
                className="w-full bg-transparent border-none focus:ring-0 text-[14px] py-1 px-1 resize-none max-h-32 text-slate-100 placeholder-slate-400 leading-relaxed custom-scrollbar min-h-[50px]" 
                rows={2} 
              />
              <div className="flex items-center justify-end space-x-2 mt-1">
                <button type="button" className="w-8 h-8 rounded-full text-slate-400 hover:text-white transition-all flex items-center justify-center" title="Voice Input">
                  <i className="fas fa-microphone text-sm"></i>
                </button>
                <button type="button" onClick={() => fileInputRef.current?.click()} className="w-8 h-8 rounded-full text-slate-400 hover:text-white transition-all flex items-center justify-center" title="Add Attachments">
                  <i className="fas fa-circle-plus text-base"></i>
                </button>
                <input type="file" ref={fileInputRef} className="hidden" />
                <button type="submit" disabled={!prompt.trim() || isGenerating} className={`w-9 h-9 rounded-xl text-white shadow-lg disabled:opacity-20 transition-all transform flex items-center justify-center ${isGenerating ? 'bg-slate-700' : 'bg-[#1a1a1a] hover:bg-[#252525]'}`}>
                  <i className={`fas ${isGenerating ? 'fa-circle-notch fa-spin' : 'fa-arrow-up'} text-xs`}></i>
                </button>
              </div>
            </form>
          </div>
          <div onMouseDown={startResizing} className="absolute top-0 right-0 w-1 h-full cursor-col-resize hover:bg-red-500/20 transition-colors z-[100]" />
        </aside>

        <main className="flex-1 bg-[#020617] flex flex-col items-center justify-center p-12 relative overflow-hidden">
           <div className="absolute inset-0 opacity-[0.03] pointer-events-none" style={{ backgroundImage: `linear-gradient(#fff 1px, transparent 1px), linear-gradient(90deg, #fff 1px, transparent 1px)`, backgroundSize: '60px 60px' }}></div>
           <div className="absolute inset-0 bg-[radial-gradient(circle_at_50%_50%,rgba(220,38,38,0.08)_0%,transparent_80%)] animate-pulse pointer-events-none"></div>
           
           <div className="text-center space-y-12 relative z-10 max-w-3xl fade-in">
             <div className="relative inline-block group">
                <div className="absolute inset-0 bg-red-500 blur-[120px] opacity-10 group-hover:opacity-30 transition-opacity duration-1000"></div>
                <div className="w-48 h-48 rounded-[3.5rem] bg-slate-900 border border-white/10 flex items-center justify-center mx-auto shadow-[0_0_100px_rgba(0,0,0,0.8)] relative transform hover:scale-105 transition-transform">
                  <i className={`fas ${isGenerating ? 'fa-circle-notch fa-spin text-red-500' : 'fa-cubes text-slate-100'} text-7xl`}></i>
                </div>
             </div>
             
             <div>
                <h3 className="text-5xl font-black text-white mb-6 tracking-tighter uppercase leading-tight">
                  {isGenerating ? 'Synthesizing Fabric...' : currentVersion ? 'Engine Build Staged' : 'World Architect'}
                </h3>
                <p className="text-slate-500 text-xl leading-relaxed max-w-2xl mx-auto font-medium">
                   {isGenerating ? 'Calculating light transport, collision volumes, and shader programs. Establish link in progress...' : currentVersion ? 'A cinematic 3D environment build is ready for deployment. Launch the real-time build for review.' : 'Describe an atmospheric environment or game mechanic. Elix will architect a production-grade Three.js world with Rockstar-level visual fidelity.'}
                </p>
             </div>

             {!currentVersion && !isGenerating && (
                <div className="grid grid-cols-2 md:grid-cols-4 gap-4 pt-4">
                  {PRESETS.map(preset => (
                    <button 
                      key={preset.id} 
                      onClick={() => handleGenerate(undefined, preset.prompt)}
                      className="group p-6 rounded-[2rem] bg-white/5 border border-white/5 hover:border-red-500/40 hover:bg-red-600/5 transition-all text-center space-y-4"
                    >
                      <div className="w-12 h-12 rounded-2xl bg-slate-800 flex items-center justify-center mx-auto group-hover:bg-red-600 group-hover:text-white transition-all text-slate-500 shadow-xl">
                        <i className={`fas ${preset.icon} text-lg`}></i>
                      </div>
                      <span className="block text-[10px] font-black text-slate-400 uppercase tracking-widest group-hover:text-white transition-colors">{preset.name}</span>
                    </button>
                  ))}
                </div>
             )}

             {currentVersion && !isGenerating && (
                <div className="flex items-center justify-center space-x-8 pt-8">
                  <button onClick={() => setPopupView('render')} className="px-16 py-6 bg-white text-slate-950 rounded-[2.5rem] text-xs font-black uppercase tracking-[0.25em] transition-all shadow-[0_30px_70px_rgba(255,255,255,0.15)] transform hover:-translate-y-1.5 active:translate-y-0 flex items-center space-x-6">
                    <i className="fas fa-play"></i><span>Initialize Runtime</span>
                  </button>
                  <button onClick={() => setPopupView('logic')} className="px-16 py-6 bg-slate-800/40 hover:bg-slate-800/80 text-slate-300 rounded-[2.5rem] text-xs font-black uppercase tracking-[0.25em] transition-all border border-white/5 flex items-center space-x-6 hover:shadow-2xl">
                    <i className="fas fa-code-branch"></i><span>Inspect Source</span>
                  </button>
                </div>
             )}
          </div>
        </main>

        {popupView && (
          <div className="absolute inset-0 z-[70] flex items-center justify-center p-4 md:p-12 fade-in">
            <div className="absolute inset-0 bg-[#020617]/98 backdrop-blur-[40px]" onClick={() => setPopupView(null)}></div>
            <div className="w-full h-full bg-[#0a0a0f] rounded-[4rem] shadow-[0_0_200px_rgba(0,0,0,1)] border border-white/10 overflow-hidden flex flex-col relative z-[80] scale-in">
              <header className="h-24 bg-slate-900/40 border-b border-white/5 flex items-center justify-between px-12 shrink-0 backdrop-blur-xl">
                <div className="flex items-center space-x-8">
                   <div className="flex items-center space-x-5">
                      <div className={`w-4 h-4 rounded-full ${popupView === 'render' ? 'bg-red-500 shadow-[0_0_20px_rgba(220,38,38,0.7)] animate-pulse' : 'bg-blue-500 shadow-[0_0_20px_rgba(59,130,246,0.7)]'}`}></div>
                      <span className="text-[12px] font-black text-white uppercase tracking-[0.4em]">
                         {popupView === 'render' ? 'Realtime Graphics Build' : 'Engine Logic manifest'}
                      </span>
                   </div>
                   {popupView === 'render' && (
                     <div className="flex items-center space-x-3 px-4 py-1.5 rounded-full bg-red-600/10 border border-red-500/20">
                        <i className="fas fa-cube text-red-500 text-[10px]"></i>
                        <span className="text-[10px] font-black text-red-400 uppercase tracking-widest">Live Staging</span>
                     </div>
                   )}
                </div>
                
                <div className="flex items-center space-x-6">
                  {currentVersion && popupView === 'render' && (
                    <button onClick={() => setRenderKey(k => k + 1)} className="px-8 py-3 rounded-2xl bg-slate-800/80 hover:bg-slate-700 text-slate-200 text-[11px] font-black uppercase tracking-widest transition-all border border-white/5 flex items-center space-x-4 shadow-xl">
                      <i className="fas fa-redo-alt"></i>
                      <span>Restart Simulation</span>
                    </button>
                  )}
                  <button onClick={() => setPopupView(null)} className="w-14 h-14 rounded-[1.5rem] bg-slate-800 hover:bg-red-600 text-white flex items-center justify-center transition-all shadow-2xl border border-white/5 transform hover:rotate-90"><i className="fas fa-times text-xl"></i></button>
                </div>
              </header>

              <div className="flex-1 overflow-hidden bg-black flex flex-col relative">
                 {popupView === 'render' ? (
                    <div className="w-full h-full bg-black relative">
                      {currentVersion ? (
                        <iframe 
                          ref={iframeRef}
                          key={renderKey}
                          srcDoc={currentVersion.code} 
                          className="w-full h-full border-none pointer-events-auto" 
                          title="Studio 3D Build" 
                          allow="autoplay; fullscreen; pointer-lock"
                        />
                      ) : (
                        <div className="h-full flex items-center justify-center text-slate-700 font-black uppercase tracking-[0.3em] text-lg italic animate-pulse">Synthesis in queue...</div>
                      )}
                      
                      <div className="absolute top-10 left-10 p-8 glass rounded-[2.5rem] border border-white/10 pointer-events-none opacity-40 select-none">
                         <div className="flex items-center justify-between mb-4">
                            <div className="flex items-center space-x-4">
                               <div className="w-2.5 h-2.5 rounded-full bg-emerald-500 animate-pulse"></div>
                               <span className="text-[10px] font-black text-white uppercase tracking-[0.3em]">Runtime Stable</span>
                            </div>
                            <button className="w-6 h-6 rounded-lg bg-white/5 flex items-center justify-center pointer-events-auto hover:bg-white/10 transition-colors" title="Capture Snapshot">
                               <i className="fas fa-camera text-[10px] text-slate-400"></i>
                            </button>
                         </div>
                         <div className="space-y-2 font-mono text-[10px] text-slate-400">
                            <div className="flex justify-between space-x-12"><span>GEOM_COMPLEXITY</span><span className="text-emerald-400 font-bold">OPTIMAL</span></div>
                            <div className="flex justify-between space-x-12"><span>PHYS_FREQ</span><span className="text-white">60Hz</span></div>
                            <div className="flex justify-between space-x-12"><span>DRAW_CALLS</span><span className="text-indigo-400">VARIES</span></div>
                         </div>
                         <div className="mt-6 pt-4 border-t border-white/5 flex items-center justify-between text-[9px] font-black text-slate-500 uppercase tracking-widest">
                            <div className="flex items-center space-x-2">
                               <i className="fas fa-cube text-[8px]"></i>
                               <span>Elix 3D V0.4</span>
                            </div>
                            <i className="fas fa-crosshairs"></i>
                         </div>
                      </div>

                      <div className="absolute top-10 right-10 w-10 h-10 rounded-xl glass border border-white/10 flex items-center justify-center text-slate-500/50 opacity-40 pointer-events-none">
                         <i className="fas fa-cube text-sm"></i>
                      </div>

                      <div className="absolute bottom-10 left-1/2 -translate-x-1/2 flex items-center space-x-8 px-10 py-4 glass rounded-full border border-white/10 pointer-events-none opacity-30 select-none">
                         <div className="flex items-center space-x-3 text-[10px] font-black text-white uppercase tracking-widest"><i className="fas fa-keyboard text-slate-500"></i><span>WASD / Arrows</span></div>
                         <div className="h-4 w-px bg-white/10"></div>
                         <div className="flex items-center space-x-3 text-[10px] font-black text-white uppercase tracking-widest"><i className="fas fa-mouse text-slate-500"></i><span>Look / Interact</span></div>
                         <div className="h-4 w-px bg-white/10"></div>
                         <div className="flex items-center space-x-3 text-[10px] font-black text-white uppercase tracking-widest"><i className="fas fa-expand text-slate-500"></i><span>Esc to Unlock</span></div>
                      </div>
                    </div>
                 ) : (
                    <div className="w-full h-full bg-[#050505] overflow-hidden flex flex-col shadow-inner">
                       <div className="px-12 py-5 border-b border-white/5 bg-white/5 flex items-center justify-between">
                          <div className="flex items-center space-x-3">
                             <div className="w-3 h-3 rounded-full bg-red-500/30"></div>
                             <div className="w-3 h-3 rounded-full bg-yellow-500/30"></div>
                             <div className="w-3 h-3 rounded-full bg-emerald-500/30"></div>
                             <span className="text-[10px] font-black text-slate-500 uppercase tracking-[0.2em] ml-4 italic">elix_engine_v3_core.html</span>
                          </div>
                          <button onClick={() => { navigator.clipboard.writeText(currentVersion?.code || ''); alert("Engine logic copied to terminal buffer."); }} className="px-6 py-2 rounded-xl bg-red-600/10 hover:bg-red-600 text-red-400 hover:text-white text-[10px] font-black uppercase tracking-widest transition-all border border-red-500/20">Copy Logic</button>
                       </div>
                       <pre className="flex-1 p-12 text-[14px] font-mono text-slate-400 overflow-auto custom-scrollbar selection:bg-red-600/30">
                         <code className="leading-relaxed">{currentVersion?.code || '// Engine build not found in staging area.'}</code>
                       </pre>
                    </div>
                 )}
              </div>
            </div>
          </div>
        )}
      </div>
      <style>{`
        .scale-in { animation: scaleIn 0.8s cubic-bezier(0.16, 1, 0.3, 1) forwards; }
        @keyframes scaleIn { 
          from { opacity: 0; transform: scale(0.92) translateY(60px); } 
          to { opacity: 1; transform: scale(1) translateY(0); } 
        }
        .glass { background: rgba(10, 10, 15, 0.7); backdrop-filter: blur(30px); -webkit-backdrop-filter: blur(30px); }
        .custom-scrollbar::-webkit-scrollbar { width: 6px; }
        .custom-scrollbar::-webkit-scrollbar-thumb { background: rgba(220, 38, 38, 0.1); border-radius: 10px; }
        .custom-scrollbar::-webkit-scrollbar-thumb:hover { background: rgba(220, 38, 38, 0.2); }
      `}</style>
    </div>
  );
}
