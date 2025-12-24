
import React, { useState, useEffect, useRef, useCallback } from 'react';
import { generateVideo } from '../services/gemini';
import { Chat, VideoVersion, Role, VideoConfig } from '../types';
import MessageItem from './MessageItem';

interface VideoStudioProps {
  activeChat: Chat;
  onUpdateChat: (updates: Partial<Chat>) => void;
  onClose: () => void;
}

const DEFAULT_VIDEO_SETTINGS: VideoConfig = {
  aspectRatio: '16:9',
  resolution: '720p',
  style: 'Cinematic',
  motion: 'Medium'
};

export default function VideoStudio({ activeChat, onUpdateChat, onClose }: VideoStudioProps) {
  const [prompt, setPrompt] = useState('');
  const [isGenerating, setIsGenerating] = useState(false);
  const [generationStatus, setGenerationStatus] = useState('');
  const [sidebarTab, setSidebarTab] = useState<'builds' | 'session'>('builds');
  
  // Local Video Processing (Visual Filters)
  const [brightness, setBrightness] = useState(100);
  const [contrast, setContrast] = useState(100);
  const [saturation, setSaturation] = useState(100);

  const [currentVersion, setCurrentVersion] = useState<VideoVersion | null>(
    activeChat.videoVersions && activeChat.videoVersions.length > 0 
      ? activeChat.videoVersions[activeChat.videoVersions.length - 1] 
      : null
  );

  const scrollRef = useRef<HTMLDivElement>(null);
  const videoRef = useRef<HTMLVideoElement>(null);

  useEffect(() => {
    if (activeChat.videoVersions && activeChat.videoVersions.length > 0) {
      setCurrentVersion(activeChat.videoVersions[activeChat.videoVersions.length - 1]);
    }
  }, [activeChat.id, activeChat.videoVersions?.length]);

  useEffect(() => {
    scrollRef.current?.scrollTo({ top: scrollRef.current.scrollHeight, behavior: 'smooth' });
  }, [activeChat.messages, isGenerating]);

  const handleEdit = async (e?: React.FormEvent) => {
    e?.preventDefault();
    if (!prompt.trim() || isGenerating) return;

    setIsGenerating(true);
    const userPrompt = prompt;
    setPrompt('');

    try {
      // In a real scenario, we might pass the previous video blob for extension/edit
      // For this app, we'll simulate AI editing by generating a new sequence based on the prompt + history
      const videoUrl = await generateVideo(
        `Apply these edits to the previous scene: ${userPrompt}. Maintain consistency.`, 
        DEFAULT_VIDEO_SETTINGS, 
        (status) => setGenerationStatus(status)
      );

      const newVersion: VideoVersion = { 
        id: Date.now().toString(), 
        videoUrl, 
        timestamp: Date.now(), 
        prompt: userPrompt 
      };

      onUpdateChat({ 
        videoVersions: [...(activeChat.videoVersions || []), newVersion], 
        messages: [
          ...activeChat.messages, 
          { id: Date.now().toString(), role: Role.USER, content: `Edit Instruction: ${userPrompt}`, timestamp: Date.now(), type: 'text' }, 
          { id: (Date.now() + 1).toString(), role: Role.ASSISTANT, content: "Video synthesis updated. New build staged for review.", timestamp: Date.now(), type: 'video', videoUrl }
        ] 
      });
    } catch (err) { 
      console.error(err); 
    } finally { 
      setIsGenerating(false); 
      setGenerationStatus('');
    }
  };

  const handleExport = () => {
    if (!currentVersion) return;
    const a = document.createElement('a');
    a.href = currentVersion.videoUrl;
    a.download = `elix-edited-video-${Date.now()}.mp4`;
    a.click();
  };

  return (
    <div className="fixed inset-0 z-[100] bg-[#020617] flex flex-col fade-in overflow-hidden text-slate-200">
      {/* Header */}
      <header className="h-14 bg-[#0a0a0f] border-b border-white/5 flex items-center justify-between px-4 sm:px-6 shrink-0 z-20 shadow-xl">
        <div className="flex items-center space-x-3">
          <button onClick={onClose} className="w-9 h-9 rounded-xl hover:bg-white/5 text-slate-500 hover:text-white transition-all flex items-center justify-center border border-white/5"><i className="fas fa-arrow-left text-[10px]"></i></button>
          <div className="flex flex-col text-left">
            <h2 className="text-[10px] font-black text-white uppercase tracking-[0.2em]">Video Studio</h2>
            <span className="text-[8px] text-purple-500 font-bold uppercase tracking-widest">Master Production</span>
          </div>
        </div>

        <div className="flex items-center space-x-2">
           <button onClick={handleExport} disabled={!currentVersion} className="px-4 py-2 rounded-xl text-[9px] font-black uppercase tracking-widest bg-purple-600 text-white shadow-lg flex items-center space-x-2 hover:bg-purple-500 transition-all disabled:opacity-30">
             <i className="fas fa-download text-[8px]"></i>
             <span className="hidden sm:inline">Export High Quality</span>
           </button>
           <button onClick={() => setCurrentVersion(currentVersion)} className="w-9 h-9 rounded-xl bg-slate-800 text-slate-400 border border-white/5 flex items-center justify-center hover:text-white transition-colors" title="Reload Build">
             <i className="fas fa-redo text-[10px]"></i>
           </button>
        </div>
      </header>

      <div className="flex-1 flex flex-col md:flex-row overflow-hidden">
        {/* Interaction Sidebar */}
        <aside className="w-full md:w-[350px] bg-[#08080c] border-b md:border-b-0 md:border-r border-white/5 flex flex-col shrink-0 overflow-hidden">
          <div className="p-3 border-b border-white/5 bg-black/20 flex items-center justify-around">
            <button onClick={() => setSidebarTab('builds')} className={`text-[9px] font-black uppercase tracking-widest ${sidebarTab === 'builds' ? 'text-white' : 'text-slate-500'}`}>Timeline</button>
            <button onClick={() => setSidebarTab('session')} className={`text-[9px] font-black uppercase tracking-widest ${sidebarTab === 'session' ? 'text-white' : 'text-slate-500'}`}>Context</button>
          </div>
          
          <div className="flex-1 overflow-y-auto custom-scrollbar p-4 space-y-4">
            {sidebarTab === 'builds' ? (
              <div className="space-y-3">
                {(activeChat.videoVersions || []).slice().reverse().map((v, idx) => (
                  <button key={v.id} onClick={() => setCurrentVersion(v)} className={`w-full p-4 rounded-2xl border text-left transition-all ${currentVersion?.id === v.id ? 'bg-purple-600/10 border-purple-500' : 'bg-slate-900 border-white/5 hover:bg-white/5'}`}>
                    <div className="flex items-center justify-between mb-2">
                      <span className="text-[8px] font-black text-slate-500 uppercase tracking-widest">Revision {activeChat.videoVersions!.length - idx}</span>
                      <span className="text-[8px] text-slate-700 font-bold">{new Date(v.timestamp).toLocaleTimeString([], {hour:'2-digit', minute:'2-digit'})}</span>
                    </div>
                    <p className="text-[10px] text-slate-300 italic truncate">"{v.prompt}"</p>
                  </button>
                ))}
                {(!activeChat.videoVersions || activeChat.videoVersions.length === 0) && (
                  <p className="text-[9px] text-slate-600 text-center font-black uppercase tracking-widest mt-20 opacity-30">No timeline data.</p>
                )}
              </div>
            ) : (
              activeChat.messages.map(msg => <div key={msg.id} className="scale-[0.8] origin-top-left -mb-8"><MessageItem message={msg} /></div>)
            )}
          </div>
          
          {/* Post-Processing Controls */}
          <div className="p-6 border-t border-white/5 bg-black/40 space-y-4">
             <span className="text-[9px] font-black text-slate-500 uppercase tracking-widest">Visual Grading</span>
             <div className="space-y-3">
                <div className="space-y-1">
                   <div className="flex justify-between text-[8px] font-black uppercase text-slate-600"><span>Brightness</span><span>{brightness}%</span></div>
                   <input type="range" min="50" max="150" value={brightness} onChange={e => setBrightness(parseInt(e.target.value))} className="w-full h-1 bg-slate-800 rounded-full appearance-none accent-purple-500" />
                </div>
                <div className="space-y-1">
                   <div className="flex justify-between text-[8px] font-black uppercase text-slate-600"><span>Contrast</span><span>{contrast}%</span></div>
                   <input type="range" min="50" max="150" value={contrast} onChange={e => setContrast(parseInt(e.target.value))} className="w-full h-1 bg-slate-800 rounded-full appearance-none accent-purple-500" />
                </div>
                <div className="space-y-1">
                   <div className="flex justify-between text-[8px] font-black uppercase text-slate-600"><span>Saturation</span><span>{saturation}%</span></div>
                   <input type="range" min="0" max="200" value={saturation} onChange={e => setSaturation(parseInt(e.target.value))} className="w-full h-1 bg-slate-800 rounded-full appearance-none accent-purple-500" />
                </div>
             </div>
          </div>
        </aside>

        {/* Main Production Floor */}
        <main className="flex-1 bg-black flex flex-col overflow-hidden relative">
          <div className="flex-1 flex items-center justify-center p-6 md:p-12">
            {currentVersion ? (
              <div className="relative group w-full max-w-4xl aspect-video bg-slate-950 rounded-3xl overflow-hidden shadow-[0_0_100px_rgba(0,0,0,1)] border border-white/5">
                <video 
                  ref={videoRef}
                  src={currentVersion.videoUrl} 
                  controls 
                  className="w-full h-full object-contain"
                  style={{ filter: `brightness(${brightness}%) contrast(${contrast}%) saturate(${saturation}%)` }}
                />
                {isGenerating && (
                  <div className="absolute inset-0 bg-black/80 backdrop-blur-md flex flex-col items-center justify-center space-y-4 z-20">
                    <div className="w-16 h-16 border-4 border-purple-500/20 border-t-purple-500 rounded-full animate-spin"></div>
                    <p className="text-[10px] font-black text-white uppercase tracking-[0.3em] animate-pulse">{generationStatus || 'AI Re-Rendering...'}</p>
                  </div>
                )}
                <div className="absolute top-4 left-4 flex space-x-2">
                   <div className="px-3 py-1 bg-black/60 backdrop-blur-md border border-white/10 rounded-full text-[8px] font-black text-white uppercase tracking-widest flex items-center">
                     <div className="w-1.5 h-1.5 bg-red-500 rounded-full mr-2 animate-pulse"></div>
                     Live Grading
                   </div>
                </div>
              </div>
            ) : (
              <div className="text-center space-y-6 opacity-20">
                <i className="fas fa-clapperboard text-6xl"></i>
                <p className="text-[10px] font-black uppercase tracking-[0.5em]">No Media Loaded</p>
              </div>
            )}
          </div>

          {/* AI Architect Command Center */}
          <div className="p-6 md:p-8 bg-gradient-to-t from-black to-transparent">
             <div className="max-w-4xl mx-auto">
               <form onSubmit={handleEdit} className="relative bg-[#1a1a1a] border border-white/10 rounded-2xl p-3 shadow-2xl flex items-center space-x-3 pr-4">
                  <div className="pl-3 text-slate-600">
                    <i className="fas fa-wand-magic-sparkles text-[10px]"></i>
                  </div>
                  <textarea 
                    value={prompt} 
                    onChange={e => setPrompt(e.target.value)} 
                    onKeyDown={e => { if(e.key === 'Enter' && !e.shiftKey) { e.preventDefault(); handleEdit(); }}}
                    placeholder="Instruct AI for high-quality edits (e.g., 'Make the scene more cinematic and moody', 'Extend the ending by 5 seconds')..." 
                    className="flex-1 bg-transparent border-none focus:ring-0 text-[13px] py-2 px-1 resize-none max-h-32 text-slate-100 placeholder-slate-700 leading-relaxed font-medium" 
                    rows={1} 
                  />
                  <button type="submit" disabled={!prompt.trim() || isGenerating} className={`w-10 h-10 rounded-xl text-white shadow-xl transition-all flex items-center justify-center shrink-0 ${isGenerating ? 'bg-slate-800' : 'bg-purple-600 hover:bg-purple-500 active:scale-95'}`}>
                    <i className={`fas ${isGenerating ? 'fa-circle-notch fa-spin' : 'fa-sparkles'} text-[11px]`}></i>
                  </button>
               </form>
             </div>
          </div>
        </main>
      </div>
    </div>
  );
}
