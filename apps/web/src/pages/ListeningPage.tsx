import React, { useState, useEffect } from 'react';
import { apiFetch } from '../lib/api';
import { Lesson } from '../types/listening';
import { ListeningDashboard } from '../components/listening/ListeningDashboard';
import { ListeningRoom } from './ListeningRoom';

export const ListeningPage: React.FC = () => {
  const [lessons, setLessons] = useState<Lesson[]>([]);
  const [selectedLesson, setSelectedLesson] = useState<Lesson | null>(null);
  const [loading, setLoading] = useState(true);

  const fetchLessons = async () => {
    try {
      const data = await apiFetch('/listening/lessons');
      setLessons(data);
    } catch (err) {
      console.error('Failed to fetch lessons', err);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchLessons();
  }, []);

  const handleStartLesson = (lesson: Lesson) => {
    setSelectedLesson(lesson);
  };

  if (loading) {
    return (
      <div className="w-full min-h-[60vh] flex items-center justify-center flex-col gap-4 text-emerald-500 font-bold">
        <div className="w-12 h-12 rounded-full border-4 border-emerald-100 border-t-emerald-500 animate-spin" />
        <p className="text-xs font-black text-slate-500 tracking-wider">Đang tải dữ liệu bài học...</p>
      </div>
    );
  }

  return (
    <div className="w-full min-h-screen text-slate-800 pb-12 font-sans select-none">
      {selectedLesson ? (
        <ListeningRoom
          lessonId={selectedLesson.id}
          onBack={() => setSelectedLesson(null)}
          onRefreshLessons={fetchLessons}
        />
      ) : (
        <ListeningDashboard
          lessons={lessons}
          onStartLesson={handleStartLesson}
        />
      )}
    </div>
  );
};

export default ListeningPage;
