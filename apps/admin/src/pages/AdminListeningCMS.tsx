import React, { useState, useRef, useEffect } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import { apiFetch } from '../lib/api';
import { parseSrt, alignSubtitles, SrtSentence } from '../utils/srt';
import { AdminListeningEditForm } from '../components/AdminListeningEditForm';
import { AdminListeningPreview } from '../components/AdminListeningPreview';
import { AdminListeningManualForm } from '../components/AdminListeningManualForm';
import { AdminListeningSrtForm } from '../components/AdminListeningSrtForm';
import { AdminListeningYoutubeForm } from '../components/AdminListeningYoutubeForm';
import { AdminListeningManageTab } from '../components/AdminListeningManageTab';

declare global {
  interface Window {
    YT: any;
    onYouTubeIframeAPIReady: (() => void) | undefined;
  }
}

import { 
  Sparkles, 
  BookOpen, 
  FileAudio,
  CheckCircle,
  AlertCircle,
  RotateCcw,
  Settings,
  Trash2,
  FileCode,
  Youtube,
} from 'lucide-react';

interface SentencePreview {
  sentenceIndex: number;
  text: string;
  startTime: number;
  endTime: number;
  translation: string;
  blanks: number[] | null;
}

interface LessonPreview {
  id: string;
  title: string;
  type: 'dictation' | 'video';
  mediaType?: 'audio' | 'video';
  lessonType?: 'dictation' | 'fill_blank';
  difficulty: 'Beginner' | 'Intermediate' | 'Advanced';
  mediaUrl: string;
  imageUrl?: string;
  topic?: string;
  duration?: string;
  description?: string;
  origin: 'manual' | 'youtube';
  sentences: SentencePreview[];
}

