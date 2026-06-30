import React from 'react';
import { motion } from 'framer-motion';
import AdminSidebar from './AdminSidebar';
import TopBar from './TopBar';

interface MainLayoutProps {
  children: React.ReactNode;
  isFocusMode: boolean;
  setIsFocusMode: (focus: boolean) => void;
}

export const MainLayout: React.FC<MainLayoutProps> = ({
  children,
  isFocusMode,
  setIsFocusMode,
}) => {
  return (
    <div className="flex h-screen w-screen overflow-hidden bg-slate-50 font-['Inter',_sans-serif]">
      {/* 1. FIXED LEFT SIDEBAR */}
      <AdminSidebar
        isFocusMode={isFocusMode}
        onFocusToggle={() => setIsFocusMode(!isFocusMode)}
      />

      {/* 2. ADAPTIVE MAIN PANEL */}
      <motion.div
        layout
        transition={{ type: 'spring', stiffness: 220, damping: 25 }}
        className={`flex-1 h-full flex flex-col overflow-hidden transition-all duration-300 ${
          isFocusMode ? 'pl-0' : 'pl-[280px]'
        }`}
      >
        {/* TOPBAR */}
        <TopBar
          isFocusMode={isFocusMode}
          onFocusToggle={() => setIsFocusMode(!isFocusMode)}
        />

        {/* WORKSPACE CONTENT AREA */}
        <div className="flex-1 overflow-y-auto px-8 py-10 flex flex-col items-center">
          <div className="w-full max-w-5xl flex flex-col items-center">
            {children}
          </div>
        </div>
      </motion.div>
    </div>
  );
};

export default MainLayout;
