import React, { useState } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import { Volume2, Sparkles, CheckCircle2, AlertTriangle, XCircle, HelpCircle } from 'lucide-react';
import { IWord, SrsFeedbackType } from '@twen-learning/shared';

interface FramerFlashcardProps {
  word: IWord;
  onSwipe: (feedback: SrsFeedbackType) => void;
}

export const FramerFlashcard: React.FC<FramerFlashcardProps> = ({ word, onSwipe }) => {
  const [isFlipped, setIsFlipped] = useState(false);
  const [direction, setDirection] = useState<'left' | 'right' | null>(null);

  const handleFlip = () => {
    setIsFlipped(!isFlipped);
  };

  const handleAction = (feedback: SrsFeedbackType) => {
    setDirection(feedback === 'forgot' ? 'left' : 'right');
    setTimeout(() => {
      onSwipe(feedback);
      setIsFlipped(false);
      setDirection(null);
    }, 300);
  };

  // Text-to-speech built-in browser engine for maximum audio premium feel
  const playAudio = (text: string) => {
    if ('speechSynthesis' in window) {
      const utterance = new SpeechSynthesisUtterance(text);
      utterance.lang = 'en-US';
      utterance.rate = 0.9;
      window.speechSynthesis.speak(utterance);
    }
  };

  const cardVariants = {
    enter: (dir: 'left' | 'right' | null) => ({
      x: dir === 'right' ? 350 : dir === 'left' ? -350 : 0,
      opacity: 0,
      scale: 0.92,
    }),
    center: {
      x: 0,
      opacity: 1,
      scale: 1,
      transition: {
        type: 'spring',
        stiffness: 300,
        damping: 24,
      }
    },
    exit: (dir: 'left' | 'right' | null) => ({
      x: dir === 'right' ? 350 : dir === 'left' ? -350 : 0,
      opacity: 0,
      scale: 0.92,
      transition: { duration: 0.25 }
    })
  };

  return (
    <div className="flex flex-col items-center justify-center w-full max-w-md mx-auto space-y-8">
      {/* 3D ROTATABLE FLASHCARD */}
      <AnimatePresence mode="wait" custom={direction}>
        <motion.div
          key={word.id}
          custom={direction}
          variants={cardVariants}
          initial="enter"
          animate="center"
          exit="exit"
          className="w-full h-[400px] cursor-pointer perspective-1000"
          onClick={handleFlip}
        >
          <motion.div
            className="relative w-full h-full rounded-3xl shadow-xl shadow-slate-200/50 transition-all duration-700 transform-style-3d border border-slate-100 bg-white"
            animate={{ rotateY: isFlipped ? 180 : 0 }}
            transition={{ type: 'spring', stiffness: 140, damping: 20 }}
          >
            {/* FRONT SIDE */}
            <div className={`absolute inset-0 w-full h-full p-8 flex flex-col justify-between rounded-3xl backface-hidden ${isFlipped ? 'pointer-events-none opacity-0' : 'opacity-100'}`}>
              <div className="flex justify-between items-center">
                <span className="text-xs font-black px-3.5 py-1 bg-emerald-50 text-emerald-600 rounded-full border border-emerald-100/50">
                  {word.difficultyLevel}
                </span>
                <span className="text-slate-400 font-extrabold text-[10px] tracking-widest uppercase">Mặt Trước (Front)</span>
              </div>

              <div className="text-center my-auto flex flex-col items-center">
                <h3 className="text-5xl font-black text-slate-800 tracking-tight mb-3 select-none">
                  {word.word}
                </h3>
                <p className="text-lg font-semibold text-slate-400 select-none font-mono tracking-wide mb-6">
                  {word.phonetic}
                </p>
                
                {/* Loa phát âm Lucide */}
                <button
                  onClick={(e) => {
                    e.stopPropagation();
                    playAudio(word.word);
                  }}
                  className="flex items-center gap-2 px-5 py-3 bg-emerald-500 hover:bg-emerald-600 text-white rounded-full font-black text-sm shadow-md shadow-emerald-500/20 hover:scale-105 active:scale-95 transition-all"
                >
                  <Volume2 size={18} className="animate-pulse" />
                  <span>Nghe phát âm</span>
                </button>
              </div>

              <div className="text-center text-[10px] font-black text-slate-400 uppercase tracking-widest flex items-center justify-center gap-1.5">
                <HelpCircle size={12} />
                <span>Chạm nhẹ để xem định nghĩa</span>
              </div>
            </div>

            {/* BACK SIDE */}
            <div 
              className={`absolute inset-0 w-full h-full p-8 flex flex-col justify-between rounded-3xl backface-hidden bg-gradient-to-b from-white to-emerald-50/10 ${isFlipped ? 'opacity-100' : 'pointer-events-none opacity-0'}`}
              style={{ transform: 'rotateY(180deg)' }}
            >
              <div className="flex justify-between items-center">
                <span className="text-xs font-black px-3.5 py-1 bg-blue-50 text-blue-600 rounded-full border border-blue-100/50 uppercase">
                  {word.partOfSpeech}
                </span>
                <span className="text-slate-400 font-extrabold text-[10px] tracking-widest uppercase">Mặt Sau (Back)</span>
              </div>

              <div className="text-center my-auto space-y-6">
                <div>
                  <h4 className="text-3xl font-black text-emerald-500 mb-2 select-none leading-none">
                    {word.meaningVi}
                  </h4>
                  {word.definitionEn && (
                    <p className="text-sm font-semibold text-slate-500 max-w-xs mx-auto leading-relaxed select-none">
                      {word.definitionEn}
                    </p>
                  )}
                </div>

                <div className="bg-slate-50 border border-slate-100/80 rounded-2xl p-4 text-left shadow-inner">
                  <p className="text-[9px] font-extrabold text-slate-400 uppercase tracking-widest mb-1.5 flex items-center gap-1">
                    📖 Ví dụ đời thường:
                  </p>
                  <p className="text-sm font-bold text-slate-800 italic leading-snug">
                    "{word.exampleEn}"
                  </p>
                  <p className="text-xs font-medium text-slate-400 mt-1 leading-normal">
                    {word.exampleVi}
                  </p>
                </div>
              </div>

              <div className="text-center text-[10px] font-black text-slate-400 uppercase tracking-widest">
                💡 Bấm các đánh giá SRS bên dưới
              </div>
            </div>
          </motion.div>
        </motion.div>
      </AnimatePresence>

      {/* HORIZONTAL SRS GRADING CONTROL PANEL BELOW CARD */}
      <div className="w-full grid grid-cols-4 gap-2.5">
        <button
          onClick={() => handleAction('forgot')}
          className="flex flex-col items-center justify-center py-3 px-1.5 bg-rose-50 hover:bg-rose-100 border border-rose-100 text-rose-600 rounded-2xl hover:scale-105 active:scale-95 transition-all shadow-sm"
        >
          <XCircle size={20} className="mb-1" />
          <span className="text-[10px] font-black uppercase">Quên</span>
        </button>

        <button
          onClick={() => handleAction('hard')}
          className="flex flex-col items-center justify-center py-3 px-1.5 bg-amber-50 hover:bg-amber-100 border border-amber-100 text-amber-600 rounded-2xl hover:scale-105 active:scale-95 transition-all shadow-sm"
        >
          <AlertTriangle size={20} className="mb-1" />
          <span className="text-[10px] font-black uppercase">Khó</span>
        </button>

        <button
          onClick={() => handleAction('easy')}
          className="flex flex-col items-center justify-center py-3 px-1.5 bg-emerald-50 hover:bg-emerald-100 border border-emerald-100 text-emerald-600 rounded-2xl hover:scale-105 active:scale-95 transition-all shadow-sm"
        >
          <CheckCircle2 size={20} className="mb-1" />
          <span className="text-[10px] font-black uppercase">Nhớ tốt</span>
        </button>

        <button
          onClick={() => handleAction('super')}
          className="flex flex-col items-center justify-center py-3 px-1.5 bg-purple-50 hover:bg-purple-100 border border-purple-100 text-purple-600 rounded-2xl hover:scale-105 active:scale-95 transition-all shadow-sm"
        >
          <Sparkles size={20} className="mb-1" />
          <span className="text-[10px] font-black uppercase">Mộc thuộc</span>
        </button>
      </div>
    </div>
  );
};

export default FramerFlashcard;
