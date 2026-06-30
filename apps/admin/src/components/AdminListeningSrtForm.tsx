import React from 'react';
import { Sparkles, UploadCloud, FileCode, FileText } from 'lucide-react';
import type { SrtSentence } from '../utils/srt';

interface AdminListeningSrtFormProps {
  title: string;
  setTitle: (v: string) => void;
  difficulty: 'Beginner' | 'Intermediate' | 'Advanced';
  setDifficulty: (v: 'Beginner' | 'Intermediate' | 'Advanced') => void;
  lessonType: 'dictation' | 'video';
  setLessonType: (v: 'dictation' | 'video') => void;
  blankCount: number;
  setBlankCount: (v: number) => void;
  mediaFile: File | null;
  mediaFileType: 'audio' | 'video';
  srtEnglishFile: File | null;
  srtVietnameseFile: File | null;
  parsedSrtSentences: SrtSentence[];
  loading: boolean;
  mediaInputRef: React.RefObject<HTMLInputElement>;
  srtEngInputRef: React.RefObject<HTMLInputElement>;
  srtViInputRef: React.RefObject<HTMLInputElement>;
  onMediaFileChange: (e: React.ChangeEvent<HTMLInputElement>) => void;
  onSrtEnglishChange: (e: React.ChangeEvent<HTMLInputElement>) => void;
  onSrtVietnameseChange: (e: React.ChangeEvent<HTMLInputElement>) => void;
  onSubmit: (e: React.FormEvent) => void;
}

