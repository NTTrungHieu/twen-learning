import React from 'react';
import { 
  Clock, 
  Edit, 
  Check, 
  Save, 
  Play, 
  Keyboard, 
  Sparkles, 
  HelpCircle 
} from 'lucide-react';

interface SentencePreview {
  sentenceIndex: number;
  text: string;
  startTime: number;
  endTime: number;
  translation: string;
  blanks: number[] | null;
}

interface LessonPreview {
  id: string;
  title: string;
  type: 'dictation' | 'video';
  mediaType?: 'audio' | 'video';
  lessonType?: 'dictation' | 'fill_blank';
  difficulty: 'Beginner' | 'Intermediate' | 'Advanced';
  mediaUrl: string;
  imageUrl?: string;
  topic?: string;
  duration?: string;
  description?: string;
  origin: 'manual' | 'youtube';
  sentences: SentencePreview[];
}

interface AdminListeningPreviewProps {
  activeTab: 'manual' | 'srt' | 'youtube' | 'manage';
  previewData: LessonPreview | null;
  selectedLessonForEdit: LessonPreview | null;
  isSavedToDb: boolean;
  loading: boolean;
  isYoutubeMedia: boolean;
  currentMediaUrl: string;
  isVideo: boolean;
  playingSentenceIdx: number | null;
  playSentenceSegment: (startTime: number, endTime: number, index: number) => void;
  onEditLesson: () => void;
  onSaveConfirm: () => void;
  mediaRef: React.RefObject<HTMLAudioElement | HTMLVideoElement | null>;
  handleTimeUpdate: () => void;
  handlePause: () => void;
}

