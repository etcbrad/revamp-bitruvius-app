import React, { useRef, useEffect, useState } from 'react';
import { motion } from 'motion/react';
import { ProcessSettings } from '../utils/imageProcessing';
import { SlidersHorizontal, ArrowLeft, RefreshCw, Sun, Moon } from 'lucide-react';

interface CutoutStudioProps {
  originalImage: string;
  processedImage: string | null;
  settings: ProcessSettings;
  onSettingsChange: (newSettings: ProcessSettings) => void;
  onReset: () => void;
}

export function CutoutStudio({
  originalImage,
  processedImage,
  settings,
  onSettingsChange,
  onReset,
}: CutoutStudioProps) {
  const [isProcessing, setIsProcessing] = useState(false);
  const [backgroundTheme, setBackgroundTheme] = useState<'amber' | 'sapphire' | 'plain'>('amber');

  useEffect(() => {
    setIsProcessing(true);
    const timer = setTimeout(() => setIsProcessing(false), 300);
    return () => clearTimeout(timer);
  }, [settings]);

  const handleSliderChange = (e: React.ChangeEvent<HTMLInputElement>, key: keyof ProcessSettings) => {
    onSettingsChange({ ...settings, [key]: Number(e.target.value) });
  };

  const toggleInvert = () => {
    onSettingsChange({ ...settings, invert: !settings.invert });
  };

  const getBackgroundStyles = () => {
    switch (backgroundTheme) {
      case 'amber':
        return 'bg-gradient-to-tr from-amber-700 via-amber-400 to-yellow-200 shadow-inner shadow-amber-900/50';
      case 'sapphire':
        return 'bg-gradient-to-tr from-blue-900 via-blue-600 to-cyan-300 shadow-inner shadow-blue-900/50';
      default:
        return 'bg-neutral-200';
    }
  };

  return (
    <motion.div
      initial={{ opacity: 0, y: 20 }}
      animate={{ opacity: 1, y: 0 }}
      className="flex flex-col lg:flex-row gap-8 w-full max-w-6xl mx-auto mt-8"
    >
      {/* Left panel: Controls */}
      <div className="w-full lg:w-1/3 flex flex-col space-y-8 bg-neutral-900/80 backdrop-blur border border-neutral-800 p-8 rounded-xl shadow-2xl">
        <div className="flex items-center justify-between border-b border-neutral-800 pb-4">
          <h2 className="text-xl font-serif text-amber-50 tracking-wider flex items-center gap-3">
            <SlidersHorizontal className="w-5 h-5 text-amber-500" />
            Silhouette Forge
          </h2>
          <button
            onClick={onReset}
            className="p-2 text-neutral-400 hover:text-white hover:bg-neutral-800 rounded-lg transition-colors group"
            title="Start over"
          >
            <ArrowLeft className="w-5 h-5 group-hover:-translate-x-1 transition-transform" />
          </button>
        </div>

        <div className="space-y-6">
          {/* Threshold Control */}
          <div className="space-y-3">
            <div className="flex justify-between items-center text-sm font-medium">
              <label htmlFor="threshold" className="text-neutral-300 font-serif tracking-wide">
                Threshold
              </label>
              <span className="text-amber-500 font-mono">{settings.threshold}</span>
            </div>
            <input
              type="range"
              id="threshold"
              min="0"
              max="255"
              value={settings.threshold}
              onChange={(e) => handleSliderChange(e, 'threshold')}
              className="w-full h-1.5 bg-neutral-700 rounded-lg appearance-none cursor-pointer accent-amber-500"
            />
            <p className="text-xs text-neutral-500 leading-relaxed">
              Adjusts which pixels are turned to shadow. Lower values isolate only the darkest subjects.
            </p>
          </div>

          {/* Smoothness Control */}
          <div className="space-y-3">
            <div className="flex justify-between items-center text-sm font-medium">
              <label htmlFor="smoothness" className="text-neutral-300 font-serif tracking-wide">
                Edge Softness (Paper Cut)
              </label>
              <span className="text-amber-500 font-mono">{settings.smoothness}</span>
            </div>
            <input
              type="range"
              id="smoothness"
              min="0"
              max="10"
              step="1"
              value={settings.smoothness}
              onChange={(e) => handleSliderChange(e, 'smoothness')}
              className="w-full h-1.5 bg-neutral-700 rounded-lg appearance-none cursor-pointer accent-amber-500"
            />
             <p className="text-xs text-neutral-500 leading-relaxed">
              Simulates the slight curve of scissors on paper. Higher values create smoother, less pixelated edges.
            </p>
          </div>

          {/* Toggles */}
          <div className="pt-4 border-t border-neutral-800 flex items-center justify-between">
            <span className="text-sm font-serif text-neutral-300 tracking-wide">Invert Selection</span>
             <button
              onClick={toggleInvert}
              className={`relative inline-flex h-6 w-11 items-center rounded-full transition-colors ${
                settings.invert ? 'bg-amber-500' : 'bg-neutral-700'
              }`}
            >
              <span
                className={`inline-block h-4 w-4 transform rounded-full bg-white transition-transform ${
                  settings.invert ? 'translate-x-6' : 'translate-x-1'
                }`}
              />
            </button>
          </div>

           {/* Background Selection */}
           <div className="pt-4 border-t border-neutral-800 space-y-4">
              <span className="text-sm font-serif text-neutral-300 tracking-wide block">Illumination</span>
              <div className="flex gap-3">
                 <button onClick={() => setBackgroundTheme('amber')} className={`flex-1 py-2 px-3 rounded border flex flex-col items-center justify-center gap-2 transition-all ${backgroundTheme === 'amber' ? 'border-amber-500 bg-amber-500/10 text-amber-400' : 'border-neutral-700 text-neutral-500 hover:border-neutral-500'}`}>
                    <Sun className="w-5 h-5" />
                    <span className="text-xs">Sunrise</span>
                 </button>
                 <button onClick={() => setBackgroundTheme('sapphire')} className={`flex-1 py-2 px-3 rounded border flex flex-col items-center justify-center gap-2 transition-all ${backgroundTheme === 'sapphire' ? 'border-blue-500 bg-blue-500/10 text-blue-400' : 'border-neutral-700 text-neutral-500 hover:border-neutral-500'}`}>
                    <Moon className="w-5 h-5" />
                    <span className="text-xs">Twilight</span>
                 </button>
              </div>
           </div>

           {/* Action button */}
           <div className="pt-8">
              <button className="w-full py-3 px-4 bg-amber-600 hover:bg-amber-500 text-black font-medium tracking-wide font-serif rounded-lg transition-colors flex justify-center items-center gap-2">
                 Save Silhouette
              </button>
           </div>
        </div>
      </div>

      {/* Right panel: Preview Workspace */}
      <div className="w-full lg:w-2/3 flex flex-col items-center justify-center min-h-[500px] relative rounded-xl overflow-hidden border border-neutral-800/50 bg-neutral-950">
         {/* The Illuminated Background */}
         <div className={`absolute inset-0 transition-colors duration-1000 ${getBackgroundStyles()}`}>
             {/* Texture overlay */}
             <div className="absolute inset-0 opacity-20 mix-blend-overlay pointer-events-none" style={{
                backgroundImage: `url("data:image/svg+xml,%3Csvg viewBox='0 0 200 200' xmlns='http://www.w3.org/2000/svg'%3E%3Cfilter id='noiseFilter'%3E%3CfeTurbulence type='fractalNoise' baseFrequency='0.85' numOctaves='3' stitchTiles='stitch'/%3E%3C/filter%3E%3Crect width='100%25' height='100%25' filter='url(%23noiseFilter)'/%3E%3C/svg%3E")`
             }} />
             
             {/* Vignette */}
             <div className="absolute inset-0 bg-[radial-gradient(circle_at_center,transparent_0%,rgba(0,0,0,0.8)_100%)] pointer-events-none" />
         </div>

         {/* The Cutout Container */}
        <div className="relative z-10 max-w-[80%] max-h-[80%] flex items-center justify-center p-8">
            {processedImage ? (
                <motion.img 
                  key={processedImage}
                  initial={{ opacity: 0, scale: 0.95 }}
                  animate={{ opacity: 1, scale: 1 }}
                  transition={{ duration: 0.4 }}
                  src={processedImage} 
                  alt="Processed Silhouette" 
                  className="max-w-full max-h-[60vh] object-contain drop-shadow-[0_10px_30px_rgba(0,0,0,0.5)]"
                  style={{
                      // Ensure it's rendered cleanly
                      imageRendering: settings.smoothness > 0 ? 'auto' : 'pixelated'
                  }}
                />
            ) : (
                <div className="flex flex-col items-center gap-4 text-neutral-400">
                    <RefreshCw className="w-8 h-8 animate-spin text-amber-500" />
                    <p className="font-serif">Carving silhouette...</p>
                </div>
            )}
        </div>
        
        {/* Original reference (small) */}
        <div className="absolute bottom-4 right-4 z-20 w-24 h-24 border-2 border-neutral-800/50 rounded overflow-hidden shadow-lg bg-black group">
             <img src={originalImage} alt="Original" className="w-full h-full object-cover opacity-50 group-hover:opacity-100 transition-opacity" />
             <div className="absolute inset-0 flex items-center justify-center bg-black/60 opacity-0 group-hover:opacity-100 transition-opacity">
                <span className="text-xs text-white font-medium">Original</span>
             </div>
        </div>
      </div>
    </motion.div>
  );
}