export function AdminListeningSrtForm({
  title,
  setTitle,
  difficulty,
  setDifficulty,
  lessonType,
  setLessonType,
  blankCount,
  setBlankCount,
  mediaFile,
  mediaFileType,
  srtEnglishFile,
  srtVietnameseFile,
  parsedSrtSentences,
  loading,
  mediaInputRef,
  srtEngInputRef,
  srtViInputRef,
  onMediaFileChange,
  onSrtEnglishChange,
  onSrtVietnameseChange,
  onSubmit,
}: AdminListeningSrtFormProps) {
  return (
    <form onSubmit={onSubmit} className="flex flex-col gap-4">
      <div className="flex flex-col gap-1">
        <label className="text-[10px] font-black text-slate-400 uppercase tracking-wider">Tiêu Đề Bài Học *</label>
        <input
          type="text"
          placeholder="IELTS Listening Section 1..."
          value={title}
          onChange={(e) => setTitle(e.target.value)}
          className="w-full px-4 py-2.5 rounded-xl border border-slate-200 bg-white font-semibold text-sm text-slate-800 focus:outline-none focus:border-teal-500 transition-all"
        />
      </div>

      <div className="grid grid-cols-2 gap-4">
        <div className="flex flex-col gap-1">
          <label className="text-[10px] font-black text-slate-400 uppercase tracking-wider">Độ Khó *</label>
          <select
            value={difficulty}
            onChange={(e: any) => setDifficulty(e.target.value)}
            className="w-full px-3 py-2.5 rounded-xl border border-slate-200 bg-white font-bold text-xs text-slate-700 focus:outline-none focus:border-teal-500 transition-all"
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
            className="w-full px-3 py-2.5 rounded-xl border border-slate-200 bg-white font-bold text-xs text-slate-700 focus:outline-none focus:border-teal-500 transition-all"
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
            className="w-full px-3 py-2.5 rounded-xl border border-slate-200 bg-white font-bold text-xs text-slate-700 focus:outline-none focus:border-teal-500 transition-all"
          >
            <option value={1}>1 từ</option>
            <option value={2}>2 từ</option>
            <option value={3}>3 từ</option>
            <option value={4}>4 từ</option>
            <option value={5}>5 từ</option>
          </select>
        </div>
      )}

      {/* Media File Upload (Audio/Video) */}
      <div className="flex flex-col gap-1">
        <label className="text-[10px] font-black text-slate-400 uppercase tracking-wider">File âm thanh / video (Tối đa 50MB) *</label>
        <div
          onClick={() => mediaInputRef.current?.click()}
          className={`border-2 border-dashed rounded-2xl p-4 text-center transition-all cursor-pointer flex flex-col items-center justify-center gap-1.5 group ${
            mediaFile 
              ? 'border-teal-500/65 bg-teal-50/10' 
              : 'border-slate-200 bg-slate-50/50 hover:bg-slate-50 hover:border-slate-400'
          }`}
        >
          <input
            type="file"
            ref={mediaInputRef}
            onChange={onMediaFileChange}
            accept="audio/*,video/*"
            className="hidden"
          />
          <UploadCloud size={18} className={mediaFile ? 'text-teal-600' : 'text-slate-400'} />
          {mediaFile ? (
            <div>
              <p className="text-[11px] font-black text-slate-800 line-clamp-1">{mediaFile.name}</p>
              <p className="text-[9px] font-bold text-slate-400">
                {(mediaFile.size / (1024 * 1024)).toFixed(2)} MB • {mediaFileType.toUpperCase()}
              </p>
            </div>
          ) : (
            <p className="text-[11px] font-black text-slate-650">Tải lên tệp âm thanh hoặc video (.mp3, .mp4, v.v.)</p>
          )}
        </div>
      </div>

      {/* SRT Subtitles Upload (English required, Vietnamese optional) */}
      <div className="grid grid-cols-2 gap-3">
        <div className="flex flex-col gap-1">
          <label className="text-[9px] font-black text-slate-400 uppercase tracking-wider">Phụ đề tiếng Anh (SRT) *</label>
          <div 
            onClick={() => srtEngInputRef.current?.click()}
            className={`border rounded-xl p-2.5 text-center cursor-pointer transition-all ${
              srtEnglishFile ? 'border-teal-500 bg-teal-50/20 text-teal-700' : 'border-slate-200 hover:bg-slate-50 text-slate-600'
            }`}
          >
            <input
              type="file"
              ref={srtEngInputRef}
              onChange={onSrtEnglishChange}
              accept=".srt"
              className="hidden"
            />
            <FileCode size={14} className="mx-auto mb-1 text-teal-600" />
            <span className="text-[10px] font-bold block truncate">
              {srtEnglishFile ? srtEnglishFile.name : 'Chọn File SRT'}
            </span>
          </div>
        </div>

        <div className="flex flex-col gap-1">
          <label className="text-[9px] font-black text-slate-400 uppercase tracking-wider">Phụ đề tiếng Việt (SRT)</label>
          <div 
            onClick={() => srtViInputRef.current?.click()}
            className={`border rounded-xl p-2.5 text-center cursor-pointer transition-all ${
              srtVietnameseFile ? 'border-teal-500 bg-teal-50/20 text-teal-700' : 'border-slate-200 hover:bg-slate-50 text-slate-650'
            }`}
          >
            <input
              type="file"
              ref={srtViInputRef}
              onChange={onSrtVietnameseChange}
              accept=".srt"
              className="hidden"
            />
            <FileText size={14} className="mx-auto mb-1 text-emerald-600" />
            <span className="text-[10px] font-bold block truncate">
              {srtVietnameseFile ? srtVietnameseFile.name : 'Chọn File SRT (Không bắt buộc)'}
            </span>
          </div>
        </div>
      </div>

      {/* Instant parsed subtitles preview on the form panel */}
      {parsedSrtSentences.length > 0 && (
        <div className="p-3 bg-slate-50 border border-slate-150 rounded-2xl">
          <span className="text-[9px] font-black text-slate-400 uppercase block mb-1">
            Xem trước phụ đề đã nạp ({parsedSrtSentences.length} câu)
          </span>
          <div className="max-h-[80px] overflow-y-auto pr-1 flex flex-col gap-1 text-[10px] font-bold text-slate-600">
            {parsedSrtSentences.slice(0, 3).map((s, i) => (
              <div key={i} className="line-clamp-1">
                [{s.startTime.toFixed(1)}s] {s.text}
              </div>
            ))}
            {parsedSrtSentences.length > 3 && (
              <div className="text-slate-400 italic">...và {parsedSrtSentences.length - 3} câu thoại khác.</div>
            )}
          </div>
        </div>
      )}

      <button
        type="submit"
        disabled={loading}
        className="w-full flex items-center justify-center gap-1.5 py-3 rounded-xl bg-teal-600 hover:bg-teal-750 text-white font-black text-xs shadow-md active:scale-[0.98] transition-all disabled:opacity-50 disabled:pointer-events-none"
      >
        <Sparkles size={14} />
        {loading ? 'ĐANG PHÂN TÍCH...' : 'PHÂN TÍCH PHỤ ĐỀ SRT & DỊCH AI'}
      </button>
    </form>
  );
}
