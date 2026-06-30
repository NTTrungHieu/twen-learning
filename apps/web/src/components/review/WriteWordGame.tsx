import React, { useEffect, useRef } from 'react';
import { IWordReview, SessionStatus } from './types';

interface WriteWordGameProps {
  currentWord: IWordReview;
  textInput: string;
  setTextInput: (val: string) => void;
  status: SessionStatus;
  onSubmit: () => void;
  isSubmitting: boolean;
}

export const WriteWordGame: React.FC<WriteWordGameProps> = ({
  currentWord,
  textInput,
  setTextInput,
  status,
  onSubmit,
  isSubmitting,
}) => {
  const inputRef = useRef<HTMLInputElement>(null);

  // Tự động focus và bôi đen khi bắt đầu hoặc trả lời sai để dễ sửa
  useEffect(() => {
    if ((status === 'answering' || status === 'incorrect') && inputRef.current) {
      inputRef.current.focus();
      if (status === 'incorrect') {
        inputRef.current.select(); // Bôi đen toàn bộ chữ cũ
      }
    }
  }, [status]);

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
    <div className="w-full text-center flex flex-col justify-center">
      <div className="text-[10px] font-extrabold tracking-wider text-slate-400 uppercase mb-1.5">
        GÕ TỪ VỰNG THEO NGHĨA
      </div>
      
      <h2 className="text-2xl md:text-3xl font-extrabold text-slate-800 mb-1 tracking-tight">
        {currentWord.definition_vi}
      </h2>

      {currentWord.definition_en && (
        <p className="text-[11px] text-slate-500 italic max-w-sm mx-auto leading-relaxed">
          {currentWord.definition_en}
        </p>
      )}

      <div className="mt-4 w-full relative">
        <input
          ref={inputRef}
          type="text"
          placeholder="Nhập từ tiếng Anh..."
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

export default WriteWordGame;
