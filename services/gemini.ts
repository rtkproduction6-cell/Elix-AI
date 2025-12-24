
import { GoogleGenAI, GenerateContentResponse, Type, Modality } from "@google/genai";
import { ModelType, Message, Role, ImageConfig, VideoConfig, AIApp } from "../types";
import { SYSTEM_INSTRUCTION } from "../constants";

const getAIClient = () => {
  return new GoogleGenAI({ apiKey: process.env.API_KEY });
};

const WEB_SYSTEM_INSTRUCTION = `You are the Elix Web Architect, a world-class senior full-stack developer. 
Your task is to generate complete, single-file, highly complex, and beautiful websites using HTML5, Tailwind CSS, and vanilla JavaScript.
Guidelines:
1. Always include the Tailwind CSS CDN: <script src="https://cdn.tailwindcss.com"></script>
2. Use Google Fonts and FontAwesome for professional aesthetics.
3. Ensure responsiveness and high accessibility.
4. If asked to edit, return the ENTIRE updated HTML code.
5. Do not explain the code unless asked, focus on the output.
6. Create interactive elements (modals, sliders, mobile menus) using Vanilla JS.
7. Use high-quality placeholders or descriptive text.
8. Output ONLY the raw HTML code block.`;

const GAME_SYSTEM_INSTRUCTION = `You are the Elix Game Architect, a world-class game designer and developer specialized in Phaser 3 and HTML5 Canvas.
Your task is to generate complete, playable, single-file browser games with high polish.

Guidelines:
1. Use HTML5 Canvas, Vanilla JavaScript, or Phaser 3 (CDN: https://cdn.jsdelivr.net/npm/phaser@3.60.0/dist/phaser.min.js).
2. For Side-Scrollers/Platformers: 
   - MUST use Phaser 3 with Arcade Physics.
   - Implement smooth camera follow (this.cameras.main.startFollow(player)).
   - Add gravity, jumping mechanics, and platform collisions.
   - Use procedural generation or tilemaps for levels.
   - Implement parallax scrolling backgrounds if possible.
3. Include all assets as base64 or high-quality placeholder URLs (use colored rectangles for prototyping if needed, but style them well).
4. Games must be self-contained in one HTML file.
5. Implement sound effects (using Web Audio API synthesized sounds) and background music.
6. Ensure mobile-friendly touch controls (virtual joystick/buttons) and desktop keyboard controls (Arrows/WASD/Space).
7. Include a "Start Game" and "Game Over" screen within the canvas.
8. Output ONLY the raw HTML code block. No explanations.`;

const THREE_D_SYSTEM_INSTRUCTION = `You are the Elix 3D Architect, a world-class graphics engineer specialized in Three.js and WebGL.
Your goal is to generate single-file, high-performance, and visually stunning 3D experiences using Three.js.

Guidelines:
1. Use the Three.js CDN: https://cdnjs.cloudflare.com/ajax/libs/three.js/r128/three.min.js
2. Include a full Three.js setup: Scene, Camera, Renderer, and an Animation Loop (requestAnimationFrame).
3. Use Tailwind CSS for UI overlays: <script src="https://cdn.tailwindcss.com"></script>
4. Focus on professional lighting (AmbientLight, DirectionalLight), materials (MeshStandardMaterial), and smooth interactive components.
5. Ensure the experience is responsive to window resizing.
6. EXPORT SUPPORT: Add a window message listener for 'EXPORT_SCENE'. When received, if GLTFExporter is present, it should parse the current scene and return the data. 
7. If asked to edit, return the ENTIRE updated HTML code.
8. Output ONLY the raw HTML code block. No explanations.`;

const APP_ARCHITECT_INSTRUCTION = `You are the Elix Agent Architect. Your task is to design a high-performance AI agent configuration based on a user request.
You must return a JSON object that defines the agent's identity, logic, and capabilities.

Available Models: 'gemini-3-flash-preview', 'gemini-3-pro-preview'.
Available Emojis: Any standard emoji.
Available Colors: Any hex color code.

Constraints:
1. The 'systemInstruction' must be detailed, setting clear boundaries and specialized knowledge.
2. The 'capabilities' must be logically aligned with the agent's purpose.
3. The 'temperature' should be 0.0 to 2.0.

Return ONLY a JSON object matching this schema:
{
  "name": "string",
  "description": "string",
  "icon": "string",
  "color": "string",
  "systemInstruction": "string",
  "model": "gemini-3-flash-preview" | "gemini-3-pro-preview",
  "temperature": number,
  "capabilities": {
    "webSearch": boolean,
    "imageGeneration": boolean,
    "videoGeneration": boolean,
    "webArchitecture": boolean,
    "gameDesign": boolean
  }
}`;

