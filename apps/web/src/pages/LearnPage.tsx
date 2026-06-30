import { useState } from 'react';
import { useQuery, useQueryClient } from '@tanstack/react-query';
import { motion, AnimatePresence } from 'framer-motion';
import { 
  Sparkles, Loader2, BookOpenCheck, ArrowLeft, 
  ArrowUpRight, CheckCircle2, Volume2, Bookmark, BookmarkCheck 
} from 'lucide-react';
import { apiFetch } from '../lib/api';
import GenerateVocabModal from '../components/GenerateVocabModal';
import LearnSession from '../components/LearnSession';

export default function LearnPage() {
  const qc = useQueryClient();
  const [selectedTopicId, setSelectedTopicId] = useState<string | null>(null);
  const [isGenerateModalOpen, setIsGenerateModalOpen] = useState<boolean>(false);
  const [activeLearnWords, setActiveLearnWords] = useState<any[] | null>(null);

  // 1. Fetch danh sách các chủ đề từ vựng (Topics)
  const { data: dbTopics = [], isLoading: isLoadingTopics } = useQuery({
    queryKey: ['vocabTopics'],
    queryFn: async () => {
      return await apiFetch('/vocab/topics');
    }
  });

  // 2. Fetch danh sách từ vựng của chủ đề đã chọn cùng tiến trình
  const { data: topicWords = [], isLoading: isLoadingWords, refetch: refetchWords } = useQuery({
    queryKey: ['topicWords', selectedTopicId],
    queryFn: async () => {
      if (!selectedTopicId) return [];
      return await apiFetch(`/vocab/topics/${selectedTopicId}/words`);
    },
    enabled: !!selectedTopicId
  });

  // Tìm kiếm thông tin topic hiện tại trong danh sách topics
  const currentTopic = dbTopics.find((t: any) => t.id === selectedTopicId);

  // Đếm số từ chưa học
  const unlearnedWords = topicWords.filter((w: any) => !w.isLearned);

  // 3. Phát âm từ vựng bằng Web Speech API (TTS)
  const handleSpeak = (text: string) => {
    if ('speechSynthesis' in window) {
      window.speechSynthesis.cancel();
      const utterance = new SpeechSynthesisUtterance(text);
      utterance.lang = 'en-US';
      utterance.rate = 0.9;
      window.speechSynthesis.speak(utterance);
    }
  };

  // 4. API Nạp một từ vựng mới vào tiến trình FSRS
  const handleLearnWord = async (wordId: string) => {
    try {
      await apiFetch('/vocab/learn-word', {
        method: 'POST',
        body: JSON.stringify({ wordId })
      });

      // Tải lại tiến trình từ vựng của topic hiện tại
      await refetchWords();
      // Tải lại số lượng học của toàn bộ topics
      qc.invalidateQueries({ queryKey: ['vocabTopics'] });
      qc.invalidateQueries({ queryKey: ['dailyVocabReviews'] });
    } catch (err: any) {
      alert(`Lỗi: ${err.message}`);
      throw err;
    }
  };



  // Ánh xạ độ khó sang phong cách màu sắc sang xịn mịn
  const getDifficultyStyle = (index: number) => {
    const difficulties = ['Beginner', 'Intermediate', 'Advanced'];
    const colors = [
      'from-blue-500 to-indigo-600 shadow-blue-500/10',
      'from-emerald-500 to-teal-600 shadow-emerald-500/10',
      'from-amber-500 to-orange-600 shadow-amber-500/10',
      'from-rose-500 to-pink-600 shadow-rose-500/10'
    ];
    
    return {
      difficulty: difficulties[index % difficulties.length],
      color: colors[index % colors.length]
    };
  };

  const courses = dbTopics?.map((topic: any, index: number) => {
    const style = getDifficultyStyle(index);
    return {
      id: topic.id,
      title: topic.name,
      desc: topic.description || `Bộ từ vựng do AI tạo tự động.`,
      wordsCount: topic.totalWords || 0,
      learnedCount: topic.learnedCount || 0,
      difficulty: style.difficulty,
      color: style.color,
    };
  }) || [];

  return (
    <>
      <div className="w-full text-left space-y-6">
        <AnimatePresence mode="wait">
          {activeLearnWords ? (
            // ================= STATE C: TRÌNH HỌC TẬP TẬP TRUNG (SLIDE-BY-SLIDE) =================
            <motion.div
              key="learn-session"
              initial={{ opacity: 0, y: 15 }}
              animate={{ opacity: 1, y: 0 }}
              exit={{ opacity: 0, y: -15 }}
              transition={{ duration: 0.2 }}
              className="w-full"
            >
              <LearnSession
                words={activeLearnWords}
                onComplete={() => {
                  setActiveLearnWords(null);
                  refetchWords();
                }}
                onExit={() => {
                  setActiveLearnWords(null);
                  refetchWords();
                }}
                onLearnWord={handleLearnWord}
              />
            </motion.div>
          ) : !selectedTopicId ? (
            // ================= STATE A: DANH SÁCH CHỦ ĐỀ =================
            <motion.div
              key="topic-list"
              initial={{ opacity: 0, y: 15 }}
              animate={{ opacity: 1, y: 0 }}
              exit={{ opacity: 0, y: -15 }}
              transition={{ duration: 0.2 }}
              className="space-y-6"
            >
              <div className="flex justify-between items-center">
                <div>
                  <h3 className="text-xl font-black text-slate-800 tracking-tight leading-none">Chào mừng bạn trở lại!</h3>
                  <p className="text-xs font-bold text-slate-400 uppercase tracking-wide mt-1">Chọn một chủ đề học từ vựng hôm nay</p>
                </div>
                <div>
                  <button 
                    onClick={() => setIsGenerateModalOpen(true)}
                    className="bg-gradient-to-r from-amber-500 to-orange-600 hover:from-amber-600 hover:to-orange-700 text-white font-extrabold text-xs px-5 py-3.5 rounded-2xl shadow-lg shadow-orange-500/20 hover:scale-105 active:scale-95 transition-all flex items-center gap-2 border border-orange-400/20"
                  >
                    <Sparkles size={16} />
                    <span>✨ AI Generate Chủ Đề</span>
                  </button>
                </div>
              </div>

              <div className="grid grid-cols-1 md:grid-cols-2 gap-5">
                {isLoadingTopics ? (
                  <div className="col-span-full flex flex-col items-center justify-center py-24 bg-white rounded-3xl border border-slate-100/50 shadow-md">
                    <Loader2 className="animate-spin text-amber-500 mb-3" size={32} />
                    <p className="text-sm font-bold text-slate-400 uppercase tracking-widest animate-pulse">Đang nạp dữ liệu các chủ đề...</p>
                  </div>
                ) : courses.length === 0 ? (
                  <div className="col-span-full flex flex-col items-center justify-center py-24 bg-white rounded-3xl border border-slate-100/50 shadow-md">
                    <BookOpenCheck size={48} className="mx-auto text-slate-300 mb-4" />
                    <h3 className="text-lg font-black text-slate-700">Chưa có bộ từ vựng nào</h3>
                    <p className="text-slate-400 mt-2 text-xs font-bold uppercase tracking-wider">Hãy sử dụng tính năng AI Generate ở góc trên để tạo mới!</p>
                  </div>
                ) : (
                  courses.map((course: any) => {
                    const isFullyLearned = course.wordsCount > 0 && course.learnedCount === course.wordsCount;
                    return (
                      <motion.div
                        whileHover={{ y: -5, scale: 1.01 }}
                        key={course.id}
                        className="bg-white border border-slate-100 rounded-3xl p-6 shadow-md shadow-slate-100/40 hover:shadow-lg hover:shadow-slate-200/50 flex flex-col justify-between h-[220px] cursor-pointer transition-all duration-300 relative group overflow-hidden text-left"
                        onClick={() => setSelectedTopicId(course.id)}
                      >
                        {/* Hiệu ứng nền nhẹ khi hover */}
                        <div className={`absolute inset-0 bg-gradient-to-br ${course.color} opacity-[0.01] group-hover:opacity-[0.03] transition-opacity`} />
                        
                        <div>
                          <div className="flex justify-between items-start mb-3">
                            <span className={`px-2.5 py-1 rounded-full text-[9px] font-black uppercase tracking-wider text-white bg-gradient-to-r ${course.color} shadow-sm`}>
                              {course.difficulty}
                            </span>
                            <div className="p-1.5 bg-slate-50 text-slate-400 group-hover:text-emerald-500 group-hover:bg-emerald-50 rounded-xl transition-colors">
                              <ArrowUpRight size={18} />
                            </div>
                          </div>
                          <h4 className="text-md font-black text-slate-800 tracking-tight leading-snug mb-1 group-hover:text-emerald-600 transition-colors">{course.title}</h4>
                          <p className="text-xs text-slate-400 leading-relaxed font-semibold line-clamp-2 pr-2">{course.desc}</p>
                        </div>

                        <div className="space-y-2 pt-4 border-t border-slate-50">
                          <div className="flex justify-between text-[10px] font-black text-slate-400 uppercase">
                            <span>TIẾN TRÌNH HỌC</span>
                            <span className={isFullyLearned ? 'text-emerald-500' : 'text-emerald-600 font-black'}>
                              {course.learnedCount}/{course.wordsCount} từ
                            </span>
                          </div>
                          <div className="w-full bg-slate-100 h-2.5 rounded-full overflow-hidden">
                            <div 
                              className={`h-full bg-gradient-to-r ${course.color} rounded-full transition-all duration-500`}
                              style={{ width: `${course.wordsCount > 0 ? (course.learnedCount / course.wordsCount) * 100 : 0}%` }}
                            />
                          </div>
                        </div>
                      </motion.div>
                    );
                  })
                )}
              </div>
            </motion.div>
          ) : (
            // ================= STATE B: CHI TIẾT TỪ VỰNG & HỌC TỪ =================
            <motion.div
              key="topic-detail"
              initial={{ opacity: 0, y: 15 }}
              animate={{ opacity: 1, y: 0 }}
              exit={{ opacity: 0, y: -15 }}
              transition={{ duration: 0.2 }}
              className="space-y-6"
            >
              {/* Thanh điều hướng quay lại */}
              <div className="flex items-center justify-between pb-2">
                <button
                  onClick={() => setSelectedTopicId(null)}
                  className="inline-flex items-center gap-2 text-slate-400 hover:text-slate-700 bg-white border border-slate-100 hover:border-slate-200 px-4 py-2 rounded-2xl text-xs font-black transition-all shadow-sm"
                >
                  <ArrowLeft size={16} />
                  <span>Quay lại danh sách</span>
                </button>
                
                {/* Badge đếm */}
                <div className="bg-emerald-50 text-emerald-700 border border-emerald-100 rounded-2xl px-4 py-2 text-xs font-black shadow-sm">
                  📚 Tiến độ: {topicWords.filter((w: any) => w.isLearned).length}/{topicWords.length} từ
                </div>
              </div>

              {/* Header Topic Banner */}
              {currentTopic && (
                <div className="bg-gradient-to-r from-emerald-500 to-teal-600 rounded-3xl p-6 text-white shadow-xl shadow-emerald-500/10 flex flex-col md:flex-row md:items-center justify-between gap-6">
                  <div className="space-y-2 text-left">
                    <span className="px-2.5 py-1 bg-white/20 backdrop-blur-md rounded-full text-[9px] font-black uppercase tracking-wider">
                      Khóa học từ vựng
                    </span>
                    <h3 className="text-xl font-black tracking-tight leading-tight">{currentTopic.name}</h3>
                    <p className="text-xs text-emerald-100 leading-relaxed font-semibold max-w-xl">
                      {currentTopic.description || 'Chủ đề từ vựng tiếng Anh chất lượng cao được thiết kế cho quá trình ôn tập ngắt quãng (Spaced Repetition) hiệu quả.'}
                    </p>
                  </div>
                  
                  {/* Nút hành động học tất cả */}
                  <div className="shrink-0 flex items-center">
                    {unlearnedWords.length > 0 ? (
                      <button
                        onClick={() => setActiveLearnWords(unlearnedWords)}
                        className="w-full md:w-auto bg-white hover:bg-emerald-50 text-emerald-700 font-extrabold text-xs px-6 py-4 rounded-2xl shadow-lg transition-all hover:scale-105 active:scale-95 flex items-center justify-center gap-2"
                      >
                        <Sparkles size={16} className="text-amber-500" />
                        <span>Nạp học tất cả ({unlearnedWords.length} từ mới)</span>
                      </button>
                    ) : (
                      <div className="bg-emerald-600/50 border border-emerald-400/30 rounded-2xl px-5 py-3.5 flex items-center gap-2.5">
                        <CheckCircle2 size={18} className="text-white" />
                        <span className="text-xs font-black text-emerald-50 uppercase tracking-wider">Đã nạp học toàn bộ từ!</span>
                      </div>
                    )}
                  </div>
                </div>
              )}

              {/* Danh sách từ vựng chi tiết */}
              <div className="space-y-4">
                <h4 className="text-xs font-black text-slate-400 uppercase tracking-widest pl-2">Danh sách từ vựng trong bộ</h4>

                {isLoadingWords ? (
                  <div className="flex flex-col items-center justify-center py-20 bg-white rounded-3xl border border-slate-100 shadow-md">
                    <Loader2 className="animate-spin text-emerald-500 mb-3" size={28} />
                    <p className="text-xs font-bold text-slate-400 uppercase tracking-widest">Đang tải danh sách từ vựng...</p>
                  </div>
                ) : topicWords.length === 0 ? (
                  <div className="flex flex-col items-center justify-center py-20 bg-white rounded-3xl border border-slate-100 shadow-md text-center">
                    <BookOpenCheck size={40} className="text-slate-300 mb-3" />
                    <h5 className="text-md font-bold text-slate-700">Không có từ vựng nào</h5>
                    <p className="text-xs text-slate-400 mt-1">Chủ đề này hiện không chứa từ vựng nào.</p>
                  </div>
                ) : (
                  <div className="grid grid-cols-1 gap-4">
                    {topicWords.map((item: any) => {
                      return (
                        <motion.div
                          key={item.id}
                          className="bg-white border border-slate-100 hover:border-slate-200/80 rounded-3xl p-5 md:p-6 shadow-sm hover:shadow-md transition-all duration-300 flex flex-col md:flex-row md:items-center justify-between gap-5 relative overflow-hidden"
                        >
                          {/* Dấu ấn đánh dấu trạng thái đã nạp học bên góc trái */}
                          <div className={`absolute left-0 top-0 bottom-0 w-1.5 ${item.isLearned ? 'bg-emerald-500' : 'bg-slate-200'}`} />

                          {/* LEFT: Tiêu điểm từ vựng */}
                          <div className="flex-1 space-y-3 text-left pl-2.5">
                            <div className="flex flex-wrap items-center gap-2.5">
                              <span className="text-lg font-black text-slate-800 tracking-tight leading-none">
                                {item.word}
                              </span>
                              <span className="text-xs font-bold text-slate-400 font-mono">
                                /{item.phonetic}/
                              </span>
                              <span className="px-2 py-0.5 bg-blue-50 text-blue-600 border border-blue-100/50 rounded-md text-[9px] font-black uppercase tracking-wider">
                                {item.partOfSpeech}
                              </span>
                              <button
                                onClick={() => handleSpeak(item.word)}
                                className="p-1 text-slate-400 hover:text-emerald-500 hover:bg-emerald-50 rounded-lg transition-all"
                                title="Phát âm từ vựng"
                              >
                                <Volume2 size={15} />
                              </button>
                            </div>

                            {/* Nghĩa tiếng Việt */}
                            <p className="text-sm font-black text-emerald-700">{item.meaningVi}</p>

                            {/* Khung ví dụ tinh tế */}
                            <div className="bg-slate-50/70 border border-slate-100 rounded-2xl p-3.5 space-y-1 text-xs">
                              <p className="text-slate-600 font-semibold leading-relaxed">
                                <strong className="text-slate-400 uppercase text-[9px] tracking-widest mr-1.5 block md:inline mb-1 md:mb-0">English:</strong>
                                "{item.exampleEn}"
                              </p>
                              <p className="text-slate-400 italic font-semibold leading-relaxed">
                                <strong className="text-slate-400/80 uppercase text-[9px] tracking-widest mr-1.5 block md:inline mb-1 md:mb-0">Bản dịch:</strong>
                                "{item.exampleVi}"
                              </p>
                            </div>
                          </div>

                          {/* RIGHT: Nút nạp học */}
                          <div className="shrink-0 flex items-center justify-end pl-2.5 md:pl-0">
                            {item.isLearned ? (
                              <motion.div
                                initial={{ scale: 0.9, opacity: 0 }}
                                animate={{ scale: 1, opacity: 1 }}
                                className="bg-emerald-50 text-emerald-600 border border-emerald-100 rounded-2xl px-4 py-2.5 flex items-center gap-2 font-black text-xs shadow-sm shadow-emerald-500/5"
                              >
                                <BookmarkCheck size={15} className="text-emerald-500" />
                                <span>Đang ôn tập (SRS)</span>
                              </motion.div>
                            ) : (
                              <button
                                onClick={() => setActiveLearnWords([item])}
                                className="w-full md:w-auto bg-slate-800 hover:bg-slate-900 text-white font-extrabold text-xs px-5 py-3 rounded-2xl transition-all shadow-md active:scale-95 flex items-center justify-center gap-1.5"
                              >
                                <Bookmark size={14} />
                                <span>Nạp học ngay</span>
                              </button>
                            )}
                          </div>
                        </motion.div>
                      );
                    })}
                  </div>
                )}
              </div>
            </motion.div>
          )}
        </AnimatePresence>
      </div>

      {/* Modal sinh từ vựng AI */}
      <GenerateVocabModal
        isOpen={isGenerateModalOpen}
        onClose={() => setIsGenerateModalOpen(false)}
        onVocabGenerated={() => {
          qc.invalidateQueries({ queryKey: ['dailyVocabReviews'] });
          qc.invalidateQueries({ queryKey: ['vocabTopics'] });
        }}
      />
    </>
  );
}
