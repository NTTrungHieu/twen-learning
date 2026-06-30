import React, { useState, useEffect } from 'react';
import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query';
import { IWord } from '@twen-learning/shared';
import { apiFetch } from '../lib/api';

export const GuessMeaningQuiz: React.FC = () => {
  const queryClient = useQueryClient();
  const [currentIndex, setCurrentIndex] = useState<number>(0);
  const [selectedOption, setSelectedOption] = useState<string | null>(null);
  const [isAnswered, setIsAnswered] = useState<boolean>(false);
  const [options, setOptions] = useState<string[]>([]);

  // 1. Fetch danh sách từ vựng cần học hôm nay bằng React Query useQuery
  const { data: dailyWords = [], isLoading, error } = useQuery({
    queryKey: ['dailyVocab'],
    queryFn: () => apiFetch('/vocab/daily'),
    staleTime: 5 * 60 * 1000, // Cache dữ liệu trong 5 phút
  });

  const currentProgress = dailyWords[currentIndex];
  const currentWord: IWord | null = currentProgress ? currentProgress.word : null;

  // 2. Tạo đột biến (Mutation) lưu kết quả học tập về Backend bằng useMutation
  const reviewMutation = useMutation({
    mutationFn: ({ wordId, feedback }: { wordId: string; feedback: 'forgot' | 'easy' }) =>
      apiFetch('/vocab/review', {
        method: 'POST',
        body: JSON.stringify({ wordId, feedback }),
      }),
    onSuccess: () => {
      // Làm mới danh sách từ vựng sau khi lưu tiến độ thành công
      queryClient.invalidateQueries({ queryKey: ['dailyVocab'] });
    },
  });

  // 3. Tự động xáo trộn và tạo 4 đáp án trắc nghiệm khi chuyển từ vựng mới
  useEffect(() => {
    if (currentWord && dailyWords.length > 0) {
      const correctOption = currentWord.meaningVi;
      
      // Lấy danh sách các đáp án gây nhiễu (distractors) từ các từ vựng khác
      const distractors = dailyWords
        .map((p: any) => p.word.meaningVi)
        .filter((meaning: string) => meaning !== correctOption);

      // Trộn ngẫu nhiên và lấy ra tối đa 3 đáp án nhiễu
      const shuffledDistractors = distractors.sort(() => 0.5 - Math.random()).slice(0, 3);
      
      // Tạo mảng 4 đáp án hoàn chỉnh và xáo trộn lại một lần nữa
      const finalOptions = [correctOption, ...shuffledDistractors].sort(() => 0.5 - Math.random());
      
      setOptions(finalOptions);
      setSelectedOption(null);
      setIsAnswered(false);
    }
  }, [currentWord, dailyWords]);

  if (isLoading) {
    return (
      <div className="flex flex-col items-center justify-center min-h-[400px] bg-slate-50 rounded-2xl">
        <div className="w-12 h-12 border-4 border-emerald-500 border-t-transparent rounded-full animate-spin"></div>
        <p className="mt-4 text-slate-500 font-medium">Đang tải câu hỏi trắc nghiệm...</p>
      </div>
    );
  }

  if (error || dailyWords.length === 0) {
    return (
      <div className="flex flex-col items-center justify-center p-8 text-center min-h-[300px] bg-white rounded-2xl border border-slate-100">
        <span className="text-4xl mb-4">🎉</span>
        <h3 className="text-xl font-bold text-slate-800">Chúc mừng bạn!</h3>
        <p className="text-slate-500 mt-2 max-w-sm">Bạn đã hoàn thành toàn bộ bài ôn tập từ vựng ngày hôm nay. Hãy quay lại vào ngày mai!</p>
      </div>
    );
  }

  const handleOptionSelect = (option: string) => {
    if (isAnswered || !currentWord) return;
    
    setSelectedOption(option);
    setIsAnswered(true);

    const isCorrect = option === currentWord.meaningVi;
    
    // Gửi kết quả về Backend dựa trên câu trả lời
    reviewMutation.mutate({
      wordId: currentWord.id,
      feedback: isCorrect ? 'easy' : 'forgot',
    });
  };

  const handleNextQuestion = () => {
    if (currentIndex < dailyWords.length - 1) {
      setCurrentIndex(currentIndex + 1);
    } else {
      // Đã hoàn thành hết bộ từ vựng
      queryClient.invalidateQueries({ queryKey: ['dailyVocab'] });
      setCurrentIndex(0);
    }
  };

  return (
    <div className="max-w-md mx-auto bg-white rounded-3xl shadow-xl shadow-slate-100 border border-slate-100 p-8">
      {/* Thanh tiến trình học tập */}
      <div className="flex justify-between items-center mb-6">
        <span className="text-sm font-bold text-slate-400">ĐANG ÔN TẬP</span>
        <span className="text-sm font-extrabold text-emerald-500 bg-emerald-50 px-3 py-1 rounded-full">
          {currentIndex + 1} / {dailyWords.length} từ
        </span>
      </div>

      <div className="w-full bg-slate-100 h-2 rounded-full mb-8 overflow-hidden">
        <div
          className="bg-emerald-500 h-full transition-all duration-300"
          style={{ width: `${((currentIndex + 1) / dailyWords.length) * 100}%` }}
        />
      </div>

      {/* Đề bài câu hỏi */}
      {currentWord && (
        <div className="text-center mb-8">
          <span className="text-xs font-bold text-slate-400 uppercase tracking-widest bg-slate-50 px-3 py-1 rounded-md">
            Từ vựng này nghĩa là gì?
          </span>
          <h2 className="text-4xl font-extrabold text-slate-800 mt-3 mb-1 tracking-tight">
            {currentWord.word}
          </h2>
          <p className="text-md font-semibold text-slate-400 font-mono">
            {currentWord.phonetic}
          </p>
        </div>
      )}

      {/* Khối các đáp án lựa chọn */}
      <div className="space-y-4">
        {options.map((option, index) => {
          const isCorrectOption = currentWord && option === currentWord.meaningVi;
          const isSelected = option === selectedOption;
          
          let optionStyle = 'border-slate-200 hover:border-emerald-300 hover:bg-emerald-50/20';
          let badgeText = String.fromCharCode(65 + index); // A, B, C, D
          let badgeStyle = 'bg-slate-100 text-slate-500';

          if (isAnswered) {
            if (isCorrectOption) {
              // Đáp án đúng -> Hiện xanh lá
              optionStyle = 'border-emerald-500 bg-emerald-50 text-emerald-800 font-bold';
              badgeStyle = 'bg-emerald-500 text-white';
            } else if (isSelected) {
              // Người dùng chọn sai đáp án này -> Hiện màu đỏ
              optionStyle = 'border-red-400 bg-red-50 text-red-800';
              badgeStyle = 'bg-red-500 text-white';
            } else {
              // Các đáp án sai khác mờ đi
              optionStyle = 'border-slate-100 opacity-60';
            }
          }

          return (
            <button
              key={index}
              onClick={() => handleOptionSelect(option)}
              disabled={isAnswered}
              className={`w-full flex items-center p-4 rounded-2xl border-2 text-left transition-all duration-200 ${optionStyle}`}
            >
              <span className={`w-8 h-8 flex items-center justify-center rounded-lg font-bold mr-4 text-sm ${badgeStyle}`}>
                {badgeText}
              </span>
              <span className="text-md font-semibold text-slate-700">{option}</span>
            </button>
          );
        })}
      </div>

      {/* Nút chuyển tiếp câu hỏi */}
      {isAnswered && (
        <button
          onClick={handleNextQuestion}
          className="w-full mt-8 bg-emerald-500 text-white font-extrabold text-md py-4 rounded-2xl shadow-lg shadow-emerald-500/20 hover:bg-emerald-600 active:scale-[0.98] transition-all duration-150"
        >
          {currentIndex === dailyWords.length - 1 ? 'Hoàn thành bài học 🎉' : 'Từ tiếp theo ➔'}
        </button>
      )}
    </div>
  );
};

export default GuessMeaningQuiz;