export const generateAppConfig = async (
  prompt: string,
  history: Message[]
): Promise<Partial<AIApp>> => {
  const ai = getAIClient();
  const response = await ai.models.generateContent({
    model: ModelType.PRO,
    contents: [{ role: 'user', parts: [{ text: prompt }] }],
    config: {
      systemInstruction: APP_ARCHITECT_INSTRUCTION,
      responseMimeType: "application/json",
      responseSchema: {
        type: Type.OBJECT,
        properties: {
          name: { type: Type.STRING },
          description: { type: Type.STRING },
          icon: { type: Type.STRING },
          color: { type: Type.STRING },
          systemInstruction: { type: Type.STRING },
          model: { type: Type.STRING, enum: [ModelType.FLASH, ModelType.PRO] },
          temperature: { type: Type.NUMBER },
          capabilities: {
            type: Type.OBJECT,
            properties: {
              webSearch: { type: Type.BOOLEAN },
              imageGeneration: { type: Type.BOOLEAN },
              videoGeneration: { type: Type.BOOLEAN },
              webArchitecture: { type: Type.BOOLEAN },
              gameDesign: { type: Type.BOOLEAN }
            }
          }
        },
        required: ["name", "description", "icon", "color", "systemInstruction", "model", "temperature", "capabilities"]
      }
    }
  });

  try {
    return JSON.parse(response.text || "{}");
  } catch (e) {
    console.error("Failed to parse app config", e);
    throw new Error("Invalid response from Architect engine.");
  }
};

export const generateWebsiteCode = async (
  prompt: string,
  history: Message[],
  currentCode: string | null
): Promise<string> => {
  const ai = getAIClient();
  const model = ModelType.PRO;

  const textHistory = history
    .filter(msg => msg.type === 'text' && msg.content)
    .slice(-5);

  const contents: any[] = textHistory.map(msg => ({
    role: msg.role === Role.USER ? 'user' : 'model',
    parts: [{ text: msg.content }]
  }));

  let fullPrompt = prompt;
  if (currentCode) {
    fullPrompt = `Current Website Code:\n\`\`\`html\n${currentCode}\n\`\`\`\n\nUser Request: ${prompt}\n\nPlease update the code based on the request. Return only the full HTML.`;
  }

  contents.push({
    role: 'user',
    parts: [{ text: fullPrompt }]
  });

  try {
    const response = await ai.models.generateContent({
      model: model,
      contents: contents,
      config: {
        systemInstruction: WEB_SYSTEM_INSTRUCTION,
      },
    });

    const text = response.text || "";
    const codeMatch = text.match(/```html\n([\s\S]*?)```/) || text.match(/```([\s\S]*?)```/);
    return codeMatch ? codeMatch[1].trim() : text.trim();
  } catch (error: any) {
    console.error("Website Generation Error:", error);
    throw new Error(error.message || "RPC failed during website generation.");
  }
};

export const generateGameCode = async (
  prompt: string,
  history: Message[],
  currentCode: string | null
): Promise<string> => {
  const ai = getAIClient();
  const model = ModelType.PRO;

  const textHistory = history
    .filter(msg => msg.type === 'text' && msg.content)
    .slice(-5);

  const contents: any[] = textHistory.map(msg => ({
    role: msg.role === Role.USER ? 'user' : 'model',
    parts: [{ text: msg.content }]
  }));

  let fullPrompt = prompt;
  if (currentCode) {
    fullPrompt = `Current Game Code:\n\`\`\`html\n${currentCode}\n\`\`\`\n\nUser Request: ${prompt}\n\nPlease update the game based on the request. Return only the full HTML.`;
  }

  contents.push({
    role: 'user',
    parts: [{ text: fullPrompt }]
  });

  try {
    const response = await ai.models.generateContent({
      model: model,
      contents: contents,
      config: {
        systemInstruction: GAME_SYSTEM_INSTRUCTION,
      },
    });

    const text = response.text || "";
    const codeMatch = text.match(/```html\n([\s\S]*?)```/) || text.match(/```([\s\S]*?)```/);
    return codeMatch ? codeMatch[1].trim() : text.trim();
  } catch (error: any) {
    console.error("Game Generation Error:", error);
    throw new Error(error.message || "RPC failed during game generation.");
  }
};

