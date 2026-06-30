import { useState } from 'react';
import { Sparkles, X, Loader2 } from 'lucide-react';
import { motion, AnimatePresence } from 'framer-motion';
import { apiFetch } from '../lib/api';

interface GenerateVocabModalProps {
  isOpen: boolean;
  onClose: () => void;
  onVocabGenerated: () => void;
}

let vocabPrompt = 'Từ vựng chuyên ngành y tế nâng cao';
let vocabPromptCount = 10;

export default function GenerateVocabModal({ isOpen, onClose, onVocabGenerated }: GenerateVocabModalProps) {
  const [prompt, setPrompt] = useState(vocabPrompt);
  const [count, setCount] = useState(vocabPromptCount);
  const [isGenerating, setIsGenerating] = useState(false);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!prompt.trim() || count < 1 || count > 50) return;

    setIsGenerating(true);
    try {
      const data = await apiFetch('/vocab/generate-batch', {
        method: 'POST',
        body: JSON.stringify({ prompt, count }),
      });

      alert(`Đã tạo thành công bộ từ vựng: ${data.topicName}`);
      onVocabGenerated();
      setPrompt(vocabPrompt);
      setCount(vocabPromptCount);
      onClose();
    } catch (err: any) {
      console.error(err);
      alert(`Lỗi: ${err.message}`);
    } finally {
      setIsGenerating(false);
    }
  };

  return (
    <AnimatePresence>
      {isOpen && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-slate-900/40 backdrop-blur-sm">
          <motion.div
            initial={{ opacity: 0, scale: 0.95, y: 20 }}
            animate={{ opacity: 1, scale: 1, y: 0 }}
            exit={{ opacity: 0, scale: 0.95, y: 20 }}
            className="bg-white rounded-3xl w-full max-w-lg overflow-hidden shadow-2xl border border-slate-100"
          >
            <div className="flex justify-between items-center p-6 border-b border-slate-100 bg-slate-50/50">
              <div className="flex items-center gap-3">
                <div className="w-10 h-10 bg-amber-500/10 text-amber-500 rounded-xl flex items-center justify-center">
                  <Sparkles size={20} />
                </div>
                <div>
                  <h3 className="text-xl font-black text-slate-800 tracking-tight leading-none">AI Generate Chủ Đề</h3>
                  <p className="text-xs font-bold text-slate-400 mt-1 uppercase tracking-wider">Tạo bộ từ vựng tự động</p>
                </div>
              </div>
              <button 
                onClick={onClose}
                disabled={isGenerating}
                className="text-slate-400 hover:text-slate-600 hover:bg-slate-100 p-2 rounded-xl transition-colors disabled:opacity-50"
              >
                <X size={24} />
              </button>
            </div>

            <div className="p-6">
              <form onSubmit={handleSubmit} className="space-y-6">
                <div>
                  <label className="text-[10px] font-black text-slate-400 uppercase tracking-widest block mb-2">Chủ đề & Yêu cầu (Prompt):</label>
                  <textarea
                    autoFocus
                    value={prompt}
                    onChange={(e) => setPrompt(e.target.value)}
                    disabled={isGenerating}
                    rows={3}
                    placeholder="Ví dụ: Tạo từ vựng giao tiếp tại sân bay..."
                    className="w-full px-4 py-3 rounded-2xl border-2 border-slate-100 focus:border-amber-300 focus:outline-none font-semibold text-slate-700 text-sm transition-all bg-slate-50/50 disabled:opacity-50"
                    required
                  />
                  <p className="text-[10px] text-slate-400 mt-2 font-medium">Mẹo: Hệ thống sẽ tự kiểm tra và không sinh các từ đã có trong thư viện của bạn.</p>
                </div>

                <div>
                  <label className="text-[10px] font-black text-slate-400 uppercase tracking-widest block mb-2">Số lượng từ muốn tạo:</label>
                  <div className="flex items-center gap-3">
                    <input
                      type="number"
                      min={1}
                      max={50}
                      value={count}
                      onChange={(e) => setCount(parseInt(e.target.value))}
                      disabled={isGenerating}
                      className="w-24 px-4 py-3 rounded-2xl border-2 border-slate-100 focus:border-amber-300 focus:outline-none font-black text-slate-700 text-center transition-all bg-slate-50/50 disabled:opacity-50"
                      required
                    />
                    <span className="text-sm font-bold text-slate-400">từ vựng</span>
                  </div>
                </div>

                <div className="pt-2">
                  <button
                    type="submit"
                    disabled={isGenerating || !prompt.trim()}
                    className="w-full bg-slate-800 hover:bg-slate-900 text-white font-extrabold text-sm py-4 rounded-2xl transition-all shadow-lg shadow-slate-800/15 active:scale-[0.99] disabled:opacity-50 flex items-center justify-center gap-2"
                  >
                    {isGenerating ? (
                      <>
                        <Loader2 size={18} className="animate-spin" />
                        <span>⏳ AI đang khởi tạo (Có thể mất 10-20s)...</span>
                      </>
                    ) : (
                      <>
                        <Sparkles size={18} />
                        <span>✨ Generate Ngay</span>
                      </>
                    )}
                  </button>
                </div>
              </form>
            </div>
          </motion.div>
        </div>
      )}
    </AnimatePresence>
  );
}
