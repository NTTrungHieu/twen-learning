import React from 'react';
import { motion } from 'framer-motion';
import { useQuery } from '@tanstack/react-query';
import { apiFetch } from '../lib/api';
import Sidebar from './Sidebar';
import TopBar from './TopBar';

interface MainLayoutProps {
  children: React.ReactNode;
  isFocusMode: boolean;
  setIsFocusMode: (focus: boolean) => void;
  searchTerm: string;
  onSearchChange: (value: string) => void;
  onAddWordClick: () => void;
}

export const MainLayout: React.FC<MainLayoutProps> = ({
  children,
  isFocusMode,
  setIsFocusMode,
  searchTerm,
  onSearchChange,
  onAddWordClick,
}) => {
  // Tải thống kê FSRS động để hiển thị số lượng từ cần ôn trên Sidebar Badge
  const { data: stats } = useQuery({
    queryKey: ['vocabReviewStats'],
    queryFn: () => apiFetch('/vocab/stats').catch(() => ({ reviewCount: 0 })),
    staleTime: 5000,
  });

  const reviewCount = stats?.reviewCount ?? 0;

  return (
    <div className="flex h-screen w-screen overflow-hidden bg-slate-50 font-['Inter',_sans-serif]">
      {/* 1. FIXED LEFT SIDEBAR */}
      <Sidebar
        isFocusMode={isFocusMode}
        onFocusToggle={() => setIsFocusMode(!isFocusMode)}
        reviewCount={reviewCount}
      />

      {/* 2. ADAPTIVE MAIN PANEL (Padding-left changes depending on Sidebar visibility) */}
      <motion.div
        layout
        transition={{ type: 'spring', stiffness: 220, damping: 25 }}
        className={`flex-1 h-full flex flex-col overflow-hidden transition-all duration-300 ${
          isFocusMode ? 'pl-0' : 'pl-[280px]'
        }`}
      >
        {/* TOPBAR */}
        <TopBar
          searchTerm={searchTerm}
          onSearchChange={onSearchChange}
          onAddWordClick={onAddWordClick}
          isFocusMode={isFocusMode}
          onFocusToggle={() => setIsFocusMode(!isFocusMode)}
        />

        {/* WORKSPACE CONTENT AREA */}
        <div className="flex-1 overflow-y-auto px-8 py-10 flex flex-col items-center">
          <div className="w-full max-w-4xl flex flex-col items-center">
            {children}
          </div>
        </div>
      </motion.div>
    </div>
  );
};

export default MainLayout;