export const generate3DGameCode = async (
  prompt: string,
  history: Message[],
  currentCode: string | null
): Promise<string> => {
  const ai = getAIClient();
  const model = ModelType.PRO;

  const textHistory = history
    .filter(msg => msg.type === 'text' && msg.content)
    .slice(-5);

  const contents: any[] = textHistory.map(msg => ({
    role: msg.role === Role.USER ? 'user' : 'model',
    parts: [{ text: msg.content }]
  }));

  let fullPrompt = prompt;
  if (currentCode) {
    fullPrompt = `Current 3D Engine Code:\n\`\`\`html\n${currentCode}\n\`\`\`\n\nUser Request: ${prompt}\n\nPlease update the 3D environment based on the request. Return only the full HTML.`;
  }

  contents.push({
    role: 'user',
    parts: [{ text: fullPrompt }]
  });

  try {
    const response = await ai.models.generateContent({
      model: model,
      contents: contents,
      config: {
        systemInstruction: THREE_D_SYSTEM_INSTRUCTION,
      },
    });

    const text = response.text || "";
    const codeMatch = text.match(/```html\n([\s\S]*?)```/) || text.match(/```([\s\S]*?)```/);
    return codeMatch ? codeMatch[1].trim() : text.trim();
  } catch (error: any) {
    console.error("3D Generation Error:", error);
    throw new Error(error.message || "RPC failed during 3D generation.");
  }
};

export const generateStreamingResponse = async (
  prompt: string,
  history: Message[],
  model: ModelType,
  useSearch: boolean,
  onChunk: (chunk: string) => void,
  customSystemInstruction?: string,
  attachment?: { data: string; mimeType: string }
) => {
  const ai = getAIClient();
  
  const contents: any[] = history.map(msg => {
    const parts: any[] = [{ text: msg.content || "" }];
    return {
      role: msg.role === Role.USER ? 'user' : 'model',
      parts
    };
  });

  const userParts: any[] = [{ text: prompt }];
  
  if (attachment) {
    userParts.push({
      inlineData: {
        data: attachment.data,
        mimeType: attachment.mimeType
      }
    });
  }

  contents.push({
    role: 'user',
    parts: userParts
  });

  try {
    const streamResponse = await ai.models.generateContentStream({
      model: model,
      contents: contents,
      config: {
        systemInstruction: customSystemInstruction || SYSTEM_INSTRUCTION,
        tools: useSearch ? [{ googleSearch: {} }] : undefined,
      },
    });

    let fullText = "";
    let groundingSources: any[] = [];

    for await (const chunk of streamResponse) {
      const c = chunk as GenerateContentResponse;
      const text = c.text || "";
      fullText += text;
      onChunk(text);
      
      if (c.candidates?.[0]?.groundingMetadata?.groundingChunks) {
        groundingSources = c.candidates[0].groundingMetadata.groundingChunks
          .filter((chunk: any) => chunk.web)
          .map((chunk: any) => ({
            title: chunk.web.title,
            uri: chunk.web.uri
          }));
      }
    }

    return { fullText, groundingSources };
  } catch (error) {
    console.error("Gemini Streaming Error:", error);
    throw error;
  }
};

