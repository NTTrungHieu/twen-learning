import React, { useState, useRef } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import { Volume2 } from 'lucide-react';

interface AudioPlayerProps {
  audioUrl: string;
}

export const AudioPlayer: React.FC<AudioPlayerProps> = ({ audioUrl }) => {
  const [isPlaying, setIsPlaying] = useState(false);
  const audioRef = useRef<HTMLAudioElement | null>(null);

  const handlePlay = () => {
    if (!audioUrl) return;
    setIsPlaying(true);
    if (!audioRef.current) {
      audioRef.current = new Audio(audioUrl);
      audioRef.current.onended = () => setIsPlaying(false);
    }
    audioRef.current.currentTime = 0;
    audioRef.current.play().catch((err) => {
      console.error('Không thể phát âm thanh:', err);
      setIsPlaying(false);
    });
  };

  if (!audioUrl) {
    return (
      <button
        type="button"
        disabled
        className="p-2.5 rounded-full bg-slate-100 text-slate-300 cursor-not-allowed opacity-40 transition-all flex items-center justify-center"
        title="Không có tệp phát âm chuẩn bản xứ"
      >
        <Volume2 size={16} />
      </button>
    );
  }

  return (
    <div className="relative flex items-center justify-center">
      <AnimatePresence>
        {isPlaying && (
          <motion.span
            initial={{ scale: 0.8, opacity: 0.5 }}
            animate={{ scale: 1.8, opacity: 0 }}
            exit={{ scale: 1.8, opacity: 0 }}
            transition={{ duration: 1, repeat: Infinity, ease: 'easeOut' }}
            className="absolute inset-0 bg-emerald-400/30 rounded-full"
          />
        )}
      </AnimatePresence>
      <button
        type="button"
        onClick={handlePlay}
        className={`relative z-10 p-2.5 rounded-full transition-all flex items-center justify-center ${
          isPlaying
            ? 'bg-emerald-500 text-white scale-110 shadow-lg shadow-emerald-500/30'
            : 'bg-emerald-50 text-emerald-600 hover:bg-emerald-100 hover:scale-105 active:scale-95'
        }`}
        title="Phát âm thanh bản xứ"
      >
        <Volume2 size={16} className={isPlaying ? 'animate-pulse' : ''} />
      </button>
    </div>
  );
};

export default AudioPlayer;
