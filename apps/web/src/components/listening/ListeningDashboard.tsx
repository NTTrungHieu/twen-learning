import React, { useState } from 'react';
import { motion } from 'framer-motion';
import { Headphones, FileText, Video, Star, ArrowRight } from 'lucide-react';
import { Lesson } from '../../types/listening';

interface ListeningDashboardProps {
  lessons: Lesson[];
  onStartLesson: (lesson: Lesson) => void;
}

export const ListeningDashboard: React.FC<ListeningDashboardProps> = ({ lessons, onStartLesson }) => {
  const [activeTab, setActiveTab] = useState<'all' | 'dictation' | 'video'>('all');

  const filteredLessons = lessons.filter(l => activeTab === 'all' || l.type === activeTab);

  return (
    <motion.div 
      key="dashboard" 
      initial={{ opacity: 0, y: 15 }} 
      animate={{ opacity: 1, y: 0 }} 
      exit={{ opacity: 0, y: -15 }}
    >
      <div className="flex flex-col md:flex-row md:items-center justify-between gap-4 mb-8 bg-white p-6 rounded-3xl border border-slate-100 shadow-sm text-left">
        <div>
          <h1 className="text-2xl font-black text-slate-900 flex items-center gap-2.5">
            <Headphones className="text-emerald-500" size={26} />
            Phòng Luyện Nghe Chuyên Sâu
          </h1>
          <p className="text-slate-500 font-medium text-xs mt-1.5 leading-relaxed">
            Cải thiện phản xạ âm thanh, vốn từ vựng và chép chính tả theo từng câu cùng trình phát media thông minh.
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-3 shrink-0">
          <div className="flex bg-slate-100 p-1.5 rounded-2xl border border-slate-100">
            {(['all', 'dictation', 'video'] as const).map(tab => (
              <button
                key={tab}
                onClick={() => setActiveTab(tab)}
                className={`px-4 py-2 rounded-xl text-xs font-black capitalize transition-all ${
                  activeTab === tab 
                    ? 'bg-white text-emerald-600 shadow-sm border border-slate-200'
                    : 'text-slate-500 hover:text-slate-800'
                }`}
              >
                {tab === 'all' ? 'Tất Cả' : tab === 'dictation' ? 'Chép chính tả' : 'Luyện qua Video'}
              </button>
            ))}
          </div>
        </div>
      </div>

      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
        {filteredLessons.map((lesson) => (
          <motion.div
            key={lesson.id}
            whileHover={{ y: -6 }}
            className="bg-white rounded-3xl overflow-hidden border border-slate-150 shadow-sm flex flex-col justify-between hover:shadow-lg transition-all duration-300"
          >
            <div>
              <div className="h-36 w-full relative flex items-center justify-center p-6 text-white overflow-hidden" style={{ background: lesson.imageUrl }}>
                <div className="absolute inset-0 bg-black/10 backdrop-blur-[1px]" />
                <div className="relative z-10 flex flex-col items-center gap-2">
                  <span className="bg-white/20 backdrop-blur-md px-3 py-1 rounded-full text-[10px] font-black tracking-wider uppercase border border-white/10">
                    {lesson.topic}
                  </span>
                  <div className="w-12 h-12 bg-white/15 backdrop-blur-md rounded-2xl flex items-center justify-center border border-white/25 shadow-inner">
                    {lesson.type === 'dictation' ? <FileText size={22} /> : <Video size={22} />}
                  </div>
                </div>
              </div>

              <div className="p-6 text-left">
                <div className="flex items-center gap-2 mb-2">
                  <span className={`text-[10px] font-black px-2 py-0.5 rounded-full border ${
                    lesson.difficulty === 'Beginner' ? 'bg-emerald-50 text-emerald-700 border-emerald-100' :
                    lesson.difficulty === 'Intermediate' ? 'bg-blue-50 text-blue-700 border-blue-100' :
                    'bg-purple-50 text-purple-700 border-purple-100'
                  }`}>
                    {lesson.difficulty}
                  </span>
                  <span className={`text-[10px] font-black px-2 py-0.5 rounded-full border ${
                    lesson.type === 'dictation' ? 'bg-emerald-50 text-emerald-600 border-emerald-100' :
                    'bg-cyan-50 text-cyan-600 border-cyan-100'
                  }`}>
                    {lesson.type === 'dictation' ? 'Chép chính tả' : 'Học qua Video'}
                  </span>
                  {(lesson as any).isCompleted && (
                    <span className="text-[10px] font-black px-2 py-0.5 rounded-full border bg-amber-50 text-amber-600 border-amber-200 flex items-center gap-0.5">
                      <Star size={10} fill="currentColor" />
                      Đã Đạt
                    </span>
                  )}
                </div>

                <h3 className="text-sm font-black text-slate-900 leading-snug line-clamp-1">{lesson.title}</h3>
                <p className="text-slate-500 font-semibold text-[11px] leading-relaxed mt-2 line-clamp-2 min-h-[32px]">{lesson.description}</p>
              </div>
            </div>

            <div className="px-6 pb-6 pt-3 border-t border-slate-50 flex items-center justify-between">
              <span className="text-[10px] font-black text-slate-400">
                {(() => {
                  const saved = localStorage.getItem(`listening_progress_${lesson.id}`);
                  const currentSentIdx = saved ? parseInt(saved, 10) : 0;
                  const totalSent = lesson.sentences?.length || 0;
                  const isCompleted = (lesson as any).isCompleted || (totalSent > 0 && currentSentIdx >= totalSent);

                  if (isCompleted) {
                    return `Tiến độ: 100% (${(lesson as any).highestAccuracy ?? 100}% Accuracy)`;
                  }
                  if (currentSentIdx > 0 && totalSent > 0) {
                    const percent = Math.round((currentSentIdx / totalSent) * 100);
                    return `Tiến độ: ${percent}% (Câu ${currentSentIdx}/${totalSent})`;
                  }
                  return "Tiến độ: Chưa bắt đầu";
                })()}
              </span>
              {(() => {
                const saved = localStorage.getItem(`listening_progress_${lesson.id}`);
                const currentSentIdx = saved ? parseInt(saved, 10) : 0;
                const totalSent = lesson.sentences?.length || 0;
                const hasProgress = totalSent > 0 && currentSentIdx > 0 && currentSentIdx < totalSent;

                return (
                  <button
                    onClick={() => onStartLesson(lesson)}
                    className="flex items-center gap-1.5 text-xs font-black text-emerald-600 hover:text-emerald-700 hover:scale-105 active:scale-95 transition-all"
                  >
                    {hasProgress ? 'Tiếp tục' : 'Bắt đầu'}
                    <ArrowRight size={14} />
                  </button>
                );
              })()}
            </div>
          </motion.div>
        ))}
      </div>
    </motion.div>
  );
};