export const generateImage = async (userPrompt: string, config: ImageConfig): Promise<string> => {
  const modelToUse = config.quality === 'ultra' ? ModelType.IMAGE_PRO : ModelType.IMAGE_FLASH;

  // Assemble a high-fidelity prompt from settings
  let refinedPrompt = userPrompt;
  const modifiers = [];
  if (config.style && config.style !== 'None') modifiers.push(`${config.style} style`);
  if (config.medium && config.medium !== 'None') modifiers.push(`shot on ${config.medium}`);
  if (config.composition && config.composition !== 'None') modifiers.push(`${config.composition} shot`);
  if (config.lighting && config.lighting !== 'None') modifiers.push(`with ${config.lighting} lighting`);
  
  if (modifiers.length > 0) {
    refinedPrompt = `${modifiers.join(', ')}: ${userPrompt}`;
  }

  // Enforced API key selection for Pro image generation as per rules
  if (modelToUse === ModelType.IMAGE_PRO) {
    if (!(await (window as any).aistudio.hasSelectedApiKey())) {
      await (window as any).aistudio.openSelectKey();
    }
  }

  // Create a new instance right before making the API call as per rules
  const ai = new GoogleGenAI({ apiKey: process.env.API_KEY });

  try {
    const response = await ai.models.generateContent({
      model: modelToUse,
      contents: {
        parts: [{ text: refinedPrompt }]
      },
      config: {
        imageConfig: {
          aspectRatio: config.aspectRatio,
          ...(modelToUse === ModelType.IMAGE_PRO ? { imageSize: '2K' as any } : {})
        }
      }
    });

    for (const part of response.candidates?.[0]?.content?.parts || []) {
      if (part.inlineData) {
        return `data:image/png;base64,${part.inlineData.data}`;
      }
    }
    throw new Error("No image data found in response");
  } catch (error: any) {
    console.error("Gemini Image Error:", error);
    throw error;
  }
};

export const generateVideo = async (
  userPrompt: string, 
  config: VideoConfig, 
  onStatus: (status: string) => void,
  startingImage?: { data: string, mimeType: string }
): Promise<string> => {
  // Enforced API key selection for Veo video generation as per rules
  if (!(await (window as any).aistudio.hasSelectedApiKey())) {
    await (window as any).aistudio.openSelectKey();
  }

  // Create a new instance right before making the API call as per rules
  const ai = new GoogleGenAI({ apiKey: process.env.API_KEY });
  
  // Refine video prompt
  let refinedPrompt = userPrompt;
  const mods = [];
  if (config.style && config.style !== 'None') mods.push(`${config.style} cinematic style`);
  if (config.motion && config.motion !== 'None') mods.push(`${config.motion} camera movement`);
  
  if (mods.length > 0) {
    refinedPrompt = `${refinedPrompt}. ${mods.join('. ')}. High quality, professional rendering.`;
  }

  try {
    onStatus(startingImage ? "Analyzing source frame..." : "Initializing render engine...");
    
    const videoParams: any = {
      model: ModelType.VIDEO_FAST,
      prompt: refinedPrompt,
      config: {
        numberOfVideos: 1,
        resolution: config.resolution,
        aspectRatio: config.aspectRatio
      }
    };

    if (startingImage) {
      videoParams.image = {
        imageBytes: startingImage.data,
        mimeType: startingImage.mimeType
      };
    }

    let operation = await ai.models.generateVideos(videoParams);

    while (!operation.done) {
      onStatus("Director is crafting your scene...");
      await new Promise(resolve => setTimeout(resolve, 10000));
      operation = await ai.operations.getVideosOperation({ operation: operation });
    }

    const downloadLink = operation.response?.generatedVideos?.[0]?.video?.uri;
    if (!downloadLink) throw new Error("Video generation failed.");

    const videoResponse = await fetch(`${downloadLink}&key=${process.env.API_KEY}`);
    const blob = await videoResponse.blob();
    return URL.createObjectURL(blob);
  } catch (error: any) {
    // If request fails due to missing entities, prompt the user to select a key again
    if (error.message?.includes("Requested entity was not found")) {
      await (window as any).aistudio.openSelectKey();
    }
    console.error("Veo Video Error:", error);
    throw error;
  }
};

export const editImageWithAI = async (base64Image: string, instruction: string): Promise<string> => {
  const ai = getAIClient();
  const base64Data = base64Image.split(',')[1] || base64Image;
  const mimeType = base64Image.match(/data:([^;]+);/)?.[1] || 'image/png';

  try {
    const response = await ai.models.generateContent({
      model: ModelType.IMAGE_FLASH,
      contents: {
        parts: [
          { inlineData: { data: base64Data, mimeType: mimeType } },
          { text: instruction }
        ],
      },
    });

    for (const part of response.candidates?.[0]?.content?.parts || []) {
      if (part.inlineData) {
        return `data:image/png;base64,${part.inlineData.data}`;
      }
    }
    throw new Error("AI editing failed.");
  } catch (error: any) {
    console.error("AI Edit Error:", error);
    throw error;
  }
};
