import React, { useCallback, useState } from 'react';
import { useDropzone } from 'react-dropzone';
import { motion } from 'motion/react';
import { UploadCloud, Image as ImageIcon } from 'lucide-react';

interface UploadZoneProps {
  onImageSelected: (url: string) => void;
}

export function UploadZone({ onImageSelected }: UploadZoneProps) {
  const [isHovered, setIsHovered] = useState(false);

  const onDrop = useCallback(
    (acceptedFiles: File[]) => {
      const file = acceptedFiles[0];
      if (file) {
        const url = URL.createObjectURL(file);
        onImageSelected(url);
      }
    },
    [onImageSelected]
  );

  const { getRootProps, getInputProps, isDragActive, isDragReject } = useDropzone({
    onDrop,
    accept: {
      'image/*': ['.jpeg', '.jpg', '.png', '.webp'],
    },
    maxFiles: 1,
  });

  return (
    <div
      {...getRootProps()}
      className={`relative flex flex-col items-center justify-center w-full max-w-2xl p-12 mt-8 mx-auto border-2 border-dashed rounded-xl transition-all duration-300 cursor-pointer overflow-hidden group
        ${
          isDragActive
            ? 'border-amber-400 bg-amber-900/10 scale-105'
            : isDragReject
            ? 'border-red-500 bg-red-900/10'
            : 'border-neutral-700 bg-neutral-900 hover:border-amber-500/50 hover:bg-neutral-800'
        }
      `}
      onMouseEnter={() => setIsHovered(true)}
      onMouseLeave={() => setIsHovered(false)}
    >
      <input {...getInputProps()} />

      {/* Decorative corners */}
      <div className="absolute top-0 left-0 w-8 h-8 border-t-2 border-l-2 border-neutral-700 group-hover:border-amber-500 transition-colors pointer-events-none" />
      <div className="absolute top-0 right-0 w-8 h-8 border-t-2 border-r-2 border-neutral-700 group-hover:border-amber-500 transition-colors pointer-events-none" />
      <div className="absolute bottom-0 left-0 w-8 h-8 border-b-2 border-l-2 border-neutral-700 group-hover:border-amber-500 transition-colors pointer-events-none" />
      <div className="absolute bottom-0 right-0 w-8 h-8 border-b-2 border-r-2 border-neutral-700 group-hover:border-amber-500 transition-colors pointer-events-none" />

      <motion.div
        animate={{ y: isDragActive || isHovered ? -10 : 0 }}
        transition={{ type: 'spring', stiffness: 300, damping: 20 }}
        className="flex flex-col items-center gap-6 text-center"
      >
        <div className="relative">
          <div className="absolute inset-0 bg-amber-500/20 rounded-full blur-xl" />
          <div className="relative p-4 rounded-full bg-neutral-800 border border-neutral-700 shadow-xl">
            {isDragActive ? (
              <UploadCloud className="w-12 h-12 text-amber-400" />
            ) : (
              <ImageIcon className="w-12 h-12 text-neutral-400 group-hover:text-amber-300 transition-colors" />
            )}
          </div>
        </div>

        <div className="space-y-2">
          <h3 className="text-2xl font-serif text-neutral-200 tracking-wide">
            {isDragActive ? 'Drop your image here' : 'Summon a subject'}
          </h3>
          <p className="text-neutral-500 max-w-sm mx-auto">
            Drag and drop an image, or click to browse. Images with high contrast or plain backgrounds yield the finest cutouts.
          </p>
        </div>
      </motion.div>
    </div>
  );
}
