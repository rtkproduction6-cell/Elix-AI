
import React, { useState, useEffect, useRef, useCallback, useMemo } from 'react';
import { AppState, Chat, Message, Role, ModelType, AspectRatio, ImageQuality, AIApp, VideoConfig, VideoResolution, GenerationMode, UserProfile } from './types';
import { 
  MODEL_CONFIGS, 
  ASPECT_RATIOS, 
  DEFAULT_IMAGE_SETTINGS,
  DEFAULT_VIDEO_SETTINGS,
  SYSTEM_INSTRUCTION,
  MASTER_PRO_EMAIL,
  IMAGE_STYLES,
  IMAGE_MEDIUMS,
  IMAGE_LIGHTING,
  IMAGE_COMPOSITIONS,
  VIDEO_STYLES,
  VIDEO_MOTION
} from './constants';
import { generateStreamingResponse, generateImage, editImageWithAI, generateVideo } from './services/gemini';
import MessageItem from './components/MessageItem';
import ImageEditor from './components/ImageEditor';
import ImagePreviewModal from './components/ImagePreviewModal';
import CircleSearchOverlay from './components/CircleSearchOverlay';
import AccountManager from './components/AccountManager';
import AuthScreen from './components/AuthScreen';
import UpgradeModal from './components/UpgradeModal';
import WebBuilder from './components/WebBuilder';
import GameBuilder from './components/GameBuilder';
import AppBuilder from './components/AppBuilder';

const STORAGE_KEY = 'elix_ai_state';

const Logo: React.FC<{ className?: string }> = ({ className = "w-8 h-8" }) => (
  <div className={`${className} rounded-2xl relative overflow-hidden shadow-2xl group transition-all duration-700 border border-white/5`}>
    <div className="absolute inset-0 bg-[#020617]"></div>
    <div className="absolute inset-0 opacity-60 bg-[radial-gradient(circle_at_0%_0%,#1d4ed8_0%,transparent_75%)]"></div>
    <div className="absolute inset-0 opacity-30 bg-[radial-gradient(circle_at_15%_90%,#f8fafc_0%,transparent_50%)]"></div>
    <div className="absolute inset-0 opacity-20 mix-blend-overlay pointer-events-none bg-[url('data:image/svg+xml,%3Csvg viewBox=\'0 0 256 256\' xmlns=\'http://www.w3.org/2000/svg\'%3E%3Cfilter id=\'n\'%3E%3CfeTurbulence type=\'fractalNoise\' baseFrequency=\'0.85\' numOctaves=\'4\' stitchTiles=\'stitch\'/%3E%3Cfilter%3E%3Crect width=\'100%25\' height=\'100%25\' filter=\'url(%23n)\'/%3E%3C/svg%3E')]"></div>
    <div className="absolute inset-0 flex items-center justify-center transition-opacity group-hover:opacity-100 opacity-80">
       <div className="w-1/2 h-1/2 border-2 border-white/20 rounded-lg rotate-45 group-hover:rotate-[225deg] transition-transform duration-1000 shadow-[0_0_15px_rgba(255,255,255,0.1)]"></div>
    </div>
    <div className="absolute inset-0 bg-blue-500/5 group-hover:bg-transparent transition-colors"></div>
  </div>
);

const DEFAULT_USER: UserProfile = {
  name: 'Explorer',
  avatar: '👤',
  email: 'explorer@elix.ai',
  tier: 'Free',
  joinedDate: Date.now(),
  isGoogleLinked: false,
  dailyImageCount: 0,
  lastImageGenerationDate: Date.now()
};

const SUGGESTIONS = [
  { text: "Explain Quantum Entanglement like I'm five", icon: "fa-atom", color: "text-blue-400" },
  { text: "Write a high-performance Python scraper", icon: "fa-code", color: "text-emerald-400" },
  { text: "Design a futuristic UI mockup for a space app", icon: "fa-palette", color: "text-purple-400" },
  { text: "Help me brainstorm startup ideas for 2025", icon: "fa-lightbulb", color: "text-amber-400" }
];