export const AdminListeningPreview: React.FC<AdminListeningPreviewProps> = ({
  activeTab,
  previewData,
  selectedLessonForEdit,
  isSavedToDb,
  loading,
  isYoutubeMedia,
  currentMediaUrl,
  isVideo,
  playingSentenceIdx,
  playSentenceSegment,
  onEditLesson,
  onSaveConfirm,
  mediaRef,
  handleTimeUpdate,
  handlePause
}) => {
  const activeData = selectedLessonForEdit && activeTab === 'manage' ? selectedLessonForEdit : previewData;

  return (
    <>
      <h2 className="text-sm font-black text-slate-950 uppercase tracking-widest border-b border-slate-100 pb-3 flex items-center justify-between text-left">
        <span className="flex items-center gap-1.5">
          <Clock size={16} className="text-amber-500" />
          {activeTab === 'manage' ? 'Chi Tiết Bài Nghe Chọn Quản Lý' : 'Nghiệm Thu Preview Bài Học'}
        </span>
        {(previewData || selectedLessonForEdit) && (
          <div className="flex items-center gap-2">
            {selectedLessonForEdit && activeTab === 'manage' && (
              <button
                onClick={onEditLesson}
                className="flex items-center gap-1 px-2.5 py-1 bg-emerald-50 hover:bg-emerald-100 text-emerald-700 border border-emerald-200 rounded-lg text-[10px] font-black transition-all"
              >
                <Edit size={10} />
                Hiệu chỉnh bài
              </button>
            )}
            {isSavedToDb ? (
              <span className="text-[9px] font-black text-emerald-600 bg-emerald-50 border border-emerald-150 px-2 py-0.5 rounded-lg flex items-center gap-1">
                <Check size={10} />
                ĐÃ LƯU DATABASE
              </span>
            ) : (
              <div className="flex items-center gap-1.5">
                <span className="text-[9px] font-black text-amber-600 bg-amber-50 border border-amber-150 px-2 py-0.5 rounded-lg">
                  BẢN NHÁP PREVIEW
                </span>
                <button
                  onClick={onSaveConfirm}
                  disabled={loading}
                  className="flex items-center gap-1.5 px-3 py-1 bg-gradient-to-r from-emerald-600 to-teal-500 hover:from-emerald-700 hover:to-teal-600 text-white shadow-md rounded-lg text-[10px] font-black transition-all disabled:opacity-50"
                >
                  <Save size={10} />
                  LƯU VÀO DATABASE
                </button>
              </div>
            )}
          </div>
        )}
      </h2>

      {/* Preview Calibration Player */}
      {currentMediaUrl && (previewData || selectedLessonForEdit) && (
        <div className="p-4 bg-slate-50 border border-slate-150 rounded-2xl flex flex-col gap-2 w-full text-left">
          <span className="text-[10px] font-black text-slate-400 uppercase tracking-wider block">Trình phát căn mốc thời gian</span>
          {isYoutubeMedia ? (
            <div className="w-full aspect-video rounded-xl overflow-hidden bg-black max-h-[160px] relative">
              <div id="yt-player-preview" className="w-full h-full" />
            </div>
          ) : isVideo ? (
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
            <p className="text-[8.5px] font-semibold text-slate-500 leading-tight">
              **Phím tắt hotkey**: `Space` để Dừng/Phát âm thanh • `Ctrl + ← / →` để Tua lùi/tiến 1 giây.
            </p>
          </div>
        </div>
      )}

      <div className="flex-1 min-h-[300px] flex flex-col justify-center items-center text-center w-full">
        {(previewData || selectedLessonForEdit) && activeData ? (
          <div className="w-full flex flex-col gap-6">
            {/* Lesson info card */}
            <div className="p-4 bg-slate-50 border border-slate-150 rounded-2xl flex flex-col md:flex-row items-start md:items-center justify-between gap-4 text-left">
              <div className="flex flex-col gap-1">
                <span className="text-[10px] font-black text-slate-400 uppercase tracking-wider">Tên Bài Học</span>
                <h3 className="text-sm font-black text-slate-900">{activeData.title}</h3>
              </div>
              <div className="flex items-center gap-2 shrink-0">
                <span className="px-2.5 py-1 rounded-xl bg-slate-800 text-white font-black text-[9px] uppercase">
                  {(activeData.lessonType === 'fill_blank' || activeData.type === 'video') ? 'Điền khuyết' : 'Chép chính tả'}
                </span>
                <span className="px-2.5 py-1 rounded-xl bg-emerald-500 text-white font-black text-[9px] uppercase">
                  {activeData.difficulty}
                </span>
              </div>
            </div>

            {/* Sentences list preview with play capability */}
            <div className="flex flex-col gap-4 text-left">
              <span className="text-[10px] font-black text-slate-400 uppercase tracking-wider block">Danh Sách Câu Đã Cắt ({activeData.sentences?.length || 0})</span>
              
              <div className="flex flex-col gap-4 max-h-[400px] overflow-y-auto pr-1">
                {activeData.sentences?.map((sent, sIdx) => {
                  const words = sent.text.trim().split(/\s+/);
                  return (
                    <div key={sent.sentenceIndex} className="p-4 bg-slate-50 hover:bg-slate-100/50 rounded-2xl border border-slate-150/70 transition-all flex flex-col gap-3">
                      {/* Top part: index & timing */}
                      <div className="flex items-center justify-between border-b border-slate-200/50 pb-2">
                        <span className="text-[9px] font-black text-slate-500 tracking-wider bg-white px-2 py-0.5 border border-slate-150 rounded-lg">
                          CÂU HỘI THOẠI #{sIdx + 1}
                        </span>
                        <div className="flex items-center gap-2">
                          <button
                            type="button"
                            onClick={() => playSentenceSegment(sent.startTime, sent.endTime, sIdx)}
                            className={`px-2.5 py-0.5 rounded text-[8px] font-black flex items-center gap-1 transition-all ${
                              playingSentenceIdx === sIdx
                                ? 'bg-emerald-500 text-white animate-pulse'
                                : 'bg-slate-200 text-slate-700 hover:bg-slate-300'
                            }`}
                          >
                            <Play size={8} />
                            {playingSentenceIdx === sIdx ? 'Đang phát...' : 'Nghe thử'}
                          </button>
                          <div className="flex items-center gap-1.5 text-[9px] font-black text-slate-400 bg-white px-2 py-0.5 border border-slate-150 rounded-lg">
                            <Clock size={9} />
                            {sent.startTime.toFixed(1)}s ➜ {sent.endTime.toFixed(1)}s
                          </div>
                        </div>
                      </div>

                      {/* Sentence English content */}
                      <div className="flex flex-col gap-1">
                        <span className="text-[8px] font-black text-slate-400 uppercase">TIẾNG ANH</span>
                        <div className="flex flex-wrap gap-1 mt-0.5">
                          {words.map((w, wIdx) => {
                            const isBlanked = sent.blanks?.includes(wIdx);
                            return (
                              <span
                                key={wIdx}
                                className={`px-1.5 py-0.5 rounded text-xs font-bold ${
                                  isBlanked 
                                    ? 'bg-amber-100 text-amber-800 border border-amber-250 border-dashed line-through' 
                                    : 'text-slate-800 font-semibold'
                                }`}
                              >
                                {w}
                              </span>
                            );
                          })}
                        </div>
                      </div>

                      {/* Sentence Vietnamese translation */}
                      {sent.translation && (
                        <div className="flex flex-col gap-0.5">
                          <span className="text-[8px] font-black text-slate-400 uppercase">BẢN DỊCH VIỆT NGỮ</span>
                          <p className="text-xs font-bold text-slate-700 italic">
                            {sent.translation}
                          </p>
                        </div>
                      )}

                      {/* Blank indicator tags */}
                      {sent.blanks && sent.blanks.length > 0 && (
                        <div className="flex items-center gap-1 flex-wrap">
                          <span className="text-[8px] font-black text-amber-600 bg-amber-50 px-1.5 py-0.5 rounded-md border border-amber-100 uppercase tracking-wider">
                            🔒 Đã đục lỗ từ số: {sent.blanks.map(idx => idx + 1).join(', ')}
                          </span>
                        </div>
                      )}
                    </div>
                  );
                })}
              </div>
            </div>
          </div>
        ) : (
          <div className="flex flex-col items-center gap-3 max-w-sm">
            {loading ? (
              <div className="relative w-16 h-16 flex items-center justify-center">
                <div className="absolute inset-0 rounded-full border-4 border-slate-100 border-t-emerald-500 animate-spin" />
                <Sparkles className="text-emerald-500 animate-pulse" size={24} />
              </div>
            ) : (
              <div className="p-4 bg-slate-50 border border-slate-200 rounded-3xl text-slate-400">
                <HelpCircle size={28} className="mx-auto text-slate-400" />
              </div>
            )}
            <div>
              <p className="text-xs font-black text-slate-800">
                {loading ? 'Hệ thống AI đang tính toán...' : 'Chưa có bài học nào được chọn'}
              </p>
              <p className="text-[10px] font-semibold text-slate-400 mt-1">
                {loading 
                  ? 'Hệ thống đang dịch nghĩa và chuẩn bị bản nháp bài tập.' 
                  : activeTab === 'manage' 
                    ? 'Vui lòng nhấp vào một bài học trong danh sách bên trái để xem trước thông tin hoặc hiệu chỉnh.'
                    : 'Hãy cấu hình ở bảng bên trái và bấm nút kích hoạt để bắt đầu phân tích.'}
              </p>
            </div>
          </div>
        )}
      </div>
    </>
  );
};
