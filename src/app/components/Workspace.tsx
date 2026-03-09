import React, { useRef, useState, useEffect } from 'react';
import { autoDetectParts } from '../utils/autoDetect';
import { CutoutPart, defaultEffects, processPartEffects, splitPart } from '../utils/partProcessor';
import { Scissors, Wand2, MousePointer2, Trash2, SlidersHorizontal, Droplet, Download, Crosshair, SplitSquareHorizontal, Bone } from 'lucide-react';
import { motion, AnimatePresence } from 'motion/react';

interface WorkspaceProps {
  sheetUrl: string;
  onReset: () => void;
}

type Tool = 'select' | 'lasso' | 'split' | 'anchor';

export function Workspace({ sheetUrl, onReset }: WorkspaceProps) {
  const [parts, setParts] = useState<CutoutPart[]>([]);
  const [selectedPartId, setSelectedPartId] = useState<string | null>(null);
  const [isProcessing, setIsProcessing] = useState(false);
  const [tool, setTool] = useState<Tool>('select');
  
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const [imageSize, setImageSize] = useState({ width: 0, height: 0 });
  const [scale, setScale] = useState(1);

  // Tool states
  const [lassoPoints, setLassoPoints] = useState<{x: number, y: number}[]>([]);
  const [splitStart, setSplitStart] = useState<{x: number, y: number} | null>(null);
  const [splitEnd, setSplitEnd] = useState<{x: number, y: number} | null>(null);
  const [isDrawing, setIsDrawing] = useState(false);

  useEffect(() => {
    const img = new Image();
    img.onload = () => {
      setImageSize({ width: img.width, height: img.height });
      const maxW = window.innerWidth * 0.5;
      const maxH = window.innerHeight * 0.6;
      const scaleW = maxW / img.width;
      const scaleH = maxH / img.height;
      setScale(Math.min(1, Math.min(scaleW, scaleH)));
    };
    img.src = sheetUrl;
  }, [sheetUrl]);

  const handleAutoDetect = async () => {
    setIsProcessing(true);
    try {
      const detected = await autoDetectParts(sheetUrl);
      const newParts = await Promise.all(detected.map(async d => {
        const processedUrl = await processPartEffects(d.dataUrl, { ...defaultEffects });
        return {
          id: Math.random().toString(36).substr(2, 9),
          originalDataUrl: d.dataUrl,
          processedDataUrl: processedUrl,
          x: d.x,
          y: d.y,
          width: d.width,
          height: d.height,
          effects: { ...defaultEffects },
          anchors: []
        };
      }));
      setParts(prev => [...prev, ...newParts]);
      if (newParts.length > 0) setSelectedPartId(newParts[0].id);
    } catch (e) {
      console.error(e);
    }
    setIsProcessing(false);
  };

  const getMousePos = (e: React.MouseEvent<HTMLCanvasElement>) => {
    const rect = canvasRef.current!.getBoundingClientRect();
    return {
      x: (e.clientX - rect.left) / scale,
      y: (e.clientY - rect.top) / scale
    };
  };

  const onMouseDown = (e: React.MouseEvent<HTMLCanvasElement>) => {
    const pos = getMousePos(e);
    
    if (tool === 'select') {
       const clickedPart = parts.find(p => 
          pos.x >= p.x && pos.x <= p.x + p.width &&
          pos.y >= p.y && pos.y <= p.y + p.height
       );
       if (clickedPart) setSelectedPartId(clickedPart.id);
       return;
    }

    if (tool === 'lasso') {
       setIsDrawing(true);
       setLassoPoints([pos]);
    }

    if (tool === 'split') {
       setIsDrawing(true);
       setSplitStart(pos);
       setSplitEnd(pos);
    }

    if (tool === 'anchor') {
       if (!selectedPartId) return;
       const p = parts.find(part => part.id === selectedPartId);
       if (!p) return;
       
       // Only add anchor if clicked inside the selected part bounds
       if (pos.x >= p.x && pos.x <= p.x + p.width && pos.y >= p.y && pos.y <= p.y + p.height) {
           const newAnchor = {
               id: Math.random().toString(36).substr(2, 9),
               x: pos.x - p.x,
               y: pos.y - p.y
           };
           setParts(prev => prev.map(part => 
               part.id === selectedPartId ? { ...part, anchors: [...part.anchors, newAnchor] } : part
           ));
       }
    }
  };

  const onMouseMove = (e: React.MouseEvent<HTMLCanvasElement>) => {
    if (!isDrawing) return;
    const pos = getMousePos(e);

    if (tool === 'lasso') setLassoPoints(prev => [...prev, pos]);
    if (tool === 'split') setSplitEnd(pos);
  };

  const onMouseUp = async () => {
    if (!isDrawing) return;
    setIsDrawing(false);
    
    if (tool === 'lasso' && lassoPoints.length > 5) {
      await extractLassoRegion();
    } else if (tool === 'split' && splitStart && splitEnd) {
      await performSplit();
    }
    
    setLassoPoints([]);
    setSplitStart(null);
    setSplitEnd(null);
  };

  const extractLassoRegion = async () => {
     setIsProcessing(true);
     const minX = Math.min(...lassoPoints.map(p => p.x));
     const maxX = Math.max(...lassoPoints.map(p => p.x));
     const minY = Math.min(...lassoPoints.map(p => p.y));
     const maxY = Math.max(...lassoPoints.map(p => p.y));
     
     const pw = maxX - minX;
     const ph = maxY - minY;

     if (pw < 10 || ph < 10) {
        setIsProcessing(false);
        return;
     }

     const img = new Image();
     img.onload = async () => {
        const offCanvas = document.createElement('canvas');
        offCanvas.width = pw;
        offCanvas.height = ph;
        const ctx = offCanvas.getContext('2d')!;
        
        ctx.beginPath();
        ctx.moveTo(lassoPoints[0].x - minX, lassoPoints[0].y - minY);
        for (let i = 1; i < lassoPoints.length; i++) {
           ctx.lineTo(lassoPoints[i].x - minX, lassoPoints[i].y - minY);
        }
        ctx.closePath();
        ctx.clip();
        
        ctx.drawImage(img, -minX, -minY);
        
        const dataUrl = offCanvas.toDataURL('image/png');
        const processedUrl = await processPartEffects(dataUrl, { ...defaultEffects });

        const newPart: CutoutPart = {
           id: Math.random().toString(36).substr(2, 9),
           originalDataUrl: dataUrl,
           processedDataUrl: processedUrl,
           x: minX,
           y: minY,
           width: pw,
           height: ph,
           effects: { ...defaultEffects },
           anchors: []
        };
        
        setParts(prev => [...prev, newPart]);
        setSelectedPartId(newPart.id);
        setTool('select');
        setIsProcessing(false);
     };
     img.src = sheetUrl;
  };

  const performSplit = async () => {
     if (!selectedPartId || !splitStart || !splitEnd) return;
     const targetPart = parts.find(p => p.id === selectedPartId);
     if (!targetPart) return;

     setIsProcessing(true);
     
     // Convert global canvas coordinates to part local coordinates
     const lx1 = splitStart.x - targetPart.x;
     const ly1 = splitStart.y - targetPart.y;
     const lx2 = splitEnd.x - targetPart.x;
     const ly2 = splitEnd.y - targetPart.y;

     const [partA, partB] = await splitPart(targetPart, lx1, ly1, lx2, ly2);
     
     setParts(prev => {
        const withoutOld = prev.filter(p => p.id !== targetPart.id);
        const added = [];
        if (partA) added.push(partA);
        if (partB) added.push(partB);
        return [...withoutOld, ...added];
     });

     if (partA) setSelectedPartId(partA.id);
     else if (partB) setSelectedPartId(partB.id);
     else setSelectedPartId(null);
     
     setTool('select');
     setIsProcessing(false);
  };

  // Draw the canvas continuously
  useEffect(() => {
    if (!canvasRef.current || imageSize.width === 0) return;
    const canvas = canvasRef.current;
    const ctx = canvas.getContext('2d')!;
    
    ctx.clearRect(0, 0, canvas.width, canvas.height);
    
    const img = new Image();
    img.src = sheetUrl;
    ctx.globalAlpha = 0.3; // Dim background
    ctx.drawImage(img, 0, 0, imageSize.width, imageSize.height);
    ctx.globalAlpha = 1.0;

    // Draw parts
    parts.forEach(p => {
       const pImg = new Image();
       pImg.src = p.processedDataUrl;
       ctx.drawImage(pImg, p.x, p.y, p.width, p.height);

       // Outline
       ctx.strokeStyle = p.id === selectedPartId ? '#f59e0b' : 'rgba(255,255,255,0.2)';
       ctx.lineWidth = p.id === selectedPartId ? 2 / scale : 1 / scale;
       ctx.setLineDash(p.id === selectedPartId ? [5, 5] : []);
       ctx.strokeRect(p.x, p.y, p.width, p.height);

       // Anchors
       p.anchors.forEach(a => {
           ctx.beginPath();
           ctx.arc(p.x + a.x, p.y + a.y, 4 / scale, 0, Math.PI * 2);
           ctx.fillStyle = '#10b981'; // emerald
           ctx.fill();
           ctx.strokeStyle = '#000';
           ctx.lineWidth = 1 / scale;
           ctx.stroke();
       });
    });

    // Draw lasso
    if (lassoPoints.length > 0) {
       ctx.strokeStyle = '#3b82f6';
       ctx.lineWidth = 2 / scale;
       ctx.setLineDash([4, 4]);
       ctx.beginPath();
       ctx.moveTo(lassoPoints[0].x, lassoPoints[0].y);
       for (let i = 1; i < lassoPoints.length; i++) {
          ctx.lineTo(lassoPoints[i].x, lassoPoints[i].y);
       }
       ctx.stroke();
    }

    // Draw split line
    if (splitStart && splitEnd) {
       ctx.strokeStyle = '#ef4444'; // red
       ctx.lineWidth = 2 / scale;
       ctx.setLineDash([8, 4]);
       ctx.beginPath();
       ctx.moveTo(splitStart.x, splitStart.y);
       ctx.lineTo(splitEnd.x, splitEnd.y);
       ctx.stroke();
    }

  }, [sheetUrl, imageSize, scale, lassoPoints, splitStart, splitEnd, parts, selectedPartId]);

  const selectedPart = parts.find(p => p.id === selectedPartId);

  const updateSelectedPartEffects = async (newEffects: Partial<CutoutPart['effects']>) => {
     if (!selectedPart) return;
     const updatedEffects = { ...selectedPart.effects, ...newEffects };
     
     const updatedParts = parts.map(p => 
        p.id === selectedPart.id ? { ...p, effects: updatedEffects } : p
     );
     setParts(updatedParts);

     const newProcessedUrl = await processPartEffects(selectedPart.originalDataUrl, updatedEffects);
     
     setParts(prev => prev.map(p => 
        p.id === selectedPart.id ? { ...p, processedDataUrl: newProcessedUrl, effects: updatedEffects } : p
     ));
  };

  const deletePart = (id: string) => {
     setParts(prev => prev.filter(p => p.id !== id));
     if (selectedPartId === id) setSelectedPartId(null);
  };

  const removeAnchor = (anchorId: string) => {
      if (!selectedPartId) return;
      setParts(prev => prev.map(p => 
          p.id === selectedPartId 
            ? { ...p, anchors: p.anchors.filter(a => a.id !== anchorId) } 
            : p
      ));
  };

  const downloadRig = () => {
      const rigData = {
          name: "ReinigerRig",
          parts: parts.map(p => ({
              id: p.id,
              x: p.x,
              y: p.y,
              width: p.width,
              height: p.height,
              anchors: p.anchors
          }))
      };
      
      const blob = new Blob([JSON.stringify(rigData, null, 2)], { type: 'application/json' });
      const url = URL.createObjectURL(blob);
      const a = document.createElement('a');
      a.href = url;
      a.download = `reiniger_rig.json`;
      a.click();
      URL.revokeObjectURL(url);
  };

  return (
    <div className="flex flex-col w-full max-w-[1400px] mx-auto h-[85vh] bg-neutral-900 border border-neutral-800 rounded-xl overflow-hidden shadow-2xl">
      {/* Top Toolbar */}
      <div className="flex items-center justify-between px-6 py-3 bg-neutral-950 border-b border-neutral-800">
         <div className="flex items-center gap-4">
            <button
               onClick={handleAutoDetect}
               disabled={isProcessing}
               className="flex items-center gap-2 px-4 py-2 bg-amber-600/20 hover:bg-amber-600/30 text-amber-500 rounded-lg transition-colors text-sm font-medium border border-amber-600/30 disabled:opacity-50"
            >
               <Wand2 className="w-4 h-4" />
               {isProcessing ? 'Processing...' : 'Auto-Extract Parts'}
            </button>

            <div className="h-6 w-px bg-neutral-800" />

            <div className="flex bg-neutral-800 rounded-lg p-1 gap-1">
               <button onClick={() => setTool('select')} className={`p-1.5 rounded-md transition-colors ${tool === 'select' ? 'bg-neutral-600 text-white' : 'text-neutral-400 hover:text-white'}`} title="Select Parts">
                  <MousePointer2 className="w-4 h-4" />
               </button>
               <button onClick={() => setTool('lasso')} className={`p-1.5 rounded-md transition-colors ${tool === 'lasso' ? 'bg-neutral-600 text-white' : 'text-neutral-400 hover:text-white'}`} title="Magic Lasso">
                  <Scissors className="w-4 h-4" />
               </button>
               <button onClick={() => setTool('split')} className={`p-1.5 rounded-md transition-colors ${tool === 'split' ? 'bg-neutral-600 text-white' : 'text-neutral-400 hover:text-white'}`} title="Split Part (Draw line)">
                  <SplitSquareHorizontal className="w-4 h-4" />
               </button>
               <button onClick={() => setTool('anchor')} className={`p-1.5 rounded-md transition-colors ${tool === 'anchor' ? 'bg-neutral-600 text-white' : 'text-neutral-400 hover:text-white'}`} title="Punch Anchor Hole">
                  <Crosshair className="w-4 h-4" />
               </button>
            </div>
         </div>

         <div className="flex items-center gap-4">
             <button onClick={downloadRig} className="flex items-center gap-2 px-3 py-1.5 bg-neutral-800 hover:bg-neutral-700 text-neutral-300 rounded border border-neutral-700 transition-colors text-xs font-medium">
                 <Bone className="w-3 h-3" /> Export Rig JSON
             </button>
             <span className="text-xs text-neutral-500 font-mono">{parts.length} Parts</span>
             <button onClick={onReset} className="text-xs text-neutral-400 hover:text-white transition-colors">
                Start Over
             </button>
         </div>
      </div>

      <div className="flex flex-1 overflow-hidden">
         {/* Main Canvas Area */}
         <div className="flex-1 bg-neutral-900/50 overflow-auto relative p-8 flex items-center justify-center checkered-bg">
            <div 
               className="relative shadow-2xl bg-white transition-transform border border-neutral-800"
               style={{ width: imageSize.width * scale, height: imageSize.height * scale }}
            >
               <canvas
                  ref={canvasRef}
                  width={imageSize.width}
                  height={imageSize.height}
                  style={{ 
                     width: '100%', 
                     height: '100%', 
                     cursor: tool === 'lasso' || tool === 'split' ? 'crosshair' : tool === 'anchor' ? 'cell' : 'default'
                  }}
                  onMouseDown={onMouseDown}
                  onMouseMove={onMouseMove}
                  onMouseUp={onMouseUp}
                  onMouseLeave={onMouseUp}
               />
               {tool === 'split' && (
                  <div className="absolute top-2 left-1/2 transform -translate-x-1/2 bg-black/80 text-white px-3 py-1 rounded text-xs pointer-events-none whitespace-nowrap z-10 backdrop-blur">
                     Select a part, then click and drag across it to split.
                  </div>
               )}
               {tool === 'anchor' && (
                  <div className="absolute top-2 left-1/2 transform -translate-x-1/2 bg-black/80 text-white px-3 py-1 rounded text-xs pointer-events-none whitespace-nowrap z-10 backdrop-blur">
                     Click inside the selected part to punch joint anchors.
                  </div>
               )}
            </div>
         </div>

         {/* Sidebar: Part Editor */}
         <div className="w-80 bg-neutral-950 border-l border-neutral-800 flex flex-col">
            <div className="p-4 border-b border-neutral-800 bg-neutral-900">
               <h3 className="text-sm font-medium text-neutral-300 flex items-center gap-2">
                  <SlidersHorizontal className="w-4 h-4" /> Part Inspector
               </h3>
            </div>
            
            <div className="flex-1 overflow-y-auto p-4 space-y-6">
               {selectedPart ? (
                  <motion.div
                     key={selectedPart.id}
                     initial={{ opacity: 0, x: 20 }}
                     animate={{ opacity: 1, x: 0 }}
                     className="space-y-6"
                  >
                     <div className="aspect-square rounded-lg bg-neutral-800/50 border border-neutral-700 flex items-center justify-center p-4 checkered-bg relative group">
                        <img 
                           src={selectedPart.processedDataUrl} 
                           alt="Part Preview"
                           className="max-w-full max-h-full object-contain drop-shadow-lg"
                        />
                        {/* Display Anchors in preview */}
                        <div className="absolute inset-0 pointer-events-none">
                            <svg className="w-full h-full" viewBox={`0 0 ${selectedPart.width} ${selectedPart.height}`} preserveAspectRatio="xMidYMid meet">
                                {selectedPart.anchors.map(a => (
                                    <circle key={a.id} cx={a.x} cy={a.y} r="4" fill="#10b981" stroke="#000" strokeWidth="1" />
                                ))}
                            </svg>
                        </div>
                        <div className="absolute top-2 right-2 opacity-0 group-hover:opacity-100 transition-opacity flex gap-2">
                           <button onClick={() => deletePart(selectedPart.id)} className="p-1.5 bg-neutral-900/80 rounded hover:bg-red-600 text-white backdrop-blur">
                               <Trash2 className="w-4 h-4" />
                           </button>
                        </div>
                     </div>

                     {/* Rigging Controls */}
                     <div className="space-y-2">
                        <div className="flex justify-between items-center text-xs font-medium text-neutral-400">
                           <span>Anchors / Joints</span>
                           <span className="text-emerald-500 font-mono">{selectedPart.anchors.length}</span>
                        </div>
                        {selectedPart.anchors.length > 0 ? (
                           <div className="grid grid-cols-2 gap-2">
                              {selectedPart.anchors.map((a, i) => (
                                 <div key={a.id} className="flex justify-between items-center bg-neutral-900 p-2 rounded border border-neutral-800 text-xs">
                                    <span className="text-neutral-500">Joint {i+1}</span>
                                    <button onClick={() => removeAnchor(a.id)} className="text-red-400 hover:text-red-300"><Trash2 className="w-3 h-3" /></button>
                                 </div>
                              ))}
                           </div>
                        ) : (
                           <div className="text-xs text-neutral-600 italic">No anchors placed. Use the crosshair tool to punch holes for rigging.</div>
                        )}
                     </div>

                     {/* Mode Selector */}
                     <div className="space-y-2 pt-4 border-t border-neutral-800">
                        <label className="text-xs text-neutral-400 font-medium">Render Mode</label>
                        <div className="grid grid-cols-3 gap-2">
                           <button onClick={() => updateSelectedPartEffects({ mode: 'original' })} className={`py-2 text-[10px] uppercase tracking-wider rounded border transition-colors ${selectedPart.effects.mode === 'original' ? 'bg-neutral-700 border-neutral-500 text-white' : 'bg-neutral-900 border-neutral-800 text-neutral-400 hover:border-neutral-600'}`}>Original</button>
                           <button onClick={() => updateSelectedPartEffects({ mode: 'silhouette' })} className={`py-2 text-[10px] uppercase tracking-wider rounded border transition-colors ${selectedPart.effects.mode === 'silhouette' ? 'bg-amber-600/20 border-amber-600/50 text-amber-500' : 'bg-neutral-900 border-neutral-800 text-neutral-400 hover:border-neutral-600'}`}>Silhouette</button>
                           <button onClick={() => updateSelectedPartEffects({ mode: 'stained-glass' })} className={`py-2 text-[10px] uppercase tracking-wider rounded border transition-colors ${selectedPart.effects.mode === 'stained-glass' ? 'bg-blue-600/20 border-blue-600/50 text-blue-400' : 'bg-neutral-900 border-neutral-800 text-neutral-400 hover:border-neutral-600'}`}>Stained</button>
                        </div>
                     </div>

                     {/* Sliders */}
                     <div className="space-y-4">
                        {selectedPart.effects.mode === 'silhouette' && (
                            <div className="space-y-2">
                               <div className="flex justify-between text-xs">
                                  <span className="text-neutral-400">Edge Threshold</span>
                                  <span className="text-amber-500">{selectedPart.effects.threshold}</span>
                               </div>
                               <input 
                                  type="range" min="0" max="255" 
                                  value={selectedPart.effects.threshold}
                                  onChange={(e) => updateSelectedPartEffects({ threshold: Number(e.target.value) })}
                                  className="w-full h-1.5 bg-neutral-800 rounded-lg appearance-none cursor-pointer accent-amber-500"
                               />
                               <p className="text-[10px] text-neutral-500 leading-tight">Crush white fringing and aliased edges. Higher values remove more gray/white borders.</p>
                            </div>
                        )}
                        
                        {(selectedPart.effects.mode === 'original' || selectedPart.effects.mode === 'stained-glass') && (
                           <div className="space-y-2">
                              <div className="flex justify-between text-xs">
                                 <span className="text-neutral-400">Saturation</span>
                                 <span className="text-neutral-500">{selectedPart.effects.saturation}%</span>
                              </div>
                              <input type="range" min="0" max="200" value={selectedPart.effects.saturation} onChange={(e) => updateSelectedPartEffects({ saturation: Number(e.target.value) })} className="w-full h-1.5 bg-neutral-800 rounded-lg appearance-none cursor-pointer accent-neutral-400"/>
                           </div>
                        )}

                        <div className="space-y-2">
                           <div className="flex justify-between text-xs">
                              <span className="text-neutral-400">Blur</span>
                              <span className="text-neutral-500">{selectedPart.effects.blur}px</span>
                           </div>
                           <input type="range" min="0" max="10" step="0.5" value={selectedPart.effects.blur} onChange={(e) => updateSelectedPartEffects({ blur: Number(e.target.value) })} className="w-full h-1.5 bg-neutral-800 rounded-lg appearance-none cursor-pointer accent-neutral-400"/>
                        </div>

                        {selectedPart.effects.mode === 'stained-glass' && (
                           <div className="space-y-2 pt-2">
                               <div className="flex justify-between text-xs">
                                  <span className="text-neutral-400">Glass Tint</span>
                               </div>
                               <div className="flex gap-2">
                                  {['#ef4444', '#3b82f6', '#10b981', '#f59e0b', '#8b5cf6', '#ec4899'].map(color => (
                                     <button 
                                        key={color}
                                        onClick={() => updateSelectedPartEffects({ tint: color })}
                                        className={`w-6 h-6 rounded-full border-2 transition-transform ${selectedPart.effects.tint === color ? 'border-white scale-110' : 'border-transparent hover:scale-110'}`}
                                        style={{ backgroundColor: color }}
                                     />
                                  ))}
                                  <button onClick={() => updateSelectedPartEffects({ tint: undefined })} className="w-6 h-6 rounded-full border border-neutral-600 flex items-center justify-center text-neutral-400 hover:text-white"><Droplet className="w-3 h-3" /></button>
                               </div>
                           </div>
                        )}
                     </div>

                  </motion.div>
               ) : (
                  <div className="h-full flex flex-col items-center justify-center text-center p-6 text-neutral-500 space-y-4">
                     <MousePointer2 className="w-8 h-8 opacity-50" />
                     <p className="text-sm">Select a part from the sheet to inspect and rig it.</p>
                  </div>
               )}
            </div>
         </div>
      </div>

      {/* Bottom Parts Gallery */}
      <div className="h-32 bg-neutral-950 border-t border-neutral-800 p-4 flex gap-4 overflow-x-auto items-center">
         <AnimatePresence>
            {parts.map(p => (
               <motion.div
                  key={p.id}
                  initial={{ opacity: 0, scale: 0.8 }}
                  animate={{ opacity: 1, scale: 1 }}
                  exit={{ opacity: 0, scale: 0.8 }}
                  onClick={() => setSelectedPartId(p.id)}
                  className={`flex-shrink-0 w-24 h-24 rounded-lg bg-neutral-900 border-2 cursor-pointer transition-all flex items-center justify-center overflow-hidden p-2 checkered-bg relative
                     ${p.id === selectedPartId ? 'border-amber-500 shadow-[0_0_15px_rgba(245,158,11,0.3)]' : 'border-neutral-800 hover:border-neutral-600'}
                  `}
               >
                  <img src={p.processedDataUrl} className="max-w-full max-h-full object-contain pointer-events-none" />
                  {p.anchors.length > 0 && (
                     <div className="absolute bottom-1 right-1 bg-black/60 rounded px-1.5 py-0.5 flex items-center gap-1 text-[10px] text-emerald-400">
                        <Crosshair className="w-2.5 h-2.5" /> {p.anchors.length}
                     </div>
                  )}
               </motion.div>
            ))}
         </AnimatePresence>
      </div>
    </div>
  );
}
