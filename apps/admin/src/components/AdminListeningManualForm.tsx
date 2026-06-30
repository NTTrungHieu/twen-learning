import React from 'react';
import { Sparkles, UploadCloud } from 'lucide-react';

interface AdminListeningManualFormProps {
  title: string;
  setTitle: (v: string) => void;
  difficulty: 'Beginner' | 'Intermediate' | 'Advanced';
  setDifficulty: (v: 'Beginner' | 'Intermediate' | 'Advanced') => void;
  lessonType: 'dictation' | 'video';
  setLessonType: (v: 'dictation' | 'video') => void;
  blankCount: number;
  setBlankCount: (v: number) => void;
  audioFile: File | null;
  rawScript: string;
  setRawScript: (v: string) => void;
  loading: boolean;
  fileInputRef: React.RefObject<HTMLInputElement>;
  onFileChange: (e: React.ChangeEvent<HTMLInputElement>) => void;
  onSubmit: (e: React.FormEvent) => void;
}

export function AdminListeningManualForm({
  title,
  setTitle,
  difficulty,
  setDifficulty,
  lessonType,
  setLessonType,
  blankCount,
  setBlankCount,
  audioFile,
  rawScript,
  setRawScript,
  loading,
  fileInputRef,
  onFileChange,
  onSubmit,
}: AdminListeningManualFormProps) {
  return (
    <form onSubmit={onSubmit} className="flex flex-col gap-4">
      <div className="flex flex-col gap-1">
        <label className="text-[10px] font-black text-slate-400 uppercase tracking-wider">Tiêu Đề Bài Học *</label>
        <input
          type="text"
          placeholder="IELTS Listening Section 1..."
          value={title}
          onChange={(e) => setTitle(e.target.value)}
          className="w-full px-4 py-2.5 rounded-xl border border-slate-200 bg-white font-semibold text-sm text-slate-800 focus:outline-none focus:border-emerald-500 transition-all"
        />
      </div>

      <div className="grid grid-cols-2 gap-4">
        <div className="flex flex-col gap-1">
          <label className="text-[10px] font-black text-slate-400 uppercase tracking-wider">Độ Khó *</label>
          <select
            value={difficulty}
            onChange={(e: any) => setDifficulty(e.target.value)}
            className="w-full px-3 py-2.5 rounded-xl border border-slate-200 bg-white font-bold text-xs text-slate-700 focus:outline-none focus:border-emerald-500 transition-all"
          >
            <option value="Beginner">Beginner</option>
            <option value="Intermediate">Intermediate</option>
            <option value="Advanced">Advanced</option>
          </select>
        </div>

        <div className="flex flex-col gap-1">
          <label className="text-[10px] font-black text-slate-400 uppercase tracking-wider">Loại Bài Tập *</label>
          <select
            value={lessonType}
            onChange={(e: any) => setLessonType(e.target.value)}
            className="w-full px-3 py-2.5 rounded-xl border border-slate-200 bg-white font-bold text-xs text-slate-700 focus:outline-none focus:border-emerald-500 transition-all"
          >
            <option value="dictation">Chép chính tả (Câu)</option>
            <option value="video">Điền khuyết (Video)</option>
          </select>
        </div>
      </div>

      {lessonType === 'video' && (
        <div className="flex flex-col gap-1">
          <label className="text-[10px] font-black text-slate-400 uppercase tracking-wider">Số từ đục lỗ mỗi câu *</label>
          <select
            value={blankCount}
            onChange={(e) => setBlankCount(parseInt(e.target.value, 10))}
            className="w-full px-3 py-2.5 rounded-xl border border-slate-200 bg-white font-bold text-xs text-slate-700 focus:outline-none focus:border-emerald-500 transition-all"
          >
            <option value={1}>1 từ</option>
            <option value={2}>2 từ</option>
            <option value={3}>3 từ</option>
            <option value={4}>4 từ</option>
            <option value={5}>5 từ</option>
          </select>
        </div>
      )}

      {/* Drag drop area */}
      <div
        onDragOver={(e) => e.preventDefault()}
        onClick={() => fileInputRef.current?.click()}
        className={`border-2 border-dashed rounded-2xl p-6 text-center transition-all cursor-pointer flex flex-col items-center justify-center gap-2 group ${
          audioFile 
            ? 'border-emerald-500/60 bg-emerald-50/10' 
            : 'border-slate-200 bg-slate-50/50 hover:bg-slate-50 hover:border-slate-400'
        }`}
      >
        <input
          type="file"
          ref={fileInputRef}
          onChange={onFileChange}
          accept="audio/*"
          className="hidden"
        />
        <div className={`p-3 rounded-full transition-all ${
          audioFile ? 'bg-emerald-100 text-emerald-600' : 'bg-slate-100 text-slate-500 group-hover:scale-110'
        }`}>
          <UploadCloud size={20} />
        </div>
        {audioFile ? (
          <div>
            <p className="text-xs font-black text-slate-800">{audioFile.name}</p>
            <p className="text-[10px] font-bold text-slate-400 mt-0.5">
              {(audioFile.size / (1024 * 1024)).toFixed(2)} MB • Nhấp để đổi tệp
            </p>
          </div>
        ) : (
          <div>
            <p className="text-xs font-black text-slate-800">
              Dẫn hoặc kéo thả file âm thanh vào đây
            </p>
            <p className="text-[10px] font-semibold text-slate-400 mt-0.5">
              Hỗ trợ tệp định dạng .mp3, .m4a, .wav
            </p>
          </div>
        )}
      </div>

      <div className="flex flex-col gap-1">
        <label className="text-[10px] font-black text-slate-400 uppercase tracking-wider">Kịch Bản Văn Bản (Script Text) *</label>
        <textarea
          rows={4}
          placeholder="Dán nội dung script tiếng Anh đầy đủ của bạn..."
          value={rawScript}
          onChange={(e) => setRawScript(e.target.value)}
          className="w-full px-3 py-2.5 border border-slate-200 rounded-xl font-medium text-xs text-slate-800 placeholder-slate-400 focus:outline-none focus:border-emerald-500 transition-all resize-none"
        />
      </div>

      <button
        type="submit"
        disabled={loading}
        className="w-full flex items-center justify-center gap-1.5 py-3 rounded-xl bg-emerald-600 hover:bg-emerald-700 text-white font-black text-xs shadow-md active:scale-[0.98] transition-all disabled:opacity-50 disabled:pointer-events-none"
      >
        <Sparkles size={14} className="animate-pulse" />
        {loading ? 'ĐANG TẢI VÀ PHÂN TÍCH AI...' : 'KÍCH HOẠT AI & TẠO BÀI HỌC'}
      </button>
    </form>
  );
}
