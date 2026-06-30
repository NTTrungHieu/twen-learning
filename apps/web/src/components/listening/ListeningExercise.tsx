import React, { useState, useRef, useEffect } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import confetti from 'canvas-confetti';
import { 
  Play, Pause, RotateCcw, ChevronLeft, 
  CheckCircle, Volume2, Sparkles, Trophy, Lightbulb,
  ArrowRight
} from 'lucide-react';
import { Lesson } from '../../types/listening';
import { apiFetch } from '../../lib/api';
import { alignWords, DiffItem } from '../../utils/diff';

declare global {
  interface Window {
    YT: any;
    onYouTubeIframeAPIReady: (() => void) | undefined;
  }
}

const getYoutubeId = (url: string): string => {
  if (!url) return '';
  const regExp = /^.*(youtu.be\/|v\/|u\/\w\/|embed\/|watch\?v=|\&v=)([^#\&\?]*).*/;
  const match = url.match(regExp);
  return (match && match[2].length === 11) ? match[2] : '';
};

interface ListeningExerciseProps {
  lesson: Lesson;
  onBack: () => void;
  onRefreshLessons: () => void;
}

export const ListeningExercise: React.FC<ListeningExerciseProps> = ({ lesson, onBack, onRefreshLessons }) => {
  // Exercise States
  const [currentIndex, setCurrentIndex] = useState(() => {
    if (lesson && lesson.id) {
      const saved = localStorage.getItem(`listening_progress_${lesson.id}`);
      if (saved) {
        const parsed = parseInt(saved, 10);
        if (!isNaN(parsed) && parsed < (lesson.sentences?.length || 0)) {
          return parsed;
        }
      }
    }
    return 0;
  });
  const [isPlaying, setIsPlaying] = useState(false);
  const [currentTime, setCurrentTime] = useState(0);
  const [playbackSpeed, setPlaybackSpeed] = useState(1);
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

  const audioRef = useRef<HTMLAudioElement | null>(null);
  const playerRef = useRef<HTMLVideoElement | null>(null);
  const inputRef = useRef<HTMLTextAreaElement | null>(null);

  const [ytPlayer, setYtPlayer] = useState<any>(null);
  const ytPlayerRef = useRef<any>(null);

  const isYoutube = lesson?.origin === 'youtube';
  const ytVideoId = isYoutube ? getYoutubeId(lesson.mediaUrl) : '';

  const currentSentence = lesson?.sentences?.[currentIndex];

  useEffect(() => {
    if (!isYoutube || !ytVideoId) return;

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
        new window.YT.Player('yt-player', {
          videoId: ytVideoId,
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
              if (currentSentence) {
                event.target.seekTo(currentSentence.startTime, true);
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
  }, [lesson?.id, isYoutube, ytVideoId]);

  // YouTube Time Polling Loop
  useEffect(() => {
    if (!isYoutube || !ytPlayer || !isPlaying || !currentSentence || isSubmitted) return;

    const interval = setInterval(() => {
      try {
        const time = ytPlayer.getCurrentTime();
        setCurrentTime(time);
        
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

  // Auto-seek to current sentence start time on mount/lesson load
  useEffect(() => {
    if (currentSentence) {
      const startTime = currentSentence.startTime;
      if (lesson?.type === 'dictation' && audioRef.current) {
        audioRef.current.currentTime = startTime;
      } else if (lesson?.type === 'video') {
        if (isYoutube && ytPlayer) {
          ytPlayer.seekTo(startTime, true);
        } else if (playerRef.current) {
          playerRef.current.currentTime = startTime;
        }
      }
    }
  }, [lesson?.id, currentIndex, ytPlayer, isYoutube]);

  // Dynamically save learning progress to localStorage
  useEffect(() => {
    if (lesson && lesson.id && currentIndex > 0) {
      localStorage.setItem(`listening_progress_${lesson.id}`, currentIndex.toString());
    }
  }, [currentIndex, lesson]);

  // Synchronize playback speed
  useEffect(() => {
    if (audioRef.current) {
      audioRef.current.playbackRate = playbackSpeed;
    }
    if (lesson?.type === 'video') {
      if (isYoutube && ytPlayer) {
        ytPlayer.setPlaybackRate(playbackSpeed);
      } else if (playerRef.current) {
        playerRef.current.playbackRate = playbackSpeed;
      }
    }
  }, [playbackSpeed, currentIndex, ytPlayer, isYoutube]);

  // Synchronize play/pause state for audio player
  useEffect(() => {
    if (lesson?.type === 'dictation' && audioRef.current) {
      if (isPlaying) {
        audioRef.current.play().catch((err) => {
          console.warn("Audio play blocked or failed:", err);
        });
      } else {
        audioRef.current.pause();
      }
    }
  }, [isPlaying, lesson?.type]);

  // Synchronize play/pause state for video player
  useEffect(() => {
    if (lesson?.type === 'video') {
      if (isYoutube && ytPlayer) {
        if (isPlaying) {
          ytPlayer.playVideo();
        } else {
          ytPlayer.pauseVideo();
        }
      } else if (playerRef.current) {
        if (isPlaying) {
          playerRef.current.play().catch((err: any) => {
            console.warn("Video play blocked or failed:", err);
          });
        } else {
          playerRef.current.pause();
        }
      }
    }
  }, [isPlaying, lesson?.type, ytPlayer, isYoutube]);

  // Keyboard Shortcuts
  useEffect(() => {
    const handleKeyDown = (e: KeyboardEvent) => {
      if (!lesson || isFinished) return;
      if (e.ctrlKey && e.code === 'Space') {
        e.preventDefault();
        setIsPlaying(prev => !prev);
      }
      if (e.code === 'Tab') {
        e.preventDefault();
        rewindSentence();
      }
      if (e.code === 'Enter') {
        if (document.activeElement?.tagName === 'BUTTON') {
          return;
        }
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
  }, [lesson, currentSentence, isFinished, isSubmitted, userText, blankAnswers, scoreList, currentIndex, hasChecked]);

  // Auto-Focus Inputs
  useEffect(() => {
    if (lesson && !isSubmitted && !isFinished) {
      setTimeout(() => {
        if (lesson.type === 'dictation') {
          inputRef.current?.focus();
        } else if (currentSentence?.blanks && currentSentence.blanks.length > 0) {
          const firstBlank = currentSentence.blanks[0];
          document.getElementById(`blank-${firstBlank}`)?.focus();
        }
      }, 150);
    }
  }, [currentIndex, lesson, isSubmitted, isFinished]);

  const rewindSentence = () => {
    if (!currentSentence) return;
    if (lesson?.type === 'dictation' && audioRef.current) {
      audioRef.current.currentTime = currentSentence.startTime;
      audioRef.current.play().catch(() => {});
      setIsPlaying(true);
    } else if (lesson?.type === 'video') {
      if (isYoutube && ytPlayer) {
        ytPlayer.seekTo(currentSentence.startTime, true);
        ytPlayer.playVideo();
        setIsPlaying(true);
      } else if (playerRef.current) {
        playerRef.current.currentTime = currentSentence.startTime;
        playerRef.current.play().catch(() => {});
        setIsPlaying(true);
      }
    }
  };

  // Audio Time Update check - Play once (no looping)
  const handleAudioTimeUpdate = () => {
    const audio = audioRef.current;
    if (!audio || !currentSentence || isSubmitted) return;
    setCurrentTime(audio.currentTime);
    if (audio.currentTime >= currentSentence.endTime) {
      setIsPlaying(false);
      audio.currentTime = currentSentence.startTime;
      audio.pause();
    }
  };

  // Video Time Update check for looping/pausing
  const handleVideoTimeUpdate = () => {
    const video = playerRef.current;
    if (!video || !currentSentence || isSubmitted) return;
    setCurrentTime(video.currentTime);
    if (video.currentTime >= currentSentence.endTime) {
      setIsPlaying(false);
      video.currentTime = currentSentence.startTime;
      video.pause();
    }
  };

  const getHint = () => {
    if (!currentSentence) return;
    const origWords = currentSentence.text.trim().split(/\s+/).map(w => w.replace(/[.,\/#!$%\^&\*;:{}=\-_`~()?]/g, ""));
    const userWords = userText.trim().split(/\s+/);
    
    let nextIdx = 0;
    for (let i = 0; i < origWords.length; i++) {
      if (!userWords[i] || userWords[i].toLowerCase() !== origWords[i].toLowerCase()) {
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

  // LCS checking answer
  const handleCheckAnswer = () => {
    if (!currentSentence) return;
    setIsPlaying(false);
    if (audioRef.current) audioRef.current.pause();
    if (isYoutube && ytPlayer) {
      ytPlayer.pauseVideo();
    } else if (playerRef.current) {
      playerRef.current.pause();
    }

    let textToCompare = userText;
    if (lesson?.type === 'video') {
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
    // Accurate accuracy formula using Max to penalize extra typed words
    const totalWords = Math.max(origWords.length, userWords.length);
    const accuracy = Math.round((correctCount / totalWords) * 100);

    setCurrentAccuracy(accuracy);

    // 100% correct criteria: all aligned items are correct, and word counts are identical
    const isAllCorrect = alignment.every(item => item.type === 'correct') && userWords.length === origWords.length;

    if (isAllCorrect) {
      setScoreList(prev => [...prev, 100]);
      setIsSubmitted(true);
      confetti({ particleCount: 100, spread: 70, origin: { y: 0.75 } });
    } else {
      // Keep isSubmitted false, and slice diffResult to show only up to the first wrong word
      const firstErrorIdx = alignment.findIndex(item => item.type !== 'correct');
      const partial = firstErrorIdx === -1 ? alignment : alignment.slice(0, firstErrorIdx + 1);
      setPartialDiffResult(partial);
    }
  };

  const handleNext = async () => {
    if (!lesson || !lesson.sentences) return;

    // Immediately stop audio/video and synchronously seek to next starting point to prevent audio leak
    if (audioRef.current) {
      audioRef.current.pause();
    }
    if (isYoutube && ytPlayer) {
      ytPlayer.pauseVideo();
    } else if (playerRef.current) {
      playerRef.current.pause();
    }
    setIsPlaying(false);

    if (currentIndex < lesson.sentences.length - 1) {
      const nextSent = lesson.sentences[currentIndex + 1];
      if (nextSent) {
        if (lesson.type === 'dictation' && audioRef.current) {
          audioRef.current.currentTime = nextSent.startTime;
        } else if (lesson.type === 'video') {
          if (isYoutube && ytPlayer) {
            ytPlayer.seekTo(nextSent.startTime, true);
          } else if (playerRef.current) {
            playerRef.current.currentTime = nextSent.startTime;
          }
        }
      }

      setCurrentIndex(prev => prev + 1);
      setUserText('');
      setBlankAnswers({});
      setIsSubmitted(false);
      setHasChecked(false);
      setPartialDiffResult([]);
      setCurrentAccuracy(null);
      setIsPlaying(true);
      setCurrentTime(0);
      
      // Auto-seek trigger check fallback
      setTimeout(() => {
        const activeSent = lesson.sentences?.[currentIndex + 1];
        if (activeSent) {
          if (lesson.type === 'dictation' && audioRef.current) {
            audioRef.current.currentTime = activeSent.startTime;
            audioRef.current.play().catch(() => {});
          } else if (lesson.type === 'video') {
            if (isYoutube && ytPlayer) {
              ytPlayer.seekTo(activeSent.startTime, true);
              ytPlayer.playVideo();
              setIsPlaying(true);
            } else if (playerRef.current) {
              playerRef.current.currentTime = activeSent.startTime;
              playerRef.current.play().catch(() => {});
              setIsPlaying(true);
            }
          }
        }
      }, 200);
    } else {
      // Completed all sentences - save progress at 100% completion
      localStorage.setItem(`listening_progress_${lesson.id}`, (lesson.sentences?.length || 0).toString());

      const avgAccuracy = Math.round(scoreList.reduce((a, b) => a + b, 0) / scoreList.length);
      setIsFinished(true);
      confetti({ particleCount: 150, spread: 80, origin: { y: 0.6 } });
      
      try {
        const progressRes = await apiFetch('/listening/submit-progress', {
          method: 'POST',
          body: JSON.stringify({ lessonId: lesson.id, accuracy: avgAccuracy }),
        });
        setXpResult(progressRes);
        onRefreshLessons(); // Refresh main dashboard stats
      } catch (err) {
        console.error('Failed to submit progress', err);
      }
    }
  };

  if (isFinished) {
    return (
      <motion.div key="congrats" className="w-full max-w-xl bg-white border border-slate-150 rounded-3xl p-8 shadow-xl text-center flex flex-col items-center gap-6 mx-auto" initial={{ scale: 0.9, opacity: 0 }} animate={{ scale: 1, opacity: 1 }}>
        <div className="w-20 h-20 bg-amber-50 rounded-full flex items-center justify-center border-2 border-amber-200">
          <Trophy size={42} className="text-amber-500" />
        </div>
        <div>
          <h2 className="text-2xl font-black text-slate-950">Chúc mừng bạn đã hoàn thành!</h2>
          <p className="text-slate-500 font-medium text-xs mt-1.5 leading-relaxed">
            Tất cả các câu đàm thoại trong bài đã được phân tích và so khớp độ chuẩn xác thành công.
          </p>
        </div>

        <div className="w-full grid grid-cols-2 gap-4 bg-slate-50 p-5 rounded-2xl border border-slate-100">
          <div className="text-center border-r border-slate-200/80">
            <span className="text-[10px] font-black text-slate-400 block uppercase">Độ chính xác trung bình</span>
            <span className="text-2xl font-black text-emerald-600 mt-1 block">
              {scoreList.length > 0 ? Math.round(scoreList.reduce((a, b) => a + b, 0) / scoreList.length) : 0}%
            </span>
          </div>
          <div className="text-center">
            <span className="text-[10px] font-black text-slate-400 block uppercase">Điểm XP tích lũy</span>
            <span className="text-2xl font-black text-amber-500 mt-1 block flex items-center justify-center gap-1">
              <Sparkles size={20} className="text-amber-500 fill-amber-500" />
              +{xpResult ? xpResult.xpGained : 15} XP
            </span>
          </div>
        </div>

        {xpResult && (
          <p className="text-[10px] font-black text-slate-400">
            Tổng điểm kinh nghiệm tài khoản hiện tại: <span className="text-slate-700">{xpResult.totalXp} XP</span>
          </p>
        )}

        <button
          onClick={onBack}
          className="w-full py-4 bg-emerald-500 hover:bg-emerald-600 text-white text-xs font-black rounded-2xl shadow-lg shadow-emerald-500/10 active:scale-95 transition-all"
        >
          Quay lại Dashboard
        </button>
      </motion.div>
    );
  }

  return (
    <motion.div key="exercise" className="w-full max-w-5xl flex flex-col gap-6 mx-auto" initial={{ opacity: 0 }} animate={{ opacity: 1 }}>
      {/* Upper Nav & Bar */}
      <div className="w-full flex items-center justify-between">
        <button
          onClick={onBack}
          className="flex items-center gap-2 px-4 py-2 bg-white border border-slate-200/80 hover:bg-slate-50 text-slate-600 text-xs font-black rounded-2xl shadow-sm transition-all"
        >
          <ChevronLeft size={16} />
          Quay lại Dashboard
        </button>

        <div className="flex items-center gap-2">
          <span className="text-[10px] font-black bg-emerald-50 text-emerald-700 px-3 py-1 rounded-full border border-emerald-100 capitalize">
            {lesson.type === 'dictation' ? 'Chép chính tả' : 'Video Lesson'}
          </span>
          <span className="text-[10px] font-black bg-slate-100 text-slate-600 px-3 py-1 rounded-full">
            Level: {lesson.difficulty}
          </span>
        </div>
      </div>

      {/* Custom Header with index progress */}
      <div className="w-full bg-white border border-slate-150 rounded-2xl p-4 shadow-sm flex flex-col gap-2">
        <div className="flex items-center justify-between text-xs font-black text-slate-500">
          <span>Câu số {currentIndex + 1} / {lesson.sentences?.length || 1}</span>
          <span className="text-emerald-600">
            {Math.round(((currentIndex + 1) / (lesson.sentences?.length || 1)) * 100)}% Hoàn thành
          </span>
        </div>
        <div className="w-full h-2.5 bg-slate-100 rounded-full overflow-hidden border border-slate-50">
          <div 
            className="h-full bg-gradient-to-r from-emerald-400 to-emerald-500 rounded-full transition-all duration-300"
            style={{ width: `${((currentIndex + 1) / (lesson.sentences?.length || 1)) * 100}%` }}
          />
        </div>
      </div>

      {/* TWO COLUMN GRID LAYOUT WITH FIXED HEIGHT CONTAINER */}
      <div className="grid grid-cols-1 lg:grid-cols-5 gap-6 items-start">
        {/* Left Column: Player Panels */}
        <div className="lg:col-span-2 flex flex-col gap-5 h-full">
          {lesson.type === 'dictation' ? (
            // CUSTOM AUDIO CONTAINER WITH CONTINUOUS LOOPING
            <div className="bg-white border border-slate-150 rounded-3xl p-5 shadow-md flex flex-col gap-5 text-left h-full">
              {/* Audio controller wrapper */}
              <audio
                ref={audioRef}
                src={lesson.mediaUrl}
                onTimeUpdate={handleAudioTimeUpdate}
                onEnded={() => setIsPlaying(false)}
              />
              
              <div>
                <h4 className="text-xs font-black text-emerald-600 uppercase tracking-wider">Trình phát Audio thông minh</h4>
                <p className="text-[10px] font-semibold text-slate-400 mt-0.5 leading-snug">Câu này được lặp đi lặp lại tự động để bạn tập trung chép chính tả.</p>
              </div>

              <div className="flex flex-col items-center justify-center p-6 bg-slate-50 rounded-2xl border border-slate-100 shadow-inner min-h-[160px] relative overflow-hidden group">
                <div className="absolute inset-0 bg-gradient-to-br from-emerald-50/10 to-transparent" />
                
                <div className="relative z-10 flex flex-col items-center gap-4">
                  {/* Custom Audio visual spinning record disk */}
                  <motion.div 
                    animate={isPlaying ? { rotate: 360 } : {}}
                    transition={isPlaying ? { repeat: Infinity, duration: 8, ease: 'linear' } : {}}
                    className={`w-20 h-20 rounded-full bg-gradient-to-tr from-slate-800 to-slate-900 flex items-center justify-center border-4 border-slate-700/80 shadow-md ${isPlaying ? 'scale-105 shadow-lg' : ''} transition-all`}
                  >
                    <div className="w-6 h-6 rounded-full bg-white border-2 border-emerald-500 flex items-center justify-center">
                      <div className="w-1.5 h-1.5 rounded-full bg-slate-800" />
                    </div>
                  </motion.div>
                  
                  <span className="text-[10px] font-black text-slate-400 select-none tracking-widest uppercase">
                    Playhead: {currentTime.toFixed(1)}s | Loop: {currentSentence ? `${currentSentence.startTime.toFixed(1)}s - ${currentSentence.endTime.toFixed(1)}s` : '0s'}
                  </span>
                </div>
              </div>

              {/* Interactive play controls */}
              <div className="flex items-center justify-between border-t border-slate-100 pt-4">
                <div className="flex items-center gap-1.5">
                  <select
                    value={playbackSpeed}
                    onChange={(e) => setPlaybackSpeed(parseFloat(e.target.value))}
                    className="bg-slate-50 border border-slate-200 text-[10px] font-black px-2 py-1 rounded-lg focus:outline-none focus:ring-1 focus:ring-emerald-500"
                  >
                    <option value="0.75">0.75x (Chậm)</option>
                    <option value="1">1.0x (Chuẩn)</option>
                    <option value="1.25">1.25x (Nhanh)</option>
                  </select>

                  <button
                    onClick={rewindSentence}
                    className="p-2.5 bg-slate-50 hover:bg-slate-100 text-slate-600 rounded-xl border border-slate-200"
                    title="Tua lại đầu câu (Tab)"
                  >
                    <RotateCcw size={14} />
                  </button>

                  <button
                    onClick={() => setIsPlaying(!isPlaying)}
                    className="w-12 h-12 bg-emerald-500 hover:bg-emerald-600 text-white rounded-2xl flex items-center justify-center shadow-lg shadow-emerald-500/20"
                  >
                    {isPlaying ? <Pause size={18} fill="white" /> : <Play size={18} fill="white" className="ml-0.5" />}
                  </button>
                </div>

                <div className="flex items-center gap-1 text-[10px] font-black text-slate-400 select-none">
                  <Volume2 size={13} />
                  <span>HD AUDIO</span>
                </div>
              </div>
            </div>
          ) : (
            // HIGH-FIDELITY VIDEO PLAYER EMBEDDING
            <div className="bg-white border border-slate-150 rounded-3xl p-5 shadow-md flex flex-col gap-4 text-left h-full">
              <div>
                <h4 className="text-xs font-black text-emerald-600 uppercase tracking-wider">Video luyện nghe đục lỗ</h4>
                <p className="text-[10px] font-semibold text-slate-400 mt-0.5 leading-snug">Video sẽ tự động dừng tại mốc cuối của câu để bạn trả lời điền khuyết.</p>
              </div>

              <div className="w-full aspect-video rounded-2xl overflow-hidden bg-black border border-slate-800 shadow relative">
                {isYoutube ? (
                  <div className="w-full h-full" style={{ pointerEvents: 'none' }}>
                    <div id="yt-player" className="w-full h-full" />
                  </div>
                ) : (
                  <video
                    ref={playerRef}
                    src={lesson.mediaUrl}
                    className="w-full h-full object-cover"
                    playsInline
                    onTimeUpdate={handleVideoTimeUpdate}
                    onEnded={() => setIsPlaying(false)}
                  />
                )}
              </div>

              <div className="flex items-center justify-between border-t border-slate-100 pt-3">
                <span className="text-[9px] font-black bg-cyan-50 border border-cyan-100 text-cyan-600 px-2 py-0.5 rounded-full tracking-wider uppercase">
                  Video Mode
                </span>

                <div className="flex items-center gap-2">
                  <button
                    onClick={rewindSentence}
                    className="p-2.5 bg-slate-50 hover:bg-slate-100 text-slate-600 rounded-xl border border-slate-200"
                    title="Tua lại đầu câu (Tab)"
                  >
                    <RotateCcw size={13} />
                  </button>

                  <button
                    onClick={() => setIsPlaying(!isPlaying)}
                    className="px-4 py-2 bg-emerald-500 hover:bg-emerald-600 text-white text-xs font-black rounded-xl shadow shadow-emerald-500/10 flex items-center gap-1.5"
                  >
                    {isPlaying ? <Pause size={13} fill="white" /> : <Play size={13} fill="white" className="ml-0.5" />}
                    {isPlaying ? 'Tạm Dừng' : 'Phát Clip'}
                  </button>
                </div>
              </div>
            </div>
          )}

          {/* Keyboard Shortcut Guide Panel */}
          <div className="bg-slate-50 rounded-2xl p-4 border border-slate-150 text-left">
            <span className="text-[9px] font-black text-slate-400 uppercase tracking-wider block">Phím tắt thông minh</span>
            <div className="flex flex-col gap-1.5 mt-2 text-[10px] font-bold text-slate-500">
              <div className="flex items-center justify-between">
                <span>Phát / Tạm dừng:</span>
                <kbd className="px-1.5 py-0.5 bg-white border border-slate-200 rounded text-slate-600 font-sans shadow-sm select-none">Ctrl + Space</kbd>
              </div>
              <div className="flex items-center justify-between">
                <span>Nghe lại từ đầu câu:</span>
                <kbd className="px-1.5 py-0.5 bg-white border border-slate-200 rounded text-slate-600 font-sans shadow-sm select-none">Tab</kbd>
              </div>
            </div>
          </div>
        </div>

        {/* Right Column: Interaction panel / Results */}
        <div className="lg:col-span-3 bg-white border border-slate-150 rounded-3xl p-6 shadow-md flex flex-col justify-between text-left min-h-[480px]">
          <div>
            <div className="flex items-center justify-between border-b border-slate-100 pb-3 mb-4">
              <span className="text-xs font-black text-slate-700 uppercase tracking-wider block">
                {lesson.type === 'dictation' ? 'Hộp chép chính tả (Tiếng Anh)' : 'Nhấp điền khuyết vào ô trống'}
              </span>

              {lesson.type === 'dictation' && !isSubmitted && (
                <button
                  onClick={getHint}
                  className="flex items-center gap-1 text-[10px] font-black text-amber-600 hover:text-amber-700 bg-amber-50 hover:bg-amber-100/85 border border-amber-200 px-2.5 py-1 rounded-xl transition-all"
                  title="Gợi ý chữ cái tiếp theo"
                >
                  <Lightbulb size={13} />
                  Gợi ý (Hint)
                </button>
              )}
            </div>

            {lesson.type === 'dictation' ? (
              // Dictation Box Textarea
              <div className="w-full relative">
                <textarea
                  ref={inputRef}
                  value={userText}
                  onChange={(e) => setUserText(e.target.value)}
                  disabled={isSubmitted}
                  placeholder="Hãy lắng nghe và gõ lại toàn bộ câu tiếng Anh tại đây..."
                  className="w-full min-h-[160px] max-h-[160px] rounded-2xl border-2 border-slate-200 focus:border-emerald-500 focus:ring-2 focus:ring-emerald-500 font-semibold text-slate-800 text-lg p-4 focus:outline-none transition-all shadow-inner leading-relaxed resize-none disabled:bg-slate-50 disabled:cursor-not-allowed"
                />
              </div>
            ) : (
              // Fill in the Blank Word script đục lỗ
              <div className="p-5 bg-slate-50 border border-slate-100 rounded-2xl min-h-[160px] flex flex-wrap gap-x-2 gap-y-3 items-center leading-relaxed text-slate-800">
                {currentSentence?.text.trim().split(/\s+/).map((word, idx) => {
                  const isBlank = currentSentence.blanks?.includes(idx);
                  if (isBlank) {
                    const isAnsCorrect = hasChecked && (blankAnswers[idx] || '').trim().toLowerCase() === word.replace(/[.,\/#!$%\^&\*;:{}=\-_`~()?]/g, "").trim().toLowerCase();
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
                        className={`inline-block w-24 mx-0.5 text-center font-bold border-b-2 rounded p-1 outline-none transition-all ${
                          isSubmitted
                            ? 'bg-emerald-50 text-emerald-700 border-emerald-400'
                            : hasChecked
                            ? isAnsCorrect
                              ? 'bg-emerald-50 text-emerald-700 border-emerald-400 focus:border-emerald-500'
                              : 'bg-rose-50 text-rose-700 border-rose-400 focus:border-rose-500'
                            : 'text-slate-900 border-slate-400 focus:border-emerald-500 bg-white shadow-sm focus:ring-1 focus:ring-emerald-500'
                        } disabled:bg-slate-100 disabled:border-dashed disabled:cursor-not-allowed`}
                      />
                    );
                  } else {
                    return (
                      <span key={idx} className="text-slate-800 font-black text-base select-none">
                        {word}
                      </span>
                    );
                  }
                })}
              </div>
            )}

            {/* RESULTS AND LCS DIFF CONTAINER */}
            <AnimatePresence>
              {hasChecked && currentAccuracy !== null && (
                <motion.div
                  initial={{ opacity: 0, height: 0 }}
                  animate={{ opacity: 1, height: 'auto' }}
                  className="flex flex-col gap-4 border border-slate-100 rounded-2xl p-4 bg-emerald-50/20 overflow-hidden mt-5 text-left"
                >
                  <div className="flex items-center justify-between border-b border-slate-100 pb-2">
                    <span className="text-[10px] font-black text-slate-400 uppercase tracking-widest block">Kết quả so sánh chi tiết:</span>
                    <span className={`text-sm font-black ${isSubmitted ? 'text-emerald-600' : 'text-rose-600'}`}>
                      {isSubmitted ? 'Hoàn hảo!' : 'Chưa hoàn thiện:'} Chính xác: {currentAccuracy}%
                    </span>
                  </div>

                  {/* Detailed Highlight text output */}
                  <div className="p-3 bg-white border border-slate-100 rounded-xl flex flex-wrap gap-x-1.5 gap-y-2 leading-relaxed text-sm font-bold text-slate-800 max-h-[80px] overflow-y-auto shadow-inner">
                    {(isSubmitted ? diffResult : partialDiffResult).map((item, idx) => (
                      <span
                        key={idx}
                        className={
                          item.type === 'correct' ? 'text-emerald-600 bg-emerald-50 px-1.5 py-0.5 rounded border border-emerald-100' :
                          item.type === 'missing' ? 'text-slate-400 bg-slate-50 border border-slate-150 border-dashed px-1.5 py-0.5 rounded line-through select-none' :
                          'text-rose-600 bg-rose-50 px-1.5 py-0.5 rounded border border-rose-100'
                        }
                      >
                        {item.word}
                      </span>
                    ))}
                  </div>

                  {/* Interactive correction warning prompt */}
                  {!isSubmitted && (
                    <div className="text-[10px] font-black text-rose-600 bg-rose-50/60 border border-rose-100 px-3 py-2.5 rounded-xl flex items-center gap-1.5">
                      <span>⚠️ Chưa chính xác! Hãy sửa lại các từ bị sai (màu đỏ) ở trên và nhấn Kiểm tra lại để tiếp tục tiến trình.</span>
                    </div>
                  )}

                  {/* Vietnamese Translation mapping box - ONLY display when 100% correct */}
                  {isSubmitted && (
                    <div className="bg-slate-50/80 border border-slate-100 rounded-xl p-3.5 mt-1">
                      <span className="text-[9px] font-black text-slate-400 block uppercase tracking-wider mb-1">Dịch nghĩa Tiếng Việt</span>
                      <p className="text-slate-700 font-bold text-xs leading-relaxed">
                        {currentSentence ? (currentSentence.translation || 'Bản dịch: Đang cập nhật...') : ''}
                      </p>
                    </div>
                  )}
                </motion.div>
              )}
            </AnimatePresence>
          </div>

          {/* Footer Action buttons */}
          <div className="flex justify-end gap-3 pt-4 border-t border-slate-100 mt-6">
            {isSubmitted ? (
              <button
                onClick={handleNext}
                className="px-8 py-3.5 bg-emerald-500 hover:bg-emerald-600 text-white text-xs font-black rounded-xl shadow shadow-emerald-500/20 active:scale-95 transition-all flex items-center gap-1.5"
              >
                {currentIndex < (lesson.sentences?.length || 1) - 1 ? (
                  <>
                    Câu tiếp theo
                    <ArrowRight size={14} />
                  </>
                ) : (
                  <>
                    Hoàn thành
                    <CheckCircle size={14} />
                  </>
                )}
              </button>
            ) : (
              <button
                onClick={handleCheckAnswer}
                className="px-8 py-3.5 bg-slate-900 hover:bg-slate-800 text-white text-xs font-black rounded-xl shadow active:scale-95 transition-all"
              >
                Kiểm tra đáp án
              </button>
            )}
          </div>
        </div>
      </div>
    </motion.div>
  );
};
