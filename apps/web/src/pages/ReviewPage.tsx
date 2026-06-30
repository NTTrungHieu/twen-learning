import { useState, useEffect } from 'react';
import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query';
import { motion, AnimatePresence } from 'framer-motion';
import { Loader2, BookOpen, Clock, Play, CheckCircle2, Sparkles, ArrowLeft, Settings, Save, Check } from 'lucide-react';
import { apiFetch } from '../lib/api';
import ReviewSession from '../components/ReviewSession';

export default function ReviewPage() {
  const queryClient = useQueryClient();
  const [activeScreen, setActiveScreen] = useState<'dashboard' | 'session'>('dashboard');

  // Local state cho giới hạn ôn tập động
  const [localLimit, setLocalLimit] = useState<number | ''>('');
  const [isSavedLimitEffect, setIsSavedLimitEffect] = useState(false);

  // 1. Fetch số liệu thống kê ôn tập FSRS của người dùng
  const { data: stats = { totalLearned: 0, reviewCount: 0 }, isLoading: isStatsLoading } = useQuery({
    queryKey: ['vocabReviewStats'],
    queryFn: () => apiFetch('/vocab/stats'),
    staleTime: 5000, // Thống kê được cache ngắn hạn
  });

  // 2. Fetch danh sách từ vựng cần ôn hôm nay bằng API review-today
  const { data: dailyReviews = [], isLoading: isVocabLoading } = useQuery({
    queryKey: ['dailyVocabReviewsFSRS'],
    queryFn: () => apiFetch('/vocab/review-today'),
    staleTime: 5 * 60 * 1000,
    enabled: activeScreen === 'session', // Chỉ thực sự tải khi bước vào lượt ôn tập
  });

  // 3. Fetch cấu hình số từ ôn tập tối đa
  const { data: settings } = useQuery({
    queryKey: ['vocabSettings'],
    queryFn: () => apiFetch('/vocab/settings'),
  });

  // Đồng bộ cấu hình mặc định vào state cục bộ
  useEffect(() => {
    if (settings?.maxReviewLimit !== undefined) {
      setLocalLimit(settings.maxReviewLimit);
    }
  }, [settings?.maxReviewLimit]);

  // 4. Mutation nộp kết quả ôn tập FSRS
  const vocabReviewMutation = useMutation({
    mutationFn: ({ wordId, isCorrect, responseTime }: { wordId: string; isCorrect: boolean; responseTime: number }) =>
      apiFetch('/vocab/submit-review', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ wordId, isCorrect, responseTime }),
      }),
    onSuccess: () => {
      // Làm mới dữ liệu thống kê (không làm mới danh sách đang ôn để tránh đổi từ đột ngột)
      queryClient.invalidateQueries({ queryKey: ['vocabReviewStats'] });
    }
  });

  // 4. Mutation đánh dấu hoặc bỏ đánh dấu thuộc lòng (lưu trữ)
  const archiveWordMutation = useMutation({
    mutationFn: ({ wordId, isArchived }: { wordId: string; isArchived?: boolean }) =>
      apiFetch('/vocab/archive-word', {
        method: 'PATCH',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ wordId, isArchived }),
      }),
    onSuccess: () => {
      // Làm mới dữ liệu thống kê (không làm mới danh sách đang ôn để tránh đổi từ đột ngột)
      queryClient.invalidateQueries({ queryKey: ['vocabReviewStats'] });
    }
  });

  const handleReviewSubmit = async (wordId: string, isCorrect: boolean, responseTime: number) => {
    return await vocabReviewMutation.mutateAsync({ wordId, isCorrect, responseTime });
  };

  const handleArchiveWord = async (wordId: string, isArchived?: boolean) => {
    return await archiveWordMutation.mutateAsync({ wordId, isArchived });
  };

  const updateSettingsMutation = useMutation({
    mutationFn: (maxReviewLimit: number) =>
      apiFetch('/vocab/settings', {
        method: 'PATCH',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ maxReviewLimit }),
      }),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['vocabReviewStats'] });
      queryClient.invalidateQueries({ queryKey: ['vocabSettings'] });
      queryClient.invalidateQueries({ queryKey: ['dailyVocabReviewsFSRS'] });
      setIsSavedLimitEffect(true);
      setTimeout(() => setIsSavedLimitEffect(false), 2500);
    }
  });

  const handleSaveSettings = async () => {
    const limit = Number(localLimit);
    if (isNaN(limit) || limit <= 0) return;
    await updateSettingsMutation.mutateAsync(limit);
  };

  const handleSessionComplete = () => {
    queryClient.invalidateQueries({ queryKey: ['vocabReviewStats'] });
    queryClient.invalidateQueries({ queryKey: ['dailyVocabReviewsFSRS'] });
    setActiveScreen('dashboard');
  };

  const containerVariants = {
    hidden: { opacity: 0, y: 15 },
    visible: { 
      opacity: 1, 
      y: 0,
      transition: { duration: 0.4, ease: 'easeOut', staggerChildren: 0.1 }
    },
    exit: { opacity: 0, y: -15, transition: { duration: 0.25 } }
  };

  const cardVariants = {
    hidden: { opacity: 0, scale: 0.95, y: 10 },
    visible: { opacity: 1, scale: 1, y: 0, transition: { type: 'spring', stiffness: 100, damping: 15 } }
  };

  if (isStatsLoading) {
    return (
      <div className="flex flex-col items-center justify-center min-h-[50vh]">
        <Loader2 className="w-12 h-12 text-emerald-500 animate-spin" />
        <p className="mt-4 text-slate-500 font-bold text-sm tracking-wide">Đang nạp dữ liệu ôn tập...</p>
      </div>
    );
  }

  return (
    <div className={`w-full mx-auto px-4 transition-all duration-500 ease-in-out ${
      activeScreen === 'dashboard' ? 'max-w-lg py-8' : 'max-w-4xl py-2 md:py-3'
    }`}>
      <AnimatePresence mode="wait">
        {activeScreen === 'dashboard' ? (
          <motion.div
            key="dashboard"
            variants={containerVariants}
            initial="hidden"
            animate="visible"
            exit="exit"
            className="w-full flex flex-col space-y-8"
          >
            {/* Header Dashboard */}
            <div className="text-center space-y-2">
              <div className="inline-flex p-3 bg-emerald-50 text-emerald-600 rounded-2xl mb-2 shadow-inner">
                <Sparkles className="w-6 h-6 animate-pulse" />
              </div>
              <h1 className="text-3xl font-black tracking-tight text-slate-800 bg-gradient-to-r from-emerald-600 to-teal-500 bg-clip-text text-transparent">
                Hệ Thống Ôn Tập FSRS
              </h1>
              <p className="text-slate-500 font-semibold text-sm">
                Tối ưu hóa khả năng ghi nhớ dài hạn bằng trí tuệ nhân tạo
              </p>
            </div>

            {/* Các thẻ thống kê */}
            <div className="grid grid-cols-2 gap-4">
              {/* Thẻ 1: Tổng số từ đã học */}
              <motion.div
                variants={cardVariants}
                className="bg-white border border-slate-100/80 shadow-xl shadow-slate-100/50 p-5 rounded-3xl flex flex-col space-y-4 hover:shadow-2xl hover:shadow-slate-100 transition-all duration-300 relative overflow-hidden group"
              >
                <div className="absolute top-0 right-0 w-24 h-24 bg-gradient-to-br from-emerald-100/20 to-teal-100/10 rounded-full blur-2xl group-hover:scale-125 transition-transform duration-500" />
                <div className="p-3 bg-emerald-50 text-emerald-600 rounded-2xl w-fit relative z-10">
                  <BookOpen className="w-5 h-5" />
                </div>
                <div className="space-y-1 relative z-10">
                  <span className="text-slate-400 text-xs font-bold uppercase tracking-wider block">Đã nạp học</span>
                  <span className="text-3xl font-black text-slate-800 tabular-nums">{stats.totalLearned}</span>
                  <span className="text-slate-500 text-xs block font-medium">từ vựng tích lũy</span>
                </div>
              </motion.div>

              {/* Thẻ 2: Cần ôn tập hôm nay */}
              <motion.div
                variants={cardVariants}
                className="bg-white border border-slate-100/80 shadow-xl shadow-slate-100/50 p-5 rounded-3xl flex flex-col space-y-4 hover:shadow-2xl hover:shadow-slate-100 transition-all duration-300 relative overflow-hidden group"
              >
                <div className="absolute top-0 right-0 w-24 h-24 bg-gradient-to-br from-amber-100/20 to-orange-100/10 rounded-full blur-2xl group-hover:scale-125 transition-transform duration-500" />
                <div className={`p-3 rounded-2xl w-fit relative z-10 ${stats.reviewCount > 0 ? 'bg-amber-50 text-amber-600' : 'bg-green-50 text-green-600'}`}>
                  <Clock className="w-5 h-5" />
                </div>
                <div className="space-y-1 relative z-10">
                  <span className="text-slate-400 text-xs font-bold uppercase tracking-wider block">Cần ôn hôm nay</span>
                  <span className={`text-3xl font-black tabular-nums ${stats.reviewCount > 0 ? 'text-amber-600' : 'text-green-600'}`}>
                    {stats.reviewCount}
                  </span>
                  <span className="text-slate-500 text-xs block font-medium">từ vựng đến hạn</span>
                </div>
              </motion.div>
            </div>

            {/* Widget cấu hình giới hạn số lượng từ tối đa để ôn tập (Premium Glassmorphism Widget) */}
            <motion.div
              variants={cardVariants}
              className="bg-white border border-slate-100/95 shadow-lg shadow-slate-100/30 p-5 rounded-3xl flex flex-col space-y-3 relative overflow-hidden"
            >
              <div className="flex items-center justify-between">
                <div className="flex items-center space-x-2.5">
                  <div className="p-2 bg-slate-50 text-slate-500 rounded-xl border border-slate-100">
                    <Settings className="w-4.5 h-4.5" />
                  </div>
                  <div>
                    <h3 className="text-sm font-extrabold text-slate-700">Mục tiêu hàng ngày</h3>
                    <p className="text-[10px] text-slate-400 font-bold">Giới hạn số từ tối đa ôn tập trong ngày</p>
                  </div>
                </div>

                <div className="flex items-center space-x-2">
                  <input
                    type="number"
                    value={localLimit}
                    min={1}
                    max={100}
                    onChange={(e) => setLocalLimit(e.target.value === '' ? '' : Number(e.target.value))}
                    className="w-16 px-2.5 py-1.5 text-center text-sm font-extrabold text-slate-700 bg-slate-50 border border-slate-200/60 rounded-xl focus:bg-white focus:border-emerald-500 focus:ring-2 focus:ring-emerald-100 focus:outline-none transition-all shadow-inner"
                  />
                  <button
                    onClick={handleSaveSettings}
                    disabled={updateSettingsMutation.isPending || localLimit === ''}
                    className={`p-2 rounded-xl transition-all duration-200 active:scale-95 flex items-center justify-center ${
                      isSavedLimitEffect
                        ? 'bg-emerald-500 text-white shadow-md shadow-emerald-200'
                        : 'bg-slate-800 text-white hover:bg-slate-700 hover:shadow-md'
                    }`}
                    title="Lưu cấu hình"
                  >
                    {updateSettingsMutation.isPending ? (
                      <Loader2 className="w-4.5 h-4.5 animate-spin" />
                    ) : isSavedLimitEffect ? (
                      <Check className="w-4.5 h-4.5" />
                    ) : (
                      <Save className="w-4.5 h-4.5" />
                    )}
                  </button>
                </div>
              </div>
              
              {isSavedLimitEffect && (
                <motion.p
                  initial={{ opacity: 0, y: -5 }}
                  animate={{ opacity: 1, y: 0 }}
                  className="text-[10px] text-emerald-600 font-bold text-right pr-1"
                >
                  🎉 Đã lưu cấu hình và làm mới danh sách!
                </motion.p>
              )}
            </motion.div>

            {/* Trạng thái Hoàn thành Xuất sắc */}
            {stats.reviewCount === 0 && (
              <motion.div
                initial={{ opacity: 0, scale: 0.95 }}
                animate={{ opacity: 1, scale: 1 }}
                className="bg-gradient-to-br from-emerald-500 to-teal-600 p-6 rounded-3xl text-white shadow-xl shadow-emerald-200/50 flex items-center space-x-5 relative overflow-hidden"
              >
                <div className="absolute -top-6 -right-6 w-32 h-32 bg-white/10 rounded-full blur-xl" />
                <div className="p-3 bg-white/20 rounded-2xl">
                  <CheckCircle2 className="w-8 h-8 text-white" />
                </div>
                <div className="space-y-1">
                  <h4 className="font-extrabold text-base">Hoàn thành xuất sắc! 🎉</h4>
                  <p className="text-white/80 text-xs font-semibold leading-relaxed">
                    Hôm nay bạn đã ôn tập đầy đủ tất cả từ vựng. Trí nhớ của bạn đang ở trạng thái tối ưu nhất!
                  </p>
                </div>
              </motion.div>
            )}

            {/* Khu vực nút Bắt đầu */}
            <motion.div variants={cardVariants} className="pt-4 flex flex-col items-center">
              <motion.button
                whileHover={stats.reviewCount > 0 ? { scale: 1.03 } : {}}
                whileTap={stats.reviewCount > 0 ? { scale: 0.98 } : {}}
                disabled={stats.reviewCount === 0}
                onClick={() => setActiveScreen('session')}
                className={`w-full py-4 px-8 rounded-3xl font-black text-sm tracking-wide shadow-xl flex items-center justify-center space-x-2.5 transition-all duration-300 ${
                  stats.reviewCount > 0
                    ? 'bg-gradient-to-r from-emerald-500 to-teal-500 hover:from-emerald-600 hover:to-teal-600 text-white shadow-emerald-200/50'
                    : 'bg-slate-100 text-slate-400 shadow-none cursor-not-allowed border border-slate-200/40'
                }`}
              >
                <Play className="w-5 h-5 fill-current" />
                <span>BẮT ĐẦU ÔN TẬP NGAY</span>
              </motion.button>
              <p className="mt-3 text-slate-400 text-xs font-bold text-center">
                Thuật toán FSRS tự động sắp xếp độ ưu tiên theo đường cong lãng quên
              </p>
            </motion.div>
          </motion.div>
        ) : (
          <motion.div
            key="session"
            initial={{ opacity: 0, scale: 0.98 }}
            animate={{ opacity: 1, scale: 1 }}
            exit={{ opacity: 0, scale: 0.98 }}
            transition={{ duration: 0.35 }}
            className="w-full"
          >
            {isVocabLoading ? (
              <div className="flex flex-col items-center justify-center h-[400px]">
                <Loader2 className="w-12 h-12 text-emerald-500 animate-spin" />
                <p className="mt-4 text-slate-500 font-bold text-sm tracking-wide">Đang sắp xếp danh sách FSRS...</p>
              </div>
            ) : dailyReviews.length === 0 ? (
              <div className="text-center bg-white border border-slate-100 shadow-xl shadow-slate-100/50 p-10 rounded-3xl w-full flex flex-col items-center space-y-4">
                <span className="text-5xl block animate-bounce">🌳</span>
                <h3 className="text-xl font-black text-slate-800">Kho từ vựng trống!</h3>
                <p className="text-sm font-semibold text-slate-400 max-w-xs leading-relaxed">
                  Đã có lỗi nhỏ xảy ra khi đồng bộ hàng đợi, hoặc bạn đã hoàn tất lượt ôn tập. Vui lòng quay lại bảng tin!
                </p>
                <button
                  onClick={() => setActiveScreen('dashboard')}
                  className="px-6 py-2.5 bg-slate-100 text-slate-600 font-bold text-xs rounded-2xl border border-slate-200/50 hover:bg-slate-200 transition-colors flex items-center space-x-2"
                >
                  <ArrowLeft className="w-4 h-4" />
                  <span>Quay lại Dashboard</span>
                </button>
              </div>
            ) : (
              <ReviewSession
                words={dailyReviews}
                onSubmitReview={handleReviewSubmit}
                onArchive={handleArchiveWord}
                onBack={() => {
                  queryClient.invalidateQueries({ queryKey: ['vocabReviewStats'] });
                  queryClient.invalidateQueries({ queryKey: ['dailyVocabReviewsFSRS'] });
                  setActiveScreen('dashboard');
                }}
                onComplete={handleSessionComplete}
              />
            )}
          </motion.div>
        )}
      </AnimatePresence>
    </div>
  );
}
