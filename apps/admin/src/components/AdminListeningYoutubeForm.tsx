import React from 'react';
import { Sparkles, Youtube } from 'lucide-react';

interface Props {
  title: string;
  setTitle: (v: string) => void;
  difficulty: 'Beginner' | 'Intermediate' | 'Advanced';
  setDifficulty: (v: 'Beginner' | 'Intermediate' | 'Advanced') => void;
  lessonType: 'dictation' | 'video';
  setLessonType: (v: 'dictation' | 'video') => void;
  blankCount: number;
  setBlankCount: (v: number) => void;
  youtubeUrl: string;
  setYoutubeUrl: (v: string) => void;
  loading: boolean;
  onSubmit: (e: React.FormEvent) => void;
}

export function AdminListeningYoutubeForm({
  title, setTitle, difficulty, setDifficulty, lessonType, setLessonType,
  blankCount, setBlankCount, youtubeUrl, setYoutubeUrl, loading, onSubmit,
}: Props) {
  return (
    <form onSubmit={onSubmit} className="flex flex-col gap-5">
      <div className="flex flex-col gap-1">
        <label className="text-[10px] font-black text-slate-400 uppercase tracking-wider">Tiêu Đề Bài Học *</label>
        <input type="text" placeholder="IELTS Listening Section 1..." value={title}
          onChange={(e) => setTitle(e.target.value)}
          className="w-full px-4 py-2.5 rounded-xl border border-slate-200 bg-white font-semibold text-sm text-slate-800 focus:outline-none focus:border-rose-500 transition-all" />
      </div>

      <div className="grid grid-cols-2 gap-4">
        <div className="flex flex-col gap-1">
          <label className="text-[10px] font-black text-slate-400 uppercase tracking-wider">Độ Khó *</label>
          <select value={difficulty} onChange={(e: any) => setDifficulty(e.target.value)}
            className="w-full px-3 py-2.5 rounded-xl border border-slate-200 bg-white font-bold text-xs text-slate-700 focus:outline-none focus:border-rose-500 transition-all">
            <option value="Beginner">Beginner</option>
            <option value="Intermediate">Intermediate</option>
            <option value="Advanced">Advanced</option>
          </select>
        </div>
        <div className="flex flex-col gap-1">
          <label className="text-[10px] font-black text-slate-400 uppercase tracking-wider">Loại Bài Tập *</label>
          <select value={lessonType} onChange={(e: any) => setLessonType(e.target.value)}
            className="w-full px-3 py-2.5 rounded-xl border border-slate-200 bg-white font-bold text-xs text-slate-700 focus:outline-none focus:border-rose-500 transition-all">
            <option value="dictation">Chép chính tả (Câu)</option>
            <option value="video">Điền khuyết (Video)</option>
          </select>
        </div>
      </div>

      {lessonType === 'video' && (
        <div className="flex flex-col gap-1">
          <label className="text-[10px] font-black text-slate-400 uppercase tracking-wider">Số từ đục lỗ mỗi câu *</label>
          <select value={blankCount} onChange={(e) => setBlankCount(parseInt(e.target.value, 10))}
            className="w-full px-3 py-2.5 rounded-xl border border-slate-200 bg-white font-bold text-xs text-slate-700 focus:outline-none focus:border-rose-500 transition-all">
            <option value={1}>1 từ</option><option value={2}>2 từ</option><option value={3}>3 từ</option>
            <option value={4}>4 từ</option><option value={5}>5 từ</option>
          </select>
        </div>
      )}

      <div className="flex flex-col gap-1">
        <label className="text-[10px] font-black text-slate-400 uppercase tracking-wider">Đường Dẫn YouTube URL *</label>
        <div className="relative flex items-center">
          <input type="url" placeholder="https://www.youtube.com/watch?v=..." value={youtubeUrl}
            onChange={(e) => setYoutubeUrl(e.target.value)}
            className="w-full pl-10 pr-4 py-2.5 rounded-xl border border-slate-200 bg-white font-semibold text-xs text-slate-800 placeholder-slate-400 focus:outline-none focus:border-rose-500 transition-all" />
          <Youtube className="absolute left-3 text-rose-500" size={16} />
        </div>
        <p className="text-[10px] font-semibold text-slate-400 mt-1">
          Hệ thống sẽ tự bóc tách phụ đề gốc trên YouTube, sau đó dịch và đục lỗ bằng Gemini.
        </p>
      </div>

      <button type="submit" disabled={loading}
        className="w-full flex items-center justify-center gap-1.5 py-3 rounded-xl bg-rose-500 hover:bg-rose-600 text-white font-black text-xs shadow-md active:scale-[0.98] transition-all disabled:opacity-50 disabled:pointer-events-none">
        <Sparkles size={14} />
        {loading ? 'ĐANG CÀO PHỤ ĐỀ & DỊCH AI...' : 'AI TỰ ĐỘNG PHÂN TÍCH VÀ CÀO DỮ LIỆU'}
      </button>
    </form>
  );
}
