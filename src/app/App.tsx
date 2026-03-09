import React, { useState } from 'react';
import { UploadZone } from './components/UploadZone';
import { Workspace } from './components/Workspace';
import { motion, AnimatePresence } from 'motion/react';
import { Scissors } from 'lucide-react';

export default function App() {
  const [sheetUrl, setSheetUrl] = useState<string | null>(null);

  const handleReset = () => {
    setSheetUrl(null);
  };

  return (
    <div className="min-h-screen bg-neutral-950 text-neutral-100 font-sans selection:bg-amber-900 selection:text-amber-100 overflow-x-hidden flex flex-col">
      {/* Decorative Top Border */}
      <div className="w-full h-1 bg-gradient-to-r from-neutral-900 via-amber-600 to-neutral-900" />

      <header className="py-8 px-6 flex flex-col items-center justify-center space-y-2 relative z-10">
        <motion.div
          initial={{ opacity: 0, y: -20 }}
          animate={{ opacity: 1, y: 0 }}
          className="flex items-center gap-4"
        >
          <div className="p-2 bg-amber-500/10 rounded-full border border-amber-500/20 shadow-[0_0_15px_rgba(245,158,11,0.2)]">
            <Scissors className="w-6 h-6 text-amber-500 transform -rotate-45" />
          </div>
          <h1 className="text-3xl font-serif text-white tracking-widest drop-shadow-[0_2px_4px_rgba(0,0,0,0.8)]">
            REINIGER
          </h1>
        </motion.div>
        
        <p className="text-neutral-500 text-xs tracking-[0.2em] uppercase font-medium">
            Puppet Sheet Extraction Studio
        </p>
      </header>

      <main className="flex-1 w-full px-4 pb-12 relative z-10 flex flex-col items-center">
        <AnimatePresence mode="wait">
          {!sheetUrl ? (
            <motion.div
              key="upload"
              initial={{ opacity: 0, scale: 0.95 }}
              animate={{ opacity: 1, scale: 1 }}
              exit={{ opacity: 0, scale: 1.05 }}
              transition={{ duration: 0.4 }}
              className="mt-12 w-full max-w-2xl"
            >
              <UploadZone onImageSelected={setSheetUrl} />
              
              <div className="mt-8 text-center text-neutral-400 space-y-2 max-w-lg mx-auto">
                 <p className="font-serif italic text-lg text-neutral-300">"Feed it a sheet of limbs, heads, and torsos."</p>
                 <p className="text-sm">Upload a PNG or SVG cutout sheet. Our arcane algorithms will detect discrete pieces automatically, or you can wield the magic lasso to cut them yourself.</p>
              </div>
            </motion.div>
          ) : (
            <motion.div
              key="workspace"
              initial={{ opacity: 0, y: 20 }}
              animate={{ opacity: 1, y: 0 }}
              exit={{ opacity: 0 }}
              transition={{ duration: 0.5 }}
              className="w-full"
            >
              <Workspace sheetUrl={sheetUrl} onReset={handleReset} />
            </motion.div>
          )}
        </AnimatePresence>
      </main>

      {/* Global checkered background style for transparency visualization */}
      <style>{`
        .checkered-bg {
          background-image: 
            linear-gradient(45deg, #1f1f1f 25%, transparent 25%), 
            linear-gradient(-45deg, #1f1f1f 25%, transparent 25%), 
            linear-gradient(45deg, transparent 75%, #1f1f1f 75%), 
            linear-gradient(-45deg, transparent 75%, #1f1f1f 75%);
          background-size: 20px 20px;
          background-position: 0 0, 0 10px, 10px -10px, -10px 0px;
        }
      `}</style>

      {/* Background Ambience */}
      <div className="fixed inset-0 pointer-events-none z-0">
        {/* Subtle grain */}
        <div 
          className="absolute inset-0 opacity-[0.02] mix-blend-overlay"
          style={{
             backgroundImage: `url("data:image/svg+xml,%3Csvg viewBox='0 0 200 200' xmlns='http://www.w3.org/2000/svg'%3E%3Cfilter id='noiseFilter'%3E%3CfeTurbulence type='fractalNoise' baseFrequency='0.65' numOctaves='3' stitchTiles='stitch'/%3E%3C/filter%3E%3Crect width='100%25' height='100%25' filter='url(%23noiseFilter)'/%3E%3C/svg%3E")`
          }}
        />
        <div className="absolute inset-0 bg-[radial-gradient(circle_at_top,transparent_0%,#0a0a0a_100%)]" />
      </div>
    </div>
  );
}
