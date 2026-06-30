import React from 'react';

export const SkeletonLoader: React.FC = () => {
  return (
    <div className="space-y-4 animate-pulse">
      <div className="flex items-center gap-4 bg-slate-50 p-4 rounded-2xl">
        <div className="w-10 h-10 bg-slate-200 rounded-full" />
        <div className="space-y-2 flex-1">
          <div className="h-4 bg-slate-200 rounded w-1/3" />
          <div className="h-3 bg-slate-200 rounded w-1/4" />
        </div>
      </div>
      <div className="bg-slate-50 p-4 rounded-2xl space-y-3">
        <div className="h-3 bg-slate-200 rounded w-1/4" />
        <div className="h-4 bg-slate-200 rounded w-full" />
        <div className="h-3 bg-slate-200 rounded w-5/6" />
      </div>
      <div className="grid grid-cols-2 gap-3">
        <div className="bg-slate-50 p-4 rounded-2xl space-y-2">
          <div className="h-3 bg-slate-200 rounded w-1/2" />
          <div className="h-4 bg-slate-200 rounded w-full" />
        </div>
        <div className="bg-slate-50 p-4 rounded-2xl space-y-2">
          <div className="h-3 bg-slate-200 rounded w-1/2" />
          <div className="h-4 bg-slate-200 rounded w-full" />
        </div>
      </div>
    </div>
  );
};

export default SkeletonLoader;
