import React from 'react';
import { 
  Edit, 
  Play, 
  Keyboard, 
  MousePointerClick 
} from 'lucide-react';

interface SentencePreview {
  sentenceIndex: number;
  text: string;
  startTime: number;
  endTime: number;
  translation: string;
  blanks: number[] | null;
}

interface AdminListeningEditFormProps {
  editTitle: string;
  setEditTitle: (val: string) => void;
  editDifficulty: 'Beginner' | 'Intermediate' | 'Advanced';
  setEditDifficulty: (val: 'Beginner' | 'Intermediate' | 'Advanced') => void;
  editType: 'dictation' | 'video';
  editDescription: string;
  setEditDescription: (val: string) => void;
  editTopic: string;
  setEditTopic: (val: string) => void;
  editDuration: string;
  setEditDuration: (val: string) => void;
  editMediaUrl: string;
  setEditMediaUrl: (val: string) => void;
  editSentences: SentencePreview[];
  setEditSentences: React.Dispatch<React.SetStateAction<SentencePreview[]>>;
  onSave: (e: React.FormEvent) => void;
  onCancel: () => void;
  loading: boolean;
  playingSentenceIdx: number | null;
  playSentenceSegment: (startTime: number, endTime: number, index: number) => void;
  adjustTime: (sentenceIdx: number, type: 'start' | 'end', delta: number) => void;
  toggleWordBlank: (sentenceIdx: number, wordIdx: number) => void;
  currentMediaUrl: string;
  isVideo: boolean;
  mediaRef: React.RefObject<HTMLAudioElement | HTMLVideoElement | null>;
  handleTimeUpdate: () => void;
  handlePause: () => void;
}

