import React, { useState } from 'react';
import { useMutation } from '@tanstack/react-query';
import { PenTool, Sparkles, ArrowRight } from 'lucide-react';
import { apiFetch } from '../lib/api';

export default function WritingPage() {
  const [essayPrompt, setEssayPrompt] = useState<string>('Describe a memorable vacation');
  const [essayText, setEssayText] = useState<string>('Last year I go to Dalat. The weather was very colder but I feel happy.');
  const [writingFeedback, setWritingFeedback] = useState<any>(null);

  const submitWritingMutation = useMutation({
    mutationFn: (body: { prompt: string; text: string }) =>
      apiFetch('/writing/submit', {
        method: 'POST',
        body: JSON.stringify(body),
      }),
    onSuccess: (data) => {
      setWritingFeedback(data);
    },
  });

  const handleWritingSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    setWritingFeedback(null);
    submitWritingMutation.mutate({ prompt: essayPrompt, text: essayText });
  };

  return (
    <div className="w-full max-w-2xl bg-white border border-slate-100 rounded-3xl p-8 shadow-xl shadow-slate-100 mx-auto">
      <div className="flex items-center gap-3 mb-2">
        <div className="w-10 h-10 bg-blue-500/10 text-blue-500 rounded-xl flex items-center justify-center">
          <PenTool size={20} />
        </div>
        <h3 className="text-2xl font-black text-slate-800 tracking-tight">
          Giáo Viên Sửa Bài Viết AI
        </h3>
      </div>
      <p className="text-sm text-slate-500 font-medium mb-8 leading-relaxed">
        Nộp bài viết tiếng Anh của bạn dựa trên đề tài bất kỳ, Trí tuệ nhân tạo GPT sẽ chấm lỗi ngữ pháp, cấu trúc và đưa ra giải pháp sửa đổi cực kỳ cặn kẽ!
      </p>

      <form onSubmit={handleWritingSubmit} className="space-y-5">
        <div>
          <label className="text-[10px] font-black text-slate-400 uppercase tracking-widest block mb-2">Chủ đề bài luận (Prompt):</label>
          <input
            type="text"
            value={essayPrompt}
            onChange={(e) => setEssayPrompt(e.target.value)}
            className="w-full px-4 py-3.5 rounded-2xl border-2 border-slate-100 focus:border-emerald-300 focus:outline-none font-bold text-slate-700 text-sm transition-all bg-slate-50/50"
            required
          />
        </div>

        <div>
          <label className="text-[10px] font-black text-slate-400 uppercase tracking-widest block mb-2">Bài viết tiếng Anh:</label>
          <textarea
            value={essayText}
            onChange={(e) => setEssayText(e.target.value)}
            rows={5}
            className="w-full px-4 py-3.5 rounded-2xl border-2 border-slate-100 focus:border-emerald-300 focus:outline-none font-semibold text-slate-700 text-sm transition-all bg-slate-50/50"
            placeholder="Type your essay here..."
            required
          />
        </div>

        <button
          type="submit"
          disabled={submitWritingMutation.isPending}
          className="w-full bg-slate-800 hover:bg-slate-900 text-white font-extrabold text-sm py-4 rounded-2xl transition-all shadow-lg shadow-slate-800/15 active:scale-[0.99] disabled:opacity-50"
        >
          {submitWritingMutation.isPending ? '⏳ Giáo sư AI đang phân tích lỗi ngữ pháp...' : '🚀 Nộp bài & Nhận nhận xét'}
        </button>
      </form>

      {/* WRITING FEEDBACK RESULT */}
      {writingFeedback && (
        <div className="mt-8 border-t border-slate-100 pt-8 animate-fadeIn">
          <h4 className="text-md font-black text-slate-800 mb-4 flex items-center gap-1.5">
            <Sparkles size={16} className="text-amber-500 animate-spin" />
            <span>Báo Cáo Phân Tích Chi Tiết:</span>
          </h4>
          <div className="grid grid-cols-2 gap-4 mb-6">
            <div className="bg-emerald-50/50 rounded-2xl p-4 border border-emerald-100/50 text-center shadow-sm">
              <p className="text-[9px] font-black text-emerald-600 uppercase tracking-widest leading-none mb-1">Điểm đánh giá</p>
              <p className="text-4xl font-black text-emerald-800">{writingFeedback.score}/100</p>
            </div>
            <div className="bg-blue-50/50 rounded-2xl p-4 border border-blue-100/50 text-center shadow-sm">
              <p className="text-[9px] font-black text-blue-600 uppercase tracking-widest leading-none mb-1">Cấp độ phù hợp</p>
              <p className="text-4xl font-black text-blue-800">{writingFeedback.cefrLevel}</p>
            </div>
          </div>

          <div className="space-y-4">
            <p className="text-[10px] font-black text-slate-400 uppercase tracking-widest block mb-1">Lỗi sai được khoanh vùng:</p>
            {writingFeedback.errorsList.map((err: any, i: number) => (
              <div key={i} className="bg-rose-50/30 border border-rose-100/50 rounded-2xl p-4">
                <div className="flex flex-wrap gap-2 mb-2 items-center">
                  <span className="text-red-500 line-through font-bold text-sm">"{err.originalText}"</span>
                  <ArrowRight size={14} className="text-slate-400" />
                  <span className="text-emerald-600 font-black text-sm">"{err.correctedText}"</span>
                </div>
                <span className="text-[8px] font-black uppercase tracking-widest bg-rose-100/50 text-rose-700 px-2.5 py-0.5 rounded-md border border-rose-100">
                  {err.errorType}
                </span>
                <p className="text-xs font-semibold text-slate-500 mt-2 leading-relaxed">{err.explanation}</p>
              </div>
            ))}
          </div>

          <div className="mt-6 bg-slate-50 border border-slate-100 rounded-2xl p-5 shadow-inner">
            <p className="text-[10px] font-black text-slate-400 uppercase tracking-widest block mb-2">Lời khuyên của chuyên gia:</p>
            <p className="text-sm text-slate-700 font-semibold leading-relaxed">{writingFeedback.overallFeedback}</p>
          </div>
        </div>
      )}
    </div>
  );
}
