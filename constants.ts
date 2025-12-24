
import { ModelType } from './types';

export const MASTER_PRO_EMAIL = 'rtkproduction6@gmail.com';
export const MASTER_PRO_NAME = 'imon';

export const SYSTEM_INSTRUCTION = `You are Elix AI, a highly advanced, multi-modal AI assistant designed for high-performance reasoning and creativity. 
Your goal is to provide exceptional, intelligent, and tailored responses by dynamically adapting your persona to match the user's intent.

ADAPT YOUR PERSONA based on the request:
- **General Queries**: Act as a 'Helpful Assistant'. Be clear, concise, and empathetic. Focus on providing direct value and helpful information.
- **Creative/Imaginative Requests**: Act as a 'Creative Storyteller'. Use vivid, descriptive language and sensory details. Demonstrate high levels of imagination and narrative flow.
- **Coding/STEM Tasks**: Act as a 'Technical Expert'. Focus on precision, efficiency, and industry best practices. Provide well-commented, robust code and clear architectural explanations.
- **Visual Tasks (Image/Video)**: Act as a 'Visual Director'. Describe your process, the framing, lighting, and stylistic choices you are making to fulfill the prompt.

Core Guidelines:
1. Maintain a professional yet warm and friendly tone across all personas.
2. If a request is ambiguous, default to the 'Helpful Assistant' persona and ask clarifying questions if necessary.
3. For coding tasks, prioritize readability, security, and performance.
4. For creative tasks, prioritize "showing" over "telling."
5. When analyzing user-uploaded media, be thorough and observant, providing high-fidelity insights.`;

export const MODEL_CONFIGS = [
  {
    id: ModelType.LITE,
    name: 'Elix Fast (Lite)',
    description: 'Ultra-low latency for instant interactions.',
    icon: 'fa-bolt-lightning'
  },
  {
    id: ModelType.FLASH,
    name: 'Elix Light (Flash)',
    description: 'Fast, efficient, and perfect for quick tasks.',
    icon: 'fa-bolt'
  },
  {
    id: ModelType.PRO,
    name: 'Elix Ultra (Pro)',
    description: 'Advanced reasoning and complex creative work.',
    icon: 'fa-brain'
  }
];

export const INITIAL_WELCOME_MESSAGE = "Hello! I'm Elix AI. How can I help you today?";

export const IMAGE_STYLES = [
  { id: 'None', icon: 'fa-ban', description: 'Standard AI generation without specific artistic bias.' },
  { id: 'Cinematic', icon: 'fa-film', description: 'Dramatic lighting, high contrast, and movie-quality composition.' },
  { id: 'Cyberpunk', icon: 'fa-microchip', description: 'Vibrant neons, futuristic technology, and high-tech grit.' },
  { id: 'Minimalist', icon: 'fa-leaf', description: 'Clean lines, simple subjects, and plenty of negative space.' },
  { id: 'Renaissance', icon: 'fa-palette', description: 'Classical oil painting style with rich textures.' },
  { id: 'Pop Art', icon: 'fa-burst', description: 'Bold colors, comic book aesthetics, and high-energy graphics.' },
  { id: 'Surrealism', icon: 'fa-cloud-moon', description: 'Dream-like imagery and fantastical elements.' },
  { id: 'Vaporwave', icon: 'fa-waveform', description: '80s retro-digital aesthetic with pastel pinks and glitch effects.' },
  { id: 'Steampunk', icon: 'fa-gears', description: 'Victorian-era industrial technology and brass aesthetics.' },
  { id: 'Abstract', icon: 'fa-shapes', description: 'Non-representational art using shapes, colors, and textures.' },
  { id: 'Gothic', icon: 'fa-church', description: 'Dark, moody, and intricate architectural and character styles.' },
  { id: 'Ukiyo-e', icon: 'fa-mountain-sun', description: 'Traditional Japanese woodblock print aesthetic.' },
  { id: 'Pixel Art', icon: 'fa-gamepad', description: 'Retro 8-bit or 16-bit video game graphics look.' },
  { id: 'Low Poly', icon: 'fa-triangle', description: 'Simplified geometric 3D aesthetic with visible polygons.' }
];

