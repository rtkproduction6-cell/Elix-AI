
export enum Role {
  USER = 'user',
  ASSISTANT = 'assistant',
  SYSTEM = 'system'
}

export enum ModelType {
  LITE = 'gemini-flash-lite-latest',
  FLASH = 'gemini-3-flash-preview',
  PRO = 'gemini-3-pro-preview',
  IMAGE_FLASH = 'gemini-2.5-flash-image',
  IMAGE_PRO = 'gemini-3-pro-image-preview',
  VIDEO_FAST = 'veo-3.1-fast-generate-preview',
  VIDEO_PRO = 'veo-3.1-generate-preview'
}

export type AspectRatio = "1:1" | "3:4" | "4:3" | "9:16" | "16:9";
export type ImageQuality = "standard" | "ultra";
export type VideoResolution = "720p" | "1080p";
export type GenerationMode = 'chat' | 'image' | 'video' | 'website' | 'game' | 'agent' | '3d_studio';

export interface ImageConfig {
  aspectRatio: AspectRatio;
  style: string;
  medium: string;
  lighting: string;
  composition: string;
  quality: ImageQuality;
}

export interface VideoConfig {
  aspectRatio: "16:9" | "9:16";
  resolution: VideoResolution;
  style: string;
  motion: string;
}

export interface AIAppCapabilities {
  webSearch: boolean;
  imageGeneration: boolean;
  videoGeneration: boolean;
  webArchitecture: boolean;
  gameDesign: boolean;
}

export interface AIApp {
  id: string;
  name: string;
  description: string;
  icon: string;
  systemInstruction: string;
  model: ModelType;
  color: string;
  capabilities: AIAppCapabilities;
  temperature: number;
  knowledgeBase?: string;
  updatedAt: number;
}

export interface AppVersion {
  id: string;
  config: AIApp;
  timestamp: number;
  prompt: string;
}

export interface Message {
  id: string;
  role: Role;
  content: string;
  timestamp: number;
  type: 'text' | 'image' | 'video' | 'error' | 'code';
  imageUrl?: string;
  videoUrl?: string;
  groundingSources?: Array<{ title: string; uri: string }>;
}

export interface WebVersion {
  id: string;
  code: string;
  timestamp: number;
  prompt: string;
}

export interface GameVersion {
  id: string;
  code: string;
  timestamp: number;
  prompt: string;
}

export interface Game3DVersion {
  id: string;
  code: string;
  timestamp: number;
  prompt: string;
}

// Added VideoVersion to store metadata for generated and edited video sequences
export interface VideoVersion {
  id: string;
  videoUrl: string;
  timestamp: number;
  prompt: string;
}

export interface UserProfile {
  name: string;
  avatar: string;
  email: string;
  tier: 'Free' | 'Pro' | 'Enterprise';
  joinedDate: number;
  provider?: 'google' | 'email';
  isGoogleLinked?: boolean;
  dailyImageCount?: number;
  lastImageGenerationDate?: number;
}

export interface Chat {
  id: string;
  title: string;
  messages: Message[];
  updatedAt: number;
  model: ModelType;
  appId?: string;
  webVersions?: WebVersion[];
  gameVersions?: GameVersion[];
  appVersions?: AppVersion[];
  game3DVersions?: Game3DVersion[];
  // Added videoVersions to support historical video builds within a chat session
  videoVersions?: VideoVersion[];
}

export interface AppState {
  chats: Chat[];
  activeChatId: string | null;
  isSidebarOpen: boolean;
  isLoading: boolean;
  currentModel: ModelType;
  useSearch: boolean;
  activeMode: GenerationMode;
  imageSettings: ImageConfig;
  videoSettings: VideoConfig;
  showImageSettings: boolean;
  showVideoSettings: boolean;
  customApps: AIApp[];
  showAppBuilder: boolean;
  showWebBuilder: boolean;
  showGameBuilder: boolean;
  showAccountManager: boolean;
  messageScale: number;
  user: UserProfile;
  isLoggedIn: boolean;
}
