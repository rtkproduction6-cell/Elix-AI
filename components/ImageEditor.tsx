
import React, { useState, useRef, useEffect, useCallback } from 'react';
import { ASPECT_RATIOS } from '../constants';
import { AspectRatio } from '../types';

interface ImageEditorProps {
  imageUrl: string;
  onSave: (newImageUrl: string, isAIEdit?: boolean, instruction?: string) => void;
  onClose: () => void;
  isProcessing: boolean;
}

interface EditorState {
  brightness: number;
  contrast: number;
  saturation: number;
  selectedFilter: string;
  targetAspectRatio: AspectRatio;
}

const FILTERS = [
  { id: 'none', name: 'Original', css: 'none' },
  { id: 'grayscale', name: 'Mono', css: 'grayscale(100%)' },
  { id: 'sepia', name: 'Vintage', css: 'sepia(80%)' },
  { id: 'invert', name: 'Invert', css: 'invert(100%)' },
  { id: 'vibrant', name: 'Vibrant', css: 'saturate(180%) contrast(110%)' },
  { id: 'warm', name: 'Warm', css: 'sepia(30%) saturate(140%) hue-rotate(-10deg)' },
  { id: 'cool', name: 'Cool', css: 'saturate(120%) hue-rotate(180deg) brightness(1.1)' },
  { id: 'dramatic', name: 'Noir', css: 'grayscale(100%) contrast(150%) brightness(0.8)' }
];

