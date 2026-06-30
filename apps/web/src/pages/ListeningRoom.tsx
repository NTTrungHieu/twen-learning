import React, { useState, useRef, useEffect } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import confetti from 'canvas-confetti';
import { 
  Play, Pause, RotateCcw, ChevronLeft, 
  Volume2, Sparkles, Trophy, Lightbulb,
  ArrowRight, Award, Compass, Music, Film, Check, AlertCircle
} from 'lucide-react';
import { Sentence } from '../types/listening';
import { apiFetch } from '../lib/api';
import { alignWords, DiffItem, cleanWord } from '../utils/diff';

declare global {
  interface Window {
    YT: any;
    onYouTubeIframeAPIReady: (() => void) | undefined;
  }
}

interface ListeningRoomProps {
  lessonId: string;
  onBack: () => void;
  onRefreshLessons: () => void;
}

// YouTube URL check helper is not needed since YouTube mediaUrl is stored directly.

// Bandwidth optimization: Segment MP3s on Cloudinary side
const getSegmentedMediaUrl = (url: string, start: number, end: number) => {
  if (!url || !url.includes('cloudinary.com')) return url;
  const uploadMarker = '/video/upload/';
  const index = url.indexOf(uploadMarker);
  if (index === -1) return url;
  
  // Create range segments: round down start slightly, round up end slightly
  const startSec = Math.max(0, start - 0.2);
  const endSec = end + 0.3;
  return url.substring(0, index + uploadMarker.length) + `so_${startSec.toFixed(1)},eo_${endSec.toFixed(1)}/` + url.substring(index + uploadMarker.length);
};

