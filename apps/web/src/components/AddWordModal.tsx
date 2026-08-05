import React, { useState } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import { X, Sparkles, Loader2, CheckCircle2, AlertCircle, Search, Save, FolderOpen } from 'lucide-react';
import { apiFetch } from '../lib/api';

// Import Sub-components
import AudioPlayer from './add-word/AudioPlayer';
import EditableBlock from './add-word/EditableBlock';
import SkeletonLoader from './add-word/SkeletonLoader';
import EmptyState from './add-word/EmptyState';

interface AddWordModalProps {
  isOpen: boolean;
  onClose: () => void;
  onWordAdded: () => void;
}

export const AddWordModal: React.FC<AddWordModalProps> = ({ isOpen, onClose, onWordAdded }) => {
  const [wordInput, setWordInput] = useState('');
  const [definition, setDefinition] = useState('');
  const [example, setExample] = useState('');
  const [meaningVi, setMeaningVi] = useState('');
  const [exampleVi, setExampleVi] = useState('');
  
  // States lưu trữ phonetic, audioUrl, partOfSpeech
  const [phonetic, setPhonetic] = useState('');
  const [audioUrl, setAudioUrl] = useState('');
  const [partOfSpeech, setPartOfSpeech] = useState('noun');
  const [selectedTopic, setSelectedTopic] = useState('it-english');

  const [isLoading, setIsLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [successData, setSuccessData] = useState<any>(null);
  const [hasSearched, setHasSearched] = useState(false);

  // Gọi endpoint /api/vocab/search để tra từ điển & dịch bằng Gemini
  const handleAIFill = async () => {
    if (!wordInput.trim()) return;
    setIsLoading(true);
    setError(null);
    setSuccessData(null);
    setHasSearched(false);

    try {
      const data = await apiFetch(`/vocab/search?word=${wordInput.trim()}`);
      
      // Đổ dữ liệu vào các state
      setDefinition(data.definitionEn || `The English word represents "${wordInput.trim()}"`);
      setExample(data.exampleEn || `We found useful usage of the word "${wordInput.trim()}".`);
      setMeaningVi(data.meaningVi || '');
      setExampleVi(data.exampleVi || '');
      setPhonetic(data.phonetic || '');
      setAudioUrl(data.audioUrl || '');
      setPartOfSpeech(data.partOfSpeech || 'noun');

      setHasSearched(true);
    } catch (err: any) {
      setError(err.message || 'Lỗi tra cứu từ điển trực tuyến');
    } finally {
      setIsLoading(false);
    }
  };

  // Lưu từ vựng đã được hoàn thiện
  const handleSaveWord = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!wordInput.trim() || !hasSearched) return;

    setIsLoading(true);
    setError(null);
    setSuccessData(null);

    try {
      await apiFetch('/vocab/generate', {
        method: 'POST',
        body: JSON.stringify({
          word: wordInput.trim(),
          definitionEn: definition,
          exampleEn: example,
          meaningVi,
          exampleVi,
          phonetic,
          audioUrl,
          partOfSpeech,
          topicId: selectedTopic,
        }),
      });

      setSuccessData({
        word: wordInput.trim(),
        phonetic,
        partOfSpeech,
        meaningVi,
        exampleEn: example,
        exampleVi,
      });

      // Reset Form sau khi thành công
      setWordInput('');
      setDefinition('');
      setExample('');
      setMeaningVi('');
      setExampleVi('');
      setPhonetic('');
      setAudioUrl('');
      setHasSearched(false);
      
      onWordAdded();
    } catch (err: any) {
      setError(err.message || 'Lỗi kết nối máy chủ API.');
    } finally {
      setIsLoading(false);
    }
  };

  return (
    <AnimatePresence>
      {isOpen && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4">
          {/* Backdrop mờ nền */}
          <motion.div
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            onClick={onClose}
            className="absolute inset-0 bg-slate-900/45 backdrop-blur-sm"
          />

          {/* Hộp thoại Modal chính */}
          <motion.div
            initial={{ scale: 0.95, opacity: 0, y: 15 }}
            animate={{ scale: 1, opacity: 1, y: 0 }}
            exit={{ scale: 0.95, opacity: 0, y: 15 }}
            transition={{ type: 'spring', stiffness: 320, damping: 26 }}
            className="relative w-full max-w-lg bg-white rounded-[32px] shadow-2xl p-6 border border-slate-100 z-10 max-h-[92vh] overflow-y-auto text-left flex flex-col gap-5"
          >
            {/* Header */}
            <div className="flex justify-between items-center border-b border-slate-50 pb-3 shrink-0">
              <div className="flex items-center gap-2">
                <div className="w-8 h-8 bg-emerald-500/10 text-emerald-600 rounded-xl flex items-center justify-center">
                  <Sparkles size={18} />
                </div>
                <div>
                  <h3 className="text-sm font-black text-slate-800 tracking-tight leading-none">Tra Cứu Từ Vựng Trực Tuyến</h3>
                  <p className="text-[9px] font-bold text-slate-400 uppercase tracking-widest mt-1">Từ Điển Song Ngữ & Nhập Liệu</p>
                </div>
              </div>
              <button
                onClick={onClose}
                className="p-1.5 hover:bg-slate-100 rounded-full text-slate-400 hover:text-slate-600 transition-all"
              >
                <X size={18} />
              </button>
            </div>

            {/* Khối Nhập từ tìm kiếm */}
            <div className="space-y-1.5 shrink-0">
              <label className="text-[9px] font-black text-slate-400 uppercase tracking-widest block">
                Từ tiếng Anh cần học:
              </label>
              <div className="flex gap-2">
                <input
                  type="text"
                  value={wordInput}
                  onChange={(e) => setWordInput(e.target.value)}
                  placeholder="Ví dụ: serendipity, resilient, ubiquitous..."
                  className="flex-1 px-4 py-3 bg-slate-50 border border-slate-200 rounded-2xl focus:border-emerald-300 focus:outline-none font-bold text-slate-700 text-sm transition-all shadow-inner"
                  disabled={isLoading}
                  required
                />
                <button
                  type="button"
                  onClick={handleAIFill}
                  disabled={isLoading || !wordInput.trim()}
                  className="bg-emerald-500 hover:bg-emerald-600 text-white font-black px-5 rounded-2xl shadow-md shadow-emerald-500/10 active:scale-95 transition-all flex items-center gap-1.5 text-xs disabled:opacity-50 shrink-0"
                >
                  {isLoading ? <Loader2 size={14} className="animate-spin" /> : <Search size={14} />}
                  <span>Tra nhanh</span>
                </button>
              </div>
            </div>

            {/* Nội dung chính chia theo các trạng thái (Loading, Result, Empty) */}
            <div className="flex-1 overflow-y-auto space-y-4 pr-1">
              {isLoading ? (
                <SkeletonLoader />
              ) : error ? (
                <div className="flex items-start gap-2.5 bg-rose-50 border border-rose-100 text-rose-600 text-xs font-bold p-4 rounded-2xl">
                  <AlertCircle size={16} className="shrink-0 mt-0.5" />
                  <p className="leading-relaxed">{error}</p>
                </div>
              ) : hasSearched ? (
                <div className="space-y-4">
                  {/* PHẦN 1: KẾT QUẢ TRA CỨU (DISPLAY CARDS) */}
                  <div className="bg-white border border-slate-100 rounded-[24px] p-1.5 space-y-4">
                    
                    {/* Header Từ vựng & Phiên âm lớn, sang trọng */}
                    <div className="flex justify-between items-center px-3 py-2 bg-slate-50/50 rounded-2xl border border-slate-100/50">
                      <div>
                        <div className="flex items-center gap-2.5">
                          <h4 className="text-2xl font-black text-slate-800 tracking-tight capitalize leading-none">
                            {wordInput}
                          </h4>
                          <span className="px-2 py-0.5 rounded-md text-[8px] font-black uppercase tracking-wider text-emerald-600 bg-emerald-50 border border-emerald-100/30">
                            {partOfSpeech}
                          </span>
                        </div>
                        {phonetic && (
                          <p className="text-xs font-bold font-mono text-slate-400 mt-1.5">
                            /{phonetic}/
                          </p>
                        )}
                      </div>
                      <AudioPlayer audioUrl={audioUrl} />
                    </div>

                    <div className="space-y-3">
                      {/* Nghĩa tiếng Việt */}
                      <EditableBlock
                        label="Nghĩa Tiếng Việt"
                        valueEn={wordInput}
                        valueVi={meaningVi}
                        onChange={(_, vi) => setMeaningVi(vi)}
                        index={0}
                      />

                      {/* Định nghĩa Anh - Anh */}
                      <EditableBlock
                        label="Định nghĩa Anh-Anh"
                        valueEn={definition}
                        valueVi=""
                        onChange={(en) => setDefinition(en)}
                        index={1}
                      />

                      {/* Câu ví dụ sinh động */}
                      <EditableBlock
                        label="Ví dụ & Dịch nghĩa câu"
                        valueEn={example}
                        valueVi={exampleVi}
                        onChange={(en, vi) => {
                          setExample(en);
                          setExampleVi(vi);
                        }}
                        index={2}
                      />
                    </div>
                  </div>

                  {/* PHẦN 2: TÙY CHỈNH THÊM (CHỦ ĐỀ/FOLDER) */}
                  <div className="bg-slate-50/20 border border-slate-100 rounded-[24px] p-4 space-y-3 text-left">
                    <div className="flex items-center gap-2">
                      <div className="w-6 h-6 bg-blue-50 text-blue-500 rounded-lg flex items-center justify-center">
                        <FolderOpen size={14} />
                      </div>
                      <span className="text-[10px] font-black text-slate-700 uppercase tracking-wider">
                        Phân Loại & Chủ Đề Học
                      </span>
                    </div>
                    <div className="grid grid-cols-3 gap-2">
                      {[
                        { id: 'it-english', name: 'English for IT' },
                        { id: 'ielts', name: 'IELTS Acad.' },
                        { id: 'business', name: 'Business' },
                      ].map((topic) => (
                        <button
                          key={topic.id}
                          type="button"
                          onClick={() => setSelectedTopic(topic.id)}
                          className={`px-3 py-2.5 rounded-xl text-[11px] font-extrabold border transition-all text-center ${
                            selectedTopic === topic.id
                              ? 'bg-blue-500 text-white border-blue-500 shadow-md shadow-blue-500/10'
                              : 'bg-white text-slate-500 border-slate-150 hover:bg-slate-50'
                          }`}
                        >
                          {topic.name}
                        </button>
                      ))}
                    </div>
                  </div>
                </div>
              ) : (
                <EmptyState />
              )}

              {/* Thông báo Thành công PostgreSQL */}
              {successData && (
                <motion.div
                  initial={{ opacity: 0, y: 5 }}
                  animate={{ opacity: 1, y: 0 }}
                  className="bg-emerald-50 border border-emerald-100 text-emerald-800 text-xs font-bold p-4 rounded-2xl flex items-center gap-3"
                >
                  <CheckCircle2 size={18} className="text-emerald-500 shrink-0" />
                  <div>
                    <p className="font-black">Đã lưu thành công vào CSDL!</p>
                    <p className="text-[10px] opacity-80 mt-0.5">Từ vựng mới đã sẵn sàng cho các bài tập lặp lại khoảng cách SRS.</p>
                  </div>
                </motion.div>
              )}
            </div>

            {/* Nút lưu cuối cùng - Chỉ sáng lên và active khi đã có dữ liệu tra cứu thành công */}
            <div className="shrink-0 pt-2 border-t border-slate-50">
              <button
                type="submit"
                onClick={handleSaveWord}
                disabled={isLoading || !hasSearched}
                className="w-full bg-emerald-500 hover:bg-emerald-600 disabled:bg-slate-100 disabled:text-slate-400 disabled:shadow-none text-white font-black text-xs py-3.5 rounded-2xl shadow-lg shadow-emerald-500/10 hover:scale-[1.01] active:scale-[0.99] transition-all flex items-center justify-center gap-1.5 disabled:opacity-40 disabled:cursor-not-allowed"
              >
                <Save size={14} />
                <span>Lưu từ vựng & Đồng bộ SRS</span>
              </button>
            </div>
          </motion.div>
        </div>
      )}
    </AnimatePresence>
  );
};

export default AddWordModal;
