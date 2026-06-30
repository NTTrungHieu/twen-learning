import React from 'react';
import { Search, Plus, User, ChevronsRight } from 'lucide-react';

interface TopBarProps {
  searchTerm: string;
  onSearchChange: (value: string) => void;
  onAddWordClick: () => void;
  isFocusMode: boolean;
  onFocusToggle: () => void;
}

export const TopBar: React.FC<TopBarProps> = ({
  searchTerm,
  onSearchChange,
  onAddWordClick,
  isFocusMode,
  onFocusToggle,
}) => {
  return (
    <header className="w-full bg-white border-b border-slate-100 px-8 py-4 flex justify-between items-center z-20 shrink-0 sticky top-0 shadow-sm">
      {/* LEFT: SMART SEARCH BAR */}
      <div className="flex-1 max-w-md flex items-center gap-3">
        {isFocusMode && (
          <button
            onClick={onFocusToggle}
            className="p-2 bg-slate-50 hover:bg-slate-100 text-slate-500 hover:text-emerald-500 rounded-xl border border-slate-200/50 hover:border-emerald-200 transition-all flex items-center justify-center shrink-0 shadow-sm"
            title="Hiện thanh bên"
          >
            <ChevronsRight size={16} className="animate-pulse" />
          </button>
        )}
        <div className="relative w-full">
          <span className="absolute inset-y-0 left-0 flex items-center pl-3.5 pointer-events-none text-slate-400">
            <Search size={16} />
          </span>
          <input
            type="text"
            value={searchTerm}
            onChange={(e) => onSearchChange(e.target.value)}
            placeholder="Tìm nhanh từ vựng trong thư viện cá nhân..."
            className="w-full pl-10 pr-4 py-2.5 bg-slate-50 border border-slate-100 rounded-2xl focus:bg-white focus:border-emerald-300 focus:outline-none font-semibold text-slate-700 text-sm transition-all shadow-inner"
          />
        </div>
      </div>

      {/* RIGHT: ACTIONS & USER PROFILE */}
      <div className="flex items-center gap-4">
        {/* Quick Add Word Button */}
        <button
          onClick={onAddWordClick}
          className="flex items-center gap-2 bg-emerald-500 hover:bg-emerald-600 text-white font-extrabold text-xs px-4 py-2.5 rounded-2xl shadow-md shadow-emerald-500/15 hover:scale-105 active:scale-95 transition-all"
        >
          <Plus size={16} />
          <span>Thêm Từ Mới</span>
        </button>

        <div className="h-6 w-px bg-slate-200" />

        {/* Mock User Details */}
        <div className="flex items-center gap-2.5">
          <div className="w-9 h-9 bg-emerald-50 text-emerald-600 rounded-full flex items-center justify-center font-bold text-xs border border-emerald-100">
            <User size={16} />
          </div>
          <div className="hidden md:block text-left leading-none">
            <p className="text-xs font-black text-slate-800">Học Viên Test</p>
            <span className="text-[9px] font-bold text-slate-400 uppercase tracking-wider mt-1 block leading-none">Level A2 CEFR</span>
          </div>
        </div>
      </div>
    </header>
  );
};

export default TopBar;
