import React from 'react';
import { BookOpen } from 'lucide-react';

export const EmptyState: React.FC = () => {
  return (
    <div className="text-center py-10 px-4 border border-dashed border-slate-100 rounded-3xl bg-slate-50/20">
      <div className="w-14 h-14 bg-emerald-500/10 text-emerald-500 rounded-full flex items-center justify-center mx-auto mb-3">
        <BookOpen size={24} />
      </div>
      <h4 className="text-xs font-black text-slate-800 tracking-tight mb-1">Cơ sở dữ liệu sẵn sàng!</h4>
      <p className="text-[10px] text-slate-400 font-semibold max-w-[280px] mx-auto leading-relaxed">
        Nhập từ tiếng Anh chuẩn xác phía trên và bấm <b>Tra nhanh</b> để tự động dịch và lấy phát âm bản xứ từ Google Gemini & Dictionary.
      </p>
    </div>
  );
};

export default EmptyState;
