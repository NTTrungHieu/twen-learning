import React, { useState } from 'react';
import { Trash2, Edit3, Filter, AlertCircle, Sparkles } from 'lucide-react';
import { IWord } from '@twen-learning/shared';

interface LibraryTableProps {
  words: IWord[];
  searchTerm: string;
  onDeleteWord: (wordId: string) => void;
}

export const LibraryTable: React.FC<LibraryTableProps> = ({ words, searchTerm, onDeleteWord }) => {
  const [filterDifficulty, setFilterDifficulty] = useState<string>('ALL');
  const [filterCategory, setFilterCategory] = useState<string>('ALL');

  // Lọc từ vựng dựa trên tìm kiếm + độ khó + loại từ
  const filteredWords = words.filter((item) => {
    const matchesSearch = 
      item.word.toLowerCase().includes(searchTerm.toLowerCase()) ||
      item.meaningVi.toLowerCase().includes(searchTerm.toLowerCase());

    const matchesDifficulty = 
      filterDifficulty === 'ALL' || item.difficultyLevel === filterDifficulty;

    const matchesCategory = 
      filterCategory === 'ALL' || item.partOfSpeech.toLowerCase() === filterCategory.toLowerCase();

    return matchesSearch && matchesDifficulty && matchesCategory;
  });

  return (
    <div className="w-full bg-white border border-slate-100 rounded-3xl p-6 shadow-xl shadow-slate-100">
      {/* 1. FILTER CONTROLS */}
      <div className="flex flex-col md:flex-row md:items-center justify-between gap-4 mb-6 pb-6 border-b border-slate-50">
        <div className="flex items-center gap-2">
          <div className="w-8 h-8 bg-emerald-50 text-emerald-600 rounded-lg flex items-center justify-center">
            <Filter size={16} />
          </div>
          <h3 className="text-md font-black text-slate-800 tracking-tight">Bộ lọc thư viện</h3>
        </div>

        <div className="flex flex-wrap gap-3">
          {/* Lọc theo độ khó */}
          <select
            value={filterDifficulty}
            onChange={(e) => setFilterDifficulty(e.target.value)}
            className="px-3.5 py-2 bg-slate-50 border border-slate-100 rounded-xl font-bold text-slate-600 text-xs focus:outline-none focus:border-emerald-300 transition-all cursor-pointer"
          >
            <option value="ALL">Độ khó: Tất cả</option>
            <option value="Beginner">Beginner</option>
            <option value="Intermediate">Intermediate</option>
            <option value="Advanced">Advanced</option>
          </select>

          {/* Lọc theo từ loại */}
          <select
            value={filterCategory}
            onChange={(e) => setFilterCategory(e.target.value)}
            className="px-3.5 py-2 bg-slate-50 border border-slate-100 rounded-xl font-bold text-slate-600 text-xs focus:outline-none focus:border-emerald-300 transition-all cursor-pointer"
          >
            <option value="ALL">Loại từ: Tất cả</option>
            <option value="noun">Danh từ (Noun)</option>
            <option value="verb">Động từ (Verb)</option>
            <option value="adjective">Tính từ (Adjective)</option>
            <option value="adverb">Trạng từ (Adverb)</option>
          </select>
        </div>
      </div>

      {/* 2. LIBRARY TABLE */}
      <div className="w-full overflow-x-auto rounded-2xl border border-slate-100">
        <table className="w-full text-left border-collapse">
          <thead>
            <tr className="bg-slate-50 border-b border-slate-100">
              <th className="px-6 py-4 text-xs font-black text-slate-400 uppercase tracking-wider">Từ vựng (Word)</th>
              <th className="px-6 py-4 text-xs font-black text-slate-400 uppercase tracking-wider">Loại từ</th>
              <th className="px-6 py-4 text-xs font-black text-slate-400 uppercase tracking-wider">Nghĩa tiếng Việt</th>
              <th className="px-6 py-4 text-xs font-black text-slate-400 uppercase tracking-wider">Mức độ</th>
              <th className="px-6 py-4 text-xs font-black text-slate-400 uppercase tracking-wider text-right">Thao tác</th>
            </tr>
          </thead>
          <tbody className="divide-y divide-slate-100">
            {filteredWords.length === 0 ? (
              <tr>
                <td colSpan={5} className="px-6 py-12 text-center text-slate-400 font-semibold">
                  <div className="flex flex-col items-center justify-center gap-3">
                    <AlertCircle size={24} className="text-slate-300" />
                    <p className="text-sm">Không tìm thấy từ vựng nào khớp với bộ lọc của bạn.</p>
                  </div>
                </td>
              </tr>
            ) : (
              filteredWords.map((item) => (
                <tr key={item.id} className="hover:bg-slate-50/50 transition-colors">
                  {/* Cột Từ vựng */}
                  <td className="px-6 py-4">
                    <div className="flex flex-col text-left">
                      <span className="text-md font-black text-slate-800">{item.word}</span>
                      <span className="text-xs text-slate-400 font-mono">/{item.phonetic}/</span>
                    </div>
                  </td>

                  {/* Cột Loại từ */}
                  <td className="px-6 py-4">
                    <span className="px-2.5 py-1 bg-blue-50 text-blue-600 rounded-md text-[10px] font-black uppercase tracking-wider border border-blue-100/50">
                      {item.partOfSpeech}
                    </span>
                  </td>

                  {/* Cột Nghĩa tiếng Việt */}
                  <td className="px-6 py-4">
                    <div className="flex flex-col text-left max-w-xs">
                      <span className="text-sm font-bold text-slate-700 leading-tight">{item.meaningVi}</span>
                      <span className="text-xs text-slate-400 italic leading-normal truncate mt-1">"{item.exampleEn}"</span>
                    </div>
                  </td>

                  {/* Cột Độ khó */}
                  <td className="px-6 py-4">
                    <span className={`px-2.5 py-1 rounded-full text-[10px] font-black ${
                      item.difficultyLevel === 'Beginner' 
                        ? 'bg-emerald-50 text-emerald-600 border border-emerald-100'
                        : item.difficultyLevel === 'Intermediate'
                        ? 'bg-amber-50 text-amber-600 border border-amber-100'
                        : 'bg-rose-50 text-rose-600 border border-rose-100'
                    }`}>
                      {item.difficultyLevel}
                    </span>
                  </td>

                  {/* Cột Thao tác */}
                  <td className="px-6 py-4 text-right">
                    <div className="inline-flex gap-2">
                      <button
                        onClick={() => alert(`Chức năng chỉnh sửa chi tiết cho từ "${item.word}" sắp ra mắt!`)}
                        className="p-1.5 hover:bg-slate-100 rounded-lg text-slate-500 hover:text-slate-800 transition-all"
                        title="Chỉnh sửa từ vựng"
                      >
                        <Edit3 size={16} />
                      </button>
                      <button
                        onClick={() => onDeleteWord(item.id)}
                        className="p-1.5 hover:bg-rose-50 rounded-lg text-slate-400 hover:text-rose-600 transition-all"
                        title="Xóa khỏi thư viện"
                      >
                        <Trash2 size={16} />
                      </button>
                    </div>
                  </td>
                </tr>
              ))
            )}
          </tbody>
        </table>
      </div>

      {/* Footer số lượng */}
      <div className="mt-4 flex justify-between items-center text-xs font-bold text-slate-400 uppercase tracking-wide">
        <span>Hiển thị {filteredWords.length} trên tổng số {words.length} từ</span>
        <div className="flex items-center gap-1 text-emerald-500">
          <Sparkles size={12} />
          <span>Thư viện cá nhân đồng bộ</span>
        </div>
      </div>
    </div>
  );
};

export default LibraryTable;
