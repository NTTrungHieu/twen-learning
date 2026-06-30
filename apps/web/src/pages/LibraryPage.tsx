import { useState, useEffect } from 'react';
import { useQuery } from '@tanstack/react-query';
import { IWord } from '@twen-learning/shared';
import { apiFetch } from '../lib/api';
import LibraryTable from '../components/LibraryTable';

export default function LibraryPage({ searchTerm }: { searchTerm: string }) {
  const [localWords, setLocalWords] = useState<IWord[]>([]);

  const { data: dailyReviews = [] } = useQuery({
    queryKey: ['dailyVocabReviews'],
    queryFn: () => apiFetch('/vocab/daily'),
    staleTime: 5 * 60 * 1000,
  });

  useEffect(() => {
    const seedWords: IWord[] = [
      {
        id: 'seed-1',
        word: 'Serendipity',
        phonetic: 'ˌserənˈdipədē',
        partOfSpeech: 'noun',
        meaningVi: 'Sự tình cờ may mắn',
        definitionEn: 'The occurrence of events by chance in a happy or beneficial way.',
        exampleEn: 'We found the charming little restaurant by pure serendipity.',
        exampleVi: 'Chúng tôi tìm thấy nhà hàng nhỏ quyến rũ đó hoàn toàn bằng sự tình cờ may mắn.',
        difficultyLevel: 'Advanced',
        createdAt: new Date(),
      },
      {
        id: 'seed-2',
        word: 'Resilient',
        phonetic: 'rəˈzilyənt',
        partOfSpeech: 'adjective',
        meaningVi: 'Kiên cường, bền bỉ',
        definitionEn: 'Able to withstand or recover quickly from difficult conditions.',
        exampleEn: 'She is incredibly resilient and recovers quickly from setbacks.',
        exampleVi: 'Cô ấy vô cùng kiên cường và hồi phục nhanh chóng sau những thất bại.',
        difficultyLevel: 'Intermediate',
        createdAt: new Date(),
      },
      {
        id: 'seed-3',
        word: 'Ubiquitous',
        phonetic: 'yo͞oˈbikwədəs',
        partOfSpeech: 'adjective',
        meaningVi: 'Có mặt khắp nơi, phổ biến',
        definitionEn: 'Present, appearing, or found everywhere.',
        exampleEn: 'Smartphones are ubiquitous in modern society.',
        exampleVi: 'Điện thoại thông minh có mặt khắp mọi nơi trong xã hội hiện đại.',
        difficultyLevel: 'Advanced',
        createdAt: new Date(),
      }
    ];

    if (dailyReviews.length > 0) {
      const fetchedWords = dailyReviews.map((r: any) => r.word);
      const merged = [...fetchedWords, ...seedWords.filter(s => !fetchedWords.some((fw: any) => fw.word.toLowerCase() === s.word.toLowerCase()))];
      setLocalWords(merged);
    } else {
      setLocalWords(seedWords);
    }
  }, [dailyReviews]);

  const handleDeleteWord = (wordId: string) => {
    setLocalWords(prev => prev.filter(w => w.id !== wordId));
    alert('Đã xóa từ vựng khỏi thư viện cá nhân thành công!');
  };

  return (
    <div className="w-full">
      <LibraryTable
        words={localWords}
        searchTerm={searchTerm}
        onDeleteWord={handleDeleteWord}
      />
    </div>
  );
}
