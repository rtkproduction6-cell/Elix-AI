
import React, { useState } from 'react';
import { Message, Role } from '../types';
import Markdown from './Markdown';

interface MessageItemProps {
  message: Message;
  onDelete?: () => void;
  onImageClick?: (url: string) => void;
}

const MessageItem: React.FC<MessageItemProps> = ({ message, onDelete, onImageClick }) => {
  const isUser = message.role === Role.USER;
  const [isCopied, setIsCopied] = useState(false);

  const handleCopyMessage = () => {
    if (!message.content) return;
    navigator.clipboard.writeText(message.content);
    setIsCopied(true);
    setTimeout(() => setIsCopied(false), 2000);
  };

  const renderMedia = () => {
    if (message.type === 'image' && message.imageUrl) {
      return (
        <div 
          className="mt-4 rounded-2xl overflow-hidden border border-white/5 shadow-2xl group relative cursor-zoom-in"
          onClick={() => onImageClick?.(message.imageUrl!)}
        >
          <img 
            src={message.imageUrl} 
            alt="Generated" 
            className="w-full max-h-[500px] object-cover transition-transform group-hover:scale-[1.02] duration-700" 
          />
          <div className="absolute inset-0 bg-black/0 group-hover:bg-black/30 transition-colors flex items-center justify-center">
            <div className="w-12 h-12 rounded-full bg-white/10 backdrop-blur-md border border-white/20 flex items-center justify-center opacity-0 group-hover:opacity-100 transition-all scale-90 group-hover:scale-100">
               <i className="fas fa-expand text-white text-sm"></i>
            </div>
          </div>
          <a 
            href={message.imageUrl} 
            download={`elix-image-${Date.now()}.png`} 
            onClick={(e) => e.stopPropagation()}
            className="absolute top-4 right-4 w-10 h-10 rounded-xl bg-black/40 backdrop-blur-md flex items-center justify-center opacity-0 group-hover:opacity-100 transition-opacity hover:bg-black/60"
          >
            <i className="fas fa-download text-white text-xs"></i>
          </a>
        </div>
      );
    }
    if (message.type === 'video' && message.videoUrl) {
      return (
        <div className="mt-4 rounded-2xl overflow-hidden border border-white/5 shadow-2xl">
          <video src={message.videoUrl} controls className="w-full max-h-[500px] object-cover" />
        </div>
      );
    }
    return null;
  };

  return (
    <div className={`flex w-full mb-6 sm:mb-10 fade-in group/msg ${isUser ? 'justify-end' : 'justify-start'}`}>
      <div className={`flex max-w-[95%] sm:max-w-[85%] relative ${isUser ? 'flex-row-reverse' : 'flex-row'}`}>
        {/* Avatar with status indicator */}
        <div className={`flex-shrink-0 h-9 w-9 sm:h-11 sm:w-11 rounded-2xl flex items-center justify-center text-white shadow-2xl transition-all relative ${
          isUser ? 'bg-indigo-600 ml-3 sm:ml-5' : 'bg-[#0a0f1d] border border-white/10 mr-3 sm:mr-5'
        }`}>
          {isUser ? <i className="fas fa-fingerprint text-xs"></i> : <i className="fas fa-brain text-xs text-indigo-400"></i>}
          {!isUser && <div className="absolute -top-1 -right-1 w-3 h-3 bg-emerald-500 border-2 border-[#020617] rounded-full"></div>}
        </div>
        
        <div className={`flex flex-col ${isUser ? 'items-end' : 'items-start'} min-w-0`}>
          <div className={`px-5 py-4 sm:px-8 sm:py-7 rounded-[2rem] shadow-xl relative transition-all duration-300 border border-white/5 w-full ${
            isUser ? 'bg-[#1e293b] text-slate-100 rounded-tr-none' : 
            message.type === 'error' ? 'bg-red-500/10 border-red-500/20 text-red-200 rounded-tl-none' :
            'glass text-slate-200 rounded-tl-none'
          }`}>
            <div className="text-[15px] sm:text-base leading-relaxed tracking-tight selection:bg-indigo-500/40">
              <Markdown content={message.content} />
            </div>
            
            {renderMedia()}

            {/* Grounding Sources - Mandatory as per Rules */}
            {message.groundingSources && message.groundingSources.length > 0 && (
              <div className="mt-8 pt-6 border-t border-white/5 space-y-3">
                <div className="flex items-center space-x-2 text-[9px] font-black text-slate-500 uppercase tracking-[0.2em]">
                  <i className="fas fa-globe-americas text-indigo-400"></i>
                  <span>Verified Neural Sources</span>
                </div>
                <div className="flex flex-wrap gap-2">
                  {message.groundingSources.map((source, i) => (
                    <a 
                      key={i} 
                      href={source.uri} 
                      target="_blank" 
                      rel="noopener noreferrer"
                      className="flex items-center space-x-2 bg-white/5 hover:bg-indigo-500/20 border border-white/10 rounded-full px-3 py-1.5 transition-all group/link"
                    >
                      <img src={`https://www.google.com/s2/favicons?domain=${source.uri}&sz=32`} className="w-3 h-3 rounded-sm grayscale group-hover/link:grayscale-0 transition-all" alt="" />
                      <span className="text-[10px] font-bold text-slate-400 group-hover/link:text-indigo-300 truncate max-w-[150px]">{source.title}</span>
                      <i className="fas fa-external-link-alt text-[8px] text-slate-600 group-hover/link:text-indigo-400"></i>
                    </a>
                  ))}
                </div>
              </div>
            )}
            
            <div className={`absolute -bottom-10 ${isUser ? 'right-0' : 'left-0'} flex items-center space-x-4 opacity-0 group-hover/msg:opacity-100 transition-all duration-300`}>
               <button onClick={handleCopyMessage} className="flex items-center space-x-2 px-3 py-1.5 rounded-lg bg-white/5 text-slate-500 hover:text-white transition-colors border border-white/5">
                 <i className={`fas ${isCopied ? 'fa-check text-emerald-400' : 'fa-copy'} text-[10px]`}></i>
                 <span className="text-[9px] font-black uppercase tracking-widest">{isCopied ? 'Copied' : 'Copy'}</span>
               </button>
               {onDelete && (
                 <button onClick={onDelete} className="w-8 h-8 rounded-lg bg-white/5 text-slate-600 hover:text-red-400 transition-colors border border-white/5">
                   <i className="fas fa-trash text-[10px]"></i>
                 </button>
               )}
            </div>
          </div>
          
          <div className="mt-2 text-[9px] text-slate-600 font-black uppercase tracking-widest px-4 sm:px-6 flex items-center space-x-3">
            <span className="opacity-50">{new Date(message.timestamp).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })}</span>
            {message.type === 'image' && <span className="text-indigo-400/80 bg-indigo-400/5 px-2 py-0.5 rounded-md border border-indigo-400/10">Neural Vision</span>}
            {message.type === 'video' && <span className="text-purple-400/80 bg-purple-400/5 px-2 py-0.5 rounded-md border border-purple-400/10">Cinematic Build</span>}
            {message.groundingSources && <span className="text-emerald-500/80 bg-emerald-500/5 px-2 py-0.5 rounded-md border border-emerald-500/10">Fact Checked</span>}
          </div>
        </div>
      </div>
    </div>
  );
};

export default MessageItem;
