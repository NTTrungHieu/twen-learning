import React, { useState, useEffect, useRef } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import { ArrowLeft, Bookmark, Volume2, CheckCircle2, AlertCircle, Award } from 'lucide-react';

// Import Types
import { IWordReview, GameType } from './review/types';

// Import Sub-components
import ReviewSummary from './review/ReviewSummary';
import WriteWordGame from './review/WriteWordGame';
import MultipleChoiceGame from './review/MultipleChoiceGame';
import DictationGame from './review/DictationGame';

interface ReviewSessionProps {
  words: IWordReview[];
  onComplete: () => void;
  onSubmitReview: (wordId: string, isCorrect: boolean, responseTime: number) => Promise<any>;
  onArchive: (wordId: string, isArchived?: boolean) => Promise<any>;
  onBack: () => void;
}

export const ReviewSession: React.FC<ReviewSessionProps> = ({
  words,
  onComplete,
  onSubmitReview,
  onArchive,
  onBack,
}) => {
  // Tạo bản sao tĩnh của mảng từ vựng khi bắt đầu session và cho phép cập nhật để xếp lại hàng chờ khi làm sai
  const [sessionWords, setSessionWords] = useState<IWordReview[]>(() => [...words]);

  // Bộ Set lưu các wordId đã được nộp kết quả FSRS lên backend (tránh nộp trùng lặp khi làm lại)
  const [submittedWordIds, setSubmittedWordIds] = useState<Set<string>>(() => new Set());

  // Lưu kết quả làm bài lần đầu phục vụ màn hình tổng kết
  const [reviewResults, setReviewResults] = useState<Record<string, { isCorrect: boolean; nextReview?: Date }>>({});

  const [currentIndex, setCurrentIndex] = useState<number>(0);
  const [gameType, setGameType] = useState<GameType>(1);
  const [step, setStep] = useState<'answering' | 'reviewed'>('answering');
  const [isCorrect, setIsCorrect] = useState<boolean>(false);
  const [startTime, setStartTime] = useState<number>(Date.now());
  const [responseTime, setResponseTime] = useState<number>(0);
  
  // Lưu mốc thời gian chuyển đổi trạng thái giao diện để áp dụng cooldown khi nhấn Enter dồn dập
  const lastStepChange = useRef<number>(0);

  // States cho các dạng bài tập
  const [textInput, setTextInput] = useState<string>('');
  const [selectedOption, setSelectedOption] = useState<string | null>(null);
  const [options, setOptions] = useState<string[]>([]);
  
  // Trạng thái kiểm tra sửa sai
  const [isPunishedCorrect, setIsPunishedCorrect] = useState<boolean>(false);

  // States tổng kết buổi học
  const [correctCount, setCorrectCount] = useState<number>(0);
  const [totalXP, setTotalXP] = useState<number>(0);
  const [showSummary, setShowSummary] = useState<boolean>(false);
  const [isSubmitting, setIsSubmitting] = useState<boolean>(false);
  const [isArchiving, setIsArchiving] = useState<boolean>(false);

  const currentWord = sessionWords[currentIndex];

  // 1. Khởi động câu hỏi mới: Chọn ngẫu nhiên minigame và thiết lập ban đầu
  useEffect(() => {
    if (currentIndex < sessionWords.length && !showSummary) {
      // Chọn ngẫu nhiên game type từ 1 đến 3
      const randomType = (Math.floor(Math.random() * 3) + 1) as GameType;
      setGameType(randomType);
      
      setStep('answering');
      lastStepChange.current = Date.now();
      setIsCorrect(false);
      setTextInput('');
      setSelectedOption(null);
      setIsPunishedCorrect(false);
      setStartTime(Date.now());

      // Tạo các đáp án gây nhiễu cho Game 2 (Trắc nghiệm)
      if (randomType === 2) {
        const correct = sessionWords[currentIndex].word;
        
        // 1. Thu thập từ gây nhiễu từ các từ khác trong buổi học hiện tại (loại bỏ trùng lặp)
        const sessionDistractors = Array.from(
          new Set(
            sessionWords
              .map((w) => w.word.trim())
              .filter((wordStr) => wordStr.toLowerCase() !== correct.toLowerCase())
          )
        );
        
        // 2. Danh sách fallback từ vựng edtech chất lượng cao phòng trường hợp buổi học quá ít từ
        const fallbackPool = [
          "Algorithm", "Frontend", "Backend", "Database", "Scanner", "Photocopier", "Framework", 
          "Encryption", "Browser", "Software", "Hardware", "Network", "Programming", "System", 
          "Server", "Client", "Application", "Internet", "Computer", "Technology", "Folder", 
          "Document", "File", "Printer", "Keyboard", "Mouse", "Screen", "Interface", "Variable"
        ];
        
        // 3. Ghép và bổ sung thêm từ pool cho đến khi đủ ít nhất 3 từ gây nhiễu độc bản
        const distractorPool = [...sessionDistractors];
        let fallbackIdx = 0;
        while (distractorPool.length < 3 && fallbackIdx < fallbackPool.length) {
          const wordCandidate = fallbackPool[fallbackIdx];
          if (
            wordCandidate.toLowerCase() !== correct.toLowerCase() &&
            !distractorPool.some((w) => w.toLowerCase() === wordCandidate.toLowerCase())
          ) {
            distractorPool.push(wordCandidate);
          }
          fallbackIdx++;
        }
        
        // 4. Chọn ngẫu nhiên 3 từ gây nhiễu cuối cùng
        const shuffledDistractors = distractorPool.sort(() => 0.5 - Math.random()).slice(0, 3);
        const finalOptions = [correct, ...shuffledDistractors].sort(() => 0.5 - Math.random());
        setOptions(finalOptions);
      }
    }
  }, [currentIndex, showSummary]);

  // Kiểm tra sửa sai trực tiếp khi người dùng nhập liệu bằng ô nhập chính
  useEffect(() => {
    if (step === 'reviewed' && !isCorrect && currentWord) {
      const match = textInput.trim().toLowerCase() === currentWord.word.trim().toLowerCase();
      setIsPunishedCorrect(match);
    }
  }, [textInput, step, isCorrect, currentWord]);

  // Hàm phát âm SpeechSynthesis của trình duyệt
  const speakWord = (wordToSpeak: string) => {
    if ('speechSynthesis' in window) {
      window.speechSynthesis.cancel(); // Tắt giọng cũ đang đọc dở
      const utterance = new SpeechSynthesisUtterance(wordToSpeak);
      utterance.lang = 'en-US';
      utterance.rate = 0.85; // Tốc độ hơi chậm một chút để nghe rõ ràng
      window.speechSynthesis.speak(utterance);
    }
  };

  // Tính FSRS Rating và điểm cộng XP dựa trên thời gian phản hồi
  const getFSRSRatingDetails = (time: number) => {
    if (time <= 3) {
      return { rating: 4, label: 'Quá nhanh! (Easy)', xp: 50, color: 'text-emerald-500 bg-emerald-50/50 border-emerald-100' };
    } else if (time <= 8) {
      return { rating: 3, label: 'Chính xác! (Good)', xp: 30, color: 'text-teal-500 bg-teal-50/50 border-teal-100' };
    } else {
      return { rating: 2, label: 'Nhớ tốt! (Hard)', xp: 20, color: 'text-blue-500 bg-blue-50/50 border-blue-100' };
    }
  };

  // Xử lý nộp bài (Bước 1)
  const handleSubmit = async () => {
    if (step !== 'answering') return;

    const timeTaken = (Date.now() - startTime) / 1000; // Đổi ra giây
    setResponseTime(timeTaken);

    let isAnswerCorrect = false;
    const targetWordClean = currentWord.word.trim().toLowerCase();

    if (gameType === 1 || gameType === 3) {
      isAnswerCorrect = textInput.trim().toLowerCase() === targetWordClean;
    } else if (gameType === 2) {
      isAnswerCorrect = selectedOption?.trim().toLowerCase() === targetWordClean;
    }

    setIsCorrect(isAnswerCorrect);
    setStep('reviewed');
    lastStepChange.current = Date.now();

    // 1. Luôn phát âm từ vựng khi kiểm tra dù đúng hay sai
    speakWord(currentWord.word);

    const hasAlreadySubmitted = submittedWordIds.has(currentWord.wordId);

    setIsSubmitting(true);
    try {
      if (!hasAlreadySubmitted) {
        // Lần đầu tiên trả lời: Gửi kết quả FSRS lên Server để lưu tiến trình thực tế
        const result = await onSubmitReview(currentWord.wordId, isAnswerCorrect, timeTaken);
        
        // Lưu ID để không nộp trùng FSRS ở các lượt làm lại trong cùng session
        setSubmittedWordIds((prev) => {
          const next = new Set(prev);
          next.add(currentWord.wordId);
          return next;
        });

        // Ghi lại kết quả lần đầu cùng thời gian FSRS phục vụ Summary
        const nextReview = result?.next_review ? new Date(result.next_review) : undefined;
        setReviewResults((prev) => ({
          ...prev,
          [currentWord.wordId]: { isCorrect: isAnswerCorrect, nextReview }
        }));

        if (isAnswerCorrect) {
          // Trả lời ĐÚNG ngay lần đầu: Cộng điểm XP và tăng số câu đúng thực tế
          const { xp } = getFSRSRatingDetails(timeTaken);
          setTotalXP((prev) => prev + xp);
          setCorrectCount((prev) => prev + 1);
        } else {
          // Trả lời SAI lần đầu: Đẩy từ xuống cuối hàng chờ ôn lại ngay trong phiên này
          setSessionWords((prev) => [...prev, currentWord]);
        }
      } else {
        // Lượt làm lại (Retry): Không gửi SRS lên backend nữa để tránh làm sai lệch FSRS
        if (isAnswerCorrect) {
          // Gõ đúng ở lượt làm lại: Tặng +10 XP khích lệ
          setTotalXP((prev) => prev + 10);
        } else {
          // Vẫn gõ sai ở lượt làm lại: Lại tiếp tục đẩy xuống cuối hàng chờ để ôn lại
          setSessionWords((prev) => [...prev, currentWord]);
        }
      }
    } catch (error) {
      console.error('Lỗi khi nộp kết quả SRS:', error);
    } finally {
      setIsSubmitting(false);
    }
  };

  // Xử lý Đánh dấu thuộc lòng vĩnh viễn (Archive/Skip)
  const handleArchiveClick = async () => {
    if (isArchiving) return;
    setIsArchiving(true);
    try {
      await onArchive(currentWord.wordId);
      // Phát âm từ vựng như một lời khen ngợi
      speakWord(currentWord.word);
      // Chuyển sang từ tiếp theo
      handleNextQuestion();
    } catch (error) {
      console.error('Lỗi khi đánh dấu thuộc lòng:', error);
    } finally {
      setIsArchiving(false);
    }
  };

  // Chuyển sang từ tiếp theo (Bước 2)
  const handleNextQuestion = () => {
    if (currentIndex < sessionWords.length - 1) {
      // Đồng bộ hóa trạng thái ngay lập tức trước khi đổi câu hỏi để tránh lộ đáp án từ tiếp theo!
      setStep('answering');
      setIsCorrect(false);
      setTextInput('');
      setSelectedOption(null);
      setIsPunishedCorrect(false);
      setStartTime(Date.now());
      
      setCurrentIndex((prev) => prev + 1);
    } else {
      // Hoàn thành toàn bộ từ trong hàng đợi
      setShowSummary(true);
    }
  };

  // Dọn dẹp sạch sẽ toàn bộ trạng thái phiên ôn tập để tránh rò rỉ hoặc tái sử dụng state (Chỉ cần reset bộ Set submittedWordIds theo yêu cầu của user, tránh làm rỗng các state hiển thị gây lỗi lúc transition unmount)
  const clearSessionState = () => {
    setSubmittedWordIds(new Set());
  };

  const handleSessionComplete = () => {
    clearSessionState();
    onComplete();
  };

  const handleBack = () => {
    clearSessionState();
    onBack();
  };

  // Hỗ trợ phím tắt Enter cho thao tác tiện lợi
  useEffect(() => {
    const handleKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Enter') {
        if (showSummary) return;
        if (e.repeat) return; // Ngăn chặn tự động lặp lại khi đè phím Enter

        // Cooldown 400ms để tránh việc spam phím hoặc giữ Enter trôi mất câu review
        if (Date.now() - lastStepChange.current < 400) {
          e.preventDefault();
          return;
        }

        if (step === 'answering') {
          // Chỉ tự submit nếu đã có nhập liệu hợp lệ
          const canSubmit = 
            ((gameType === 1 || gameType === 3) && textInput.trim().length > 0) ||
            (gameType === 2 && selectedOption !== null);
          
          if (canSubmit && !isSubmitting) {
            e.preventDefault();
            handleSubmit();
          }
        } else if (step === 'reviewed') {
          // Nếu đúng -> Enter qua tiếp
          // Nếu sai -> Phải gõ phạt chính xác mới qua được
          if (isCorrect) {
            e.preventDefault();
            handleNextQuestion();
          } else if (isPunishedCorrect) {
            e.preventDefault();
            handleNextQuestion();
          }
        }
      }
    };

    window.addEventListener('keydown', handleKeyDown);
    return () => window.removeEventListener('keydown', handleKeyDown);
  }, [step, gameType, textInput, selectedOption, isCorrect, isPunishedCorrect, isSubmitting, showSummary, sessionWords, currentWord]);

  if (showSummary) {
    return (
      <div className="w-full flex items-center justify-center py-6 animate-fade-in">
        <ReviewSummary
          correctCount={correctCount}
          totalWords={words.length}
          totalXP={totalXP}
          onComplete={handleSessionComplete}
          words={words}
          reviewResults={reviewResults}
          onArchive={onArchive}
        />
      </div>
    );
  }

  // Kháng lỗi phòng vệ khi dữ liệu chưa tải xong hoặc đang trong quá trình chuyển đổi giao diện unmount
  if (!currentWord) {
    return null;
  }

  const rating = getFSRSRatingDetails(responseTime);
  const status = step === 'answering' ? 'answering' : (isCorrect ? 'correct' : 'incorrect');

  // Sub-render 1: Render game câu hỏi tương ứng
  const renderMinigame = () => (
    <AnimatePresence mode="wait">
      <motion.div
        key={`${currentIndex}-${gameType}`}
        initial={{ opacity: 0, y: 10 }}
        animate={{ opacity: 1, y: 0 }}
        exit={{ opacity: 0, y: -10 }}
        transition={{ duration: 0.25 }}
        className="w-full"
      >
        {gameType === 1 && (
          <WriteWordGame
            currentWord={currentWord}
            textInput={textInput}
            setTextInput={setTextInput}
            status={status}
            onSubmit={handleSubmit}
            isSubmitting={isSubmitting}
          />
        )}

        {gameType === 2 && (
          <MultipleChoiceGame
            currentWord={currentWord}
            options={options}
            selectedOption={selectedOption}
            setSelectedOption={setSelectedOption}
            status={status}
            textInput={textInput}
            setTextInput={setTextInput}
          />
        )}

        {gameType === 3 && (
          <DictationGame
            currentWord={currentWord}
            textInput={textInput}
            setTextInput={setTextInput}
            status={status}
            onSubmit={handleSubmit}
            isSubmitting={isSubmitting}
            speakWord={speakWord}
          />
        )}
      </motion.div>
    </AnimatePresence>
  );

  // Sub-render 2: Banner thông báo kết quả Đúng / Sai
  const renderFeedbackBanner = () => {
    if (step !== 'reviewed') return null;
    return isCorrect ? (
      <div className="flex items-center gap-3 p-4 bg-emerald-50 border border-emerald-100 rounded-2xl text-emerald-700 text-sm font-medium">
        <CheckCircle2 className="w-5 h-5 text-emerald-500 shrink-0" />
        <div className="text-left">
          <span className="font-bold block text-sm text-emerald-800">
            {rating.label}
          </span>
          <span className="text-[10px] font-bold block text-emerald-600/90 uppercase tracking-wide">
            +{rating.xp} XP • Phản hồi: {responseTime.toFixed(1)} giây
          </span>
        </div>
      </div>
    ) : (
      <div className="flex items-center gap-3 p-4 bg-rose-50 border border-rose-100 rounded-2xl text-rose-700 text-sm font-medium">
        <AlertCircle className="w-5 h-5 text-rose-500 shrink-0" />
        <span>Chưa chính xác! Cần rèn luyện thêm từ vựng này</span>
      </div>
    );
  };

  // Sub-render 3: Chi tiết từ vựng bổ trợ
  const renderWordDetails = () => {
    return (
      <div className="space-y-3">
        {/* Header từ vựng chính */}
        <div className="pb-3 border-b border-slate-200/60">
          <div className="flex items-start justify-between gap-3">
            <div className="flex items-center gap-2 flex-wrap flex-1 min-w-0">
              <span className="text-2xl md:text-3xl font-black text-slate-900 tracking-tight uppercase break-words mb-2">
                {currentWord.word}
              </span>
              <span className="px-1.5 py-0.5 bg-emerald-100 text-emerald-800 text-[10px] rounded font-black uppercase tracking-wider shrink-0 mb-2">
                VOCAB
              </span>
            </div>
            <button
              onClick={() => speakWord(currentWord.word)}
              className="p-1.5 bg-white border border-slate-100 text-slate-400 hover:text-emerald-500 hover:border-emerald-100 hover:shadow-md rounded-lg transition-all shrink-0"
              title="Nghe phát âm"
            >
              <Volume2 className="w-4 h-4" />
            </button>
          </div>
          {currentWord.phonetic && (
            <div className="text-sm font-mono text-slate-600 mb-6">
              /{currentWord.phonetic.replace(/^\/|\/$/g, '')}/
            </div>
          )}
        </div>

        {/* Chi tiết định nghĩa */}
        <div className="space-y-4">
          <div>
            <span className="text-xs font-bold text-slate-500 uppercase tracking-wide block mb-2.5">
              Nghĩa tiếng Việt
            </span>
            <span className="text-sm text-slate-600 font-bold block">
              {currentWord.definition_vi}
            </span>
          </div>

          {currentWord.definition_en && (
            <div>
              <span className="text-xs font-bold text-slate-500 uppercase tracking-wide block mb-2.5">
                Định nghĩa tiếng Anh
              </span>
              <span className="text-sm text-slate-800 leading-relaxed font-medium block">
                {currentWord.definition_en}
              </span>
            </div>
          )}

          {currentWord.example_en && (
            <div>
              <span className="text-xs font-bold text-slate-500 uppercase tracking-wide block mb-2.5">
                Ví dụ minh họa
              </span>
              <div className="bg-white/80 p-3 rounded-xl border border-slate-100 shadow-sm mb-1.5">
                <span className="text-sm text-slate-800 font-semibold leading-relaxed block">
                  "{currentWord.example_en}"
                </span>
              </div>
              {currentWord.example_vi && (
                <p className="text-sm text-slate-600 font-medium">
                  {currentWord.example_vi}
                </p>
              )}
            </div>
          )}
        </div>
      </div>
    );
  };

  // Sub-render 5: Khung hiển thị gợi ý & khích lệ bên phải khi đang làm bài
  const renderRightPlaceholder = () => {
    return (
      <div className="bg-slate-50/50 p-5 rounded-2xl border border-slate-100/80 h-full flex flex-col items-center justify-center text-center space-y-4">
        <div className="p-3 bg-emerald-50 text-emerald-500 rounded-xl shadow-inner relative group shrink-0">
          <div className="absolute inset-0 bg-emerald-100 rounded-xl animate-ping opacity-20" />
          <Award className="w-6 h-6 relative z-10" />
        </div>
        <div className="space-y-1">
          <h4 className="text-sm font-extrabold text-slate-700">Đang chờ câu trả lời...</h4>
          <p className="text-[11px] font-semibold text-slate-400 max-w-xs leading-relaxed">
            Hãy tập trung suy luận từ vựng dựa trên ngữ cảnh câu ví dụ bên cạnh để ghi nhớ sâu sắc và hình thành phản xạ ngôn ngữ tự nhiên!
          </p>
        </div>
      </div>
    );
  };

  return (
    <div className="w-full mx-auto flex flex-col space-y-3 text-left max-w-4xl">
      
      {/* 1. Thanh điều khiển cố định ở trên */}
      <div className="flex justify-between items-center bg-white border border-slate-100 shadow-md px-4 py-2.5 rounded-xl shrink-0">
        <button
          onClick={handleBack}
          className="flex items-center space-x-1 text-slate-500 hover:text-slate-700 font-extrabold text-[11px] transition-colors group"
        >
          <ArrowLeft className="w-3.5 h-3.5 group-hover:-translate-x-0.5 transition-transform" />
          <span>Thoát</span>
        </button>

        <div className="flex items-center space-x-2">
          <span className="px-2.5 py-0.5 bg-slate-50 border border-slate-100 rounded-lg text-[10px] font-black text-slate-500 tabular-nums shadow-inner">
            {currentIndex + 1} / {sessionWords.length} từ
          </span>
        </div>

        <button
          disabled={isArchiving}
          onClick={handleArchiveClick}
          className="flex items-center space-x-1.5 text-emerald-500 hover:text-emerald-600 font-extrabold text-[11px] transition-all disabled:opacity-40"
          title="Đánh dấu đã thuộc lòng từ vựng này vĩnh viễn"
        >
          <Bookmark className={`w-3.5 h-3.5 ${isArchiving ? 'animate-spin' : 'fill-current'}`} />
          <span>Thuộc lòng</span>
        </button>
      </div>

      {/* 2. Thanh Tiến trình (Progress Bar) */}
      <div className="w-full bg-slate-100 h-1.5 rounded-full overflow-hidden shadow-inner shrink-0">
        <div
          className="bg-gradient-to-r from-emerald-400 via-teal-400 to-emerald-500 h-full rounded-full transition-all duration-300"
          style={{ width: `${((currentIndex + 1) / sessionWords.length) * 100}%` }}
        />
      </div>

      {/* 3. Minigame Card chính - Luôn giữ khung hình rộng rãi 2 cột cố định */}
      <div
        className="w-full bg-white border border-slate-100/80 shadow-xl shadow-slate-100 rounded-3xl p-5 md:p-6 relative overflow-hidden flex flex-col mx-auto h-[570px] max-w-4xl shrink-0"
      >
        <div className="w-full flex-1 flex flex-col justify-between min-h-0">
          
          {/* Phần 2 cột chính */}
          <div className="grid grid-cols-1 md:grid-cols-12 gap-5 flex-1 min-h-0 w-full items-stretch">
            {/* Cột trái: Minigame chính + Khối kết quả (md:col-span-5) */}
            <div className="md:col-span-5 flex flex-col justify-between h-full min-h-0">
              <div className="w-full opacity-90 overflow-y-auto pr-1 flex-1 flex flex-col justify-center">
                {renderMinigame()}
              </div>
              
              {step === 'reviewed' && (
                <div className="mt-3 shrink-0">
                  {renderFeedbackBanner()}
                </div>
              )}
            </div>

            {/* Cột phải: Thông tin bổ trợ (md:col-span-7) */}
            <div className="md:col-span-7 h-full flex flex-col min-h-0">
              <AnimatePresence mode="wait">
                {step === 'answering' ? (
                  <motion.div
                    key="placeholder-column"
                    initial={{ opacity: 0, x: -10 }}
                    animate={{ opacity: 1, x: 0 }}
                    exit={{ opacity: 0, x: 10 }}
                    transition={{ duration: 0.25 }}
                    className="h-full w-full"
                  >
                    {renderRightPlaceholder()}
                  </motion.div>
                ) : (
                  <motion.div
                    key="details-column"
                    initial={{ opacity: 0, x: 10 }}
                    animate={{ opacity: 1, x: 0 }}
                    exit={{ opacity: 0, x: -10 }}
                    transition={{ duration: 0.3 }}
                    className="bg-slate-50/70 p-4 rounded-2xl border border-slate-100 flex-1 overflow-y-auto min-w-0 text-left"
                  >
                    {renderWordDetails()}
                  </motion.div>
                )}
              </AnimatePresence>
            </div>
          </div>

          {/* Nút bấm Hành động ở Đáy (Xác nhận / Tiếp tục) */}
          <div className="w-full border-t border-slate-100 pt-3.5 mt-3.5 shrink-0">
            {step === 'answering' ? (
              <button
                onClick={handleSubmit}
                disabled={
                  isSubmitting ||
                  ((gameType === 1 || gameType === 3) && !textInput.trim()) ||
                  (gameType === 2 && !selectedOption)
                }
                className="w-full py-3 md:py-3.5 bg-slate-800 hover:bg-slate-900 text-white font-black text-sm tracking-wide rounded-2xl shadow-lg disabled:opacity-45 disabled:hover:bg-slate-800 active:scale-[0.98] transition-all duration-150 flex items-center justify-center space-x-2"
              >
                {isSubmitting ? (
                  <>
                    <LoaderIcon />
                    <span>Đang nộp FSRS...</span>
                  </>
                ) : (
                  <span>XÁC NHẬN ➔</span>
                )}
              </button>
            ) : (
              <button
                onClick={handleNextQuestion}
                disabled={!isCorrect && !isPunishedCorrect}
                className={`w-full py-4 text-lg rounded-2xl transition-all duration-150 flex items-center justify-center space-x-2 active:scale-[0.99] mt-6 ${
                  isCorrect || isPunishedCorrect
                    ? 'bg-emerald-600 hover:bg-emerald-700 text-white font-bold shadow-lg shadow-emerald-100'
                    : 'bg-slate-100 text-slate-400 font-bold cursor-not-allowed shadow-none'
                }`}
              >
                <span>TIẾP TỤC ➔</span>
              </button>
            )}
          </div>
        </div>
      </div>
    </div>
  );
};

const LoaderIcon = () => (
  <svg className="animate-spin -ml-1 mr-2 h-4 w-4 text-white" xmlns="http://www.w3.org/2000/svg" fill="none" viewBox="0 0 24 24">
    <circle className="opacity-25" cx="12" cy="12" r="10" stroke="currentColor" strokeWidth="4"></circle>
    <path className="opacity-75" fill="currentColor" d="M4 12a8 8 0 018-8V0C5.373 0 0 5.373 0 12h4zm2 5.291A7.962 7.962 0 014 12H0c0 3.042 1.135 5.824 3 7.938l3-2.647z"></path>
  </svg>
);

export default ReviewSession;
