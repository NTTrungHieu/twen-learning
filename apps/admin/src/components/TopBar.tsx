import React from 'react';
import { User, ChevronsRight, Shield } from 'lucide-react';

interface TopBarProps {
  isFocusMode: boolean;
  onFocusToggle: () => void;
}

export const TopBar: React.FC<TopBarProps> = ({
  isFocusMode,
  onFocusToggle,
}) => {
  return (
    <header className="w-full bg-white border-b border-slate-100 px-8 py-4 flex justify-between items-center z-20 shrink-0 sticky top-0 shadow-sm">
      {/* LEFT: TITLE & FOCUS TOGGLE */}
      <div className="flex items-center gap-3">
        {isFocusMode && (
          <button
            onClick={onFocusToggle}
            className="p-2 bg-slate-50 hover:bg-slate-100 text-slate-500 hover:text-emerald-500 rounded-xl border border-slate-200/50 hover:border-emerald-200 transition-all flex items-center justify-center shrink-0 shadow-sm"
            title="Hiện thanh bên"
          >
            <ChevronsRight size={16} className="animate-pulse" />
          </button>
        )}
        <div className="flex items-center gap-2">
          <Shield size={18} className="text-emerald-600" />
          <h2 className="text-sm font-black text-slate-800 tracking-tight">Trang Quản Trị Hệ Thống</h2>
        </div>
      </div>

      {/* RIGHT: ADMIN PROFILE */}
      <div className="flex items-center gap-4">
        <span className="text-[10px] font-black bg-emerald-100 text-emerald-700 px-2.5 py-1 rounded-full uppercase tracking-wider">
          Hệ Thống CMS Active
        </span>

        <div className="h-6 w-px bg-slate-200" />

        {/* Mock User Details */}
        <div className="flex items-center gap-2.5">
          <div className="w-9 h-9 bg-emerald-50 text-emerald-600 rounded-full flex items-center justify-center font-bold text-xs border border-emerald-100">
            <User size={16} />
          </div>
          <div className="text-left leading-none">
            <p className="text-xs font-black text-slate-800">Administrator</p>
            <span className="text-[9px] font-bold text-slate-400 uppercase tracking-wider mt-1 block leading-none">Hệ thống Twen-Learning</span>
          </div>
        </div>
      </div>
    </header>
  );
};

export default TopBar;
