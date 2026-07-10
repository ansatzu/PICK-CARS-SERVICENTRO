import React, { useRef, useState, useEffect } from "react";
import { Trash2, CheckCircle2, ChevronRight, PenTool } from "lucide-react";

interface SignaturePadProps {
  label: string;
  subLabel?: string;
  value?: string; // Base64 png data URI
  onChange: (base64?: string) => void;
}

export default function SignaturePad({ label, subLabel, value, onChange }: SignaturePadProps) {
  const canvasRef = useRef<HTMLCanvasElement | null>(null);
  const [isDrawing, setIsDrawing] = useState(false);
  const [hasSigned, setHasSigned] = useState(!!value);

  // Initialize canvas
  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;

    const ctx = canvas.getContext("2d");
    if (!ctx) return;

    // Standard high-quality brush look
    ctx.strokeStyle = "#1e293b"; // slate-800
    ctx.lineWidth = 2.5;
    ctx.lineCap = "round";
    ctx.lineJoin = "round";

    // Set height and width based on container sizing to support high-DPI screens if possible
    const rect = canvas.getBoundingClientRect();
    canvas.width = rect.width;
    canvas.height = rect.height;

    // Draw baseline guide line if not signed yet
    if (!value) {
      drawGuide(canvas, ctx);
    } else {
      // Load pre-existing signature
      const img = new Image();
      img.onload = () => {
        ctx.drawImage(img, 0, 0);
      };
      img.src = value;
    }
  }, [value]);

  const drawGuide = (canvas: HTMLCanvasElement, ctx: CanvasRenderingContext2D) => {
    ctx.clearRect(0, 0, canvas.width, canvas.height);
    ctx.strokeStyle = "#cbd5e1"; // slate-300
    ctx.lineWidth = 1;
    ctx.setLineDash([4, 4]);
    
    // Draw horizontal dashed line near bottom
    ctx.beginPath();
    ctx.moveTo(30, canvas.height - 40);
    ctx.lineTo(canvas.width - 30, canvas.height - 40);
    ctx.stroke();

    // Draw 'X' indicator
    ctx.font = "italic 14px Inter, sans-serif";
    ctx.fillStyle = "#94a3b8"; // slate-400
    ctx.fillText("X", 35, canvas.height - 48);

    // Reset lines
    ctx.setLineDash([]);
    ctx.strokeStyle = "#1e293b";
    ctx.lineWidth = 2.5;
  };

  const getCoordinates = (e: React.MouseEvent<HTMLCanvasElement> | React.TouchEvent<HTMLCanvasElement>) => {
    const canvas = canvasRef.current;
    if (!canvas) return { x: 0, y: 0 };

    const rect = canvas.getBoundingClientRect();
    
    if ("touches" in e) {
      // Touch event
      if (e.touches.length === 0) return { x: 0, y: 0 };
      return {
        x: e.touches[0].clientX - rect.left,
        y: e.touches[0].clientY - rect.top
      };
    } else {
      // Mouse event
      return {
        x: e.clientX - rect.left,
        y: e.clientY - rect.top
      };
    }
  };

  const startDrawing = (e: React.MouseEvent<HTMLCanvasElement> | React.TouchEvent<HTMLCanvasElement>) => {
    // Prevent scrolling on touch screens
    if ("touches" in e) {
      e.preventDefault();
    }

    const canvas = canvasRef.current;
    const ctx = canvas?.getContext("2d");
    if (!canvas || !ctx) return;

    const coords = getCoordinates(e);
    
    ctx.beginPath();
    ctx.moveTo(coords.x, coords.y);
    setIsDrawing(true);
    setHasSigned(true);
  };

  const draw = (e: React.MouseEvent<HTMLCanvasElement> | React.TouchEvent<HTMLCanvasElement>) => {
    if (!isDrawing) return;
    if ("touches" in e) {
       e.preventDefault();
    }

    const canvas = canvasRef.current;
    const ctx = canvas?.getContext("2d");
    if (!canvas || !ctx) return;

    const coords = getCoordinates(e);

    ctx.lineTo(coords.x, coords.y);
    ctx.stroke();
  };

  const stopDrawing = () => {
    if (!isDrawing) return;
    setIsDrawing(false);

    // Persist changes to raw Base64 data url
    const canvas = canvasRef.current;
    if (canvas) {
      const dataUri = canvas.toDataURL("image/png");
      onChange(dataUri);
    }
  };

  const clearCanvas = () => {
    const canvas = canvasRef.current;
    const ctx = canvas?.getContext("2d");
    if (!canvas || !ctx) return;

    ctx.clearRect(0, 0, canvas.width, canvas.height);
    drawGuide(canvas, ctx);
    setHasSigned(false);
    onChange(undefined);
  };

  return (
    <div className="flex flex-col bg-white rounded-xl border border-slate-200 p-4 shadow-sm">
      <div className="flex justify-between items-start mb-2">
        <div>
          <span className="text-sm font-semibold text-slate-800 block">{label}</span>
          {subLabel && <span className="text-xs text-slate-400 block">{subLabel}</span>}
        </div>
        
        {hasSigned ? (
          <span className="inline-flex items-center gap-1 text-[11px] bg-emerald-50 text-emerald-700 font-medium px-2 py-0.5 rounded-full border border-emerald-200">
            <CheckCircle2 size={12} />
            Firmado
          </span>
        ) : (
          <span className="inline-flex items-center gap-1 text-[11px] bg-amber-50 text-amber-700 font-medium px-2 py-0.5 rounded-full border border-amber-200">
            <PenTool size={11} />
            Pendiente
          </span>
        )}
      </div>

      {/* Surface Canvas drawing zone */}
      <div className="relative h-32 w-full bg-slate-50 border border-slate-100 rounded-lg overflow-hidden cursor-crosshair">
        <canvas
          ref={canvasRef}
          onMouseDown={startDrawing}
          onMouseMove={draw}
          onMouseUp={stopDrawing}
          onMouseLeave={stopDrawing}
          onTouchStart={startDrawing}
          onTouchMove={draw}
          onTouchEnd={stopDrawing}
          className="absolute inset-0 w-full h-full"
        />
        
        {!hasSigned && (
          <div className="absolute inset-x-0 top-6 flex flex-col items-center justify-center pointer-events-none text-slate-300">
            <ChevronRight size={24} className="rotate-90 animate-pulse text-slate-400" />
            <span className="text-[10px] uppercase font-bold tracking-wider">Dibuje aquí su firma</span>
          </div>
        )}
      </div>

      <div className="flex justify-end mt-2">
        <button
          type="button"
          onClick={clearCanvas}
          id={`btn-clear-${label.slice(0, 10).replace(/\s+/g, '-').toLowerCase()}`}
          className="inline-flex items-center gap-1.5 text-xs text-slate-500 hover:text-rose-600 font-medium hover:bg-rose-50 px-2.5 py-1.5 rounded-lg border border-slate-200 hover:border-rose-200 transition-colors"
        >
          <Trash2 size={13} />
          Limpiar Firma
        </button>
      </div>
    </div>
  );
}
