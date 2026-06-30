import React, { useEffect, useRef } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import { CheckCircle2, AlertCircle } from 'lucide-react';
import { IWordReview, SessionStatus, GameType } from './types';

interface AnswerBannerProps {
  status: SessionStatus;
  gameType: GameType;
  textInput: string;
  selectedOption: string | null;
  currentWord: IWordReview;
  responseTime: number;
  punishInput: string;
  setPunishInput: (val: string) => void;
  onSubmit: () => void;
  onPunishSubmit: (e: React.FormEvent) => void;
  isSubmitting: boolean;
  getFSRSRatingDetails: (time: number) => { label: string; xp: number; color: string };
}

export const AnswerBanner: React.FC<AnswerBannerProps> = ({
  status,
  gameType,
  textInput,
  selectedOption,
  currentWord,
  responseTime,
  punishInput,
  setPunishInput,
  onSubmit,
  onPunishSubmit,
  isSubmitting,
  getFSRSRatingDetails,
}) => {
  const punishInputRef = useRef<HTMLInputElement>(null);

  // Tự động focus vào ô gõ phạt nếu trả lời sai
  useEffect(() => {
    if (status === 'incorrect' && punishInputRef.current) {
      punishInputRef.current.focus();
    }
  }, [status]);

  const rating = getFSRSRatingDetails(responseTime);

  return (
    <div className="mt-8 w-full">
      <AnimatePresence mode="wait">
        {status === 'answering' && (
          <motion.button
            key="submit-btn"
            initial={{ opacity: 0, y: 10 }}
            animate={{ opacity: 1, y: 0 }}
            exit={{ opacity: 0, y: -10 }}
            onClick={onSubmit}
            disabled={
              isSubmitting ||
              ((gameType === 1 || gameType === 3) && !textInput.trim()) ||
              (gameType === 2 && !selectedOption)
            }
            className="w-full bg-slate-800 hover:bg-slate-900 text-white font-black text-md py-4 rounded-2xl shadow-lg disabled:opacity-40 disabled:hover:bg-slate-800 active:scale-[0.98] transition-all duration-150"
          >
            {isSubmitting ? 'Đang chấm điểm...' : 'Xác nhận ➔'}
          </motion.button>
        )}

        {status === 'correct' && (
          <motion.div
            key="correct-banner"
            initial={{ opacity: 0, scale: 0.95 }}
            animate={{ opacity: 1, scale: 1 }}
            exit={{ opacity: 0, scale: 0.95 }}
            className={`w-full flex items-center gap-3 p-4 border rounded-2xl ${rating.color}`}
          >
            <CheckCircle2 className="w-6 h-6 shrink-0" />
            <div className="text-left">
              <span className="font-black text-sm block tracking-tight">
                {rating.label}
              </span>
              <span className="text-[10px] font-bold block opacity-85">
                +{rating.xp} XP • Phản hồi: {responseTime.toFixed(1)}s
              </span>
            </div>
          </motion.div>
        )}

        {status === 'incorrect' && (
          <motion.div
            key="incorrect-banner"
            initial={{ opacity: 0, scale: 0.95 }}
            animate={{ opacity: 1, scale: 1 }}
            className="w-full bg-red-50 border border-red-200 text-red-800 p-5 rounded-2xl text-left"
          >
            <div className="flex items-center gap-2 mb-3">
              <AlertCircle className="w-5 h-5 text-red-500 shrink-0" />
              <span className="font-black text-sm tracking-tight">Chưa chính xác!</span>
            </div>
            <p className="text-xs font-semibold text-red-700/90 leading-relaxed mb-4">
              Đáp án đúng là: <strong className="text-sm font-black underline decoration-red-400 uppercase">{currentWord.word}</strong>
            </p>
            
            {/* Ô gõ lại trừng phạt */}
            <form onSubmit={onPunishSubmit} className="space-y-3">
              <span className="text-[10px] font-black text-red-500 block uppercase tracking-wider">
                Viết lại từ vựng để sửa sai và tiếp tục:
              </span>
              <div className="flex gap-2">
                <input
                  ref={punishInputRef}
                  type="text"
                  placeholder={`Gõ lại chính xác: "${currentWord.word}"`}
                  value={punishInput}
                  onChange={(e) => setPunishInput(e.target.value)}
                  autoFocus
                  className="grow border-2 border-red-200 bg-white text-sm font-extrabold focus:border-red-500 focus:ring-4 focus:ring-red-500/10 outline-none p-3 rounded-xl transition-all"
                />
                <button
                  type="submit"
                  disabled={punishInput.trim().toLowerCase() !== currentWord.word.trim().toLowerCase()}
                  className="bg-red-500 text-white font-black text-xs px-4 rounded-xl hover:bg-red-600 disabled:opacity-40 transition-colors shrink-0"
                >
                  Sửa ➔
                </button>
              </div>
            </form>
          </motion.div>
        )}
      </AnimatePresence>
    </div>
  );
};

export default AnswerBanner;