export const AdminListeningEditForm: React.FC<AdminListeningEditFormProps> = ({
  editTitle,
  setEditTitle,
  editDifficulty,
  setEditDifficulty,
  editType,
  editDescription,
  setEditDescription,
  editTopic,
  setEditTopic,
  editDuration,
  setEditDuration,
  editMediaUrl,
  setEditMediaUrl,
  editSentences,
  setEditSentences,
  onSave,
  onCancel,
  loading,
  playingSentenceIdx,
  playSentenceSegment,
  adjustTime,
  toggleWordBlank,
  currentMediaUrl,
  isVideo,
  mediaRef,
  handleTimeUpdate,
  handlePause
}) => {
  return (
    <form onSubmit={onSave} className="w-full flex flex-col gap-5">
      <div className="flex items-center justify-between border-b border-slate-100 pb-3 text-left">
        <h3 className="text-xs font-black text-slate-900 uppercase tracking-wider flex items-center gap-1">
          <Edit size={14} className="text-emerald-500" />
          Hiệu Chỉnh Bài Học Nghe
        </h3>
        <button
          type="button"
          onClick={onCancel}
          className="text-[10px] font-black text-slate-500 hover:text-slate-800"
        >
          Quay lại xem trước
        </button>
      </div>

      {/* Real-time Time Calibrator Player */}
      {currentMediaUrl && (
        <div className="p-4 bg-slate-50 border border-slate-150 rounded-2xl flex flex-col gap-2">
          <span className="text-[10px] font-black text-slate-400 uppercase tracking-wider block text-left">Trình phát căn mốc thời gian</span>
          {isVideo ? (
            <video
              ref={mediaRef as React.RefObject<HTMLVideoElement>}
              src={currentMediaUrl}
              controls
              onTimeUpdate={handleTimeUpdate}
              onPause={handlePause}
              className="w-full rounded-xl border border-slate-205 max-h-[160px] bg-black"
            />
          ) : (
            <audio
              ref={mediaRef as React.RefObject<HTMLAudioElement>}
              src={currentMediaUrl}
              controls
              onTimeUpdate={handleTimeUpdate}
              onPause={handlePause}
              className="w-full"
            />
          )}
          
          <div className="flex items-center gap-1.5 mt-1 bg-white p-2 rounded-xl border border-slate-150">
            <Keyboard size={12} className="text-slate-500 shrink-0" />
            <p className="text-[8.5px] font-semibold text-slate-500 leading-tight text-left">
              **Phím tắt hotkey**: `Space` để Dừng/Phát âm thanh • `Ctrl + ← / →` để Tua lùi/tiến 1 giây.
            </p>
          </div>
        </div>
      )}

      <div className="grid grid-cols-1 md:grid-cols-2 gap-4 text-left">
        <div className="flex flex-col gap-1">
          <label className="text-[9px] font-black text-slate-400 uppercase">Tiêu đề bài học</label>
          <input
            type="text"
            value={editTitle}
            onChange={(e) => setEditTitle(e.target.value)}
            className="px-3 py-2 border border-slate-200 rounded-xl text-xs font-semibold focus:outline-none focus:border-emerald-500 bg-white text-slate-800"
            required
          />
        </div>
        <div className="flex flex-col gap-1">
          <label className="text-[9px] font-black text-slate-400 uppercase">Độ khó</label>
          <select
            value={editDifficulty}
            onChange={(e: any) => setEditDifficulty(e.target.value)}
            className="px-3 py-2 border border-slate-200 rounded-xl text-xs font-bold text-slate-700 focus:outline-none focus:border-emerald-500 bg-white"
          >
            <option value="Beginner">Beginner</option>
            <option value="Intermediate">Intermediate</option>
            <option value="Advanced">Advanced</option>
          </select>
        </div>
        <div className="flex flex-col gap-1">
          <label className="text-[9px] font-black text-slate-400 uppercase">Chủ đề (Topic)</label>
          <input
            type="text"
            value={editTopic}
            onChange={(e) => setEditTopic(e.target.value)}
            className="px-3 py-2 border border-slate-200 rounded-xl text-xs font-semibold focus:outline-none focus:border-emerald-500 bg-white text-slate-800"
          />
        </div>
        <div className="flex flex-col gap-1">
          <label className="text-[9px] font-black text-slate-400 uppercase">Thời lượng (Duration)</label>
          <input
            type="text"
            value={editDuration}
            onChange={(e) => setEditDuration(e.target.value)}
            className="px-3 py-2 border border-slate-200 rounded-xl text-xs font-semibold focus:outline-none focus:border-emerald-500 bg-white text-slate-800"
          />
        </div>
        <div className="md:col-span-2 flex flex-col gap-1">
          <label className="text-[9px] font-black text-slate-400 uppercase">Mô tả ngắn</label>
          <input
            type="text"
            value={editDescription}
            onChange={(e) => setEditDescription(e.target.value)}
            className="px-3 py-2 border border-slate-200 rounded-xl text-xs font-semibold focus:outline-none focus:border-emerald-500 bg-white text-slate-800"
          />
        </div>
        <div className="md:col-span-2 flex flex-col gap-1">
          <label className="text-[9px] font-black text-slate-400 uppercase">Đường dẫn tệp âm thanh/video (Media URL)</label>
          <input
            type="text"
            value={editMediaUrl}
            onChange={(e) => setEditMediaUrl(e.target.value)}
            className="px-3 py-2 border border-slate-200 rounded-xl text-xs font-semibold focus:outline-none focus:border-emerald-500 bg-white text-slate-800"
            required
          />
        </div>
      </div>

      {/* Edit Sentences with Interactive Blank Selection */}
      <div className="flex flex-col gap-3 mt-2 text-left">
        <span className="text-[9px] font-black text-slate-400 uppercase tracking-wider block">Các câu thoại chi tiết ({editSentences.length})</span>
        <div className="flex flex-col gap-3 max-h-[300px] overflow-y-auto pr-1">
          {editSentences.map((sent, idx) => (
            <div key={idx} className="p-3.5 bg-slate-50 border border-slate-150 rounded-xl flex flex-col gap-3">
              <div className="flex items-center justify-between border-b border-slate-200/50 pb-2">
                <span className="text-[8.5px] font-black text-slate-500">CÂU #{idx + 1}</span>
                <div className="flex items-center gap-2">
                  <button
                    type="button"
                    onClick={() => playSentenceSegment(sent.startTime, sent.endTime, idx)}
                    className={`px-2.5 py-0.5 rounded text-[8px] font-black flex items-center gap-1 transition-all ${
                      playingSentenceIdx === idx
                        ? 'bg-emerald-500 text-white animate-pulse'
                        : 'bg-slate-200 text-slate-700 hover:bg-slate-300'
                    }`}
                  >
                    <Play size={8} />
                    {playingSentenceIdx === idx ? 'Đang phát...' : 'Nghe thử'}
                  </button>
                  
                  {/* Timing Adjustment Calibration Buttons */}
                  <div className="flex items-center gap-1 border border-slate-200 bg-white rounded-lg p-0.5">
                    <span className="text-[8px] text-slate-400 font-bold px-1">Bắt đầu: {sent.startTime}s</span>
                    <button type="button" onClick={() => adjustTime(idx, 'start', -0.1)} className="px-1 text-[8.5px] font-bold bg-slate-100 hover:bg-slate-250 rounded">-0.1</button>
                    <button type="button" onClick={() => adjustTime(idx, 'start', 0.1)} className="px-1 text-[8.5px] font-bold bg-slate-100 hover:bg-slate-250 rounded">+0.1</button>
                  </div>

                  <div className="flex items-center gap-1 border border-slate-200 bg-white rounded-lg p-0.5">
                    <span className="text-[8px] text-slate-400 font-bold px-1">Kết thúc: {sent.endTime}s</span>
                    <button type="button" onClick={() => adjustTime(idx, 'end', -0.1)} className="px-1 text-[8.5px] font-bold bg-slate-100 hover:bg-slate-250 rounded">-0.1</button>
                    <button type="button" onClick={() => adjustTime(idx, 'end', 0.1)} className="px-1 text-[8.5px] font-bold bg-slate-100 hover:bg-slate-250 rounded">+0.1</button>
                  </div>
                </div>
              </div>
              
              <div className="flex flex-col gap-2">
                {/* English text edit input */}
                <div className="flex flex-col gap-0.5">
                  <label className="text-[8px] font-black text-slate-400 uppercase">Soạn Text tiếng Anh</label>
                  <input
                    type="text"
                    value={sent.text}
                    onChange={(e) => {
                      const next = [...editSentences];
                      next[idx].text = e.target.value;
                      setEditSentences(next);
                    }}
                    className="w-full px-2.5 py-1.5 border border-slate-200 rounded-xl text-xs font-semibold focus:outline-none focus:border-emerald-500 bg-white text-slate-800"
                    placeholder="Câu tiếng Anh..."
                  />
                </div>

                {/* Interactive Word Blank Selection */}
                {editType === 'video' && (
                  <div className="flex flex-col gap-1">
                    <div className="flex items-center justify-between">
                      <label className="text-[8px] font-black text-amber-600 uppercase flex items-center gap-1">
                        <MousePointerClick size={10} />
                        Click vào các từ để thiết lập ô đục lỗ (Blanks)
                      </label>
                      <span className="text-[8px] font-bold text-slate-400">
                        Đã chọn: {sent.blanks ? sent.blanks.length : 0}/5 từ
                      </span>
                    </div>
                    <div className="flex flex-wrap gap-1.5 p-2 bg-slate-100/50 border border-slate-150 rounded-xl">
                      {sent.text.trim().split(/\s+/).map((w, wIdx) => {
                        const isBlanked = Array.isArray(sent.blanks) && sent.blanks.includes(wIdx);
                        return (
                          <button
                            key={wIdx}
                            type="button"
                            onClick={() => toggleWordBlank(idx, wIdx)}
                            className={`px-2 py-0.5 rounded text-[10px] font-bold transition-all ${
                              isBlanked
                                ? 'bg-amber-500 text-white shadow-sm border border-amber-600'
                                : 'bg-white hover:bg-slate-200 text-slate-700 border border-slate-200'
                            }`}
                          >
                            {w}
                          </button>
                        );
                      })}
                    </div>
                  </div>
                )}

                {/* Vietnamese Translation input */}
                <div className="flex flex-col gap-0.5">
                  <label className="text-[8px] font-black text-slate-400 uppercase">Bản dịch Việt ngữ</label>
                  <input
                    type="text"
                    value={sent.translation}
                    onChange={(e) => {
                      const next = [...editSentences];
                      next[idx].translation = e.target.value;
                      setEditSentences(next);
                    }}
                    className="w-full px-2.5 py-1.5 border border-slate-200 rounded-xl text-xs font-semibold text-slate-750 focus:outline-none focus:border-emerald-500 bg-white text-slate-800"
                    placeholder="Bản dịch tiếng Việt..."
                  />
                </div>
              </div>
            </div>
          ))}
        </div>
      </div>

      <div className="flex items-center gap-3">
        <button
          type="button"
          onClick={onCancel}
          className="flex-1 py-3 bg-slate-100 hover:bg-slate-200 text-slate-650 font-black text-xs rounded-xl transition-all"
        >
          HỦY BỎ
        </button>
        <button
          type="submit"
          disabled={loading}
          className="flex-1 py-3 bg-emerald-600 hover:bg-emerald-700 text-white font-black text-xs rounded-xl shadow-md transition-all disabled:opacity-50"
        >
          {loading ? 'ĐANG LƯU...' : 'LƯU THAY ĐỔI'}
        </button>
      </div>
    </form>
  );
};
