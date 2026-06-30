import React, { useEffect, useRef } from 'react';
import { motion } from 'framer-motion';
import { Check } from 'lucide-react';
import { IWordReview, SessionStatus } from './types';

interface MultipleChoiceGameProps {
  currentWord: IWordReview;
  options: string[];
  selectedOption: string | null;
  setSelectedOption: (val: string) => void;
  status: SessionStatus;
  textInput?: string;
  setTextInput?: (val: string) => void;
}

export const MultipleChoiceGame: React.FC<MultipleChoiceGameProps> = ({
  currentWord,
  options,
  selectedOption,
  setSelectedOption,
  status,
  textInput = '',
  setTextInput,
}) => {
  const inputRef = useRef<HTMLInputElement>(null);

  // Auto-focus ô nhập luyện viết khi chọn sai
  useEffect(() => {
    if (status === 'incorrect' && inputRef.current) {
      inputRef.current.focus();
    }
  }, [status]);

  // Ẩn từ trong câu ví dụ bằng dấu ___ (Hỗ trợ tiền tố, biến thể s/es/ed/ing/er...)
  const getSentenceWithBlank = (sentence: string, word: string) => {
    if (!sentence) return '';
    const cleanWord = word.trim().toLowerCase();
    if (!cleanWord) return sentence;

    // 1. Thử khớp chính xác hoặc kèm hậu tố cơ bản (s, es, ed, ing, er...)
    const exactRegex = new RegExp(`\\b${cleanWord}(s|es|ed|ing|er|ers)?\\b`, 'gi');
    let replaced = sentence.replace(exactRegex, '___');
    if (replaced !== sentence) return replaced;

    // 2. Thử khớp tiền tố chung (dùng cho trường hợp từ trong câu là từ con/biến thể khác gốc, ví dụ: sentence có "Scan" nhưng word là "Scanner")
    if (cleanWord.length >= 3) {
      const prefixLength = Math.max(3, Math.min(4, cleanWord.length - 2));
      const prefix = cleanWord.substring(0, prefixLength);
      const prefixRegex = new RegExp(`\\b${prefix}[a-z]*\\b`, 'gi');
      replaced = sentence.replace(prefixRegex, '___');
      if (replaced !== sentence) return replaced;
    }

    // 3. Fallback: Nếu không khớp bằng regex, thử tìm kiếm chuỗi con đơn giản
    const index = sentence.toLowerCase().indexOf(cleanWord);
    if (index !== -1) {
      return (
        sentence.substring(0, index) +
        '___' +
        sentence.substring(index + word.length)
      );
    }

    // 4. Fallback cuối cùng: Thử tìm kiếm với các từ con (sub-word) của cleanWord
    if (cleanWord.length >= 5) {
      for (let len = cleanWord.length - 1; len >= 4; len--) {
        const sub = cleanWord.substring(0, len);
        const subRegex = new RegExp(`\\b${sub}[a-z]*\\b`, 'gi');
        replaced = sentence.replace(subRegex, '___');
        if (replaced !== sentence) return replaced;
      }
    }

    return sentence;
  };

  const isPrefixCorrect = textInput.length > 0 &&
    currentWord.word.toLowerCase().startsWith(textInput.toLowerCase());
  const isExactlyCorrect = textInput.trim().toLowerCase() === currentWord.word.trim().toLowerCase();

  const inputStyle = isExactlyCorrect
    ? 'bg-emerald-50/20 border-emerald-500 text-emerald-800 focus:ring-emerald-500/20'
    : isPrefixCorrect
      ? 'bg-amber-50/10 border-amber-400 text-slate-800 focus:ring-amber-500/10'
      : 'bg-rose-50/10 border-rose-400 text-rose-900 focus:ring-rose-500/10';

  return (
    <div className="w-full text-center flex flex-col">
      <div className="text-[10px] font-extrabold tracking-wider text-slate-400 uppercase mb-1.5">
        CHỌN TỪ ĐIỀN VÀO CHỖ TRỐNG
      </div>
      
      <h2 className="text-xs md:text-sm font-bold text-slate-700 leading-relaxed max-w-lg mx-auto bg-slate-50/50 p-2.5 border border-slate-100 rounded-xl w-full">
        "{getSentenceWithBlank(currentWord.example_en, currentWord.word)}"
      </h2>

      {currentWord.example_vi && status !== 'answering' && (
        <p className="text-[11px] text-slate-500 italic mt-1.5 animate-fade-in">
          Nghĩa Việt: {currentWord.example_vi}
        </p>
      )}

      {status === 'incorrect' ? (
        // Nếu trả lời sai, ẩn danh sách lựa chọn trắc nghiệm và hiện ô luyện viết lại ở cột trái
        <div className="mt-4 w-full relative">
          <input
            ref={inputRef}
            type="text"
            placeholder="Gõ lại chính xác từ vựng..."
            value={textInput}
            onChange={(e) => setTextInput?.(e.target.value)}
            className={`w-full px-4 py-3 border-2 rounded-2xl text-center text-base md:text-lg font-bold outline-none transition-all duration-200 ${inputStyle}`}
          />
          <div className="mt-3 text-xs font-black text-rose-500 uppercase tracking-wider animate-pulse">
            Nhập lại đúng: "{currentWord.word}"
          </div>
        </div>
      ) : (
        // Hiển thị 4 phương án trắc nghiệm khi bình thường hoặc trả lời đúng
        <div className="mt-3 space-y-2 w-full text-left">
          {options.map((option, index) => {
            const label = String.fromCharCode(65 + index); // A, B, C, D
            const isSelected = selectedOption === option;
            let btnStyle = 'border-slate-100 bg-white hover:border-emerald-300 hover:bg-emerald-50/10 text-slate-600';

            if (status !== 'answering') {
              const isCorrectOption = option.trim().toLowerCase() === currentWord.word.trim().toLowerCase();
              if (isCorrectOption) {
                btnStyle = 'border-emerald-500 bg-emerald-50/50 text-emerald-700 font-extrabold ring-4 ring-emerald-500/10';
              } else if (isSelected) {
                btnStyle = 'border-rose-400 bg-rose-50 text-rose-800';
              } else {
                btnStyle = 'border-slate-100 opacity-40 text-slate-400 bg-slate-50/30';
              }
            } else if (isSelected) {
              btnStyle = 'border-emerald-500 bg-emerald-500 text-white font-extrabold shadow-lg shadow-emerald-100';
            }

            return (
              <motion.button
                key={index}
                whileTap={{ scale: status === 'answering' ? 0.98 : 1 }}
                onClick={() => status === 'answering' && setSelectedOption(option)}
                disabled={status !== 'answering'}
                className={`w-full p-2.5 md:p-3 border-2 rounded-xl flex items-center justify-between text-xs md:text-sm font-semibold transition-all text-left ${btnStyle}`}
              >
                <div className="flex items-center gap-2.5">
                  <span className={`w-5 h-5 flex items-center justify-center rounded-md text-[10px] font-black transition-colors ${
                    isSelected && status === 'answering' ? 'bg-white/20 text-white' : 'bg-slate-100 text-slate-400'
                  }`}>
                    {label}
                  </span>
                  <span className="tracking-tight">{option}</span>
                </div>
                {status !== 'answering' && option.trim().toLowerCase() === currentWord.word.trim().toLowerCase() && (
                  <Check className="w-3.5 h-3.5 text-emerald-500 shrink-0 ml-2" />
                )}
              </motion.button>
            );
          })}
        </div>
      )}
    </div>
  );
};

export default MultipleChoiceGame;