export const ListeningRoom: React.FC<ListeningRoomProps> = ({ lessonId, onBack, onRefreshLessons }) => {
  const [meta, setMeta] = useState<any>(null);
  const [currentSentence, setCurrentSentence] = useState<Sentence | null>(null);
  const [currentIndex, setCurrentIndex] = useState<number>(() => {
    const saved = localStorage.getItem(`listening_progress_${lessonId}`);
    if (saved) {
      const parsed = parseInt(saved, 10);
      if (!isNaN(parsed)) return parsed;
    }
    return 0;
  });

  const [resetCounter, setResetCounter] = useState(0);
  const [loadingMeta, setLoadingMeta] = useState(true);
  const [loadingSentence, setLoadingSentence] = useState(false);
  const [errorMsg, setErrorMsg] = useState('');

  // Player States
  const [isPlaying, setIsPlaying] = useState(false);
  const [playbackSpeed, setPlaybackSpeed] = useState(1);
  
  // Study States
  const [userText, setUserText] = useState('');
  const [blankAnswers, setBlankAnswers] = useState<Record<number, string>>({});
  const [isSubmitted, setIsSubmitted] = useState(false);
  const [hasChecked, setHasChecked] = useState(false);
  const [currentAccuracy, setCurrentAccuracy] = useState<number | null>(null);
  const [diffResult, setDiffResult] = useState<DiffItem[]>([]);
  const [partialDiffResult, setPartialDiffResult] = useState<DiffItem[]>([]);
  const [scoreList, setScoreList] = useState<number[]>([]);
  const [isFinished, setIsFinished] = useState(false);
  const [xpResult, setXpResult] = useState<{ xpGained: number; totalXp: number } | null>(null);

  // Element Refs
  const audioRef = useRef<HTMLAudioElement | null>(null);
  const playerRef = useRef<HTMLVideoElement | null>(null);
  const inputRef = useRef<HTMLTextAreaElement | null>(null);

  // YouTube Specific States
  const [ytPlayer, setYtPlayer] = useState<any>(null);
  const ytPlayerRef = useRef<any>(null);
  const currentSentenceRef = useRef<Sentence | null>(null);

  useEffect(() => {
    currentSentenceRef.current = currentSentence;
  }, [currentSentence]);

  const isYoutube = meta?.mediaType === 'video' && meta?.mediaUrl?.length === 11;

  // 1. Fetch Meta on mount
  useEffect(() => {
    let active = true;
    const fetchMeta = async () => {
      try {
        setLoadingMeta(true);
        const data = await apiFetch(`/listening/lessons/${lessonId}/meta`);
        if (active) {
          setMeta(data);
          // If saved progress is already at or past totalSentences, reset to 0
          if (currentIndex >= data.totalSentences) {
            setCurrentIndex(0);
          }
        }
      } catch (err: any) {
        if (active) setErrorMsg(err.message || 'Lỗi khi tải thông tin bài học.');
      } finally {
        if (active) setLoadingMeta(false);
      }
    };
    fetchMeta();
    return () => {
      active = false;
    };
  }, [lessonId]);

  // 2. Fetch Sentence when currentIndex changes (Lazy-Loading on-demand)
  useEffect(() => {
    if (!meta) return;
    if (currentIndex >= meta.totalSentences) {
      // Completed last sentence
      handleLessonCompletion();
      return;
    }

    let active = true;
    const fetchSentence = async () => {
      try {
        setLoadingSentence(true);
        setCurrentSentence(null);
        setIsPlaying(false);
        setHasChecked(false);
        setIsSubmitted(false);
        setUserText('');
        setBlankAnswers({});
        setCurrentAccuracy(null);
        setDiffResult([]);
        setPartialDiffResult([]);
        
        const data = await apiFetch(`/listening/lessons/${lessonId}/sentence?index=${currentIndex}`);
        if (active) {
          setCurrentSentence(data);
          // Auto seek to start of sentence
          if (audioRef.current) {
            audioRef.current.currentTime = 0;
          }
          if (playerRef.current) {
            playerRef.current.currentTime = data.startTime;
          }
          if (isYoutube && ytPlayer) {
            ytPlayer.seekTo(data.startTime, true);
          }
        }
      } catch (err: any) {
        if (active) setErrorMsg(err.message || 'Không thể tải phân câu hiện tại.');
      } finally {
        if (active) setLoadingSentence(false);
      }
    };
    fetchSentence();

    return () => {
      active = false;
    };
  }, [currentIndex, meta, resetCounter, ytPlayer]);

  // Save progress locally
  useEffect(() => {
    if (meta && currentIndex > 0) {
      localStorage.setItem(`listening_progress_${lessonId}`, currentIndex.toString());
    }
  }, [currentIndex, meta, lessonId]);

  // 3. YouTube player initialization (only for YouTube videos)
  useEffect(() => {
    if (!meta || !isYoutube) return;

    if (!window.YT) {
      const tag = document.createElement('script');
      tag.src = 'https://www.youtube.com/iframe_api';
      const firstScriptTag = document.getElementsByTagName('script')[0];
      firstScriptTag.parentNode?.insertBefore(tag, firstScriptTag);

      window.onYouTubeIframeAPIReady = () => {
        initYoutubePlayer();
      };
    } else {
      initYoutubePlayer();
    }

    function initYoutubePlayer() {
      if (ytPlayerRef.current) return;
      setTimeout(() => {
        if (!document.getElementById('yt-player-room')) return;
        new window.YT.Player('yt-player-room', {
          videoId: meta.mediaUrl,
          playerVars: {
            playsinline: 1,
            controls: 0,
            disablekb: 1,
            fs: 0,
            modestbranding: 1,
            rel: 0,
          },
          events: {
            onReady: (event: any) => {
              ytPlayerRef.current = event.target;
              setYtPlayer(event.target);
              if (currentSentenceRef.current) {
                event.target.seekTo(currentSentenceRef.current.startTime, true);
              }
            },
            onStateChange: (event: any) => {
              if (event.data === 1) {
                setIsPlaying(true);
              } else if (event.data === 2 || event.data === 0) {
                setIsPlaying(false);
              }
            }
          }
        });
      }, 50);
    }

    return () => {
      if (ytPlayerRef.current) {
        try {
          ytPlayerRef.current.destroy();
        } catch (e) {
          console.warn("Failed to destroy YT Player:", e);
        }
        ytPlayerRef.current = null;
        setYtPlayer(null);
      }
    };
  }, [meta, isYoutube]);

  // YouTube Progress polling
  useEffect(() => {
    if (!isYoutube || !ytPlayer || !isPlaying || !currentSentence || isSubmitted) return;

    const interval = setInterval(() => {
      try {
        const time = ytPlayer.getCurrentTime();
        
        if (time >= currentSentence.endTime) {
          setIsPlaying(false);
          ytPlayer.pauseVideo();
          ytPlayer.seekTo(currentSentence.startTime, true);
        }
      } catch (e) {
        // ignore
      }
    }, 100);

    return () => clearInterval(interval);
  }, [isYoutube, ytPlayer, isPlaying, currentSentence, isSubmitted]);

  // Speed adjustments
  useEffect(() => {
    if (audioRef.current) {
      audioRef.current.playbackRate = playbackSpeed;
    }
    if (playerRef.current) {
      playerRef.current.playbackRate = playbackSpeed;
    }
    if (isYoutube && ytPlayer) {
      try {
        ytPlayer.setPlaybackRate(playbackSpeed);
      } catch (e) {}
    }
  }, [playbackSpeed, currentSentence, ytPlayer, isYoutube]);

  // Handle Play/Pause
  useEffect(() => {
    if (!isPlaying) {
      if (audioRef.current) audioRef.current.pause();
      if (playerRef.current) playerRef.current.pause();
      if (isYoutube && ytPlayer) ytPlayer.pauseVideo();
    } else {
      if (audioRef.current) {
        audioRef.current.play().catch((err) => console.warn(err));
      }
      if (playerRef.current) {
        playerRef.current.play().catch((err) => console.warn(err));
      }
      if (isYoutube && ytPlayer) {
        ytPlayer.playVideo();
      }
    }
  }, [isPlaying, isYoutube, ytPlayer]);

  // Keyboard Shortcuts
  useEffect(() => {
    const handleKeyDown = (e: KeyboardEvent) => {
      if (!meta || isFinished) return;
      if (e.ctrlKey && e.code === 'Space') {
        e.preventDefault();
        setIsPlaying(prev => !prev);
      }
      if (e.code === 'Tab') {
        e.preventDefault();
        rewindSentence();
      }
      if (e.code === 'Enter') {
        if (document.activeElement?.tagName === 'BUTTON') return;
        e.preventDefault();
        if (!isSubmitted) {
          handleCheckAnswer();
        } else {
          handleNext();
        }
      }
    };
    window.addEventListener('keydown', handleKeyDown);
    return () => window.removeEventListener('keydown', handleKeyDown);
  }, [meta, currentSentence, isFinished, isSubmitted, userText, blankAnswers, scoreList, currentIndex, hasChecked, ytPlayer]);

  // Auto-focus inputs on mount/transition
  useEffect(() => {
    if (!isSubmitted && !isFinished && currentSentence) {
      setTimeout(() => {
        if (meta?.lessonType === 'dictation') {
          inputRef.current?.focus();
        } else if (currentSentence?.blanks && currentSentence.blanks.length > 0) {
          const firstBlank = currentSentence.blanks[0];
          document.getElementById(`blank-${firstBlank}`)?.focus();
        }
      }, 150);
    }
  }, [currentIndex, meta, isSubmitted, isFinished, currentSentence]);

  const rewindSentence = () => {
    if (!currentSentence) return;
    setIsPlaying(true);
    if (audioRef.current) {
      audioRef.current.currentTime = 0;
      audioRef.current.play().catch(() => {});
    }
    if (playerRef.current) {
      playerRef.current.currentTime = currentSentence.startTime;
      playerRef.current.play().catch(() => {});
    }
    if (isYoutube && ytPlayer) {
      ytPlayer.seekTo(currentSentence.startTime, true);
      ytPlayer.playVideo();
    }
  };

  const handleResetProgress = () => {
    const confirmReset = window.confirm("Bạn có chắc chắn muốn học lại từ đầu và đặt lại toàn bộ tiến trình không?");
    if (!confirmReset) return;
    
    setIsPlaying(false);
    if (audioRef.current) {
      audioRef.current.pause();
    }
    if (playerRef.current) {
      playerRef.current.pause();
    }
    if (ytPlayer) {
      ytPlayer.pauseVideo();
    }

    localStorage.removeItem(`listening_progress_${lessonId}`);
    setScoreList([]);
    setIsFinished(false);
    setXpResult(null);
    
    if (currentIndex === 0) {
      setResetCounter(prev => prev + 1);
    } else {
      setCurrentIndex(0);
    }
  };

  const handleAudioTimeUpdate = () => {
    // Unused timing state is handled directly via player attributes
  };

  const handleVideoTimeUpdate = () => {
    const video = playerRef.current;
    if (!video || !currentSentence || isSubmitted) return;
    if (video.currentTime >= currentSentence.endTime) {
      setIsPlaying(false);
      video.currentTime = currentSentence.startTime;
      video.pause();
    }
  };

  const getHint = () => {
    if (!currentSentence) return;
    const origWords = currentSentence.text.trim().split(/\s+/).map(w => cleanWord(w));
    const userWords = userText.trim().split(/\s+/);
    
    let nextIdx = 0;
    for (let i = 0; i < origWords.length; i++) {
      if (!userWords[i] || cleanWord(userWords[i]) !== origWords[i]) {
        nextIdx = i;
        break;
      }
    }
    const nextWord = origWords[nextIdx];
    if (nextWord) {
      const firstLetter = nextWord[0];
      setUserText(prev => prev.trim() ? `${prev.trim()} ${firstLetter}` : firstLetter);
      inputRef.current?.focus();
    }
  };

  const handleCheckAnswer = () => {
    if (!currentSentence || !meta) return;
    setIsPlaying(false);

    let textToCompare = userText;
    if (meta.lessonType === 'fill_blank') {
      const origWords = currentSentence.text.trim().split(/\s+/);
      const reWords = origWords.map((word, idx) => {
        if (currentSentence.blanks?.includes(idx)) {
          return blankAnswers[idx] || '';
        }
        return word;
      });
      textToCompare = reWords.join(' ');
    }

    const alignment = alignWords(textToCompare, currentSentence.text);
    setDiffResult(alignment);
    setHasChecked(true);

    const userWords = textToCompare.trim().split(/\s+/).filter(Boolean);
    const origWords = currentSentence.text.trim().split(/\s+/).filter(Boolean);

    const correctCount = alignment.filter(item => item.type === 'correct').length;
    const totalWords = Math.max(origWords.length, userWords.length);
    const accuracy = Math.round((correctCount / totalWords) * 100);

    setCurrentAccuracy(accuracy);

    const isAllCorrect = alignment.every(item => item.type === 'correct') && userWords.length === origWords.length;

    if (isAllCorrect) {
      setScoreList(prev => [...prev, 100]);
      setIsSubmitted(true);
      confetti({ particleCount: 100, spread: 70, origin: { y: 0.75 } });
    } else {
      const firstErrorIdx = alignment.findIndex(item => item.type !== 'correct');
      const partial = firstErrorIdx === -1 ? alignment : alignment.slice(0, firstErrorIdx + 1);
      setPartialDiffResult(partial);
    }
  };

  const handleNext = () => {
    setCurrentIndex(prev => prev + 1);
  };

  const handleLessonCompletion = async () => {
    setIsFinished(true);
    confetti({ particleCount: 150, spread: 80, origin: { y: 0.6 } });
    
    // Calculate average accuracy
    const avgAccuracy = scoreList.length > 0 
      ? Math.round(scoreList.reduce((a, b) => a + b, 0) / scoreList.length)
      : 85; // Fallback accuracy

    try {
      const progressRes = await apiFetch('/listening/submit-progress', {
        method: 'POST',
        body: JSON.stringify({ lessonId, accuracy: avgAccuracy }),
      });
      setXpResult(progressRes);
      localStorage.removeItem(`listening_progress_${lessonId}`);
      onRefreshLessons();
    } catch (err) {
      console.error('Failed to submit progress', err);
    }
  };

  if (loadingMeta) {
    return (
      <div className="w-full min-h-[70vh] flex flex-col items-center justify-center gap-4 text-emerald-400">
        <div className="w-12 h-12 rounded-full border-4 border-slate-800 border-t-emerald-500 animate-spin" />
        <span className="text-xs font-black tracking-wider text-slate-400 uppercase">Khởi tạo phòng học...</span>
      </div>
    );
  }

  if (errorMsg) {
    return (
      <div className="w-full max-w-md mx-auto bg-slate-900 border border-slate-800 rounded-3xl p-8 text-center text-slate-200">
        <AlertCircle size={40} className="text-rose-500 mx-auto mb-4" />
        <h3 className="text-lg font-black">Xảy ra lỗi!</h3>
        <p className="text-slate-400 text-xs mt-2 leading-relaxed">{errorMsg}</p>
        <button 
          onClick={onBack}
          className="w-full mt-6 py-3 bg-slate-800 hover:bg-slate-700 text-white font-black text-xs rounded-xl"
        >
          Quay lại danh sách
        </button>
      </div>
    );
  }

  // Congrats page on finish
  if (isFinished) {
    const finalAccuracy = scoreList.length > 0 
      ? Math.round(scoreList.reduce((a, b) => a + b, 0) / scoreList.length) 
      : 100;

    return (
      <motion.div 
        key="congrats"
        initial={{ scale: 0.95, opacity: 0 }}
        animate={{ scale: 1, opacity: 1 }}
        className="w-full max-w-xl mx-auto bg-slate-900 border border-slate-800 rounded-3xl p-8 shadow-2xl text-center flex flex-col items-center gap-6"
      >
        <div className="w-20 h-20 bg-emerald-950/50 rounded-full flex items-center justify-center border border-emerald-500/30">
          <Trophy size={42} className="text-emerald-400 drop-shadow-[0_0_8px_rgba(52,211,153,0.3)]" />
        </div>
        
        <div>
          <h2 className="text-2xl font-black text-white tracking-tight">Thành Công Đỉnh Cao!</h2>
          <p className="text-slate-400 font-semibold text-xs mt-2 leading-relaxed max-w-md">
            Bạn đã hoàn thành bài học luyện nghe thông qua lazy-loading. Từng câu hội thoại đã được phân tích và tiếp thu thành công!
          </p>
        </div>

        <div className="w-full grid grid-cols-2 gap-4 bg-slate-950/60 p-5 rounded-2xl border border-slate-800 shadow-inner">
          <div className="text-center border-r border-slate-800">
            <span className="text-[10px] font-black text-slate-500 block uppercase tracking-wider">Độ chính xác</span>
            <span className="text-3xl font-black text-emerald-400 mt-1 block">
              {finalAccuracy}%
            </span>
          </div>
          <div className="text-center">
            <span className="text-[10px] font-black text-slate-500 block uppercase tracking-wider">Điểm kinh nghiệm</span>
            <span className="text-3xl font-black text-amber-400 mt-1 block flex items-center justify-center gap-1.5 justify-center">
              <Sparkles size={22} className="text-amber-400 fill-amber-400 animate-pulse" />
              +{xpResult ? xpResult.xpGained : 25} XP
            </span>
          </div>
        </div>

        {xpResult && (
          <p className="text-[10px] font-black text-slate-500">
            TỔNG XP HIỆN TẠI CỦA TÀI KHOẢN: <span className="text-slate-300 font-bold">{xpResult.totalXp} XP</span>
          </p>
        )}

        <button
          onClick={onBack}
          className="w-full py-4 bg-emerald-500 hover:bg-emerald-600 active:scale-[0.98] text-white text-xs font-black rounded-2xl shadow-lg shadow-emerald-500/20 transition-all uppercase tracking-wider"
        >
          Quay về trang chính
        </button>
      </motion.div>
    );
  }

  // Pre-calculated lazy segment URL for Cloudinary audio
  const currentSegmentUrl = currentSentence && meta?.mediaType === 'audio'
    ? getSegmentedMediaUrl(meta.mediaUrl, currentSentence.startTime, currentSentence.endTime)
    : '';

  return (
    <div className="w-full max-w-6xl mx-auto flex flex-col gap-6 select-none text-left">
      {/* Top Header Navigation */}
      <div className="w-full flex items-center justify-between">
        <div className="flex items-center gap-2.5">
          <button
            onClick={onBack}
            className="flex items-center gap-2 px-4 py-2.5 bg-slate-900 border border-slate-800 hover:bg-slate-800 text-slate-300 text-xs font-black rounded-2xl transition-all shadow-sm"
          >
            <ChevronLeft size={16} />
            Thoát phòng học
          </button>

          <button
            onClick={handleResetProgress}
            className="flex items-center gap-2 px-4 py-2.5 bg-rose-950/20 border border-rose-900/30 hover:bg-rose-950/45 hover:border-rose-900/60 active:scale-[0.98] text-rose-400 hover:text-rose-300 text-xs font-black rounded-2xl transition-all shadow-sm"
            title="Đặt lại tiến trình bài học và học lại từ đầu"
          >
            <RotateCcw size={13} />
            Học lại từ đầu
          </button>
        </div>

        <div className="flex items-center gap-2">
          <span className="text-[10px] font-black bg-emerald-950 border border-emerald-800/30 text-emerald-400 px-3 py-1.5 rounded-full uppercase tracking-wider">
            {meta.lessonType === 'dictation' ? 'Chép chính tả' : 'Điền khuyết'}
          </span>
          <span className="text-[10px] font-black bg-slate-900 border border-slate-800 text-slate-400 px-3 py-1.5 rounded-full uppercase tracking-wider">
            {meta.mediaType === 'audio' ? 'Audio' : 'Video YouTube'}
          </span>
        </div>
      </div>

      {/* Progress header bar */}
      <div className="w-full bg-slate-900 border border-slate-800 rounded-3xl p-5 shadow-lg flex flex-col gap-3">
        <div className="flex items-center justify-between text-xs font-black">
          <span className="text-slate-400 uppercase tracking-wider">
            {meta.title} — Câu {currentIndex + 1} / {meta.totalSentences}
          </span>
          <span className="text-emerald-400">
            {Math.round(((currentIndex) / meta.totalSentences) * 100)}% Hoàn thành
          </span>
        </div>
        <div className="w-full h-3 bg-slate-950 rounded-full overflow-hidden border border-slate-800/80 shadow-inner">
          <div 
            className="h-full bg-gradient-to-r from-emerald-500 to-teal-500 rounded-full transition-all duration-500"
            style={{ width: `${(currentIndex / meta.totalSentences) * 100}%` }}
          />
        </div>
      </div>

      {/* Main Grid split */}
      <div className="grid grid-cols-1 lg:grid-cols-5 gap-6 items-start">
        {/* Left Column: Player Panels */}
        <div className="lg:col-span-2 flex flex-col gap-6 h-full">
          {meta.mediaType === 'audio' ? (
            // Audio Flow Segment Player
            <div className="bg-slate-900 border border-slate-800 rounded-3xl p-6 shadow-xl flex flex-col gap-6 text-left relative overflow-hidden">
              <div className="absolute top-0 right-0 p-4 opacity-5 pointer-events-none">
                <Music size={120} className="text-emerald-500" />
              </div>
              
              {currentSentence && (
                <audio
                  key={`${currentIndex}-${currentSentence.id}`} // Force recreate audio element on segment change
                  ref={audioRef}
                  src={currentSegmentUrl}
                  onTimeUpdate={handleAudioTimeUpdate}
                  onEnded={() => setIsPlaying(false)}
                />
              )}
              
              <div>
                <h4 className="text-xs font-black text-emerald-400 uppercase tracking-wider flex items-center gap-1.5">
                  <span className="w-1.5 h-1.5 rounded-full bg-emerald-400 animate-ping" />
                  Âm thanh tối ưu Cloudinary
                </h4>
                <p className="text-[10px] font-semibold text-slate-400 mt-1 leading-snug">
                  Đã kích hoạt segmented audio. Trình duyệt chỉ tải phân đoạn {currentSentence ? `${currentSentence.startTime.toFixed(1)}s - ${currentSentence.endTime.toFixed(1)}s` : ''} để tiết kiệm băng thông.
                </p>
              </div>

              {/* Disk animation */}
              <div className="flex flex-col items-center justify-center py-8 bg-slate-950/80 rounded-2xl border border-slate-850 shadow-inner min-h-[180px] relative overflow-hidden">
                <div className="absolute inset-0 bg-gradient-to-br from-emerald-950/5 to-transparent pointer-events-none" />
                <motion.div 
                  animate={isPlaying ? { rotate: 360 } : {}}
                  transition={isPlaying ? { repeat: Infinity, duration: 6, ease: 'linear' } : {}}
                  className={`w-24 h-24 rounded-full bg-gradient-to-tr from-slate-950 to-slate-800 flex items-center justify-center border-4 border-slate-800 shadow-2xl relative ${isPlaying ? 'scale-105 shadow-emerald-500/5' : ''} transition-all`}
                >
                  <div className="w-8 h-8 rounded-full bg-slate-900 border-2 border-emerald-500/40 flex items-center justify-center">
                    <div className="w-2.5 h-2.5 rounded-full bg-emerald-400" />
                  </div>
                </motion.div>
                
                {currentSentence && (
                  <span className="text-[9px] font-black text-slate-500 select-none tracking-wider mt-4">
                    ĐỘ DÀI: {(currentSentence.endTime - currentSentence.startTime).toFixed(2)}s | TẦN SỐ NÓI: TỰ NHIÊN
                  </span>
                )}
              </div>

              {/* Controls */}
              <div className="flex items-center justify-between border-t border-slate-800/80 pt-4">
                <div className="flex items-center gap-2">
                  <select
                    value={playbackSpeed}
                    onChange={(e) => setPlaybackSpeed(parseFloat(e.target.value))}
                    className="bg-slate-950 border border-slate-800 text-[10px] font-black text-slate-300 px-3 py-2 rounded-xl focus:outline-none focus:ring-1 focus:ring-emerald-500"
                  >
                    <option value="0.75">0.75x (Chậm)</option>
                    <option value="1">1.0x (Chuẩn)</option>
                    <option value="1.25">1.25x (Nhanh)</option>
                  </select>

                  <button
                    onClick={rewindSentence}
                    className="p-3 bg-slate-950 hover:bg-slate-850 text-slate-400 hover:text-white rounded-xl border border-slate-800 transition-all"
                    title="Phát lại từ đầu phân khúc (Tab)"
                  >
                    <RotateCcw size={14} />
                  </button>

                  <button
                    onClick={() => setIsPlaying(!isPlaying)}
                    className="w-12 h-12 bg-emerald-500 hover:bg-emerald-600 text-white rounded-2xl flex items-center justify-center shadow-lg shadow-emerald-500/10 transition-all active:scale-95"
                  >
                    {isPlaying ? <Pause size={18} fill="white" /> : <Play size={18} fill="white" className="ml-0.5" />}
                  </button>
                </div>

                <div className="flex items-center gap-1.5 text-[9px] font-black text-slate-500">
                  <Volume2 size={13} className="text-emerald-400" />
                  <span>ON-DEMAND STREAM</span>
                </div>
              </div>
            </div>
          ) : (
            // YouTube Flow Player
            <div className="bg-slate-900 border border-slate-800 rounded-3xl p-6 shadow-xl flex flex-col gap-4 text-left relative overflow-hidden">
              <div className="absolute top-0 right-0 p-4 opacity-5 pointer-events-none">
                <Film size={120} className="text-emerald-500" />
              </div>
              
              <div>
                <h4 className="text-xs font-black text-emerald-400 uppercase tracking-wider flex items-center gap-1.5">
                  <span className="w-1.5 h-1.5 rounded-full bg-emerald-400 animate-ping" />
                  Video YouTube đồng bộ
                </h4>
                <p className="text-[10px] font-semibold text-slate-400 mt-1 leading-snug">
                  Đồng bộ mốc thời gian phụ đề. Trình phát sẽ dừng tự động tại giây {currentSentence ? currentSentence.endTime.toFixed(1) : ''}.
                </p>
              </div>

              {/* YouTube Frame */}
              <div className="w-full aspect-video rounded-2xl overflow-hidden bg-black border border-slate-800 shadow relative">
                {isYoutube ? (
                  <div className="w-full h-full" style={{ pointerEvents: 'none' }}>
                    <div id="yt-player-room" className="w-full h-full" />
                  </div>
                ) : (
                  <video
                    ref={playerRef}
                    src={meta.mediaUrl}
                    className="w-full h-full object-cover"
                    playsInline
                    onTimeUpdate={handleVideoTimeUpdate}
                    onEnded={() => setIsPlaying(false)}
                  />
                )}
              </div>

              <div className="flex items-center justify-between border-t border-slate-800 pt-3">
                <span className="text-[9px] font-black bg-teal-950 border border-teal-800/30 text-teal-400 px-3 py-1 rounded-full uppercase tracking-wider">
                  SYNC ACTIVE
                </span>

                <div className="flex items-center gap-2">
                  <button
                    onClick={rewindSentence}
                    className="p-3 bg-slate-950 hover:bg-slate-850 text-slate-400 hover:text-white rounded-xl border border-slate-800 transition-all"
                  >
                    <RotateCcw size={14} />
                  </button>

                  <button
                    onClick={() => setIsPlaying(!isPlaying)}
                    className="px-4 py-2 bg-emerald-500 hover:bg-emerald-600 text-white text-xs font-black rounded-xl shadow transition-all flex items-center gap-2 active:scale-95"
                  >
                    {isPlaying ? <Pause size={13} fill="white" /> : <Play size={13} fill="white" className="ml-0.5" />}
                    {isPlaying ? 'Tạm Dừng' : 'Phát Clip'}
                  </button>
                </div>
              </div>
            </div>
          )}

          {/* Quick instructions panel */}
          <div className="bg-slate-900/50 border border-slate-850 rounded-2xl p-4 text-left">
            <span className="text-[9px] font-black text-slate-500 uppercase tracking-wider block">Phím tắt nhanh:</span>
            <div className="flex flex-col gap-2 mt-3 text-[10px] font-bold text-slate-400">
              <div className="flex items-center justify-between">
                <span>Phát / Tạm dừng:</span>
                <kbd className="px-1.5 py-0.5 bg-slate-950 border border-slate-800 rounded text-slate-300 font-mono shadow-sm">Ctrl + Space</kbd>
              </div>
              <div className="flex items-center justify-between">
                <span>Tua lại câu:</span>
                <kbd className="px-1.5 py-0.5 bg-slate-950 border border-slate-800 rounded text-slate-300 font-mono shadow-sm">Tab</kbd>
              </div>
            </div>
          </div>
        </div>

        {/* Right Column: Interactive workspace */}
        <div className="lg:col-span-3 bg-slate-900 border border-slate-800 rounded-3xl p-6 shadow-xl flex flex-col justify-between text-left min-h-[480px]">
          <div>
            <div className="flex items-center justify-between border-b border-slate-800 pb-3 mb-4">
              <span className="text-xs font-black text-slate-300 uppercase tracking-wider flex items-center gap-1.5">
                <Compass size={14} className="text-emerald-400 animate-spin" style={{ animationDuration: '6s' }} />
                {meta.lessonType === 'dictation' ? 'Khu vực chép chính tả (Tiếng Anh)' : 'Hoàn thành từ khuyết'}
              </span>

              {meta.lessonType === 'dictation' && !isSubmitted && (
                <button
                  onClick={getHint}
                  className="flex items-center gap-1.5 text-[10px] font-black text-amber-400 hover:text-amber-300 bg-amber-950 hover:bg-amber-900/50 border border-amber-800/30 px-3 py-1.5 rounded-xl transition-all"
                  title="Gợi ý chữ cái đầu tiên tiếp theo"
                >
                  <Lightbulb size={13} className="text-amber-400" />
                  Gợi ý
                </button>
              )}
            </div>

            {loadingSentence ? (
              <div className="w-full min-h-[160px] flex items-center justify-center">
                <div className="w-8 h-8 rounded-full border-2 border-slate-800 border-t-emerald-500 animate-spin" />
              </div>
            ) : (
              <>
                {meta.lessonType === 'dictation' ? (
                  // Dictation box Textarea
                  <div className="w-full">
                    <textarea
                      ref={inputRef}
                      value={userText}
                      onChange={(e) => setUserText(e.target.value)}
                      disabled={isSubmitted}
                      placeholder="Hãy lắng nghe cẩn thận và gõ lại toàn bộ câu tiếng Anh mà bạn nghe được..."
                      className="w-full min-h-[160px] max-h-[160px] rounded-2xl bg-slate-950 border border-slate-800 text-slate-200 text-lg p-4 font-semibold focus:outline-none focus:ring-1 focus:ring-emerald-500 focus:border-emerald-500 leading-relaxed resize-none transition-all disabled:opacity-75 disabled:cursor-not-allowed shadow-inner"
                    />
                  </div>
                ) : (
                  // Fill in the blanks script
                  <div className="p-6 bg-slate-950/80 border border-slate-850 rounded-2xl min-h-[160px] flex flex-wrap gap-x-2 gap-y-3.5 items-center leading-relaxed text-slate-200">
                    {currentSentence?.text.trim().split(/\s+/).map((word, idx) => {
                      const isBlank = currentSentence.blanks?.includes(idx);
                      if (isBlank) {
                        const isAnsCorrect = hasChecked && cleanWord(blankAnswers[idx] || '') === cleanWord(word);
                        return (
                          <input
                            key={idx}
                            id={`blank-${idx}`}
                            type="text"
                            value={blankAnswers[idx] || ''}
                            onChange={(e) => {
                              setBlankAnswers(prev => ({ ...prev, [idx]: e.target.value }));
                            }}
                            disabled={isSubmitted}
                            placeholder={`[${idx + 1}]`}
                            className={`inline-block w-24 text-center font-black border-b-2 bg-slate-950 rounded p-1 outline-none transition-all ${
                              isSubmitted
                                ? 'text-emerald-400 border-emerald-500 bg-slate-950'
                                : hasChecked
                                ? isAnsCorrect
                                  ? 'text-emerald-400 border-emerald-500 focus:border-emerald-400 bg-slate-950'
                                  : 'text-rose-400 border-rose-500 focus:border-rose-400 bg-slate-950 animate-shake'
                                : 'text-white border-slate-600 focus:border-emerald-500 bg-slate-900 shadow-sm focus:ring-1 focus:ring-emerald-500'
                            } disabled:opacity-90 disabled:cursor-not-allowed`}
                          />
                        );
                      } else {
                        return (
                          <span key={idx} className="text-slate-100 font-extrabold text-base select-none">
                            {word}
                          </span>
                        );
                      }
                    })}
                  </div>
                )}
              </>
            )}

            {/* RESULTS DIFF AND TRANSLATION CARDS */}
            <AnimatePresence>
              {hasChecked && currentAccuracy !== null && (
                <motion.div
                  initial={{ opacity: 0, height: 0 }}
                  animate={{ opacity: 1, height: 'auto' }}
                  className="flex flex-col gap-4 border border-slate-800 bg-slate-950/40 rounded-2xl p-4 overflow-hidden mt-5"
                >
                  <div className="flex items-center justify-between border-b border-slate-800 pb-2">
                    <span className="text-[10px] font-black text-slate-500 uppercase tracking-wider block">Báo cáo kiểm lỗi sequence alignment:</span>
                    <span className={`text-xs font-black uppercase tracking-wider ${isSubmitted ? 'text-emerald-400' : 'text-rose-400'}`}>
                      {isSubmitted ? 'Hoàn hảo!' : 'Chưa Khớp:'} Đạt {currentAccuracy}%
                    </span>
                  </div>

                  {/* High quality diff box */}
                  <div className="p-3.5 bg-slate-950 border border-slate-850 rounded-xl flex flex-wrap gap-x-2 gap-y-2.5 leading-relaxed text-sm font-bold max-h-[100px] overflow-y-auto shadow-inner">
                    {(isSubmitted ? diffResult : partialDiffResult).map((item, idx) => (
                      <span
                        key={idx}
                        className={
                          item.type === 'correct' ? 'text-emerald-400 bg-emerald-950/40 px-2 py-0.5 rounded border border-emerald-800/40' :
                          item.type === 'missing' ? 'text-slate-500 bg-slate-900 border border-slate-800 border-dashed px-2 py-0.5 rounded line-through select-none' :
                          'text-rose-400 bg-rose-950/40 px-2 py-0.5 rounded border border-rose-800/40'
                        }
                      >
                        {item.word}
                      </span>
                    ))}
                  </div>

                  {/* Fail notification */}
                  {!isSubmitted && (
                    <div className="text-[10px] font-semibold text-rose-400 bg-rose-950/20 border border-rose-900/30 px-3 py-2 rounded-xl flex items-center gap-2">
                      <AlertCircle size={14} className="text-rose-400 shrink-0" />
                      <span>Bài viết của bạn chưa chuẩn xác 100%. Hãy sửa các lỗi được tô đỏ ở trên và ấn kiểm tra lại!</span>
                    </div>
                  )}

                  {/* Success box displaying details + translation from Gemini */}
                  {isSubmitted && (
                    <motion.div 
                      initial={{ opacity: 0, y: 5 }}
                      animate={{ opacity: 1, y: 0 }}
                      className="bg-slate-950 border border-slate-850 rounded-xl p-4 mt-1"
                    >
                      <span className="text-[9px] font-black text-slate-500 block uppercase tracking-wider mb-1">Dịch nghĩa câu từ:</span>
                      <p className="text-slate-200 font-bold text-xs leading-relaxed">
                        {currentSentence?.translation || 'Bản dịch đang cập nhật...'}
                      </p>
                    </motion.div>
                  )}
                </motion.div>
              )}
            </AnimatePresence>
          </div>

          {/* Action buttons footer */}
          <div className="flex justify-end gap-3 pt-4 border-t border-slate-800 mt-6">
            {isSubmitted ? (
              <button
                onClick={handleNext}
                className="px-8 py-3.5 bg-emerald-500 hover:bg-emerald-600 active:scale-98 text-white text-xs font-black rounded-xl shadow shadow-emerald-500/10 transition-all flex items-center gap-2 uppercase tracking-wider"
              >
                {currentIndex < meta.totalSentences - 1 ? (
                  <>
                    Tiếp tục
                    <ArrowRight size={14} />
                  </>
                ) : (
                  <>
                    Nộp kết quả
                    <Award size={14} />
                  </>
                )}
              </button>
            ) : (
              <button
                onClick={handleCheckAnswer}
                className="px-8 py-3.5 bg-white hover:bg-slate-100 active:scale-98 text-slate-900 text-xs font-black rounded-xl shadow transition-all uppercase tracking-wider flex items-center gap-1.5"
              >
                <Check size={14} />
                Kiểm tra đáp án
              </button>
            )}
          </div>
        </div>
      </div>
    </div>
  );
};
