import React from 'react';
import { Trash2 } from 'lucide-react';

interface LessonItem {
  id: string;
  title: string;
  type: 'dictation' | 'video';
  difficulty: string;
}

interface Props {
  searchQuery: string;
  setSearchQuery: (v: string) => void;
  filteredLessons: LessonItem[];
  selectedLessonId: string | null;
  onSelectLesson: (lesson: any) => void;
  onDeleteLesson: (id: string, e: React.MouseEvent) => void;
}

export function AdminListeningManageTab({
  searchQuery, setSearchQuery, filteredLessons,
  selectedLessonId, onSelectLesson, onDeleteLesson,
}: Props) {
  return (
    <div className="flex flex-col gap-4">
      <div className="flex flex-col gap-1">
        <label className="text-[10px] font-black text-slate-400 uppercase tracking-wider">Tìm kiếm bài nghe</label>
        <input type="text" placeholder="Gõ tiêu đề bài học..." value={searchQuery}
          onChange={(e) => setSearchQuery(e.target.value)}
          className="w-full px-3 py-2 rounded-xl border border-slate-200 text-xs font-semibold focus:outline-none focus:border-emerald-500 transition-all" />
      </div>
      <div className="flex flex-col gap-2 max-h-[350px] overflow-y-auto pr-1">
        {filteredLessons.map((l) => (
          <div key={l.id} onClick={() => onSelectLesson(l)}
            className={`p-3 rounded-xl border transition-all cursor-pointer flex items-center justify-between text-left ${
              selectedLessonId === l.id
                ? 'border-emerald-500 bg-emerald-50/20'
                : 'border-slate-200 hover:bg-slate-50'
            }`}>
            <div className="flex flex-col gap-0.5">
              <h4 className="text-xs font-black text-slate-900 line-clamp-1">{l.title}</h4>
              <span className="text-[9px] font-black text-slate-400 uppercase">
                {l.type === 'dictation' ? 'Chép chính tả' : 'Video điền khuyết'} • {l.difficulty}
              </span>
            </div>
            <button onClick={(e) => onDeleteLesson(l.id, e)}
              className="p-1.5 hover:bg-rose-50 text-slate-400 hover:text-rose-600 rounded-lg transition-all"
              title="Xoá bài học">
              <Trash2 size={14} />
            </button>
          </div>
        ))}
        {filteredLessons.length === 0 && (
          <p className="text-[10px] font-semibold text-slate-400 text-center py-4">Không tìm thấy bài học nào.</p>
        )}
      </div>
    </div>
  );
}
