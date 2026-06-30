import React, { useState, useEffect } from 'react';
import { motion } from 'framer-motion';
import { Trophy, ChevronRight, CheckCircle2, AlertCircle, Bookmark, Volume2, Sparkles } from 'lucide-react';
import confetti from 'canvas-confetti';
import { IWordReview } from './types';

interface ReviewSummaryProps {
  correctCount: number;
  totalWords: number;
  totalXP: number;
  onComplete: () => void;
  words: IWordReview[];
  reviewResults: Record<string, { isCorrect: boolean; nextReview?: Date }>;
  onArchive: (wordId: string, isArchived?: boolean) => Promise<any>;
}

export const ReviewSummary: React.FC<ReviewSummaryProps> = ({
  correctCount,
  totalWords,
  totalXP,
  onComplete,
  words,
  reviewResults,
  onArchive,
}) => {
  const accuracy = totalWords > 0 ? Math.round((correctCount / totalWords) * 100) : 0;
  
  // Quản lý cục bộ danh sách từ đã được đánh dấu "Thuộc lòng" (Archive)
  const [archivedWords, setArchivedWords] = useState<Record<string, boolean>>({});

  // Kích hoạt pháo hoa confetti ăn mừng tinh tế khi tải trang tổng kết
  useEffect(() => {
    // Chỉ bắn đúng 2 cụm nhỏ nhẹ nhàng từ hai góc dưới để chúc mừng tinh tế, tránh bắn liên tục gây rối mắt và ảnh hưởng UX
    confetti({
      particleCount: 35,
      angle: 60,
      spread: 50,
      origin: { x: 0, y: 0.8 },
      colors: ['#10b981', '#14b8a6', '#3b82f6']
    });
    confetti({
      particleCount: 35,
      angle: 120,
      spread: 50,
      origin: { x: 1, y: 0.8 },
      colors: ['#10b981', '#14b8a6', '#3b82f6']
    });
  }, []);

  // Hàm phát âm SpeechSynthesis của trình duyệt
  const speakWord = (wordToSpeak: string) => {
    if ('speechSynthesis' in window) {
      window.speechSynthesis.cancel();
      const utterance = new SpeechSynthesisUtterance(wordToSpeak);
      utterance.lang = 'en-US';
      utterance.rate = 0.9;
      window.speechSynthesis.speak(utterance);
    }
  };

  // Tính khoảng thời gian FSRS thân thiện bằng tiếng Việt
  const getFSRSIntervalText = (wordId: string) => {
    const result = reviewResults[wordId];
    if (!result) return '1 giờ';
    if (!result.nextReview) return result.isCorrect ? '1 ngày' : '1 giờ';

    const diffMs = new Date(result.nextReview).getTime() - Date.now();
    const diffHours = diffMs / (1000 * 60 * 60);

    if (diffHours <= 1.5) {
      return '1 giờ';
    }
    const diffDays = Math.round(diffHours / 24);
    return `${diffDays > 0 ? diffDays : 1} ngày`;
  };

  // Xử lý bật/tắt (toggle) thuộc lòng và hỗ trợ hoàn tác lập tức
  const handleToggleArchive = async (wordId: string) => {
    const isCurrentlyArchived = !!archivedWords[wordId];
    const newStatus = !isCurrentlyArchived;

    // Cập nhật Optimistic UI trước để phản hồi nhanh chóng
    setArchivedWords((prev) => ({
      ...prev,
      [wordId]: newStatus,
    }));

    try {
      await onArchive(wordId, newStatus);
    } catch (error) {
      // Hoàn tác lại state nếu API thất bại
      setArchivedWords((prev) => ({
        ...prev,
        [wordId]: isCurrentlyArchived,
      }));
      console.error('Lỗi khi thay đổi trạng thái thuộc lòng từ vựng:', error);
    }
  };

  const containerVariants = {
    hidden: { opacity: 0 },
    show: {
      opacity: 1,
      transition: { staggerChildren: 0.08 }
    }
  };

  const itemVariants = {
    hidden: { opacity: 0, y: 15 },
    show: { opacity: 1, y: 0, transition: { type: 'spring', stiffness: 100, damping: 15 } }
  };

  return (
    <div className="w-full max-w-3xl flex flex-col space-y-8 animate-fade-in px-2 pb-12">
      {/* Thẻ Header Trophy & Chúc mừng */}
      <motion.div
        initial={{ opacity: 0, scale: 0.95 }}
        animate={{ opacity: 1, scale: 1 }}
        className="w-full bg-white border border-slate-100/80 shadow-xl shadow-slate-100/40 rounded-3xl p-8 text-center relative overflow-hidden"
      >
        <div className="absolute top-0 right-0 w-32 h-32 bg-gradient-to-br from-emerald-100/35 to-teal-100/10 rounded-full blur-3xl" />
        <div className="w-20 h-20 bg-emerald-50 border border-emerald-100 rounded-full flex items-center justify-center mx-auto mb-5 relative z-10">
          <Trophy className="w-10 h-10 text-emerald-500 animate-bounce" />
        </div>
        <h2 className="text-3xl font-black text-slate-800 tracking-tight relative z-10">Tuyệt Vời! 🎉</h2>
        <p className="text-slate-400 font-bold text-sm mt-1 relative z-10">Bạn đã hoàn thành buổi ôn tập hôm nay</p>

        {/* Khối Thống kê chi tiết */}
        <div className="grid grid-cols-2 gap-4 mt-8 relative z-10">
          <div className="bg-slate-50/80 border border-slate-100 p-5 rounded-2xl">
            <span className="text-[10px] font-extrabold text-slate-400 block tracking-wider uppercase">Độ Chính Xác</span>
            <span className="text-3xl font-black text-slate-800 block mt-1">{accuracy}%</span>
            <span className="text-xs text-slate-500 font-semibold mt-1.5 block">
              {correctCount} / {totalWords} từ đúng
            </span>
          </div>
          <div className="bg-emerald-50/45 border border-emerald-100 p-5 rounded-2xl">
            <span className="text-[10px] font-extrabold text-emerald-600 block tracking-wider uppercase">Kinh Nghiệm</span>
            <span className="text-3xl font-black text-emerald-600 block mt-1">+{totalXP} XP</span>
            <span className="text-xs text-emerald-500 font-semibold mt-1.5 block">Thuật toán FSRS Spaced</span>
          </div>
        </div>
      </motion.div>

      {/* Danh sách từ vựng chi tiết kèm kết quả */}
      <div className="space-y-4">
        <div className="flex items-center justify-between px-1">
          <h3 className="text-base font-extrabold text-slate-800 uppercase tracking-wider flex items-center gap-2">
            <Sparkles className="w-4.5 h-4.5 text-amber-500 animate-pulse" />
            Chi tiết kết quả ôn tập
          </h3>
          <span className="text-xs font-bold text-slate-400 bg-slate-100 px-2.5 py-1 rounded-full">
            {words.length} Từ vựng
          </span>
        </div>

        {/* Khung cuộn giới hạn chiều cao giúp vừa khít 1 trang màn hình */}
        <div className="max-h-[340px] overflow-y-auto pr-1 bg-slate-50/30 border border-slate-100/80 rounded-3xl p-3 shadow-inner custom-scrollbar">
          <motion.div
            variants={containerVariants}
            initial="hidden"
            animate="show"
            className="flex flex-col space-y-2.5"
          >
            {words.map((word) => {
              const result = reviewResults[word.wordId] || { isCorrect: false };
              const isArchived = !!archivedWords[word.wordId];
              const intervalText = getFSRSIntervalText(word.wordId);

              return (
                <motion.div
                  key={word.wordId}
                  variants={itemVariants}
                  className={`bg-white border transition-all duration-200 rounded-2xl p-4 flex flex-col md:flex-row md:items-center justify-between gap-4 relative group hover:shadow-md ${
                    isArchived
                      ? 'border-amber-200 bg-amber-50/5'
                      : result.isCorrect
                        ? 'border-slate-100/90 hover:border-emerald-100'
                        : 'border-slate-100/90 hover:border-rose-100'
                  }`}
                >
                  {/* Cột 1: Từ vựng + Phát âm + Phiên âm */}
                  <div className="flex items-center gap-2.5 min-w-[200px] shrink-0">
                    <span className="text-base font-black text-slate-800 tracking-tight uppercase">
                      {word.word}
                    </span>
                    <button
                      onClick={() => speakWord(word.word)}
                      className="p-1 hover:bg-slate-100 rounded-md text-slate-400 hover:text-emerald-500 transition-colors"
                      title="Nghe phát âm"
                    >
                      <Volume2 className="w-3.5 h-3.5" />
                    </button>
                    {word.phonetic && (
                      <span className="text-[11px] font-mono text-slate-400 truncate">
                        /{word.phonetic.replace(/^\/|\/$/g, '')}/
                      </span>
                    )}
                  </div>

                  {/* Cột 2: Nghĩa Tiếng Việt */}
                  <div className="md:flex-1 text-left min-w-0 pr-4">
                    <span className="text-xs md:text-sm text-slate-600 font-extrabold block truncate">
                      {word.definition_vi}
                    </span>
                  </div>

                  {/* Cột 3: Trạng thái + Khoảng cách FSRS + Nút Thuộc lòng */}
                  <div className="flex items-center gap-3 justify-between md:justify-end shrink-0">
                    {/* Trạng thái lượt đầu */}
                    <div className="text-[10px] md:text-xs font-bold">
                      {result.isCorrect ? (
                        <span className="inline-flex items-center gap-1 text-emerald-600 bg-emerald-50/80 px-2.5 py-0.5 rounded-lg border border-emerald-100/20">
                          <CheckCircle2 className="w-3.5 h-3.5 shrink-0" />
                          Đã nhớ tốt
                        </span>
                      ) : (
                        <span className="inline-flex items-center gap-1 text-rose-600 bg-rose-50/80 px-2.5 py-0.5 rounded-lg border border-rose-100/20">
                          <AlertCircle className="w-3.5 h-3.5 shrink-0" />
                          Cần rèn thêm
                        </span>
                      )}
                    </div>

                    {/* Khoảng thời gian FSRS */}
                    <div className="text-[10px] md:text-xs font-bold">
                      {isArchived ? (
                        <span className="text-amber-600 bg-amber-50 px-2.5 py-0.5 rounded-lg border border-amber-100 flex items-center gap-1">
                          ✨ Thuộc lòng
                        </span>
                      ) : (
                        <span className="text-slate-400 bg-slate-50 border border-slate-100/60 px-2.5 py-0.5 rounded-lg">
                          Gặp lại: <span className="text-slate-700 font-black">{intervalText}</span>
                        </span>
                      )}
                    </div>

                    {/* Nút thuộc lòng góc phải */}
                    <button
                      onClick={() => handleToggleArchive(word.wordId)}
                      className={`p-1.5 rounded-xl border transition-all ${
                        isArchived
                          ? 'bg-amber-100/60 border-amber-200 text-amber-600'
                          : 'bg-slate-50 border-slate-100 text-slate-400 hover:text-amber-500 hover:border-amber-100 hover:bg-amber-50/30'
                      }`}
                      title={isArchived ? 'Bỏ lưu trữ thuộc lòng (Hoàn tác)' : 'Đánh dấu thuộc lòng vĩnh viễn'}
                    >
                      <Bookmark className={`w-3.5 h-3.5 ${isArchived ? 'fill-current' : ''}`} />
                    </button>
                  </div>
                </motion.div>
              );
            })}
          </motion.div>
        </div>
      </div>

      {/* Nút Hoàn thành ở cuối cùng (Được thêm padding dày dặn cực sang trọng) */}
      <motion.button
        initial={{ opacity: 0, y: 10 }}
        animate={{ opacity: 1, y: 0 }}
        transition={{ delay: 0.5 }}
        onClick={onComplete}
        className="w-full bg-gradient-to-r from-emerald-500 to-teal-500 hover:from-emerald-600 hover:to-teal-600 text-white font-black text-sm py-5 px-12 rounded-2xl shadow-xl shadow-emerald-500/20 hover:scale-[1.01] active:scale-[0.98] transition-all flex items-center justify-center gap-2 group mt-2"
      >
        <span>HOÀN THÀNH LƯỢT ÔN TẬP</span>
        <ChevronRight className="w-5 h-5 group-hover:translate-x-1 transition-transform" />
      </motion.button>
    </div>
  );
};

export default ReviewSummary;
