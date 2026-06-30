import React, { useState, useEffect } from 'react';
import { motion } from 'framer-motion';
import { Edit3, Check } from 'lucide-react';

interface EditableBlockProps {
  label: string;
  valueEn: string;
  valueVi: string;
  onChange: (en: string, vi: string) => void;
  index: number;
}

export const EditableBlock: React.FC<EditableBlockProps> = ({
  label,
  valueEn,
  valueVi,
  onChange,
  index,
}) => {
  const [isEditing, setIsEditing] = useState(false);
  const [tempEn, setTempEn] = useState(valueEn);
  const [tempVi, setTempVi] = useState(valueVi);

  useEffect(() => {
    setTempEn(valueEn);
    setTempVi(valueVi);
  }, [valueEn, valueVi]);

  const handleSave = () => {
    onChange(tempEn, tempVi);
    setIsEditing(false);
  };

  return (
    <motion.div
      initial={{ opacity: 0, y: 15 }}
      animate={{ opacity: 1, y: 0 }}
      transition={{ type: 'spring', stiffness: 260, damping: 20, delay: index * 0.08 }}
      className="relative bg-slate-50 border-l-4 border-emerald-500 rounded-r-2xl p-5 transition-all hover:shadow-md hover:bg-slate-50/80 text-left group"
    >
      <div className="flex justify-between items-center mb-2 shrink-0">
        <span className="text-[9px] font-black text-slate-400 uppercase tracking-widest">
          {label}
        </span>
        <button
          type="button"
          onClick={isEditing ? handleSave : () => setIsEditing(true)}
          className="p-1.5 rounded-lg hover:bg-slate-200/50 text-slate-400 hover:text-slate-600 transition-all opacity-70 hover:opacity-100"
        >
          {isEditing ? <Check size={13} className="text-emerald-500 font-bold" /> : <Edit3 size={13} />}
        </button>
      </div>

      {isEditing ? (
        <div className="space-y-2 mt-1">
          <textarea
            value={tempEn}
            onChange={(e) => setTempEn(e.target.value)}
            rows={2}
            className="w-full px-3 py-2 bg-white border border-slate-200 rounded-xl text-xs font-semibold text-slate-700 focus:outline-none focus:border-emerald-300"
            placeholder="Nội dung Tiếng Anh"
          />
          <textarea
            value={tempVi}
            onChange={(e) => setTempVi(e.target.value)}
            rows={2}
            className="w-full px-3 py-2 bg-white border border-slate-200 rounded-xl text-xs font-semibold text-slate-700 focus:outline-none focus:border-emerald-300"
            placeholder="Nội dung Tiếng Việt"
          />
        </div>
      ) : (
        <div className="space-y-1">
          <p className="text-xs font-extrabold text-slate-800 leading-relaxed">
            {valueEn || 'Chưa cập nhật nội dung tiếng Anh.'}
          </p>
          {valueVi && (
            <span className="text-[11px] font-medium text-slate-600 leading-normal block mt-1.5">
              {valueVi}
            </span>
          )}
        </div>
      )}
    </motion.div>
  );
};

export default EditableBlock;
