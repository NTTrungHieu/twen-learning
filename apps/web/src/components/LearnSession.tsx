import React, { useState, useEffect } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import { ArrowLeft, Volume2, Sparkles, Loader2 } from 'lucide-react';

interface Word {
  id: string;
  word: string;
  phonetic?: string;
  partOfSpeech?: string;
  meaningVi: string;
  definitionEn?: string;
  exampleEn?: string;
  exampleVi?: string;
  isLearned?: boolean;
}

interface LearnSessionProps {
  words: Word[];
  onComplete: () => void;
  onExit: () => void;
  onLearnWord: (wordId: string) => Promise<void>;
}

export const LearnSession: React.FC<LearnSessionProps> = ({
  words,
  onComplete,
  onExit,
  onLearnWord,
}) => {
  const [currentIndex, setCurrentIndex] = useState<number>(0);
  const [isSubmitting, setIsSubmitting] = useState<boolean>(false);
  const [showCelebration, setShowCelebration] = useState<boolean>(false);

  const currentWord = words[currentIndex];

  // Phát âm từ vựng bằng Web Speech API
  const speakWord = (text: string) => {
    if ('speechSynthesis' in window) {
      window.speechSynthesis.cancel(); // Tắt giọng cũ
      const utterance = new SpeechSynthesisUtterance(text);
      utterance.lang = 'en-US';
      utterance.rate = 0.85; // Đọc chậm rãi, rõ ràng
      window.speechSynthesis.speak(utterance);
    }
  };

  // Tự động phát âm thanh khi từ mới xuất hiện
  useEffect(() => {
    if (currentWord && !showCelebration) {
      // Đợi hiệu ứng chuyển cảnh hoàn thành một chút trước khi đọc
      const timer = setTimeout(() => {
        speakWord(currentWord.word);
      }, 350);
      return () => clearTimeout(timer);
    }
  }, [currentIndex, showCelebration]);

  // Xử lý nạp từ và qua từ tiếp theo
  const handleNext = async () => {
    if (isSubmitting) return;
    setIsSubmitting(true);

    try {
      // Gọi API nạp từ gửi lên backend
      await onLearnWord(currentWord.id);

      // Chuyển sang từ tiếp theo
      if (currentIndex < words.length - 1) {
        setCurrentIndex((prev) => prev + 1);
      } else {
        // Hết từ -> Kích hoạt màn hình chúc mừng
        setShowCelebration(true);
        triggerConfetti();
      }
    } catch (error) {
      console.error('Lỗi khi nạp học từ:', error);
    } finally {
      setIsSubmitting(false);
    }
  };

  // Kích hoạt pháo hoa ăn mừng bằng canvas-confetti
  const triggerConfetti = () => {
    import('canvas-confetti').then((module) => {
      const confetti = module.default;
      confetti({
        particleCount: 150,
        spread: 85,
        origin: { y: 0.5 },
        colors: ['#10b981', '#06b6d4', '#f59e0b', '#ec4899'],
      });
    });
  };

  if (showCelebration) {
    const futureDate = new Date();
    futureDate.setHours(futureDate.getHours() + 1);
    const hours = String(futureDate.getHours()).padStart(2, '0');
    const minutes = String(futureDate.getMinutes()).padStart(2, '0');
    const day = String(futureDate.getDate()).padStart(2, '0');
    const month = String(futureDate.getMonth() + 1).padStart(2, '0');
    const specificTimeText = `Sau 1 giờ (${hours}:${minutes} - ${day}/${month})`;

    return (
      <div className="w-full flex items-center justify-center py-6 animate-fade-in text-left">
        <motion.div
          initial={{ opacity: 0, scale: 0.95 }}
          animate={{ opacity: 1, scale: 1 }}
          className="bg-white border border-slate-100 shadow-2xl rounded-3xl p-8 max-w-lg w-full text-center space-y-6 relative overflow-hidden"
        >
          {/* Vòng tròn sáng chói */}
          <div className="absolute inset-0 bg-gradient-to-b from-emerald-50/50 to-transparent pointer-events-none" />
          
          <div className="w-20 h-20 bg-emerald-500/10 text-emerald-600 rounded-full flex items-center justify-center mx-auto shadow-inner relative z-10">
            <Sparkles className="w-10 h-10 animate-bounce text-emerald-500" />
          </div>

          <div className="space-y-2 relative z-10">
            <h3 className="text-2xl font-black text-slate-800 tracking-tight leading-snug">
              Tuyệt vời quá!
            </h3>
            <p className="text-sm font-semibold text-slate-500 leading-relaxed">
              Bạn đã nạp thành công bộ từ vựng mới vào tiến trình ôn tập khoảng cách (SRS)!
            </p>
          </div>

          {/* Hộp thống kê nhỏ */}
          <div className="bg-slate-50/80 border border-slate-100 rounded-2xl p-4 grid grid-cols-2 gap-4 relative z-10">
            <div className="text-center border-r border-slate-150">
              <span className="text-[10px] font-bold text-slate-400 uppercase tracking-widest block">Đã nạp học</span>
              <span className="text-2xl font-black text-slate-800 tabular-nums">{words.length} từ</span>
            </div>
            <div className="text-center">
              <span className="text-[10px] font-bold text-slate-400 uppercase tracking-widest block">Thời gian ôn lại</span>
              <span className="text-xs font-black text-emerald-600 block mt-1.5">{specificTimeText}</span>
            </div>
          </div>

          <button
            onClick={onComplete}
            className="w-full py-4 bg-slate-800 hover:bg-slate-900 text-white font-black text-md rounded-2xl shadow-xl transition-all hover:scale-[1.01] active:scale-[0.99] relative z-10 uppercase tracking-wider"
          >
            Hoàn thành học tập ➔
          </button>
        </motion.div>
      </div>
    );
  }

  return (
    <div className="w-full mx-auto flex flex-col space-y-4 text-left max-w-4xl">
      {/* 1. Header điều khiển */}
      <div className="flex justify-between items-center bg-white border border-slate-100 shadow-md px-5 py-3 rounded-2xl shrink-0">
        <button
          onClick={onExit}
          className="flex items-center space-x-1.5 text-slate-500 hover:text-slate-700 font-extrabold text-[12px] transition-colors group"
        >
          <ArrowLeft className="w-4 h-4 group-hover:-translate-x-0.5 transition-transform" />
          <span>Thoát trình học</span>
        </button>

        <div className="flex items-center space-x-2">
          <span className="px-3 py-1 bg-slate-50 border border-slate-100 rounded-xl text-[10px] font-black text-slate-500 tabular-nums shadow-inner uppercase tracking-wider">
            Đang học: {currentIndex + 1} / {words.length} từ
          </span>
        </div>

        <div className="w-20 opacity-0 pointer-events-none" /> {/* Giữ cân bằng cho flex */}
      </div>

      {/* 2. Thanh Tiến trình (Progress Bar) */}
      <div className="w-full bg-slate-100 h-2.5 rounded-full overflow-hidden shadow-inner shrink-0">
        <div
          className="bg-gradient-to-r from-emerald-500 via-teal-400 to-emerald-600 h-full rounded-full transition-all duration-300"
          style={{ width: `${((currentIndex + 1) / words.length) * 100}%` }}
        />
      </div>

      {/* 3. Khung chứa chống tràn Slide-by-Slide */}
      <div className="w-full bg-white border border-slate-100/80 shadow-2xl shadow-slate-100 rounded-3xl p-6 md:p-8 flex flex-col mx-auto h-[650px] max-w-4xl relative overflow-hidden shrink-0">
        
        {/* Phần thân chia 2 cột */}
        <div className="grid grid-cols-1 md:grid-cols-12 gap-8 flex-1 min-h-0 items-center w-full">
          
          {/* Cột trái: Thẻ bài tương tác (Flashcard) */}
          <div className="md:col-span-5 flex flex-col justify-center items-center h-full min-h-0">
            <AnimatePresence mode="wait">
              <motion.div
                key={currentWord.id}
                initial={{ opacity: 0, scale: 0.95, rotateY: -15 }}
                animate={{ opacity: 1, scale: 1, rotateY: 0 }}
                exit={{ opacity: 0, scale: 0.95, rotateY: 15 }}
                transition={{ duration: 0.3 }}
                onClick={() => speakWord(currentWord.word)}
                className="w-full bg-white border-2 border-slate-100 rounded-3xl p-6 shadow-md text-center cursor-pointer hover:shadow-xl hover:border-emerald-200 hover:scale-[1.01] transition-all flex flex-col items-center justify-center h-64 relative group"
              >
                {/* Viền sáng lung linh của thẻ khi hover */}
                <div className="absolute inset-0 border border-emerald-500/0 group-hover:border-emerald-500/10 rounded-3xl transition-all pointer-events-none" />

                <span className="px-2.5 py-0.5 bg-emerald-50 border border-emerald-100 text-emerald-700 text-[9px] rounded font-black uppercase tracking-wider absolute top-4">
                  Từ mới cần nạp
                </span>

                <h2 className="text-3xl md:text-4xl font-black text-slate-950 tracking-tight break-words mb-2 uppercase selection:bg-emerald-100">
                  {currentWord.word}
                </h2>
                
                {currentWord.phonetic && (
                  <p className="text-slate-600 font-mono text-sm tracking-wide bg-slate-50 border border-slate-100/80 px-2.5 py-1 rounded-xl mb-6">
                    /{currentWord.phonetic.replace(/^\/|\/$/g, '')}/
                  </p>
                )}

                <div className="w-12 h-12 bg-emerald-50 text-emerald-600 group-hover:bg-emerald-500 group-hover:text-white rounded-full flex items-center justify-center shadow-sm group-hover:shadow-lg transition-all duration-200">
                  <Volume2 className="w-5 h-5 group-hover:scale-110 transition-transform" />
                </div>
              </motion.div>
            </AnimatePresence>
          </div>

          {/* Cột phải: Khối kiến thức sắc nét */}
          <div className="md:col-span-7 h-full flex flex-col min-h-0 relative">
            <AnimatePresence mode="wait">
              <motion.div
                key={currentWord.id}
                initial={{ opacity: 0, x: 15 }}
                animate={{ opacity: 1, x: 0 }}
                exit={{ opacity: 0, x: -15 }}
                transition={{ duration: 0.3 }}
                className="bg-slate-50 p-6 rounded-2xl border border-slate-100 flex-1 overflow-y-auto min-w-0 text-left space-y-5 shadow-inner"
              >
                {/* 1. Nghĩa tiếng Việt */}
                <div className="space-y-1">
                  <span className="text-xs font-bold text-slate-500 uppercase tracking-wide block">
                    Nghĩa tiếng Việt
                  </span>
                  <p className="text-lg font-bold text-slate-900 border-l-4 border-emerald-500 pl-3">
                    {currentWord.meaningVi}
                  </p>
                </div>

                {/* 2. Định nghĩa tiếng Anh (nếu có) */}
                {currentWord.definitionEn && (
                  <div className="space-y-1 pt-1">
                    <span className="text-xs font-bold text-slate-500 uppercase tracking-wide block">
                      Định nghĩa tiếng Anh
                    </span>
                    <p className="text-sm text-slate-800 font-semibold leading-relaxed">
                      {currentWord.definitionEn}
                    </p>
                  </div>
                )}

                {/* 3. Ví dụ minh họa (nếu có) */}
                {currentWord.exampleEn && (
                  <div className="space-y-2 pt-1">
                    <span className="text-xs font-bold text-slate-500 uppercase tracking-wide block">
                      Ví dụ minh họa
                    </span>
                    <div className="bg-white border border-slate-150 rounded-2xl p-4 shadow-sm space-y-1.5">
                      <p className="text-sm text-slate-800 font-semibold leading-relaxed">
                        "{currentWord.exampleEn}"
                      </p>
                      {currentWord.exampleVi && (
                        <p className="text-sm text-slate-600 font-semibold leading-relaxed border-t border-slate-100 pt-1.5 mt-1.5 italic">
                          {currentWord.exampleVi}
                        </p>
                      )}
                    </div>
                  </div>
                )}
              </motion.div>
            </AnimatePresence>
          </div>

        </div>

        {/* 4. Sticky Action Button ở Đáy */}
        <div className="border-t border-slate-100 pt-4 mt-4 shrink-0">
          <button
            onClick={handleNext}
            disabled={isSubmitting}
            className="w-full py-4 bg-emerald-600 hover:bg-emerald-700 text-white font-black text-lg tracking-wide rounded-2xl shadow-lg hover:shadow-xl active:scale-[0.99] transition-all flex items-center justify-center space-x-2 focus:outline-none focus:ring-4 focus:ring-emerald-500/20"
          >
            {isSubmitting ? (
              <>
                <Loader2 className="animate-spin text-white w-5 h-5 mr-1" />
                <span>Đang nạp từ vựng vào SRS...</span>
              </>
            ) : (
              <span>TÔI ĐÃ HIỂU, TIẾP TỤC →</span>
            )}
          </button>
        </div>

      </div>
    </div>
  );
};

export default LearnSession;