const App: React.FC = () => {
  // Load initial state from local storage if available
  const [state, setState] = useState<AppState & { showUpgradeModal: boolean }>(() => {
    const saved = localStorage.getItem(STORAGE_KEY);
    if (saved) {
      try {
        const parsed = JSON.parse(saved);
        return {
          ...parsed,
          isLoading: false,
          showUpgradeModal: false,
          showAppBuilder: false,
          showWebBuilder: false,
          showGameBuilder: false,
          showAccountManager: false,
        };
      } catch (e) {
        console.error("Failed to parse stored state", e);
      }
    }
    return {
      chats: [],
      activeChatId: null,
      isSidebarOpen: window.innerWidth > 1024,
      isLoading: false,
      currentModel: ModelType.FLASH,
      useSearch: false,
      activeMode: 'chat',
      showImageSettings: false,
      showVideoSettings: false,
      imageSettings: DEFAULT_IMAGE_SETTINGS,
      videoSettings: DEFAULT_VIDEO_SETTINGS,
      customApps: [],
      showAppBuilder: false,
      showWebBuilder: false,
      showGameBuilder: false,
      showAccountManager: false,
      showUpgradeModal: false,
      messageScale: 1.0,
      user: DEFAULT_USER,
      isLoggedIn: false
    };
  });

  const [input, setInput] = useState('');
  const [isTyping, setIsTyping] = useState(false);
  const [generationStatus, setGenerationStatus] = useState<string | null>(null);
  const [attachment, setAttachment] = useState<{ data: string; mimeType: string; preview: string } | null>(null);
  const [showModelSelector, setShowModelSelector] = useState(false);
  const [previewImageUrl, setPreviewImageUrl] = useState<string | null>(null);
  const [isEditingImage, setIsEditingImage] = useState(false);
  const [isImageProcessing, setIsImageProcessing] = useState(false);
  
  // New state for renaming chats
  const [editingChatId, setEditingChatId] = useState<string | null>(null);
  const [renameValue, setRenameValue] = useState('');
  
  const scrollRef = useRef<HTMLDivElement>(null);
  const fileInputRef = useRef<HTMLInputElement>(null);
  const textareaRef = useRef<HTMLTextAreaElement>(null);
  const renameInputRef = useRef<HTMLInputElement>(null);

  const isMasterPro = useMemo(() => state.user.email.toLowerCase() === MASTER_PRO_EMAIL.toLowerCase(), [state.user.email]);
  const isPro = useMemo(() => state.user.tier === 'Pro' || isMasterPro, [state.user.tier, isMasterPro]);
  const activeChat = useMemo(() => state.chats.find(c => c.id === state.activeChatId), [state.chats, state.activeChatId]);

  // Focus rename input when editing starts
  useEffect(() => {
    if (editingChatId && renameInputRef.current) {
      renameInputRef.current.focus();
      renameInputRef.current.select();
    }
  }, [editingChatId]);

  // Persist state to local storage whenever critical parts change
  useEffect(() => {
    const stateToSave = {
      chats: state.chats,
      activeChatId: state.activeChatId,
      user: state.user,
      isLoggedIn: state.isLoggedIn,
      currentModel: state.currentModel,
      useSearch: state.useSearch,
      imageSettings: state.imageSettings,
      videoSettings: state.videoSettings,
      customApps: state.customApps,
      messageScale: state.messageScale
    };
    localStorage.setItem(STORAGE_KEY, JSON.stringify(stateToSave));
  }, [state.chats, state.activeChatId, state.user, state.isLoggedIn, state.currentModel, state.useSearch, state.imageSettings, state.videoSettings, state.customApps, state.messageScale]);

  // Handle auto-growing textarea
  useEffect(() => {
    if (textareaRef.current) {
      textareaRef.current.style.height = 'auto';
      textareaRef.current.style.height = `${Math.min(textareaRef.current.scrollHeight, 200)}px`;
    }
  }, [input]);

  useEffect(() => {
    scrollRef.current?.scrollTo({ top: scrollRef.current.scrollHeight, behavior: 'smooth' });
  }, [activeChat?.messages, isTyping, generationStatus]);

  const createNewChat = useCallback((title: string = 'New Synthesis') => {
    const newChat: Chat = { 
      id: Date.now().toString(), 
      title, 
      messages: [], 
      updatedAt: Date.now(), 
      model: state.currentModel,
      webVersions: [], gameVersions: [], appVersions: [], game3DVersions: [], videoVersions: []
    };
    setState(prev => ({ 
      ...prev, 
      chats: [newChat, ...prev.chats], 
      activeChatId: newChat.id,
      isSidebarOpen: window.innerWidth > 1024 ? prev.isSidebarOpen : false
    }));
    return newChat;
  }, [state.currentModel]);

  const handleSendMessage = useCallback(async (e?: React.FormEvent, overrideInput?: string) => {
    e?.preventDefault();
    const finalInput = overrideInput || input;
    if ((!finalInput.trim() && !attachment) || isTyping) return;
    
    let currentActiveId = state.activeChatId;
    if (!currentActiveId) {
      const newChat = createNewChat(finalInput.trim().substring(0, 30) || 'New Session');
      currentActiveId = newChat.id;
    }

    const userPrompt = finalInput;
    const mode = state.activeMode;
    const currentAttachment = attachment;
    
    setInput('');
    setAttachment(null);
    setIsTyping(true);
    setGenerationStatus(null);
    
    setState(prev => ({ 
      ...prev, 
      chats: prev.chats.map(c => c.id === currentActiveId ? { 
        ...c, 
        messages: [
          ...c.messages, 
          { 
            id: Date.now().toString(), 
            role: Role.USER, 
            content: userPrompt || (currentAttachment ? "Analyze this image" : ""), 
            timestamp: Date.now(), 
            type: currentAttachment ? 'image' : 'text',
            imageUrl: currentAttachment?.preview
          }
        ], 
        updatedAt: Date.now() 
      } : c)
    }));

    try {
      if (mode === 'image') {
        setGenerationStatus("Synthesizing pixels...");
        const imageUrl = await generateImage(userPrompt, state.imageSettings);
        setState(prev => ({
          ...prev,
          chats: prev.chats.map(c => c.id === currentActiveId ? {
            ...c,
            messages: [...c.messages, { id: Date.now().toString(), role: Role.ASSISTANT, content: `Visual Synthesis Complete.`, imageUrl, timestamp: Date.now(), type: 'image' }]
          } : c)
        }));
      } else if (mode === 'video') {
        if (!isPro) { setState(s => ({ ...s, showUpgradeModal: true })); setIsTyping(false); return; }
        const videoUrl = await generateVideo(userPrompt, state.videoSettings, (status) => setGenerationStatus(status));
        setState(prev => ({
          ...prev,
          chats: prev.chats.map(c => c.id === currentActiveId ? {
            ...c,
            messages: [...c.messages, { id: Date.now().toString(), role: Role.ASSISTANT, content: `Cinematic Synthesis Complete.`, videoUrl, timestamp: Date.now(), type: 'video' }]
          } : c)
        }));
      } else {
        let streamContent = "";
        const assistantId = Date.now().toString();
        setState(prev => ({ ...prev, chats: prev.chats.map(c => c.id === currentActiveId ? { ...c, messages: [...c.messages, { id: assistantId, role: Role.ASSISTANT, content: "", timestamp: Date.now(), type: 'text' }] } : c) }));

        const result = await generateStreamingResponse(
          userPrompt || "Analyze image.", 
          activeChat?.messages || [], 
          state.currentModel, 
          state.useSearch, 
          (chunk) => {
            streamContent += chunk;
            setState(prev => ({ ...prev, chats: prev.chats.map(chat => chat.id === currentActiveId ? { ...chat, messages: chat.messages.map(msg => msg.id === assistantId ? { ...msg, content: streamContent } : msg) } : chat) }));
          },
          undefined,
          currentAttachment ? { data: currentAttachment.data, mimeType: currentAttachment.mimeType } : undefined
        );

        if (result?.groundingSources) {
          setState(prev => ({
            ...prev,
            chats: prev.chats.map(c => c.id === currentActiveId ? {
              ...c,
              messages: c.messages.map(msg => msg.id === assistantId ? { ...msg, groundingSources: result.groundingSources } : msg)
            } : c)
          }));
        }
      }
    } catch (err) { 
      console.error(err);
      setState(prev => ({
        ...prev,
        chats: prev.chats.map(c => c.id === currentActiveId ? {
          ...c,
          messages: [...c.messages, { id: Date.now().toString(), role: Role.ASSISTANT, content: "Neural logic failure. Link interrupted.", timestamp: Date.now(), type: 'error' }]
        } : c)
      }));
    } finally { 
      setIsTyping(false); 
      setGenerationStatus(null);
    }
  }, [input, attachment, isTyping, state.activeChatId, activeChat, state.currentModel, state.useSearch, state.activeMode, state.imageSettings, state.videoSettings, isPro, createNewChat]);

  const deleteChat = (chatId: string, e: React.MouseEvent) => {
    e.stopPropagation();
    setState(prev => {
      const newChats = prev.chats.filter(c => c.id !== chatId);
      return { ...prev, chats: newChats, activeChatId: prev.activeChatId === chatId ? (newChats[0]?.id || null) : prev.activeChatId };
    });
  };

  const handleStartRename = (chat: Chat, e: React.MouseEvent) => {
    e.stopPropagation();
    setEditingChatId(chat.id);
    setRenameValue(chat.title);
  };

  const handleSaveRename = () => {
    if (!editingChatId) return;
    const finalTitle = renameValue.trim() || 'Untitled Synthesis';
    setState(prev => ({
      ...prev,
      chats: prev.chats.map(c => c.id === editingChatId ? { ...c, title: finalTitle } : c)
    }));
    setEditingChatId(null);
  };

  const handleFileSelect = useCallback((e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;

    const reader = new FileReader();
    reader.onload = (event) => {
      const base64 = event.target?.result as string;
      const data = base64.split(',')[1];
      setAttachment({
        data,
        mimeType: file.type,
        preview: base64
      });
    };
    reader.readAsDataURL(file);
    e.target.value = '';
  }, []);

  const handleSaveAIEdit = useCallback(async (newImageUrl: string, isAIEdit?: boolean, instruction?: string) => {
    if (!state.activeChatId) return;
    
    setIsImageProcessing(true);
    try {
      let finalImageUrl = newImageUrl;
      if (isAIEdit && instruction) {
        finalImageUrl = await editImageWithAI(newImageUrl, instruction);
      }

      setState(prev => ({
        ...prev,
        chats: prev.chats.map(c => c.id === prev.activeChatId ? {
          ...c,
          messages: [
            ...c.messages,
            {
              id: Date.now().toString(),
              role: Role.ASSISTANT,
              content: isAIEdit ? `Neural Synthesis Refined: ${instruction}` : "Visual composition adjusted manually.",
              timestamp: Date.now(),
              type: 'image',
              imageUrl: finalImageUrl
            }
          ],
          updatedAt: Date.now()
        } : c)
      }));
      setIsEditingImage(false);
    } catch (err) {
      console.error("Neural Refinement Failed:", err);
    } finally {
      setIsImageProcessing(false);
    }
  }, [state.activeChatId]);

  const handleLogout = useCallback(() => {
    localStorage.removeItem(STORAGE_KEY);
    window.location.reload();
  }, []);

  if (!state.isLoggedIn) return <AuthScreen onLogin={(u) => setState(s => ({ ...s, user: u, isLoggedIn: true }))} />;

  return (
    <div className="flex h-[100dvh] bg-[#020617] text-slate-200 selection:bg-indigo-500/30 overflow-hidden font-sans">
      {/* Mobile Sidebar Overlay */}
      {state.isSidebarOpen && window.innerWidth < 1024 && (
        <div className="fixed inset-0 bg-black/80 backdrop-blur-sm z-[55]" onClick={() => setState(s => ({...s, isSidebarOpen: false}))}></div>
      )}

      {/* Modern Sidebar */}
      <aside className={`fixed inset-y-0 left-0 z-[60] bg-[#050814]/95 backdrop-blur-xl border-r border-white/5 transition-transform duration-500 ease-in-out lg:relative lg:translate-x-0 ${state.isSidebarOpen ? 'translate-x-0' : '-translate-x-full'} w-[300px] shrink-0 flex flex-col shadow-2xl shadow-black`}>
        <div className="p-7 flex items-center justify-between">
          <div className="flex items-center space-x-3 cursor-pointer" onClick={() => createNewChat()}>
            <Logo className="w-9 h-9" />
            <h1 className="text-xl font-black text-white tracking-tighter uppercase">Elix</h1>
          </div>
          <button onClick={() => setState(s => ({...s, isSidebarOpen: false}))} className="lg:hidden w-9 h-9 rounded-xl bg-white/5 flex items-center justify-center text-slate-500 hover:text-white"><i className="fas fa-times"></i></button>
        </div>

        <div className="px-5 mb-6">
          <button onClick={() => createNewChat()} className="w-full flex items-center justify-center space-x-3 bg-white text-slate-950 py-4 rounded-2xl font-black uppercase tracking-[0.2em] text-[10px] shadow-[0_20px_50px_rgba(255,255,255,0.1)] hover:bg-slate-100 transition-all transform active:scale-95 group">
            <i className="fas fa-plus-circle transition-transform group-hover:rotate-90"></i>
            <span>Initialize Synthesis</span>
          </button>
        </div>

        <div className="flex-1 overflow-y-auto px-4 custom-scrollbar space-y-8">
          <div>
            <div className="text-[9px] font-black text-slate-600 px-4 py-2 uppercase tracking-[0.3em] flex items-center"><i className="fas fa-microchip mr-2 opacity-30"></i>Studios</div>
            <div className="space-y-1">
              {[
                { id: 'web', icon: 'fa-code', label: 'Web Architect', color: 'indigo', onClick: () => setState(s => ({...s, showWebBuilder: true})) },
                { id: 'game', icon: 'fa-gamepad', label: 'Game Forge', color: 'purple', onClick: () => isPro ? setState(s => ({...s, showGameBuilder: true})) : setState(s => ({...s, showUpgradeModal: true})), pro: true },
                { id: 'agent', icon: 'fa-robot', label: 'Agent Lab', color: 'blue', onClick: () => isPro ? setState(s => ({...s, showAppBuilder: true})) : setState(s => ({...s, showUpgradeModal: true})), pro: true }
              ].map(item => (
                <button key={item.id} onClick={item.onClick} className="w-full flex items-center justify-between px-4 py-3.5 rounded-xl text-slate-400 hover:text-white hover:bg-white/5 transition-all group">
                  <div className="flex items-center space-x-4">
                    <div className={`w-8 h-8 rounded-lg bg-${item.color}-600/10 flex items-center justify-center text-${item.color}-500 group-hover:bg-${item.color}-600 group-hover:text-white transition-all shadow-inner`}><i className={`fas ${item.icon} text-[10px]`}></i></div>
                    <span className="text-[12px] font-bold tracking-tight">{item.label}</span>
                  </div>
                  {item.pro && !isPro && <div className="text-[7px] font-black text-indigo-400 border border-indigo-400/30 px-1.5 py-0.5 rounded uppercase">Pro</div>}
                </button>
              ))}
            </div>
          </div>

          <div>
            <div className="text-[9px] font-black text-slate-600 px-4 py-2 uppercase tracking-[0.3em] flex items-center"><i className="fas fa-history mr-2 opacity-30"></i>Chains</div>
            <div className="space-y-1 pb-10">
              {state.chats.map(chat => (
                <div key={chat.id} className="group relative">
                  {editingChatId === chat.id ? (
                    <div className="px-4 py-2 bg-indigo-900/20 rounded-xl border border-indigo-500/30 flex items-center">
                      <input 
                        ref={renameInputRef}
                        type="text" 
                        value={renameValue} 
                        onChange={e => setRenameValue(e.target.value)} 
                        onBlur={handleSaveRename}
                        onKeyDown={e => { if(e.key === 'Enter') handleSaveRename(); if(e.key === 'Escape') setEditingChatId(null); }}
                        className="bg-transparent border-none focus:ring-0 text-[13px] font-semibold text-white w-full p-0"
                      />
                      <button onClick={handleSaveRename} className="ml-2 text-indigo-400 hover:text-white transition-colors"><i className="fas fa-check text-[10px]"></i></button>
                    </div>
                  ) : (
                    <>
                      <button onClick={() => setState(s => ({ ...s, activeChatId: chat.id, isSidebarOpen: window.innerWidth > 1024 }))} className={`w-full flex items-center px-4 py-3 rounded-xl transition-all border ${state.activeChatId === chat.id ? 'bg-white/5 border-white/5 text-white shadow-inner' : 'text-slate-500 border-transparent hover:bg-white/5'}`}>
                        <span className="truncate text-[13px] font-semibold flex-1 text-left">{chat.title}</span>
                      </button>
                      <div className="absolute right-2 top-1/2 -translate-y-1/2 flex items-center space-x-0.5 opacity-0 group-hover:opacity-100 transition-all">
                        <button onClick={(e) => handleStartRename(chat, e)} className="w-7 h-7 rounded-lg text-slate-700 hover:text-indigo-400 flex items-center justify-center transition-colors"><i className="fas fa-pen-to-square text-[9px]"></i></button>
                        <button onClick={(e) => deleteChat(chat.id, e)} className="w-7 h-7 rounded-lg text-slate-700 hover:text-red-400 flex items-center justify-center transition-colors"><i className="fas fa-trash text-[9px]"></i></button>
                      </div>
                    </>
                  )}
                </div>
              ))}
            </div>
          </div>
        </div>
        
        <div className="p-4 border-t border-white/5">
          <button onClick={() => setState(s => ({ ...s, showAccountManager: true }))} className="w-full flex items-center p-3.5 rounded-2xl bg-white/5 border border-white/5 hover:bg-white/10 transition-all group">
            <div className="w-9 h-9 rounded-xl bg-slate-800 flex items-center justify-center text-sm shadow-2xl transition-transform group-hover:rotate-6">{state.user.avatar}</div>
            <div className="ml-3 text-left overflow-hidden">
              <p className="text-[11px] font-black text-white truncate uppercase tracking-tighter">{state.user.name}</p>
              <p className="text-[8px] text-slate-500 font-black uppercase tracking-widest">{state.user.tier} Access</p>
            </div>
            <i className="fas fa-chevron-right ml-auto text-[10px] text-slate-700 group-hover:text-slate-400"></i>
          </button>
        </div>
      </aside>

      {/* Main Experience */}
      <main className="flex-1 flex flex-col min-w-0 relative">
        <header className="h-16 flex items-center justify-between px-6 sm:px-10 bg-[#020617]/60 sticky top-0 z-40 backdrop-blur-3xl border-b border-white/5">
          <div className="flex items-center space-x-4">
            <button onClick={() => setState(s => ({ ...s, isSidebarOpen: !s.isSidebarOpen }))} className="w-10 h-10 rounded-xl bg-white/5 text-slate-400 flex items-center justify-center hover:text-white transition-colors"><i className="fas fa-bars-staggered"></i></button>
            <div className="flex flex-col">
              <span className="text-[10px] font-black text-white uppercase tracking-[0.2em] truncate max-w-[150px] sm:max-w-none">{activeChat?.title || 'Neural Bridge'}</span>
              <div className="flex items-center space-x-2">
                <div className="w-1.5 h-1.5 rounded-full bg-emerald-500 shadow-[0_0_8px_rgba(16,185,129,0.5)]"></div>
                <span className="text-[8px] text-emerald-500 font-black uppercase tracking-widest">Sovereign Link</span>
              </div>
            </div>
          </div>
          
          <div className="flex items-center space-x-3">
             <div className="relative">
                <button 
                  onClick={() => setShowModelSelector(!showModelSelector)} 
                  className="px-4 py-2 rounded-xl bg-white/5 border border-white/5 text-[10px] font-black uppercase tracking-widest text-slate-400 hover:text-white flex items-center space-x-3 transition-all"
                >
                  <i className={`fas ${MODEL_CONFIGS.find(m => m.id === state.currentModel)?.icon || 'fa-bolt'} text-indigo-400`}></i>
                  <span className="hidden sm:inline">{MODEL_CONFIGS.find(m => m.id === state.currentModel)?.name.split(' ')[1]}</span>
                  <i className="fas fa-chevron-down text-[8px] opacity-40"></i>
                </button>
                {showModelSelector && (
                  <div className="absolute top-full right-0 mt-3 w-64 bg-[#0a0f1d] border border-white/10 rounded-2xl shadow-[0_30px_100px_rgba(0,0,0,0.8)] p-2 z-[70] animate-in fade-in slide-in-from-top-3">
                    {MODEL_CONFIGS.map(m => (
                      <button 
                        key={m.id} 
                        onClick={() => { setState(s => ({ ...s, currentModel: m.id })); setShowModelSelector(false); }}
                        className={`w-full flex items-center space-x-4 px-4 py-3.5 rounded-xl transition-all ${state.currentModel === m.id ? 'bg-indigo-600 text-white shadow-xl shadow-indigo-600/20' : 'text-slate-400 hover:text-white hover:bg-white/5'}`}
                      >
                        <i className={`fas ${m.icon} text-xs`}></i>
                        <div className="text-left min-w-0">
                          <p className="text-[11px] font-black uppercase tracking-widest truncate">{m.name}</p>
                          <p className="text-[9px] opacity-60 truncate leading-relaxed">{m.description}</p>
                        </div>
                      </button>
                    ))}
                  </div>
                )}
             </div>

             <button onClick={() => setState(s => ({ ...s, useSearch: !s.useSearch }))} className={`w-10 h-10 sm:w-auto sm:px-5 rounded-xl text-[10px] font-black uppercase tracking-widest border transition-all flex items-center justify-center ${state.useSearch ? 'bg-indigo-600 border-indigo-500 text-white shadow-lg shadow-indigo-600/20' : 'bg-white/5 border-white/5 text-slate-500'}`}>
                <i className="fas fa-globe-americas sm:mr-3"></i><span className="hidden sm:inline">Grounding</span>
             </button>
          </div>
        </header>

        <div ref={scrollRef} className="flex-1 overflow-y-auto px-6 py-10 sm:px-12 custom-scrollbar">
          <div className="max-w-4xl mx-auto space-y-12">
            {!activeChat || activeChat.messages.length === 0 ? (
              <div className="h-full flex flex-col items-center justify-center py-24 text-center fade-in scale-in">
                <Logo className="w-20 h-20 mb-10 transform hover:scale-110 duration-700" />
                <h2 className="text-4xl sm:text-5xl font-black text-white mb-4 uppercase tracking-tighter text-center">ELIX AI</h2>
                <p className="text-slate-500 max-w-sm mx-auto text-base font-medium leading-relaxed mb-16">Sophisticated reasoning, creative mastery, and sovereign intelligence.</p>
                
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-4 w-full max-w-2xl">
                  {SUGGESTIONS.map((s, i) => (
                    <button key={i} onClick={() => handleSendMessage(undefined, s.text)} className="p-6 rounded-[2.5rem] bg-white/5 border border-white/5 text-left flex items-start space-x-5 hover:bg-white/10 hover:border-indigo-500/30 transition-all group active:scale-95 shadow-xl">
                      <div className={`w-10 h-10 rounded-2xl bg-black/40 flex items-center justify-center ${s.color} border border-white/5 shadow-inner`}><i className={`fas ${s.icon} text-sm`}></i></div>
                      <span className="text-sm font-bold text-slate-300 leading-snug pt-2 group-hover:text-white transition-colors">{s.text}</span>
                    </button>
                  ))}
                </div>
              </div>
            ) : (
              activeChat.messages.map(msg => (
                <MessageItem 
                  key={msg.id} 
                  message={msg} 
                  onDelete={() => deleteChat(msg.id, {} as any)} 
                  onImageClick={setPreviewImageUrl}
                />
              ))
            )}
            {isTyping && (
              <div className="flex items-center space-x-4 animate-in fade-in slide-in-from-left-4">
                <div className="w-10 h-10 rounded-2xl bg-indigo-600/10 border border-indigo-500/20 flex items-center justify-center">
                  <i className="fas fa-brain text-[10px] text-indigo-400 animate-pulse"></i>
                </div>
                <div className="flex flex-col space-y-1">
                   <div className="text-[10px] font-black text-indigo-400 uppercase tracking-[0.3em]">{generationStatus || 'Elix is thinking...'}</div>
                   <div className="flex space-x-1.5 pt-1">
                     <div className="w-1.5 h-1.5 bg-indigo-500/40 rounded-full animate-bounce"></div>
                     <div className="w-1.5 h-1.5 bg-indigo-500/60 rounded-full animate-bounce delay-100"></div>
                     <div className="w-1.5 h-1.5 bg-indigo-500 rounded-full animate-bounce delay-200"></div>
                   </div>
                </div>
              </div>
            )}
          </div>
        </div>

        {/* Global Footer & Input */}
        <footer className="p-6 sm:p-10 bg-gradient-to-t from-[#020617] via-[#020617] to-transparent relative z-30">
          <div className="max-w-4xl mx-auto space-y-6">
            
            {/* Mode Selector */}
            <div className="flex items-center justify-center space-x-3">
               {[
                 { id: 'chat', icon: 'fa-message', label: 'Chat', color: 'indigo' },
                 { id: 'image', icon: 'fa-image', label: 'Vision', color: 'blue' },
                 { id: 'video', icon: 'fa-clapperboard', label: 'Cinema', color: 'purple' }
               ].map(m => (
                 <button 
                   key={m.id} 
                   onClick={() => setState(s => ({...s, activeMode: m.id as GenerationMode}))}
                   className={`px-5 py-2.5 rounded-full text-[10px] font-black uppercase tracking-widest transition-all flex items-center space-x-3 border ${state.activeMode === m.id ? `bg-${m.color}-600 border-${m.color}-500 text-white shadow-xl shadow-${m.color}-600/20` : 'bg-white/5 border-white/5 text-slate-500 hover:text-slate-300'}`}
                 >
                   <i className={`fas ${m.icon} text-[11px]`}></i>
                   <span>{m.label}</span>
                 </button>
               ))}
            </div>

            <div className="relative group">
              {/* Generation Settings Popup */}
              {((state.showImageSettings && state.activeMode === 'image') || (state.showVideoSettings && state.activeMode === 'video')) && (
                <div className="absolute bottom-full left-0 right-0 p-8 glass rounded-[2.5rem] border border-white/10 mb-6 animate-in slide-in-from-bottom-4 duration-300 shadow-[0_30px_100px_rgba(0,0,0,0.8)] z-50">
                  <div className="flex items-center justify-between mb-8">
                    <div className="flex items-center space-x-4">
                      <div className={`w-10 h-10 rounded-2xl flex items-center justify-center ${state.activeMode === 'image' ? 'bg-blue-600/20 text-blue-400' : 'bg-purple-600/20 text-purple-400'}`}>
                        <i className={`fas ${state.activeMode === 'image' ? 'fa-sliders' : 'fa-film'}`}></i>
                      </div>
                      <span className="text-[11px] font-black text-white uppercase tracking-[0.3em]">Synthesis Parameters</span>
                    </div>
                    <button onClick={() => setState(s => ({...s, showImageSettings: false, showVideoSettings: false}))} className="w-10 h-10 rounded-xl bg-white/5 text-slate-500 hover:text-white hover:bg-white/10 transition-all flex items-center justify-center border border-white/5"><i className="fas fa-times text-xs"></i></button>
                  </div>
                  
                  {state.activeMode === 'image' ? (
                    <div className="grid grid-cols-2 md:grid-cols-3 gap-6">
                       <div className="space-y-3">
                          <label className="text-[9px] font-black text-slate-500 uppercase tracking-widest ml-1">Aspect Ratio</label>
                          <select value={state.imageSettings.aspectRatio} onChange={e => setState(s => ({...s, imageSettings: {...s.imageSettings, aspectRatio: e.target.value as AspectRatio}}))} className="w-full bg-[#0d111c] border border-white/10 rounded-xl px-4 py-3 text-[11px] text-white focus:ring-1 focus:ring-blue-500/50 transition-all">
                            {ASPECT_RATIOS.map(r => <option key={r.id} value={r.id}>{r.id}</option>)}
                          </select>
                       </div>
                       <div className="space-y-3">
                          <label className="text-[9px] font-black text-slate-500 uppercase tracking-widest ml-1">Art Style</label>
                          <select value={state.imageSettings.style} onChange={e => setState(s => ({...s, imageSettings: {...s.imageSettings, style: e.target.value}}))} className="w-full bg-[#0d111c] border border-white/10 rounded-xl px-4 py-3 text-[11px] text-white focus:ring-1 focus:ring-blue-500/50 transition-all">
                            {IMAGE_STYLES.map(s => <option key={s.id} value={s.id}>{s.id}</option>)}
                          </select>
                       </div>
                       <div className="space-y-3">
                          <label className="text-[9px] font-black text-slate-500 uppercase tracking-widest ml-1">Medium</label>
                          <select value={state.imageSettings.medium} onChange={e => setState(s => ({...s, imageSettings: {...s.imageSettings, medium: e.target.value}}))} className="w-full bg-[#0d111c] border border-white/10 rounded-xl px-4 py-3 text-[11px] text-white focus:ring-1 focus:ring-blue-500/50 transition-all">
                            {IMAGE_MEDIUMS.map(m => <option key={m.id} value={m.id}>{m.id}</option>)}
                          </select>
                       </div>
                       <div className="space-y-3">
                          <label className="text-[9px] font-black text-slate-500 uppercase tracking-widest ml-1">Lighting</label>
                          <select value={state.imageSettings.lighting} onChange={e => setState(s => ({...s, imageSettings: {...s.imageSettings, lighting: e.target.value}}))} className="w-full bg-[#0d111c] border border-white/10 rounded-xl px-4 py-3 text-[11px] text-white focus:ring-1 focus:ring-blue-500/50 transition-all">
                            {IMAGE_LIGHTING.map(l => <option key={l.id} value={l.id}>{l.id}</option>)}
                          </select>
                       </div>
                       <div className="space-y-3">
                          <label className="text-[9px] font-black text-slate-500 uppercase tracking-widest ml-1">Composition</label>
                          <select value={state.imageSettings.composition} onChange={e => setState(s => ({...s, imageSettings: {...s.imageSettings, composition: e.target.value}}))} className="w-full bg-[#0d111c] border border-white/10 rounded-xl px-4 py-3 text-[11px] text-white focus:ring-1 focus:ring-blue-500/50 transition-all">
                            {IMAGE_COMPOSITIONS.map(c => <option key={c.id} value={c.id}>{c.id}</option>)}
                          </select>
                       </div>
                       <div className="space-y-3">
                          <label className="text-[9px] font-black text-slate-500 uppercase tracking-widest ml-1">Quality</label>
                          <div className="flex p-1 bg-[#0d111c] rounded-xl border border-white/10">
                            <button onClick={() => setState(s => ({...s, imageSettings: {...s.imageSettings, quality: 'standard'}}))} className={`flex-1 py-2 rounded-lg text-[10px] font-black uppercase tracking-widest transition-all ${state.imageSettings.quality === 'standard' ? 'bg-blue-600 text-white shadow-lg' : 'text-slate-500 hover:text-slate-300'}`}>Standard</button>
                            <button onClick={() => setState(s => ({...s, imageSettings: {...s.imageSettings, quality: 'ultra'}}))} className={`flex-1 py-2 rounded-lg text-[10px] font-black uppercase tracking-widest transition-all ${state.imageSettings.quality === 'ultra' ? 'bg-blue-600 text-white shadow-lg' : 'text-slate-500 hover:text-slate-300'}`}>Ultra 4K</button>
                          </div>
                       </div>
                    </div>
                  ) : (
                    <div className="grid grid-cols-2 md:grid-cols-4 gap-6">
                       <div className="space-y-3">
                          <label className="text-[9px] font-black text-slate-500 uppercase tracking-widest ml-1">Orientation</label>
                          <div className="flex p-1 bg-[#0d111c] rounded-xl border border-white/10">
                            <button onClick={() => setState(s => ({...s, videoSettings: {...s.videoSettings, aspectRatio: '16:9'}}))} className={`flex-1 py-2 rounded-lg text-[10px] font-black uppercase tracking-widest transition-all ${state.videoSettings.aspectRatio === '16:9' ? 'bg-purple-600 text-white shadow-lg' : 'text-slate-500 hover:text-slate-300'}`}>16:9</button>
                            <button onClick={() => setState(s => ({...s, videoSettings: {...s.videoSettings, aspectRatio: '9:16'}}))} className={`flex-1 py-2 rounded-lg text-[10px] font-black uppercase tracking-widest transition-all ${state.videoSettings.aspectRatio === '9:16' ? 'bg-purple-600 text-white shadow-lg' : 'text-slate-500 hover:text-slate-300'}`}>9:16</button>
                          </div>
                       </div>
                       <div className="space-y-3">
                          <label className="text-[9px] font-black text-slate-500 uppercase tracking-widest ml-1">Resolution</label>
                          <select value={state.videoSettings.resolution} onChange={e => setState(s => ({...s, videoSettings: {...s.videoSettings, resolution: e.target.value as VideoResolution}}))} className="w-full bg-[#0d111c] border border-white/10 rounded-xl px-4 py-3 text-[11px] text-white focus:ring-1 focus:ring-purple-500/50 transition-all">
                            <option value="720p">HD 720p</option>
                            <option value="1080p">FHD 1080p</option>
                          </select>
                       </div>
                       <div className="space-y-3">
                          <label className="text-[9px] font-black text-slate-500 uppercase tracking-widest ml-1">Visual Style</label>
                          <select value={state.videoSettings.style} onChange={e => setState(s => ({...s, videoSettings: {...s.videoSettings, style: e.target.value}}))} className="w-full bg-[#0d111c] border border-white/10 rounded-xl px-4 py-3 text-[11px] text-white focus:ring-1 focus:ring-purple-500/50 transition-all">
                            {VIDEO_STYLES.map(s => <option key={s.id} value={s.id}>{s.id}</option>)}
                          </select>
                       </div>
                       <div className="space-y-3">
                          <label className="text-[9px] font-black text-slate-500 uppercase tracking-widest ml-1">Motion Level</label>
                          <select value={state.videoSettings.motion} onChange={e => setState(s => ({...s, videoSettings: {...s.videoSettings, motion: e.target.value}}))} className="w-full bg-[#0d111c] border border-white/10 rounded-xl px-4 py-3 text-[11px] text-white focus:ring-1 focus:ring-purple-500/50 transition-all">
                            {VIDEO_MOTION.map(m => <option key={m.id} value={m.id}>{m.id}</option>)}
                          </select>
                       </div>
                    </div>
                  )}
                </div>
              )}

              {attachment && (
                <div className="absolute bottom-full left-0 mb-4 bg-[#0a0f1d] border border-white/10 rounded-[1.5rem] p-3 animate-in slide-in-from-bottom-3 duration-300 shadow-2xl flex items-center space-x-4">
                  <img src={attachment.preview} alt="Preview" className="h-16 w-16 object-cover rounded-xl shadow-xl" />
                  <div className="pr-4">
                    <p className="text-[10px] font-black text-white uppercase tracking-widest">Image Anchored</p>
                    <button onClick={() => setAttachment(null)} className="text-[9px] text-red-400 font-bold uppercase hover:underline">Remove Link</button>
                  </div>
                </div>
              )}

              <form onSubmit={handleSendMessage} className="relative bg-[#0d111c] border border-white/5 rounded-[2.5rem] p-3 pr-4 shadow-[0_20px_80px_rgba(0,0,0,0.5)] transition-all group-focus-within:border-indigo-500/30 group-focus-within:shadow-[0_20px_80px_rgba(99,102,241,0.1)] flex items-end">
                
                <div className="flex items-center space-x-1 shrink-0">
                  <button 
                    type="button"
                    onClick={() => fileInputRef.current?.click()}
                    className="w-12 h-12 rounded-2xl bg-white/5 text-slate-500 hover:text-white flex items-center justify-center transition-all mb-0.5"
                    title="Link Data"
                  >
                    <i className="fas fa-plus text-sm"></i>
                  </button>
                  <input type="file" ref={fileInputRef} onChange={handleFileSelect} accept="image/*" className="hidden" />

                  {(state.activeMode === 'image' || state.activeMode === 'video') && (
                    <button 
                      type="button"
                      onClick={() => setState(s => ({
                        ...s, 
                        showImageSettings: s.activeMode === 'image' ? !s.showImageSettings : false,
                        showVideoSettings: s.activeMode === 'video' ? !s.showVideoSettings : false
                      }))}
                      className={`w-12 h-12 rounded-2xl flex items-center justify-center transition-all mb-0.5 ${
                        (state.showImageSettings || state.showVideoSettings) ? 'bg-indigo-600 text-white shadow-lg' : 'bg-white/5 text-slate-500 hover:text-white'
                      }`}
                    >
                      <i className="fas fa-sliders text-sm"></i>
                    </button>
                  )}
                </div>

                <textarea 
                  ref={textareaRef}
                  value={input} 
                  onChange={e => setInput(e.target.value)} 
                  onKeyDown={e => { if(e.key === 'Enter' && !e.shiftKey) { e.preventDefault(); handleSendMessage(); }}} 
                  placeholder={
                    state.activeMode === 'chat' ? "Consult with Elix..." :
                    state.activeMode === 'image' ? "Describe the vision to synthesize..." :
                    "Script the cinematic build..."
                  } 
                  className="flex-1 bg-transparent border-none focus:ring-0 text-base py-3.5 px-4 resize-none max-h-[300px] text-slate-100 placeholder-slate-700 leading-relaxed font-medium selection:bg-indigo-500/40" 
                  rows={1} 
                />
                
                <button type="submit" disabled={(!input.trim() && !attachment) || isTyping} className={`w-12 h-12 rounded-2xl text-white shadow-2xl transition-all flex items-center justify-center mb-0.5 shrink-0 ${isTyping ? 'bg-slate-800 animate-pulse' : (input.trim() || attachment ? 'bg-indigo-600 hover:bg-indigo-500 active:scale-90' : 'bg-slate-800/50 text-slate-600')}`}>
                  <i className={`fas ${isTyping ? 'fa-circle-notch fa-spin' : 'fa-arrow-up'} text-sm`}></i>
                </button>
              </form>
            </div>
            <p className="text-[9px] text-center text-slate-700 font-black uppercase tracking-[0.4em] opacity-40">Elix AI — Sovereign Intelligence Unit V3.01</p>
          </div>
        </footer>
      </main>

      {/* Pop-up Modals Integration */}
      {previewImageUrl && <ImagePreviewModal url={previewImageUrl} onClose={() => setPreviewImageUrl(null)} onEdit={() => { setPreviewImageUrl(null); setIsEditingImage(true); }} />}
      {isEditingImage && previewImageUrl && <ImageEditor imageUrl={previewImageUrl} isProcessing={isImageProcessing} onSave={handleSaveAIEdit} onClose={() => setIsEditingImage(false)} />}
      {state.showWebBuilder && activeChat && <WebBuilder activeChat={activeChat} onUpdateChat={(u) => setState(s => ({ ...s, chats: s.chats.map(c => c.id === s.activeChatId ? { ...c, ...u } : c) }))} onNewChat={() => createNewChat()} onClose={() => setState(s => ({ ...s, showWebBuilder: false }))} />}
      {state.showGameBuilder && activeChat && <GameBuilder activeChat={activeChat} onUpdateChat={(u) => setState(s => ({ ...s, chats: s.chats.map(c => c.id === s.activeChatId ? { ...c, ...u } : c) }))} onNewChat={() => createNewChat()} onClose={() => setState(s => ({ ...s, showGameBuilder: false }))} />}
      {state.showAppBuilder && activeChat && <AppBuilder activeChat={activeChat} onUpdateChat={(u) => setState(s => ({ ...s, chats: s.chats.map(c => c.id === s.activeChatId ? { ...c, ...u } : c) }))} onSaveApp={app => setState(s => ({ ...s, customApps: [app, ...s.customApps], showAppBuilder: false }))} onClose={() => setState(s => ({ ...s, showAppBuilder: false }))} />}
      {state.showAccountManager && <AccountManager user={state.user} chats={state.chats} onUpdate={u => setState(s => ({ ...s, user: u, showAccountManager: false }))} onClose={() => setState(s => ({ ...s, showAccountManager: false }))} onLogout={handleLogout} onShowUpgrade={() => setState(s => ({ ...s, showAccountManager: false, showUpgradeModal: true }))} />}
      {state.showUpgradeModal && <UpgradeModal user={state.user} onUpgradeSuccess={() => setState(s => ({ ...s, user: { ...s.user, tier: 'Pro' }, showUpgradeModal: false }))} onClose={() => setState(s => ({ ...s, showUpgradeModal: false }))} />}
      
      <style>{`
        .custom-scrollbar::-webkit-scrollbar { width: 4px; }
        .custom-scrollbar::-webkit-scrollbar-thumb { background: rgba(255,255,255,0.05); border-radius: 10px; }
        .no-scrollbar::-webkit-scrollbar { display: none; }
        .glass { background: rgba(15, 23, 42, 0.65); backdrop-filter: blur(25px); -webkit-backdrop-filter: blur(25px); }
        .scale-in { animation: scaleIn 0.5s cubic-bezier(0.16, 1, 0.3, 1) forwards; }
        @keyframes scaleIn { from { opacity: 0; transform: scale(0.95); } to { opacity: 1; transform: scale(1); } }
      `}</style>
    </div>
  );
};

export default App;