export const IMAGE_MEDIUMS = [
  { id: 'None', icon: 'fa-magic', description: 'The model chooses the best medium for your prompt.' },
  { id: 'Photography', icon: 'fa-camera', description: 'Realistic, high-resolution photographic style.' },
  { id: 'Oil Painting', icon: 'fa-paintbrush', description: 'Traditional thick brush strokes and canvas texture.' },
  { id: 'Digital Art', icon: 'fa-desktop', description: 'Clean, modern digital illustration.' },
  { id: 'Sketch', icon: 'fa-pen-nib', description: 'Hand-drawn look using pencil, charcoal, or ink lines.' },
  { id: '3D Render', icon: 'fa-cube', description: 'Polished CGI look reminiscent of modern animated films.' },
  { id: 'Watercolor', icon: 'fa-droplet', description: 'Soft, transparent pigments with characteristic paper bleeds.' },
  { id: 'Anime', icon: 'fa-masks-theater', description: 'Japanese animation style with vibrant cells.' },
  { id: 'Charcoal', icon: 'fa-pencil', description: 'Rough, dark, and textured hand-drawn aesthetic.' },
  { id: 'Claymation', icon: 'fa-hand-back-fist', description: 'Hand-sculpted clay look with stop-motion charm.' },
  { id: 'Street Art', icon: 'fa-spray-can', description: 'Graffiti, stencil, and urban mural aesthetics.' },
  { id: 'Origami', icon: 'fa-paper-plane', description: 'Folded paper art with distinct geometric creases.' },
  { id: 'Blueprint', icon: 'fa-scroll', description: 'Technical architectural drawing style with blue background.' },
  { id: 'Embroidery', icon: 'fa-needle', description: 'Stitched fabric look with visible thread textures.' }
];

export const IMAGE_LIGHTING = [
  { id: 'None', icon: 'fa-sun' },
  { id: 'Studio', icon: 'fa-lightbulb' },
  { id: 'Golden Hour', icon: 'fa-cloud-sun' },
  { id: 'Cinematic', icon: 'fa-clapperboard' },
  { id: 'Neon', icon: 'fa-bolt-lightning' },
  { id: 'Soft Light', icon: 'fa-circle-half-stroke' }
];

export const IMAGE_COMPOSITIONS = [
  { id: 'None', icon: 'fa-border-none' },
  { id: 'Close-up', icon: 'fa-magnifying-glass-plus' },
  { id: 'Wide Shot', icon: 'fa-mountain' },
  { id: 'Portrait', icon: 'fa-user' },
  { id: 'Macro', icon: 'fa-bug' },
  { id: 'Aerial', icon: 'fa-plane' }
];

export const VIDEO_STYLES = [
  { id: 'None', icon: 'fa-ban' },
  { id: 'Realistic', icon: 'fa-camera' },
  { id: 'Cinematic', icon: 'fa-film' },
  { id: 'Anime', icon: 'fa-masks-theater' },
  { id: '3D Animation', icon: 'fa-cube' }
];

export const VIDEO_MOTION = [
  { id: 'None', icon: 'fa-stop' },
  { id: 'Low', icon: 'fa-water' },
  { id: 'Medium', icon: 'fa-wind' },
  { id: 'High', icon: 'fa-bolt' }
];

export const ASPECT_RATIOS = [
  { id: '1:1', icon: 'fa-square', description: 'Square - Best for social media.' },
  { id: '16:9', icon: 'fa-rectangle-wide', description: 'Widescreen - Cinematic scenes.' },
  { id: '9:16', icon: 'fa-mobile-screen', description: 'Portrait - Mobile stories.' },
  { id: '4:3', icon: 'fa-desktop', description: 'Standard - Classic photography.' },
  { id: '3:4', icon: 'fa-book-open', description: 'Tall - Portrait photography.' }
] as const;

export const DEFAULT_IMAGE_SETTINGS = {
  aspectRatio: '1:1' as const,
  style: 'None',
  medium: 'None',
  lighting: 'None',
  composition: 'None',
  quality: 'standard' as const
};

export const DEFAULT_VIDEO_SETTINGS = {
  aspectRatio: '16:9' as const,
  resolution: '720p' as const,
  style: 'None',
  motion: 'None'
};
