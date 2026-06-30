import React, { useEffect, useRef } from 'react';
import { motion } from 'framer-motion';
import { Volume2 } from 'lucide-react';
import { IWordReview, SessionStatus } from './types';

interface DictationGameProps {
  currentWord: IWordReview;
  textInput: string;
  setTextInput: (val: string) => void;
  status: SessionStatus;
  onSubmit: () => void;
  isSubmitting: boolean;
  speakWord: (word: string) => void;
}

export const DictationGame: React.FC<DictationGameProps> = ({
  currentWord,
  textInput,
  setTextInput,
  status,
  onSubmit,
  isSubmitting,
  speakWord,
}) => {
  const inputRef = useRef<HTMLInputElement>(null);

  // Tự động focus và bôi đen khi bắt đầu hoặc trả lời sai để dễ sửa
  useEffect(() => {
    if (status === 'answering') {
      speakWord(currentWord.word);
    }
    if ((status === 'answering' || status === 'incorrect') && inputRef.current) {
      inputRef.current.focus();
      if (status === 'incorrect') {
        inputRef.current.select(); // Bôi đen toàn bộ chữ cũ
      }
    }
  }, [currentWord.word, status]);

  const handleKeyDown = (e: React.KeyboardEvent<HTMLInputElement>) => {
    if (e.key === 'Enter') {
      if (status === 'answering' && textInput.trim() && !isSubmitting) {
        e.preventDefault();
        e.stopPropagation();
        onSubmit();
      }
    }
  };

  const isPrefixCorrect = textInput.length > 0 &&
    currentWord.word.toLowerCase().startsWith(textInput.toLowerCase());
  const isExactlyCorrect = textInput.trim().toLowerCase() === currentWord.word.trim().toLowerCase();

  const inputStyle = status === 'answering'
    ? 'bg-slate-50 border-slate-200 text-slate-800 hover:border-slate-300 focus:border-emerald-500 focus:ring-4 focus:ring-emerald-500/10 focus:bg-white'
    : status === 'correct'
      ? 'bg-slate-100 border-slate-200 text-slate-500 cursor-not-allowed'
      : isExactlyCorrect
        ? 'bg-emerald-50/20 border-emerald-500 text-emerald-800 focus:ring-emerald-500/20'
        : isPrefixCorrect
          ? 'bg-amber-50/10 border-amber-400 text-slate-800 focus:ring-amber-500/10'
          : 'bg-rose-50/10 border-rose-400 text-rose-900 focus:ring-rose-500/10';

  return (
    <div className="w-full text-center">
      <div className="text-[10px] font-extrabold tracking-wider text-slate-400 uppercase mb-2">
        NGHE VIẾT CHÍNH TẢ TỪ VỰNG
      </div>

      <div className="mt-3 flex justify-center">
        <motion.button
          whileHover={{ scale: 1.05 }}
          whileTap={{ scale: 0.95 }}
          onClick={() => speakWord(currentWord.word)}
          className="w-16 h-16 bg-gradient-to-r from-emerald-500 to-teal-500 text-white rounded-full flex items-center justify-center shadow-lg shadow-emerald-500/20 hover:from-emerald-600 hover:to-teal-600 focus:outline-none"
        >
          <Volume2 className="w-7 h-7 animate-pulse" />
        </motion.button>
      </div>



      <div className="mt-4 w-full relative">
        <input
          ref={inputRef}
          type="text"
          placeholder="Nghe và gõ lại từ tiếng Anh..."
          value={textInput}
          onChange={(e) => setTextInput(e.target.value)}
          onKeyDown={handleKeyDown}
          disabled={status === 'correct'}
          className={`w-full px-4 py-3 border-2 rounded-2xl text-center text-base md:text-lg font-bold outline-none transition-all duration-200 ${inputStyle}`}
        />

        {status === 'incorrect' && (
          <div className="mt-3 text-xs font-black text-rose-500 uppercase tracking-wider animate-pulse">
            Nhập lại đúng: "{currentWord.word}"
          </div>
        )}
      </div>
    </div>
  );
};

export default DictationGame;