export default function AdminListeningCMS() {
  // Input Methods: 'manual' (Audio + Script), 'srt' (Audio/Video + SRT), 'youtube' (YouTube URL), 'manage' (View & Edit)
  const [activeTab, setActiveTab] = useState<'manual' | 'srt' | 'youtube' | 'manage'>('manual');
  
  // Common Form States
  const [title, setTitle] = useState('');
  const [difficulty, setDifficulty] = useState<'Beginner' | 'Intermediate' | 'Advanced'>('Beginner');
  const [lessonType, setLessonType] = useState<'dictation' | 'video'>('dictation');
  
  // Tab 1: Manual States
  const [audioFile, setAudioFile] = useState<File | null>(null);
  const [rawScript, setRawScript] = useState('');
  
  // Tab 2: SRT States
  const [mediaFile, setMediaFile] = useState<File | null>(null); // Audio or Video
  const [mediaFileType, setMediaFileType] = useState<'audio' | 'video'>('audio');
  const [srtEnglishFile, setSrtEnglishFile] = useState<File | null>(null);
  const [srtVietnameseFile, setSrtVietnameseFile] = useState<File | null>(null);
  const [parsedSrtSentences, setParsedSrtSentences] = useState<SrtSentence[]>([]);
  const [parsedViSrtSentences, setParsedViSrtSentences] = useState<SrtSentence[]>([]);
  
  // Tab 3: YouTube States
  const [youtubeUrl, setYoutubeUrl] = useState('');
  
  // Custom Blank Count
  const [blankCount, setBlankCount] = useState<number>(1);
  
  // Processing States
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [success, setSuccess] = useState<boolean>(false);
  const [previewData, setPreviewData] = useState<LessonPreview | null>(null);
  const [isSavedToDb, setIsSavedToDb] = useState<boolean>(false);
  
  // Tab 4: Management States
  const [lessons, setLessons] = useState<LessonPreview[]>([]);
  const [searchQuery, setSearchQuery] = useState('');
  const [selectedLessonForEdit, setSelectedLessonForEdit] = useState<LessonPreview | null>(null);
  const [isEditing, setIsEditing] = useState(false);

  // Form states for Editing
  const [editTitle, setEditTitle] = useState('');
  const [editDifficulty, setEditDifficulty] = useState<'Beginner' | 'Intermediate' | 'Advanced'>('Beginner');
  const [editType, setEditType] = useState<'dictation' | 'video'>('dictation');
  const [editDescription, setEditDescription] = useState('');
  const [editTopic, setEditTopic] = useState('');
  const [editDuration, setEditDuration] = useState('');
  const [editMediaUrl, setEditMediaUrl] = useState('');
  const [editSentences, setEditSentences] = useState<SentencePreview[]>([]);

  // Real-time Playback Calibration States
  const mediaRef = useRef<HTMLAudioElement | HTMLVideoElement | null>(null);
  const [playingSentenceIdx, setPlayingSentenceIdx] = useState<number | null>(null);
  const [targetEndTime, setTargetEndTime] = useState<number | null>(null);

  // YouTube Specific States for Preview Player
  const [ytPlayerPreview, setYtPlayerPreview] = useState<any>(null);
  const ytPlayerPreviewRef = useRef<any>(null);

  const [localAudioUrl, setLocalAudioUrl] = useState<string>('');

  // Toast Notifications
  interface Toast {
    id: string;
    message: string;
    type: 'success' | 'error' | 'info';
  }
  const [toasts, setToasts] = useState<Toast[]>([]);
  const triggerToast = (message: string, type: 'success' | 'error' | 'info' = 'success') => {
    const id = Math.random().toString();
    setToasts(prev => [...prev, { id, message, type }]);
    setTimeout(() => {
      setToasts(prev => prev.filter(t => t.id !== id));
    }, 4500);
  };

  // Draft recovery from localStorage
  useEffect(() => {
    const saved = localStorage.getItem('twen_admin_cms_draft');
    if (saved) {
      try {
        const draft = JSON.parse(saved);
        setTitle(draft.title || '');
        setDifficulty(draft.difficulty || 'Beginner');
        setLessonType(draft.lessonType || 'dictation');
        setRawScript(draft.rawScript || '');
        setYoutubeUrl(draft.youtubeUrl || '');
        setBlankCount(draft.blankCount || 1);
        setActiveTab(draft.activeTab || 'manual');
        triggerToast('Đã tự động khôi phục bản thảo cũ của bạn.', 'info');
      } catch (e) {
        console.warn("Failed to load draft:", e);
      }
    }
  }, []);

  // Save draft on edit
  useEffect(() => {
    if (title || rawScript || youtubeUrl) {
      const draft = {
        title,
        difficulty,
        lessonType,
        rawScript,
        youtubeUrl,
        blankCount,
        activeTab
      };
      localStorage.setItem('twen_admin_cms_draft', JSON.stringify(draft));
    }
  }, [title, difficulty, lessonType, rawScript, youtubeUrl, blankCount, activeTab]);

  const clearDraft = () => {
    localStorage.removeItem('twen_admin_cms_draft');
    handleReset();
    triggerToast('Đã xóa sạch bản nháp và làm mới trang.', 'success');
  };

  // Handle local audio URL for preview
  useEffect(() => {
    const file = activeTab === 'srt' ? mediaFile : audioFile;
    if (file) {
      const url = URL.createObjectURL(file);
      setLocalAudioUrl(url);
      return () => {
        URL.revokeObjectURL(url);
      };
    } else {
      setLocalAudioUrl('');
    }
  }, [audioFile, mediaFile, activeTab]);

  const activeData = selectedLessonForEdit && activeTab === 'manage' ? selectedLessonForEdit : previewData;
  const currentMediaUrl = isEditing 
    ? editMediaUrl 
    : (activeData?.mediaUrl || ((activeTab === 'manual' || activeTab === 'srt') && localAudioUrl ? localAudioUrl : ''));

  const isYoutubeMedia = !!(previewData || selectedLessonForEdit) && (
    (selectedLessonForEdit && activeTab === 'manage' ? selectedLessonForEdit.origin === 'youtube' : previewData?.origin === 'youtube') ||
    currentMediaUrl.includes('youtube.com') ||
    currentMediaUrl.includes('youtu.be') ||
    currentMediaUrl.length === 11
  );

  // YouTube Player preview initialization
  useEffect(() => {
    if (!isYoutubeMedia || !currentMediaUrl) {
      if (ytPlayerPreviewRef.current) {
        try {
          ytPlayerPreviewRef.current.destroy();
        } catch (e) {
          console.warn("Failed to destroy preview YT player:", e);
        }
        ytPlayerPreviewRef.current = null;
        setYtPlayerPreview(null);
      }
      return;
    }

    const videoId = currentMediaUrl.includes('youtube.com') || currentMediaUrl.includes('youtu.be')
      ? (currentMediaUrl.match(/^.*(youtu.be\/|v\/|u\/\w\/|embed\/|watch\?v=|\&v=)([^#\&\?]*).*/) || [])[2]
      : currentMediaUrl;

    if (!window.YT) {
      const tag = document.createElement('script');
      tag.src = 'https://www.youtube.com/iframe_api';
      const firstScriptTag = document.getElementsByTagName('script')[0];
      firstScriptTag.parentNode?.insertBefore(tag, firstScriptTag);

      window.onYouTubeIframeAPIReady = () => {
        initYoutubePlayer(videoId);
      };
    } else {
      initYoutubePlayer(videoId);
    }

    function initYoutubePlayer(vidId: string) {
      if (!vidId) return;
      if (ytPlayerPreviewRef.current) {
        try {
          ytPlayerPreviewRef.current.loadVideoById(vidId);
          return;
        } catch (e) {
          try {
            ytPlayerPreviewRef.current.destroy();
          } catch (_) {}
          ytPlayerPreviewRef.current = null;
        }
      }
      
      setTimeout(() => {
        const targetEl = document.getElementById('yt-player-preview');
        if (!targetEl) return;
        
        new window.YT.Player('yt-player-preview', {
          videoId: vidId,
          playerVars: {
            playsinline: 1,
            controls: 1,
            modestbranding: 1,
            rel: 0,
          },
          events: {
            onReady: (event: any) => {
              ytPlayerPreviewRef.current = event.target;
              setYtPlayerPreview(event.target);
            }
          }
        });
      }, 100);
    }

    return () => {};
  }, [currentMediaUrl, isYoutubeMedia]);

  // YouTube Progress calibration polling
  useEffect(() => {
    if (!isYoutubeMedia || !ytPlayerPreview || targetEndTime === null) return;

    const interval = setInterval(() => {
      try {
        const time = ytPlayerPreview.getCurrentTime();
        if (time >= targetEndTime) {
          ytPlayerPreview.pauseVideo();
          setTargetEndTime(null);
          setPlayingSentenceIdx(null);
        }
      } catch (e) {
        // ignore
      }
    }, 100);

    return () => clearInterval(interval);
  }, [isYoutubeMedia, ytPlayerPreview, targetEndTime]);

  // Keyboard Hotkeys for Timeline Calibration
  useEffect(() => {
    const handleKeyDown = (e: KeyboardEvent) => {
      const target = e.target as HTMLElement;
      if (target.tagName === 'INPUT' || target.tagName === 'TEXTAREA') {
        return;
      }

      // Space to Play/Pause
      if (e.code === 'Space') {
        e.preventDefault();
        const media = mediaRef.current;
        if (media) {
          if (media.paused) {
            media.play().catch(() => {});
            triggerToast('Đang phát âm thanh/video', 'info');
          } else {
            media.pause();
            triggerToast('Tạm dừng phát', 'info');
          }
        } else if (isYoutubeMedia && ytPlayerPreview) {
          try {
            const state = ytPlayerPreview.getPlayerState();
            if (state === 1) { // playing
              ytPlayerPreview.pauseVideo();
              triggerToast('Tạm dừng video', 'info');
            } else {
              ytPlayerPreview.playVideo();
              triggerToast('Phát video', 'info');
            }
          } catch (err) {}
        }
      }

      // Ctrl + Left Arrow to Seek Back 1s
      if (e.ctrlKey && e.key === 'ArrowLeft') {
        e.preventDefault();
        const media = mediaRef.current;
        if (media) {
          media.currentTime = Math.max(0, media.currentTime - 1);
        } else if (isYoutubeMedia && ytPlayerPreview) {
          try {
            const time = ytPlayerPreview.getCurrentTime();
            ytPlayerPreview.seekTo(Math.max(0, time - 1), true);
          } catch (err) {}
        }
        triggerToast('Tua lùi 1 giây', 'info');
      }

      // Ctrl + Right Arrow to Seek Forward 1s
      if (e.ctrlKey && e.key === 'ArrowRight') {
        e.preventDefault();
        const media = mediaRef.current;
        if (media) {
          media.currentTime = Math.min(media.duration || 9999, media.currentTime + 1);
        } else if (isYoutubeMedia && ytPlayerPreview) {
          try {
            const time = ytPlayerPreview.getCurrentTime();
            ytPlayerPreview.seekTo(time + 1, true);
          } catch (err) {}
        }
        triggerToast('Tua tiến 1 giây', 'info');
      }
    };

    window.addEventListener('keydown', handleKeyDown);
    return () => window.removeEventListener('keydown', handleKeyDown);
  }, [isYoutubeMedia, ytPlayerPreview]);

  // Custom Confirmation Modal state
  const [confirmModal, setConfirmModal] = useState<{
    isOpen: boolean;
    title: string;
    message: string;
    onConfirm: () => void;
  }>({
    isOpen: false,
    title: '',
    message: '',
    onConfirm: () => {},
  });
  const showConfirm = (title: string, message: string, onConfirm: () => void) => {
    setConfirmModal({
      isOpen: true,
      title,
      message,
      onConfirm,
    });
  };

  const fileInputRef = useRef<HTMLInputElement | null>(null);
  const mediaInputRef = useRef<HTMLInputElement | null>(null);
  const srtEngInputRef = useRef<HTMLInputElement | null>(null);
  const srtViInputRef = useRef<HTMLInputElement | null>(null);

  const fetchLessons = async () => {
    try {
      const data = await apiFetch('/listening/lessons');
      setLessons(data);
    } catch (err) {
      console.error('Failed to fetch lessons in CMS', err);
    }
  };

  useEffect(() => {
    fetchLessons();
  }, []);

  // Parse English SRT file
  const handleSrtEnglishChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    if (e.target.files && e.target.files[0]) {
      const file = e.target.files[0];
      setSrtEnglishFile(file);
      const reader = new FileReader();
      reader.onload = (event) => {
        const text = event.target?.result as string;
        const parsed = parseSrt(text);
        setParsedSrtSentences(parsed);
        triggerToast(`Đã nạp thành công ${parsed.length} câu phụ đề tiếng Anh.`, 'success');
      };
      reader.readAsText(file);
    }
  };

  // Parse Vietnamese SRT file (Optional)
  const handleSrtVietnameseChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    if (e.target.files && e.target.files[0]) {
      const file = e.target.files[0];
      setSrtVietnameseFile(file);
      const reader = new FileReader();
      reader.onload = (event) => {
        const text = event.target?.result as string;
        const parsed = parseSrt(text);
        setParsedViSrtSentences(parsed);
        triggerToast(`Đã nạp thành công ${parsed.length} câu dịch tiếng Việt.`, 'success');
      };
      reader.readAsText(file);
    }
  };

  const handleFileChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    if (e.target.files && e.target.files[0]) {
      const file = e.target.files[0];
      setAudioFile(file);
      setError(null);
    }
  };

  const handleMediaFileChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    if (e.target.files && e.target.files[0]) {
      const file = e.target.files[0];
      const isVideo = file.type.startsWith('video/') || file.name.endsWith('.mp4') || file.name.endsWith('.mov') || file.name.endsWith('.webm');
      
      if (isVideo) {
        if (file.size > 50 * 1024 * 1024) {
          setError('Tệp video vượt quá giới hạn 50MB cho phép!');
          triggerToast('Kích thước video phải nhỏ hơn 50MB!', 'error');
          return;
        }
        setMediaFileType('video');
      } else {
        setMediaFileType('audio');
      }
      setMediaFile(file);
      setError(null);
    }
  };

  const handleReset = () => {
    setTitle('');
    setDifficulty('Beginner');
    setLessonType('dictation');
    setAudioFile(null);
    setRawScript('');
    setYoutubeUrl('');
    setBlankCount(1);
    setPreviewData(null);
    setSuccess(false);
    setError(null);
    // Reset SRT States
    setMediaFile(null);
    setSrtEnglishFile(null);
    setSrtVietnameseFile(null);
    setParsedSrtSentences([]);
    setParsedViSrtSentences([]);
  };

  // Submit flow 1: Manual (Audio + Script)
  const handleManualSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!title.trim()) {
      setError('Vui lòng điền tiêu đề bài học!');
      return;
    }
    if (!audioFile) {
      setError('Vui lòng chọn tệp âm thanh!');
      return;
    }
    if (!rawScript.trim()) {
      setError('Vui lòng nhập kịch bản văn bản tiếng Anh!');
      return;
    }

    setLoading(true);
    setError(null);
    setSuccess(false);

    try {
      const formData = new FormData();
      formData.append('audio', audioFile);
      formData.append('title', title);
      formData.append('difficulty', difficulty);
      formData.append('type', lessonType);
      formData.append('rawScript', rawScript);
      formData.append('blankCount', blankCount.toString());

      const result = await apiFetch('/admin/listening/manual-create', {
        method: 'POST',
        body: formData,
      });

      setPreviewData(result);
      setSuccess(true);
      setIsSavedToDb(false);
    } catch (err: any) {
      setError(err.message || 'Có lỗi xảy ra khi tạo bài học!');
    } finally {
      setLoading(false);
    }
  };

  // Submit flow 2: SRT Upload
  const handleSrtSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!title.trim()) {
      setError('Vui lòng điền tiêu đề bài học!');
      return;
    }
    if (!mediaFile) {
      setError('Vui lòng chọn tệp âm thanh hoặc video!');
      return;
    }
    if (!srtEnglishFile || parsedSrtSentences.length === 0) {
      setError('Vui lòng tải lên phụ đề SRT tiếng Anh hợp lệ!');
      return;
    }

    setLoading(true);
    setError(null);
    setSuccess(false);

    try {
      // Align English and Vietnamese subtitles locally first
      let aligned = alignSubtitles(parsedSrtSentences, parsedViSrtSentences);

      // Call API to translate missing lines & generate blanks via Gemini
      const response = await apiFetch('/admin/listening/srt-preview', {
        method: 'POST',
        body: JSON.stringify({
          title,
          difficulty,
          type: lessonType,
          blankCount,
          mediaType: mediaFileType,
          sentences: aligned,
        }),
      });

      setPreviewData(response);
      setSuccess(true);
      setIsSavedToDb(false);
    } catch (err: any) {
      setError(err.message || 'Có lỗi xảy ra khi phân tích phụ đề SRT!');
    } finally {
      setLoading(false);
    }
  };

  // Submit flow 3: YouTube
  const handleYoutubeSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!title.trim()) {
      setError('Vui lòng điền tiêu đề bài học!');
      return;
    }
    if (!youtubeUrl.trim()) {
      setError('Vui lòng nhập đường dẫn video YouTube!');
      return;
    }

    setLoading(true);
    setError(null);
    setSuccess(false);

    try {
      const result = await apiFetch('/admin/listening/youtube-create', {
        method: 'POST',
        body: JSON.stringify({
          title,
          difficulty,
          type: lessonType,
          youtubeUrl,
          blankCount,
        }),
      });

      setPreviewData(result);
      setSuccess(true);
      setIsSavedToDb(false);
    } catch (err: any) {
      setError(err.message || 'Có lỗi xảy ra khi cào dữ liệu từ YouTube!');
    } finally {
      setLoading(false);
    }
  };

  // Delete Lesson Handler
  const handleDeleteLesson = (id: string, e: React.MouseEvent) => {
    e.stopPropagation();
    showConfirm(
      'Xác nhận xoá bài học',
      'Bạn có chắc chắn muốn xoá bài học nghe này không? Toàn bộ các câu đàm thoại và tiến độ liên quan sẽ bị xoá vĩnh viễn!',
      async () => {
        setLoading(true);
        setError(null);
        try {
          await apiFetch(`/listening/lessons/${id}`, {
            method: 'DELETE',
          });
          
          if (selectedLessonForEdit?.id === id) {
            setSelectedLessonForEdit(null);
            setIsEditing(false);
          }
          
          fetchLessons();
          triggerToast('Đã xoá bài học thành công!', 'success');
        } catch (err: any) {
          setError(err.message || 'Lỗi khi xoá bài học!');
          triggerToast(err.message || 'Lỗi khi xoá bài học!', 'error');
        } finally {
          setLoading(false);
        }
      }
    );
  };

  // Load details to edit/preview
  const handleSelectLessonForEdit = async (lesson: LessonPreview) => {
    setLoading(true);
    setError(null);
    setIsEditing(false);
    try {
      const data = await apiFetch(`/listening/lessons/${lesson.id}`);
      setSelectedLessonForEdit(data);
      setIsSavedToDb(true);
      
      setEditTitle(data.title);
      setEditDifficulty(data.difficulty);
      setEditType(data.type);
      setEditDescription(data.description || '');
      setEditTopic(data.topic || '');
      setEditDuration(data.duration || '');
      setEditMediaUrl(data.mediaUrl);
      setEditSentences(data.sentences || []);
    } catch (err: any) {
      setError(err.message || 'Lỗi tải chi tiết bài học!');
    } finally {
      setLoading(false);
    }
  };

  // Submit edit
  const handleSaveEdit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!selectedLessonForEdit) return;

    setLoading(true);
    setError(null);
    try {
      const result = await apiFetch(`/listening/lessons/${selectedLessonForEdit.id}`, {
        method: 'PUT',
        body: JSON.stringify({
          title: editTitle,
          difficulty: editDifficulty,
          type: editType,
          description: editDescription,
          topic: editTopic,
          duration: editDuration,
          mediaUrl: editMediaUrl,
          sentences: editSentences,
        })
      });

      setSelectedLessonForEdit(result);
      setIsEditing(false);
      fetchLessons();
      triggerToast('Đã cập nhật bài học thành công!', 'success');
    } catch (err: any) {
      setError(err.message || 'Lỗi khi lưu bài học!');
      triggerToast(err.message || 'Lỗi khi lưu bài học!', 'error');
    } finally {
      setLoading(false);
    }
  };

  // Submit Save Confirmation (saves the generated preview data into Database)
  const handleSaveConfirm = async () => {
    if (!previewData) return;

    setLoading(true);
    setError(null);
    try {
      const isManualUpload = previewData.origin === 'manual';
      const targetFile = activeTab === 'srt' ? mediaFile : audioFile;
      const mediaType = previewData.mediaType || (activeTab === 'srt' ? mediaFileType : 'audio');
      const lessonType = previewData.lessonType || (previewData.type === 'video' ? 'fill_blank' : 'dictation');

      let bodyVal: any;

      if (isManualUpload && targetFile) {
        const formData = new FormData();
        formData.append('audio', targetFile); // Back-end expects 'audio' field for either audio or video
        formData.append('title', previewData.title);
        formData.append('difficulty', previewData.difficulty);
        formData.append('mediaType', mediaType);
        formData.append('lessonType', lessonType);
        formData.append('mediaUrl', previewData.mediaUrl || '');
        formData.append('sentences', JSON.stringify(previewData.sentences));
        bodyVal = formData;
      } else {
        bodyVal = JSON.stringify({
          title: previewData.title,
          difficulty: previewData.difficulty,
          mediaType: mediaType,
          lessonType: lessonType,
          mediaUrl: previewData.mediaUrl,
          sentences: previewData.sentences,
        });
      }

      await apiFetch('/admin/listening/save-confirm', {
        method: 'POST',
        body: bodyVal,
      });

      setIsSavedToDb(true);
      fetchLessons();
      triggerToast('Đã lưu bài học vào cơ sở dữ liệu thành công!', 'success');
    } catch (err: any) {
      setError(err.message || 'Lỗi khi lưu bài học!');
      triggerToast(err.message || 'Lỗi khi lưu bài học!', 'error');
    } finally {
      setLoading(false);
    }
  };

  // Playback Calibration functions
  const handleTimeUpdate = () => {
    const media = mediaRef.current;
    if (!media || targetEndTime === null) return;

    if (media.currentTime >= targetEndTime) {
      media.pause();
      setTargetEndTime(null);
      setPlayingSentenceIdx(null);
    }
  };

  const handlePause = () => {
    setPlayingSentenceIdx(null);
    setTargetEndTime(null);
  };

  const playSentenceSegment = (startTime: number, endTime: number, index: number) => {
    setTargetEndTime(endTime);
    setPlayingSentenceIdx(index);

    if (isYoutubeMedia && ytPlayerPreview) {
      try {
        ytPlayerPreview.seekTo(startTime, true);
        ytPlayerPreview.playVideo();
      } catch (e) {
        console.warn("YouTube play segment error:", e);
      }
    } else {
      const media = mediaRef.current;
      if (!media) return;

      media.currentTime = startTime;
      media.play().catch(err => console.log('Playback error:', err));
    }
  };

  // Interactive Word Blank Selector (for click to blank selection in form edit)
  const toggleWordBlank = (sentenceIdx: number, wordIdx: number) => {
    const next = [...editSentences];
    const currentBlanks = next[sentenceIdx].blanks || [];
    
    if (currentBlanks.includes(wordIdx)) {
      next[sentenceIdx].blanks = currentBlanks.filter(idx => idx !== wordIdx);
    } else {
      if (currentBlanks.length < 5) {
        next[sentenceIdx].blanks = [...currentBlanks, wordIdx].sort((a, b) => a - b);
      } else {
        triggerToast('Tối đa chỉ đục lỗ được 5 từ mỗi câu thoại!', 'info');
      }
    }
    setEditSentences(next);
  };

  // Quick calibration helpers for time calibration buttons
  const adjustTime = (sentenceIdx: number, type: 'start' | 'end', delta: number) => {
    const next = [...editSentences];
    if (type === 'start') {
      next[sentenceIdx].startTime = parseFloat(Math.max(0, next[sentenceIdx].startTime + delta).toFixed(2));
    } else {
      next[sentenceIdx].endTime = parseFloat(Math.max(next[sentenceIdx].startTime, next[sentenceIdx].endTime + delta).toFixed(2));
    }
    setEditSentences(next);
  };

  const filteredLessons = lessons.filter(l => 
    l.title.toLowerCase().includes(searchQuery.toLowerCase())
  );

  const isVideo = currentMediaUrl.toLowerCase().includes('.mp4') || currentMediaUrl.toLowerCase().includes('.mov') || currentMediaUrl.toLowerCase().includes('.webm') || editType === 'video' || (activeData?.type === 'video') || (activeData?.mediaType === 'video');

  return (
    <div className="max-w-6xl mx-auto px-4 py-8 text-slate-800 antialiased">
      {/* Header section */}
      <div className="flex flex-col md:flex-row md:items-center justify-between gap-4 border-b border-slate-200 pb-6 mb-8 text-left w-full">
        <div>
          <h1 className="text-2xl font-black text-slate-900 flex items-center gap-2">
            <Sparkles className="text-emerald-500 animate-pulse" size={24} />
            Hệ Thống Biên Soạn Bài Nghe Admin
          </h1>
          <p className="text-xs font-semibold text-slate-500 mt-1">
            Khởi tạo, sửa đổi và hiệu chỉnh mốc thời gian bài học nghe trực quan cùng trình đọc kịch bản & phụ đề SRT.
          </p>
        </div>
        <div className="flex items-center gap-3">
          <button
            onClick={clearDraft}
            className="flex items-center gap-1.5 px-3 py-1.5 bg-rose-50 hover:bg-rose-100 border border-rose-200 rounded-xl text-xs font-bold text-rose-600 transition-all"
          >
            <Trash2 size={13} />
            Xoá Nháp
          </button>
          <button
            onClick={handleReset}
            className="flex items-center gap-1.5 px-3 py-1.5 bg-slate-100 hover:bg-slate-200 border border-slate-200 rounded-xl text-xs font-bold text-slate-600 transition-all"
          >
            <RotateCcw size={13} />
            Làm Mới
          </button>
        </div>
      </div>

      {/* Main Grid */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-8 w-full">
        {/* Form panel */}
        <div className="lg:col-span-5 bg-white border border-slate-200/80 rounded-3xl p-6 shadow-sm flex flex-col gap-6 text-left">
          <h2 className="text-sm font-black text-slate-950 uppercase tracking-widest border-b border-slate-100 pb-3 flex items-center gap-1.5">
            <BookOpen size={16} className="text-emerald-500" />
            Phương thức nhập liệu
          </h2>

          {/* Switch Tab buttons (Visual cards) */}
          <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
            <button
              onClick={() => { setActiveTab('manual'); setError(null); }}
              className={`p-3 rounded-2xl border text-left flex flex-col gap-1 transition-all ${
                activeTab === 'manual'
                  ? 'border-emerald-600 bg-emerald-50/20 ring-2 ring-emerald-500/20'
                  : 'border-slate-200 hover:border-slate-350 hover:bg-slate-50'
              }`}
            >
              <div className="p-2 bg-emerald-100 text-emerald-700 rounded-xl w-fit">
                <FileAudio size={16} />
              </div>
              <span className="text-[11px] font-black text-slate-800 mt-1">Audio + Script</span>
              <span className="text-[9px] font-bold text-slate-400 leading-tight">AI tự bẻ câu thoại từ âm thanh</span>
            </button>

            <button
              onClick={() => { setActiveTab('srt'); setError(null); }}
              className={`p-3 rounded-2xl border text-left flex flex-col gap-1 transition-all ${
                activeTab === 'srt'
                  ? 'border-teal-600 bg-teal-50/20 ring-2 ring-teal-500/20'
                  : 'border-slate-200 hover:border-slate-350 hover:bg-slate-50'
              }`}
            >
              <div className="p-2 bg-teal-100 text-teal-700 rounded-xl w-fit">
                <FileCode size={16} />
              </div>
              <span className="text-[11px] font-black text-slate-800 mt-1">Phụ đề SRT</span>
              <span className="text-[9px] font-bold text-slate-400 leading-tight">Mốc thời gian chuẩn xác 100%</span>
            </button>

            <button
              onClick={() => { setActiveTab('youtube'); setError(null); }}
              className={`p-3 rounded-2xl border text-left flex flex-col gap-1 transition-all ${
                activeTab === 'youtube'
                  ? 'border-rose-600 bg-rose-50/20 ring-2 ring-rose-500/20'
                  : 'border-slate-200 hover:border-slate-350 hover:bg-slate-50'
              }`}
            >
              <div className="p-2 bg-rose-100 text-rose-700 rounded-xl w-fit">
                <Youtube size={16} />
              </div>
              <span className="text-[11px] font-black text-slate-800 mt-1">YouTube URL</span>
              <span className="text-[9px] font-bold text-slate-400 leading-tight">AI tự động cào phụ đề video</span>
            </button>
          </div>

          <button
            onClick={() => { setActiveTab('manage'); setError(null); }}
            className={`w-full flex items-center justify-center gap-1.5 py-2.5 rounded-xl border text-xs font-black transition-all ${
              activeTab === 'manage'
                ? 'border-slate-600 bg-slate-900 text-white'
                : 'border-slate-200 hover:bg-slate-50 text-slate-650'
            }`}
          >
            <Settings size={14} />
            Xem & Quản Lý Kho Bài Nghe
          </button>

          <div className="h-px bg-slate-100 my-1" />

          {/* Tab content area */}
          <div className="min-h-[220px]">
            {activeTab === 'manual' && (
              <AdminListeningManualForm
                title={title} setTitle={setTitle}
                difficulty={difficulty} setDifficulty={setDifficulty}
                lessonType={lessonType} setLessonType={setLessonType}
                blankCount={blankCount} setBlankCount={setBlankCount}
                audioFile={audioFile} rawScript={rawScript} setRawScript={setRawScript}
                loading={loading} fileInputRef={fileInputRef}
                onFileChange={handleFileChange} onSubmit={handleManualSubmit}
              />
            )}

            {activeTab === 'srt' && (
              <AdminListeningSrtForm
                title={title} setTitle={setTitle}
                difficulty={difficulty} setDifficulty={setDifficulty}
                lessonType={lessonType} setLessonType={setLessonType}
                blankCount={blankCount} setBlankCount={setBlankCount}
                mediaFile={mediaFile} mediaFileType={mediaFileType}
                srtEnglishFile={srtEnglishFile} srtVietnameseFile={srtVietnameseFile}
                parsedSrtSentences={parsedSrtSentences}
                loading={loading}
                mediaInputRef={mediaInputRef} srtEngInputRef={srtEngInputRef} srtViInputRef={srtViInputRef}
                onMediaFileChange={handleMediaFileChange}
                onSrtEnglishChange={handleSrtEnglishChange}
                onSrtVietnameseChange={handleSrtVietnameseChange}
                onSubmit={handleSrtSubmit}
              />
            )}

            {activeTab === 'youtube' && (
              <AdminListeningYoutubeForm
                title={title} setTitle={setTitle}
                difficulty={difficulty} setDifficulty={setDifficulty}
                lessonType={lessonType} setLessonType={setLessonType}
                blankCount={blankCount} setBlankCount={setBlankCount}
                youtubeUrl={youtubeUrl} setYoutubeUrl={setYoutubeUrl}
                loading={loading} onSubmit={handleYoutubeSubmit}
              />
            )}

            {activeTab === 'manage' && (
              <AdminListeningManageTab
                searchQuery={searchQuery} setSearchQuery={setSearchQuery}
                filteredLessons={filteredLessons}
                selectedLessonId={selectedLessonForEdit?.id || null}
                onSelectLesson={handleSelectLessonForEdit}
                onDeleteLesson={handleDeleteLesson}
              />
            )}
          </div>

          {/* Feedback alerts */}
          <AnimatePresence mode="wait">
            {error && (
              <motion.div
                initial={{ opacity: 0, y: 10 }}
                animate={{ opacity: 1, y: 0 }}
                exit={{ opacity: 0, y: -10 }}
                className="p-3.5 bg-rose-50 border border-rose-100 rounded-2xl flex items-start gap-2.5 text-rose-700 text-xs font-bold"
              >
                <AlertCircle size={15} className="mt-0.5 shrink-0" />
                <div className="flex-1 text-left">{error}</div>
              </motion.div>
            )}

            {success && (
              <motion.div
                initial={{ opacity: 0, y: 10 }}
                animate={{ opacity: 1, y: 0 }}
                exit={{ opacity: 0, y: -10 }}
                className="p-3.5 bg-emerald-50 border border-emerald-100 rounded-2xl flex items-start gap-2.5 text-emerald-700 text-xs font-bold"
              >
                <CheckCircle size={15} className="mt-0.5 shrink-0 animate-bounce" />
                <div className="flex-1 text-left">
                  Phân tích bài học hoàn tất! Hãy kiểm tra bản Preview xem thử bên phải.
                </div>
              </motion.div>
            )}
          </AnimatePresence>
        </div>

        {/* Right Panel: Preview / Edit Form */}
        <div className="lg:col-span-7 bg-white border border-slate-200/80 rounded-3xl p-6 shadow-sm flex flex-col gap-5 text-left min-h-[500px]">
          {isEditing && selectedLessonForEdit ? (
            <AdminListeningEditForm
              editTitle={editTitle}
              setEditTitle={setEditTitle}
              editDifficulty={editDifficulty}
              setEditDifficulty={setEditDifficulty}
              editType={editType}
              editDescription={editDescription}
              setEditDescription={setEditDescription}
              editTopic={editTopic}
              setEditTopic={setEditTopic}
              editDuration={editDuration}
              setEditDuration={setEditDuration}
              editMediaUrl={editMediaUrl}
              setEditMediaUrl={setEditMediaUrl}
              editSentences={editSentences}
              setEditSentences={setEditSentences}
              onSave={handleSaveEdit}
              onCancel={() => setIsEditing(false)}
              loading={loading}
              playingSentenceIdx={playingSentenceIdx}
              playSentenceSegment={playSentenceSegment}
              adjustTime={adjustTime}
              toggleWordBlank={toggleWordBlank}
              currentMediaUrl={currentMediaUrl}
              isVideo={isVideo}
              mediaRef={mediaRef}
              handleTimeUpdate={handleTimeUpdate}
              handlePause={handlePause}
            />
          ) : (
            <AdminListeningPreview
              activeTab={activeTab}
              previewData={previewData}
              selectedLessonForEdit={selectedLessonForEdit}
              isSavedToDb={isSavedToDb}
              loading={loading}
              isYoutubeMedia={isYoutubeMedia}
              currentMediaUrl={currentMediaUrl}
              isVideo={isVideo}
              playingSentenceIdx={playingSentenceIdx}
              playSentenceSegment={playSentenceSegment}
              onEditLesson={() => setIsEditing(true)}
              onSaveConfirm={handleSaveConfirm}
              mediaRef={mediaRef}
              handleTimeUpdate={handleTimeUpdate}
              handlePause={handlePause}
            />
          )}
        </div>
      </div>

      {/* Toast Notifications */}
      <div className="fixed top-6 right-6 z-50 flex flex-col gap-3 pointer-events-none">
        <AnimatePresence>
          {toasts.map((toast) => (
            <motion.div
              key={toast.id}
              initial={{ opacity: 0, y: -20, scale: 0.9, x: 50 }}
              animate={{ opacity: 1, y: 0, scale: 1, x: 0 }}
              exit={{ opacity: 0, scale: 0.9, y: -10, transition: { duration: 0.2 } }}
              className={`pointer-events-auto p-4 rounded-2xl shadow-xl border flex items-center gap-3 min-w-[320px] max-w-md ${
                toast.type === 'success'
                  ? 'bg-emerald-600 text-white border-emerald-500'
                  : toast.type === 'error'
                  ? 'bg-rose-600 text-white border-rose-500'
                  : 'bg-slate-900 text-white border-slate-800'
              }`}
            >
              <div className="shrink-0 p-1.5 bg-white/20 rounded-full">
                {toast.type === 'success' ? (
                  <CheckCircle size={16} />
                ) : toast.type === 'error' ? (
                  <AlertCircle size={16} />
                ) : (
                  <Sparkles size={16} />
                )}
              </div>
              <div className="flex-1 text-[11px] font-black tracking-wide leading-relaxed">
                {toast.message}
              </div>
            </motion.div>
          ))}
        </AnimatePresence>
      </div>

      {/* Custom Confirmation Modal */}
      <AnimatePresence>
        {confirmModal.isOpen && (
          <div className="fixed inset-0 z-50 flex items-center justify-center p-4">
            {/* Backdrop */}
            <motion.div
              initial={{ opacity: 0 }}
              animate={{ opacity: 1 }}
              exit={{ opacity: 0 }}
              onClick={() => setConfirmModal(prev => ({ ...prev, isOpen: false }))}
              className="absolute inset-0 bg-slate-950/40 backdrop-blur-sm"
            />

            {/* Modal Content */}
            <motion.div
              initial={{ scale: 0.95, opacity: 0, y: 20 }}
              animate={{ scale: 1, opacity: 1, y: 0 }}
              exit={{ scale: 0.95, opacity: 0, y: 20 }}
              transition={{ type: 'spring', damping: 25, stiffness: 350 }}
              className="relative bg-white border border-slate-150 rounded-3xl p-6 shadow-2xl max-w-sm w-full flex flex-col gap-5 text-center overflow-hidden"
            >
              <div className="w-14 h-14 bg-rose-50 border border-rose-100 rounded-full flex items-center justify-center mx-auto text-rose-500 shrink-0">
                <Trash2 size={24} className="animate-bounce" />
              </div>

              <div className="flex flex-col gap-1.5">
                <h3 className="text-sm font-black text-slate-950 uppercase tracking-widest">{confirmModal.title}</h3>
                <p className="text-xs font-semibold text-slate-500 leading-relaxed">
                  {confirmModal.message}
                </p>
              </div>

              <div className="flex items-center gap-3">
                <button
                  onClick={() => setConfirmModal(prev => ({ ...prev, isOpen: false }))}
                  className="flex-1 py-3 bg-slate-100 hover:bg-slate-200 text-slate-750 font-black text-xs rounded-2xl transition-all"
                >
                  HỦY BỎ
                </button>
                <button
                  onClick={() => {
                    confirmModal.onConfirm();
                    setConfirmModal(prev => ({ ...prev, isOpen: false }));
                  }}
                  className="flex-1 py-3 bg-rose-600 hover:bg-rose-700 text-white font-black text-xs rounded-2xl shadow-lg shadow-rose-600/10 active:scale-95 transition-all"
                >
                  ĐỒNG Ý XOÁ
                </button>
              </div>
            </motion.div>
          </div>
        )}
      </AnimatePresence>
    </div>
  );
}