const ImageEditor: React.FC<ImageEditorProps> = ({ imageUrl, onSave, onClose, isProcessing }) => {
  const [activeTab, setActiveTab] = useState<'adjust' | 'filter' | 'resize' | 'background'>('adjust');
  const [state, setState] = useState<EditorState>({
    brightness: 100,
    contrast: 100,
    saturation: 100,
    selectedFilter: 'none',
    targetAspectRatio: '1:1'
  });

  const [history, setHistory] = useState<EditorState[]>([state]);
  const [historyIndex, setHistoryIndex] = useState(0);

  const canvasRef = useRef<HTMLCanvasElement>(null);
  const imageRef = useRef<HTMLImageElement>(null);
  const [aiInstruction, setAiInstruction] = useState('');
  const [bgRefineInstruction, setBgRefineInstruction] = useState('');
  const [isMaskRefining, setIsMaskRefining] = useState(false);

  const currentFilterCSS = FILTERS.find(f => f.id === state.selectedFilter)?.css || 'none';
  const filterStyle = `${currentFilterCSS} brightness(${state.brightness}%) contrast(${state.contrast}%) saturate(${state.saturation}%)`;

  const pushToHistory = useCallback((newState: EditorState) => {
    setHistory(prev => {
      const newHistory = prev.slice(0, historyIndex + 1);
      const last = newHistory[newHistory.length - 1];
      if (JSON.stringify(last) === JSON.stringify(newState)) return prev;
      const updated = [...newHistory, newState];
      return updated.slice(-50);
    });
    setHistoryIndex(prev => Math.min(prev + 1, 49));
  }, [historyIndex]);

  const undo = () => {
    if (historyIndex > 0) {
      const prevIdx = historyIndex - 1;
      setHistoryIndex(prevIdx);
      setState(history[prevIdx]);
    }
  };

  const redo = () => {
    if (historyIndex < history.length - 1) {
      const nextIdx = historyIndex + 1;
      setHistoryIndex(nextIdx);
      setState(history[nextIdx]);
    }
  };

  const updateState = (updates: Partial<EditorState>, commit: boolean = false) => {
    const newState = { ...state, ...updates };
    setState(newState);
    if (commit) pushToHistory(newState);
  };

  const handleApplyManualEdit = () => {
    if (!canvasRef.current || !imageRef.current) return;
    const canvas = canvasRef.current;
    const ctx = canvas.getContext('2d');
    if (!ctx) return;
    const img = imageRef.current;
    canvas.width = img.naturalWidth;
    canvas.height = img.naturalHeight;
    ctx.filter = filterStyle;
    ctx.drawImage(img, 0, 0);
    onSave(canvas.toDataURL('image/png'));
  };

  const handleApplyAIEdit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!aiInstruction.trim() || isProcessing) return;
    onSave(imageUrl, true, aiInstruction);
  };

  const handleSmartResize = () => {
    if (isProcessing) return;
    const instruction = `Please redraw and expand this image to a ${state.targetAspectRatio} aspect ratio. Maintain the original subject and style perfectly, and fill the newly added space with content that blends seamlessly.`;
    onSave(imageUrl, true, instruction);
  };

  const handleRemoveBackground = () => {
    if (isProcessing) return;
    onSave(imageUrl, true, "Remove the background of this image. Identify the primary subject and isolate it completely. Make the rest of the image a solid, pure transparent alpha channel. Ensure sharp edges around the subject.");
  };

  const handleRefineMask = (e: React.FormEvent) => {
    e.preventDefault();
    if (!bgRefineInstruction.trim() || isProcessing) return;
    onSave(imageUrl, true, `Mask Refinement Directive: ${bgRefineInstruction}. Focus on cleaning up the isolation edges, removing stray pixels, and perfecting the cutout of the main subject.`);
  };

  const getSliderBackground = (value: number, max: number = 200) => {
    const percentage = (value / max) * 100;
    return `linear-gradient(to right, #6366f1 0%, #6366f1 ${percentage}%, #1e293b ${percentage}%, #1e293b 100%)`;
  };

  return (
    <div className="fixed inset-0 z-[100] bg-slate-950/95 backdrop-blur-xl flex flex-col md:flex-row fade-in overflow-hidden">
      {/* Main Preview Area */}
      <div className="flex-1 relative flex items-center justify-center p-4 md:p-12 overflow-hidden bg-black/20">
        <div className="absolute top-6 left-6 right-6 flex items-center justify-between z-10">
          <button onClick={onClose} className="w-10 h-10 rounded-xl bg-slate-900 border border-slate-800 flex items-center justify-center text-slate-400 hover:text-white transition-all shadow-xl"><i className="fas fa-times"></i></button>
          <div className="flex items-center space-x-3 bg-slate-900/50 backdrop-blur-md p-1.5 rounded-2xl border border-slate-800 shadow-2xl">
            <button onClick={undo} disabled={historyIndex === 0} className={`w-9 h-9 rounded-xl flex items-center justify-center transition-all ${historyIndex > 0 ? 'text-white hover:bg-slate-800' : 'text-slate-600'}`} title="Undo"><i className="fas fa-undo text-xs"></i></button>
            <button onClick={redo} disabled={historyIndex >= history.length - 1} className={`w-9 h-9 rounded-xl flex items-center justify-center transition-all ${historyIndex < history.length - 1 ? 'text-white hover:bg-slate-800' : 'text-slate-600'}`} title="Redo"><i className="fas fa-redo text-xs"></i></button>
          </div>
        </div>

        <div className="relative group max-h-full max-w-full flex items-center justify-center">
          {isProcessing && (
            <div className="absolute inset-0 z-30 bg-slate-950/70 backdrop-blur-md flex flex-col items-center justify-center rounded-3xl border border-white/5">
              <div className="relative">
                <div className="w-16 h-16 border-4 border-indigo-500/20 border-t-indigo-500 rounded-full animate-spin"></div>
                <div className="absolute inset-0 flex items-center justify-center">
                  <i className="fas fa-sparkles text-indigo-400 animate-pulse"></i>
                </div>
              </div>
              <p className="text-white font-black text-xs tracking-[0.3em] mt-6 animate-pulse uppercase">Neural Synthesis active</p>
            </div>
          )}
          
          <div className="relative">
            <img ref={imageRef} src={imageUrl} alt="Edit preview" className="rounded-3xl shadow-2xl max-w-full max-h-[70vh] md:max-h-[85vh] object-contain transition-all border border-white/5" style={{ filter: filterStyle }} />
            {/* Subject Mask visualization hint when in background tab */}
            {activeTab === 'background' && !isProcessing && (
              <div className="absolute inset-0 rounded-3xl pointer-events-none border-2 border-indigo-500/0 group-hover:border-indigo-500/20 transition-all duration-700"></div>
            )}
          </div>
          <canvas ref={canvasRef} className="hidden" />
        </div>
      </div>

      {/* Sidebar - Tool Controls */}
      <aside className="w-full md:w-[420px] bg-[#0a0f1d] border-t md:border-t-0 md:border-l border-white/5 flex flex-col shadow-2xl overflow-hidden shrink-0 z-20">
        <div className="p-8 border-b border-white/5">
          <div className="flex items-center justify-between mb-6">
            <div className="flex items-center space-x-4">
              <div className="w-10 h-10 rounded-2xl bg-indigo-600 flex items-center justify-center text-sm shadow-xl shadow-indigo-900/40"><i className="fas fa-palette text-white"></i></div>
              <div>
                <h2 className="text-lg font-black text-white uppercase tracking-tight">Elix Studio</h2>
                <p className="text-[9px] text-slate-500 font-bold uppercase tracking-widest">Visual Logic Unit</p>
              </div>
            </div>
            <div className="px-3 py-1 bg-white/5 border border-white/10 rounded-lg text-[8px] font-black text-slate-400 uppercase tracking-widest">v2.1</div>
          </div>
          
          <div className="flex bg-slate-900 rounded-2xl p-1 border border-white/5 shadow-inner">
            {(['adjust', 'filter', 'resize', 'background'] as const).map(tab => (
              <button key={tab} onClick={() => setActiveTab(tab)} className={`flex-1 py-2.5 rounded-xl text-[9px] font-black uppercase tracking-wider transition-all ${activeTab === tab ? 'bg-white text-slate-950 shadow-xl' : 'text-slate-500 hover:text-slate-300'}`}>
                {tab === 'background' ? 'Isolation' : tab}
              </button>
            ))}
          </div>
        </div>

        <div className="flex-1 overflow-y-auto custom-scrollbar p-8 space-y-10">
          {activeTab === 'adjust' && (
            <section className="space-y-10 fade-in">
              <div className="space-y-4">
                <div className="flex items-center justify-between px-1">
                  <h3 className="text-[10px] font-black text-slate-500 uppercase tracking-[0.2em] flex items-center"><i className="fas fa-wand-magic-sparkles mr-2 text-indigo-500"></i>Neural Transformation</h3>
                  <span className="text-[8px] text-indigo-400/60 font-bold uppercase">Prompt-based</span>
                </div>
                <form onSubmit={handleApplyAIEdit} className="space-y-3">
                  <textarea value={aiInstruction} onChange={(e) => setAiInstruction(e.target.value)} placeholder="Describe the desired changes (e.g., 'Make it look like a sketch', 'Add dramatic lighting')..." className="w-full bg-[#121218] border border-white/5 rounded-2xl p-5 text-xs text-slate-200 h-32 outline-none focus:border-indigo-500/40 resize-none transition-all shadow-inner font-medium leading-relaxed" />
                  <button type="submit" disabled={!aiInstruction.trim() || isProcessing} className="w-full py-4 bg-indigo-600 hover:bg-indigo-500 disabled:opacity-30 rounded-2xl text-[10px] font-black uppercase tracking-[0.2em] text-white transition-all shadow-xl active:scale-95">Run Neural Engine</button>
                </form>
              </div>

              <div className="h-px bg-white/5"></div>

              <div className="space-y-8">
                {[
                  { label: 'Brightness', key: 'brightness', icon: 'fa-sun' },
                  { label: 'Contrast', key: 'contrast', icon: 'fa-circle-half-stroke' },
                  { label: 'Saturation', key: 'saturation', icon: 'fa-droplet' }
                ].map(adj => (
                  <div key={adj.key} className="space-y-4">
                    <div className="flex items-center justify-between">
                      <span className="text-[9px] font-black text-slate-500 uppercase tracking-[0.15em] flex items-center"><i className={`fas ${adj.icon} mr-3 opacity-50`}></i>{adj.label}</span>
                      <span className="text-[11px] font-mono font-black text-indigo-400">{(state as any)[adj.key]}%</span>
                    </div>
                    <input type="range" min="0" max="200" value={(state as any)[adj.key]} onChange={(e) => updateState({ [adj.key]: parseInt(e.target.value) })} onMouseUp={() => pushToHistory(state)} className="w-full h-1 bg-slate-800 rounded-full appearance-none cursor-pointer accent-white" style={{ background: getSliderBackground((state as any)[adj.key]), WebkitAppearance: 'none' }} />
                  </div>
                ))}
              </div>
            </section>
          )}

          {activeTab === 'filter' && (
            <div className="grid grid-cols-2 gap-4 fade-in">
              {FILTERS.map(f => (
                <button key={f.id} onClick={() => updateState({ selectedFilter: f.id }, true)} className={`group flex flex-col p-4 rounded-3xl border transition-all ${state.selectedFilter === f.id ? 'bg-indigo-600/10 border-indigo-500 shadow-xl' : 'bg-white/5 border-white/5 hover:border-white/10'}`}>
                  <div className="w-full aspect-[4/3] rounded-2xl mb-4 bg-cover bg-center border border-white/5 shadow-inner overflow-hidden transform group-hover:scale-[1.02] transition-transform" style={{ backgroundImage: `url(${imageUrl})`, filter: f.css }}></div>
                  <span className={`text-[10px] font-black uppercase tracking-widest text-center ${state.selectedFilter === f.id ? 'text-white' : 'text-slate-500'}`}>{f.name}</span>
                </button>
              ))}
            </div>
          )}

          {activeTab === 'resize' && (
            <section className="space-y-10 fade-in">
              <div className="space-y-5">
                <h3 className="text-[10px] font-black text-slate-500 uppercase tracking-[0.2em] px-1">Canvas Reconstruction</h3>
                <div className="grid grid-cols-3 gap-3">
                  {ASPECT_RATIOS.map(ratio => (
                    <button key={ratio.id} onClick={() => updateState({ targetAspectRatio: ratio.id as AspectRatio })} className={`p-5 rounded-[1.5rem] border transition-all flex flex-col items-center ${state.targetAspectRatio === ratio.id ? 'bg-white border-white text-slate-950 shadow-2xl' : 'bg-white/5 border-white/5 text-slate-500 hover:border-white/10'}`}>
                      <i className={`fas ${ratio.icon} text-lg mb-3`}></i>
                      <span className="text-[10px] font-black">{ratio.id}</span>
                    </button>
                  ))}
                </div>
              </div>
              <div className="bg-indigo-600/5 border border-indigo-500/10 p-6 rounded-3xl">
                <p className="text-[11px] text-indigo-400/80 leading-relaxed font-bold italic text-center">Neural Outpainting uses generative reasoning to intelligently extend the scene while preserving subject geometry.</p>
              </div>
              <button onClick={handleSmartResize} disabled={isProcessing} className="w-full py-5 bg-white text-slate-900 rounded-[1.5rem] text-[10px] font-black uppercase tracking-[0.3em] hover:bg-slate-100 transition-all shadow-2xl active:scale-95">Expand Neural Field</button>
            </section>
          )}

          {activeTab === 'background' && (
            <section className="space-y-10 fade-in">
              <div className="space-y-6">
                <div className="flex items-center justify-between px-1">
                   <h3 className="text-[10px] font-black text-slate-500 uppercase tracking-[0.2em] flex items-center"><i className="fas fa-magic mr-2 text-indigo-500"></i>Subject Isolation</h3>
                   <div className="flex items-center space-x-2">
                      <div className="w-2 h-2 rounded-full bg-emerald-500 animate-pulse"></div>
                      <span className="text-[8px] font-black text-emerald-400 uppercase tracking-widest">Ready</span>
                   </div>
                </div>
                
                <div className="bg-[#121218] border border-white/5 rounded-[2.5rem] p-8 text-center space-y-6 shadow-2xl">
                  <div className="w-20 h-20 rounded-[2rem] bg-indigo-600/10 flex items-center justify-center mx-auto text-indigo-400 border border-indigo-500/20 shadow-xl">
                    <i className="fas fa-wand-magic-sparkles text-3xl"></i>
                  </div>
                  <div className="space-y-2">
                    <h4 className="text-xs font-black text-white uppercase tracking-[0.2em]">Remove Background</h4>
                    <p className="text-[10px] text-slate-500 font-bold uppercase tracking-widest leading-relaxed px-4">Automatic neural extraction of primary subjects with alpha transparency.</p>
                  </div>
                  <button 
                    onClick={handleRemoveBackground} 
                    disabled={isProcessing} 
                    className="w-full py-5 bg-indigo-600 hover:bg-indigo-500 disabled:opacity-30 rounded-2xl text-[10px] font-black uppercase tracking-[0.2em] text-white transition-all shadow-[0_15px_40px_rgba(99,102,241,0.3)] active:scale-95"
                  >
                    Execute Extraction
                  </button>
                </div>
              </div>

              <div className="h-px bg-white/5"></div>

              <div className="space-y-6">
                <div className="flex items-center justify-between px-1">
                  <h3 className="text-[10px] font-black text-slate-500 uppercase tracking-[0.2em] flex items-center"><i className="fas fa-paintbrush-pencil mr-2 text-blue-400"></i>Mask Refinement</h3>
                  <button onClick={() => setIsMaskRefining(!isMaskRefining)} className={`text-[9px] font-black uppercase tracking-widest px-3 py-1 rounded-lg border transition-all ${isMaskRefining ? 'bg-blue-600 text-white border-blue-500' : 'bg-white/5 text-slate-500 border-white/10'}`}>
                    {isMaskRefining ? 'Active' : 'Enable'}
                  </button>
                </div>
                
                <form onSubmit={handleRefineMask} className={`space-y-4 transition-all duration-500 ${isMaskRefining ? 'opacity-100' : 'opacity-40 pointer-events-none'}`}>
                  <p className="text-[9px] text-slate-500 font-bold uppercase tracking-tighter italic leading-relaxed px-1">Describe specific area adjustments (e.g., 'Clean up the edges around the hair', 'Restore part of the left foot').</p>
                  <textarea 
                    value={bgRefineInstruction} 
                    onChange={(e) => setBgRefineInstruction(e.target.value)} 
                    placeholder="Refinement logic..." 
                    className="w-full bg-[#121218] border border-white/5 rounded-2xl p-5 text-xs text-slate-200 h-24 outline-none focus:border-blue-500/50 resize-none transition-all shadow-inner font-medium" 
                  />
                  <button 
                    type="submit" 
                    disabled={!bgRefineInstruction.trim() || isProcessing} 
                    className="w-full py-4 bg-slate-800 hover:bg-slate-700 border border-white/10 rounded-2xl text-[10px] font-black uppercase tracking-[0.2em] text-slate-200 transition-all active:scale-95 shadow-lg"
                  >
                    Finalize Mask
                  </button>
                </form>
              </div>
            </section>
          )}
        </div>

        {/* Global Action Footer */}
        <div className="p-8 bg-slate-900 border-t border-white/5 flex space-x-4 shrink-0 shadow-[0_-10px_40px_rgba(0,0,0,0.5)]">
          <button onClick={onClose} className="flex-1 py-5 bg-slate-800/50 hover:bg-slate-800 rounded-2xl text-[10px] font-black uppercase tracking-[0.2em] text-slate-500 transition-all border border-white/5">Discard</button>
          <button onClick={handleApplyManualEdit} disabled={isProcessing} className="flex-1 py-5 bg-white text-slate-950 disabled:opacity-30 rounded-2xl text-[10px] font-black uppercase tracking-[0.2em] shadow-2xl transition-all active:scale-95">Commit Build</button>
        </div>
      </aside>
      <style>{`
        input[type=range]::-webkit-slider-thumb { -webkit-appearance: none; height: 14px; width: 14px; border-radius: 50%; background: #ffffff; cursor: pointer; border: 2px solid #6366f1; box-shadow: 0 0 12px rgba(99,102,241,0.5); }
        .fade-in { animation: fadeIn 0.4s cubic-bezier(0.16, 1, 0.3, 1) forwards; }
        @keyframes fadeIn { from { opacity: 0; transform: translateY(10px); } to { opacity: 1; transform: translateY(0); } }
        .glass { background: rgba(15, 23, 42, 0.6); backdrop-filter: blur(20px); -webkit-backdrop-filter: blur(20px); }
        .custom-scrollbar::-webkit-scrollbar { width: 4px; }
        .custom-scrollbar::-webkit-scrollbar-thumb { background: rgba(255,255,255,0.05); border-radius: 10px; }
      `}</style>
    </div>
  );
};

export default ImageEditor;
