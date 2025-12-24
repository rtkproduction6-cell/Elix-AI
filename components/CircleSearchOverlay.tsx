
import React, { useRef, useState, useEffect } from 'react';

interface CircleSearchOverlayProps {
  imageUrl: string;
  onConfirm: (croppedImageData: string) => void;
  onCancel: () => void;
}

const CircleSearchOverlay: React.FC<CircleSearchOverlayProps> = ({ imageUrl, onConfirm, onCancel }) => {
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const containerRef = useRef<HTMLDivElement>(null);
  const [isDrawing, setIsDrawing] = useState(false);
  const [points, setPoints] = useState<{ x: number, y: number }[]>([]);
  const [imageDims, setImageDims] = useState({ width: 0, height: 0, top: 0, left: 0 });

  useEffect(() => {
    const updateDims = () => {
      const img = containerRef.current?.querySelector('img');
      if (img) {
        const rect = img.getBoundingClientRect();
        setImageDims({
          width: rect.width,
          height: rect.height,
          top: rect.top,
          left: rect.left
        });
      }
    };

    window.addEventListener('resize', updateDims);
    updateDims();
    return () => window.removeEventListener('resize', updateDims);
  }, []);

  const startDrawing = (e: React.MouseEvent | React.TouchEvent) => {
    setIsDrawing(true);
    setPoints([]);
    addPoint(e);
  };

  const addPoint = (e: React.MouseEvent | React.TouchEvent) => {
    if (!isDrawing && e.type !== 'mousedown' && e.type !== 'touchstart') return;
    
    const clientX = 'touches' in e ? e.touches[0].clientX : e.clientX;
    const clientY = 'touches' in e ? e.touches[0].clientY : e.clientY;
    
    const x = clientX - imageDims.left;
    const y = clientY - imageDims.top;
    
    setPoints(prev => [...prev, { x, y }]);
  };

  const stopDrawing = () => {
    if (!isDrawing) return;
    setIsDrawing(false);
    if (points.length < 5) {
      setPoints([]);
      return;
    }
    handleConfirm();
  };

  const handleConfirm = () => {
    if (points.length < 5) return;

    const canvas = document.createElement('canvas');
    const img = containerRef.current?.querySelector('img') as HTMLImageElement;
    if (!img) return;

    // Calculate bounding box of the selection
    const minX = Math.min(...points.map(p => p.x));
    const maxX = Math.max(...points.map(p => p.x));
    const minY = Math.min(...points.map(p => p.y));
    const maxY = Math.max(...points.map(p => p.y));

    const width = maxX - minX;
    const height = maxY - minY;

    // Add some padding
    const padding = 20;
    const sourceX = (minX - padding) * (img.naturalWidth / imageDims.width);
    const sourceY = (minY - padding) * (img.naturalHeight / imageDims.height);
    const sourceWidth = (width + padding * 2) * (img.naturalWidth / imageDims.width);
    const sourceHeight = (height + padding * 2) * (img.naturalHeight / imageDims.height);

    canvas.width = sourceWidth;
    canvas.height = sourceHeight;
    const ctx = canvas.getContext('2d');
    if (!ctx) return;

    ctx.drawImage(
      img,
      sourceX, sourceY, sourceWidth, sourceHeight,
      0, 0, canvas.width, canvas.height
    );

    onConfirm(canvas.toDataURL('image/jpeg', 0.8));
  };

  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext('2d');
    if (!ctx) return;

    ctx.clearRect(0, 0, canvas.width, canvas.height);
    
    if (points.length > 1) {
      ctx.beginPath();
      ctx.moveTo(points[0].x, points[0].y);
      for (let i = 1; i < points.length; i++) {
        ctx.lineTo(points[i].x, points[i].y);
      }
      
      // Styling the "Circle"
      ctx.strokeStyle = '#6366f1';
      ctx.lineWidth = 4;
      ctx.lineCap = 'round';
      ctx.lineJoin = 'round';
      ctx.shadowBlur = 10;
      ctx.shadowColor = 'rgba(99, 102, 241, 0.8)';
      ctx.stroke();

      // Inner glow effect
      ctx.strokeStyle = 'rgba(255, 255, 255, 0.4)';
      ctx.lineWidth = 1.5;
      ctx.stroke();
    }
  }, [points]);

  return (
    <div className="fixed inset-0 z-[110] bg-slate-950/80 backdrop-blur-md flex flex-col items-center justify-center p-4">
      <div className="absolute top-6 left-6 right-6 flex items-center justify-between">
        <div className="flex items-center space-x-3">
          <div className="w-10 h-10 rounded-full bg-blue-600 flex items-center justify-center shadow-lg shadow-blue-600/20">
            <i className="fas fa-search-plus text-white"></i>
          </div>
          <div>
            <h3 className="text-white font-bold text-sm">Circle to Search</h3>
            <p className="text-slate-400 text-[10px] uppercase tracking-widest font-bold">Draw around what you want to find</p>
          </div>
        </div>
        <button 
          onClick={onCancel}
          className="w-10 h-10 rounded-full bg-slate-800 text-slate-400 hover:text-white flex items-center justify-center transition-all"
        >
          <i className="fas fa-times"></i>
        </button>
      </div>

      <div 
        ref={containerRef}
        className="relative max-w-full max-h-[80vh] rounded-3xl overflow-hidden shadow-2xl border-4 border-white/5 cursor-crosshair select-none"
        onMouseDown={startDrawing}
        onMouseMove={addPoint}
        onMouseUp={stopDrawing}
        onMouseLeave={stopDrawing}
        onTouchStart={startDrawing}
        onTouchMove={addPoint}
        onTouchEnd={stopDrawing}
      >
        <img 
          src={imageUrl} 
          alt="Selection source" 
          className="max-w-full max-h-[80vh] object-contain pointer-events-none"
          onLoad={() => {
            // Trigger a re-calculation of dimensions once image loads
            const img = containerRef.current?.querySelector('img');
            if (img) {
              const rect = img.getBoundingClientRect();
              setImageDims({ width: rect.width, height: rect.height, top: rect.top, left: rect.left });
            }
          }}
        />
        <canvas 
          ref={canvasRef}
          width={imageDims.width}
          height={imageDims.height}
          className="absolute inset-0 pointer-events-none"
        />
        
        {/* Visual helper when not drawing */}
        {!isDrawing && points.length === 0 && (
          <div className="absolute inset-0 flex items-center justify-center pointer-events-none">
            <div className="px-6 py-3 bg-blue-600/20 backdrop-blur-md border border-blue-500/30 rounded-full text-blue-400 text-xs font-bold animate-pulse">
              <i className="fas fa-hand-pointer mr-2"></i> Draw a circle
            </div>
          </div>
        )}
      </div>

      <div className="mt-8 flex space-x-4">
        <button 
          onClick={onCancel}
          className="px-8 py-3 bg-slate-800 text-slate-300 rounded-2xl text-xs font-bold hover:bg-slate-700 transition-all"
        >
          Cancel
        </button>
      </div>
    </div>
  );
};

export default CircleSearchOverlay;
