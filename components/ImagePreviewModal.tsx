
import React from 'react';

interface ImagePreviewModalProps {
  url: string;
  onClose: () => void;
  onEdit?: () => void;
}

const ImagePreviewModal: React.FC<ImagePreviewModalProps> = ({ url, onClose, onEdit }) => {
  return (
    <div className="fixed inset-0 z-[250] bg-black/95 backdrop-blur-3xl flex items-center justify-center p-4 md:p-10 fade-in select-none">
      {/* Background close area */}
      <div className="absolute inset-0" onClick={onClose}></div>

      {/* Top Controls */}
      <div className="absolute top-0 left-0 right-0 h-20 flex items-center justify-between px-6 md:px-10 z-10 bg-gradient-to-b from-black/50 to-transparent">
        <div className="flex items-center space-x-4">
          <div className="w-10 h-10 rounded-xl bg-white/5 border border-white/10 flex items-center justify-center text-slate-400">
            <i className="fas fa-image text-sm"></i>
          </div>
          <div>
            <h3 className="text-white text-xs font-black uppercase tracking-widest">Image Preview</h3>
            <p className="text-slate-500 text-[9px] uppercase tracking-widest font-bold">Elix Neural Visualization</p>
          </div>
        </div>

        <div className="flex items-center space-x-3">
          {onEdit && (
            <button 
              onClick={(e) => { e.stopPropagation(); onEdit(); }}
              className="px-6 py-2.5 rounded-xl bg-indigo-600 hover:bg-indigo-500 text-white text-[10px] font-black uppercase tracking-widest transition-all shadow-xl active:scale-95 flex items-center space-x-2"
            >
              <i className="fas fa-wand-magic-sparkles"></i>
              <span>Studio Edit</span>
            </button>
          )}
          <a 
            href={url} 
            download={`elix-full-res-${Date.now()}.png`}
            onClick={(e) => e.stopPropagation()}
            className="w-10 h-10 rounded-xl bg-white/5 border border-white/10 flex items-center justify-center text-slate-400 hover:text-white transition-all hover:bg-white/10"
            title="Download Original"
          >
            <i className="fas fa-download text-sm"></i>
          </a>
          <button 
            onClick={onClose}
            className="w-10 h-10 rounded-xl bg-slate-800 hover:bg-red-600 text-white flex items-center justify-center transition-all shadow-2xl border border-white/5"
          >
            <i className="fas fa-times"></i>
          </button>
        </div>
      </div>

      {/* Image Viewport */}
      <div className="relative max-w-full max-h-full flex items-center justify-center z-0 scale-in duration-500">
        <img 
          src={url} 
          alt="High Fidelity Preview" 
          className="max-w-full max-h-[85vh] object-contain rounded-2xl shadow-[0_0_100px_rgba(0,0,0,0.5)] border border-white/5 transition-transform"
          onClick={(e) => e.stopPropagation()}
        />
        
        {/* Info Pill */}
        <div className="absolute -bottom-12 left-1/2 -translate-x-1/2 px-4 py-2 glass rounded-full border border-white/10 flex items-center space-x-3 whitespace-nowrap">
           <span className="text-[9px] font-black text-slate-500 uppercase tracking-widest">Dimensions: Auto</span>
           <div className="w-1 h-1 rounded-full bg-slate-700"></div>
           <span className="text-[9px] font-black text-emerald-500 uppercase tracking-widest">Enhanced Neural Link</span>
        </div>
      </div>

      <style>{`
        .scale-in { animation: scaleIn 0.4s cubic-bezier(0.16, 1, 0.3, 1) forwards; }
        @keyframes scaleIn { 
          from { opacity: 0; transform: scale(0.95); } 
          to { opacity: 1; transform: scale(1); } 
        }
      `}</style>
    </div>
  );
};

export default ImagePreviewModal;
