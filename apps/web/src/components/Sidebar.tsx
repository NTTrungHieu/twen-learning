import React from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import { 
  GraduationCap, Compass, PenTool, Headphones, 
  Mic, ChevronRight, LogOut, ChevronsLeft
} from 'lucide-react';
import { NavLink } from 'react-router-dom';

interface SidebarProps {
  isFocusMode: boolean;
  onFocusToggle: () => void;
  reviewCount?: number;
}

export const Sidebar: React.FC<SidebarProps> = ({
  isFocusMode,
  onFocusToggle,
  reviewCount = 0,
}) => {
  const navItems = [
    { id: 'review', path: '/review', label: 'Ôn tập', icon: <Compass size={18} />, badge: reviewCount > 0 ? reviewCount.toString() : undefined },
    { id: 'learn', path: '/learn', label: 'Học', icon: <GraduationCap size={18} /> },
    { id: 'listening', path: '/listening', label: 'Nghe', icon: <Headphones size={18} /> },
    { id: 'speaking', path: '/speaking', label: 'Nói', icon: <Mic size={18} /> },
    { id: 'writing', path: '/writing', label: 'Viết', icon: <PenTool size={18} /> },
  ];

  return (
    <AnimatePresence initial={false}>
      {!isFocusMode && (
        <motion.aside
          initial={{ width: 0, opacity: 0 }}
          animate={{ width: 280, opacity: 1 }}
          exit={{ width: 0, opacity: 0 }}
          transition={{ type: 'spring', stiffness: 220, damping: 25 }}
          className="h-screen bg-white border-r border-slate-100 flex flex-col justify-between overflow-hidden shrink-0 fixed left-0 top-0 z-30"
        >
          {/* TOP SIDEBAR: BRANDING & NAVIGATION */}
          <div className="p-6">
            {/* Logo ứng dụng + Toggle Focus */}
            <div className="flex items-center justify-between mb-8">
              <div className="flex items-center gap-3">
                <div className="w-10 h-10 bg-emerald-500 rounded-2xl flex items-center justify-center shadow-lg shadow-emerald-500/25">
                  <span className="text-white text-lg font-black tracking-tighter">TL</span>
                </div>
                <div className="text-left">
                  <h1 className="text-md font-black text-slate-800 tracking-tight leading-none">
                    Twen-Learning
                  </h1>
                  <span className="text-[9px] font-black text-slate-400 uppercase tracking-widest mt-1 block leading-none">
                    Language Suite
                  </span>
                </div>
              </div>

              {/* Nút Ẩn Sidebar dạng Mũi tên thu gọn */}
              <button
                onClick={onFocusToggle}
                className="p-2 text-slate-400 hover:text-emerald-500 hover:bg-emerald-50/80 rounded-xl transition-all border border-slate-100/50 hover:border-emerald-100 hover:shadow-sm"
                title="Ẩn thanh bên (Chế độ Tập trung)"
              >
                <ChevronsLeft size={16} />
              </button>
            </div>

            <div className="h-px w-full bg-slate-50 mb-6" />

            {/* Menu điều hướng chính */}
            <nav className="space-y-1.5">
              <p className="text-[10px] font-black text-slate-400 uppercase tracking-widest pl-3 mb-3.5 block text-left">
                Học tập chuyên sâu
              </p>
              
              {navItems.map((item) => (
                <NavLink
                  key={item.id}
                  to={item.path}
                  className={({ isActive }) => `w-full flex items-center justify-between px-4 py-3 rounded-2xl text-xs font-black transition-all ${
                    isActive
                      ? 'bg-emerald-50 text-emerald-700 shadow-sm shadow-emerald-500/5'
                      : 'text-slate-600 hover:bg-emerald-50 hover:text-emerald-600'
                  }`}
                >
                  {({ isActive }) => (
                    <>
                      <div className="flex items-center gap-3">
                        <span className={isActive ? 'text-emerald-500' : 'text-slate-400'}>
                          {item.icon}
                        </span>
                        <span>{item.label}</span>
                      </div>
                      {item.badge ? (
                        <span className={`text-[10px] font-black bg-emerald-100 text-emerald-600 px-2 py-0.5 rounded-full border border-emerald-200/50`}>
                          {item.badge}
                        </span>
                      ) : (
                        isActive && <ChevronRight size={14} className="text-emerald-500" />
                      )}
                    </>
                  )}
                </NavLink>
              ))}
            </nav>
          </div>

          {/* BOTTOM SIDEBAR: LOGGED IN USER */}
          <div className="p-6 border-t border-slate-100">
            <div className="bg-slate-50/80 rounded-2xl p-4 flex items-center justify-between border border-slate-100/50">
              <div className="flex items-center gap-3">
                <div className="w-8 h-8 rounded-full bg-emerald-500 text-white font-extrabold text-xs flex items-center justify-center border-2 border-white shadow shadow-emerald-500/10">
                  H
                </div>
                <div className="text-left leading-none">
                  <p className="text-xs font-black text-slate-800">Học Viên</p>
                  <p className="text-[9px] font-bold text-slate-400 uppercase tracking-wide mt-1 block">Level 1</p>
                </div>
              </div>
              <button
                onClick={() => {
                  localStorage.removeItem('accessToken');
                  window.location.reload();
                }}
                title="Đăng xuất"
                className="p-2 text-slate-400 hover:text-rose-500 hover:bg-rose-50 rounded-xl transition-all duration-200"
              >
                <LogOut size={16} />
              </button>
            </div>
          </div>
        </motion.aside>
      )}
    </AnimatePresence>
  );
};

export default Sidebar;
