
import React from 'react';

interface MarkdownProps {
  content: string;
}

const Markdown: React.FC<MarkdownProps> = ({ content }) => {
  // Enhanced regex-based markdown parser
  const renderContent = (text: string) => {
    // Escape HTML to prevent XSS
    let html = text.replace(/&/g, "&amp;").replace(/</g, "&lt;").replace(/>/g, "&gt;");

    // Code blocks with Copy Button
    html = html.replace(/```(\w+)?\n([\s\S]*?)```/g, (_, lang, code) => {
      const cleanCode = code.trim();
      // Using a global event listener for the copy action to keep the component simple
      return `<div class="relative group my-4 rounded-lg overflow-hidden border border-slate-700 bg-slate-900/50">
        <div class="flex items-center justify-between px-4 py-2 bg-slate-800/80 border-b border-slate-700">
          <span class="text-[10px] font-bold text-slate-500 uppercase tracking-widest">${lang || 'code'}</span>
          <button 
            onclick="window.elixCopyCode(this)" 
            data-code="${btoa(unescape(encodeURIComponent(cleanCode)))}"
            class="text-[10px] font-black uppercase tracking-widest text-slate-400 hover:text-white transition-colors flex items-center space-x-1.5"
          >
            <i class="fas fa-copy"></i>
            <span>Copy</span>
          </button>
        </div>
        <pre class="p-4 overflow-x-auto custom-scrollbar"><code class="language-${lang || 'none'} text-sm leading-relaxed">${cleanCode}</code></pre>
      </div>`;
    });

    // Inline code
    html = html.replace(/`([^`]+)`/g, '<code class="bg-slate-800 px-1.5 py-0.5 rounded text-indigo-300 font-mono text-xs">$1</code>');

    // Bold
    html = html.replace(/\*\*([^*]+)\*\*/g, '<strong>$1</strong>');
    
    // Italic
    html = html.replace(/\*([^*]+)\*/g, '<em>$1</em>');

    // Lists (simple)
    html = html.replace(/^\s*-\s+(.+)$/gm, '<li>$1</li>');
    html = html.replace(/(<li>.*<\/li>)/gs, '<ul class="list-disc ml-6 my-4 space-y-1">$1</ul>');

    // Newlines to paragraphs
    const paragraphs = html.split(/\n\n+/);
    return paragraphs.map(p => {
      if (p.startsWith('<div') || p.startsWith('<ul') || p.startsWith('<h')) return p;
      return `<p class="mb-4 leading-relaxed">${p.replace(/\n/g, '<br/>')}</p>`;
    }).join('');
  };

  return (
    <div 
      className="markdown-content text-slate-200"
      dangerouslySetInnerHTML={{ __html: renderContent(content) }}
    />
  );
};

export default Markdown;
