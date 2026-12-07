import React, { useState, useEffect, useRef, useCallback, useMemo } from 'react';
import {
  Volume2,
  Mic,
  Sparkles,
  ChevronLeft,
  ChevronRight,
  KeyRound,
  Maximize2,
  Minimize2,
  CheckCircle2,
  Star,
  Send,
  PhoneCall,
  BookOpen,
  AudioWaveform,
  Layers,
  Blocks,
  Trophy,
  X,
  Eye,
  EyeOff,
  Trash2,
  Stethoscope,
} from 'lucide-react';
import {
  KokoroStage,
  KokoroMood,
  KokoroScene,
  speakBalancedText,
  sanitizeSpokenText,
} from './components/KokoroStage';
import { RoleplayModal } from './components/RoleplayModal';
import { VoiceChatModal } from './components/VoiceChatModal';
import { CelebrationModal, CongratulationData } from './components/CelebrationModal';
import { CURRICULUM_LESSONS, POCKET_HANDBOOK_CARDS, PHASES } from './data/curriculum';
import { DailyLesson, DoctorProfile, ChatMessage } from './types';
import {
  evaluatePronunciationSimilarity,
  mobileSpeechRecognizer,
  unlockAudioForMobile,
} from './utils/audio';
import { askKokoroCoach, getSavedGeminiKey, saveGeminiKey } from './utils/geminiClient';

const STORAGE_KEY = 'co_giao_nho_doctor_profile_v1';

type LessonMode = KokoroScene; // 'daily' | 'phonics' | 'vocab' | 'grammar' | 'quiz'

interface HoverGuideState {
  text: string;
  hotkey?: string;
}

export default function App() {
  const [profile, setProfile] = useState<DoctorProfile>(() => {
    try {
      const saved = localStorage.getItem(STORAGE_KEY);
      if (saved) {
        const parsed = JSON.parse(saved);
        if (!parsed.name || parsed.name === 'Bác sĩ Lan' || parsed.name === 'Bác sĩ') {
          parsed.name = 'Bác sĩ Liên';
        }
        return parsed;
      }
    } catch {
      // Ignore storage errors
    }
    return {
      name: 'Bác sĩ Liên',
      currentDay: 1,
      completedDays: [1],
      stars: 5,
      voiceSpeed: 0.85,
      favoritePhrases: ['p1', 'a1', 'h1', 'd1'],
      totalWordsLearned: 3,
    };
  });

  const [lang, setLang] = useState<'en' | 'vi'>('en');
  const [mode, setMode] = useState<LessonMode>('daily');
  const [kokoroMood, setKokoroMood] = useState<KokoroMood>('idle');
  const [activeWordIndex, setActiveWordIndex] = useState<number>(-1);
  const [isFullscreen, setIsFullscreen] = useState(false);

  // Focused sub-indices for Carousels (1 item at a time)
  const [phonicsWordIdx, setPhonicsWordIdx] = useState(0);
  const [vocabCategory, setVocabCategory] = useState<string>('all');
  const [vocabCardIdx, setVocabCardIdx] = useState(0);
  const [quizSelectedIdx, setQuizSelectedIdx] = useState<number | null>(null);
  const [quizFeedback, setQuizFeedback] = useState<string | null>(null);
  const [isRecording, setIsRecording] = useState(false);
  const [pronounceResult, setPronounceResult] = useState<{ score: number; cheer: string } | null>(null);

  // AI Coach State
  const [coachMessages, setCoachMessages] = useState<ChatMessage[]>([]);
  const [coachInput, setCoachInput] = useState('');
  const [coachLoading, setCoachLoading] = useState(false);
  const [coachSuggestions, setCoachSuggestions] = useState<string[]>([]);
  const coachEndRef = useRef<HTMLDivElement>(null);

  // Modals
  const [isRoleplayOpen, setIsRoleplayOpen] = useState(false);
  const [isVoiceCallOpen, setIsVoiceCallOpen] = useState(false);
  const [isCelebrationOpen, setIsCelebrationOpen] = useState(false);
  const [congratulationData, setCongratulationData] = useState<CongratulationData | null>(null);
  const [isGeneratingCongrats, setIsGeneratingCongrats] = useState(false);

  // Gemini Key Modal
  const [isKeyModalOpen, setIsKeyModalOpen] = useState(false);
  const [geminiKey, setGeminiKey] = useState<string>(() => getSavedGeminiKey());
  const [keyDraft, setKeyDraft] = useState<string>(() => getSavedGeminiKey());
  const [showKeyText, setShowKeyText] = useState(false);

  // Below-Menu On-Hover Guide Zone
  const [hoverGuide, setHoverGuide] = useState<HoverGuideState | null>(null);

  const cancelSpeechRef = useRef<(() => void) | null>(null);
  const moodTimerRef = useRef<ReturnType<typeof setTimeout> | null>(null);

  const isEmbedded = typeof window !== 'undefined' && window.parent !== window;

  const currentLesson: DailyLesson = useMemo(
    () => CURRICULUM_LESSONS.find((l) => l.day === profile.currentDay) || CURRICULUM_LESSONS[0],
    [profile.currentDay]
  );

  const filteredVocabCards = useMemo(() => {
    if (vocabCategory === 'all') return POCKET_HANDBOOK_CARDS;
    if (vocabCategory === 'favorites') {
      const favs = POCKET_HANDBOOK_CARDS.filter((c) => profile.favoritePhrases.includes(c.id));
      return favs.length > 0 ? favs : POCKET_HANDBOOK_CARDS;
    }
    return POCKET_HANDBOOK_CARDS.filter((c) => c.category === vocabCategory);
  }, [vocabCategory, profile.favoritePhrases]);

  const activeVocabCard = filteredVocabCards[vocabCardIdx % Math.max(1, filteredVocabCards.length)] || POCKET_HANDBOOK_CARDS[0];
  const activePhonicsWord =
    currentLesson.breakdown[phonicsWordIdx % Math.max(1, currentLesson.breakdown.length)] || {
      word: currentLesson.phrase,
      phonetic: currentLesson.phonetics,
      meaning: currentLesson.meaning,
    };

  // Persist profile
  useEffect(() => {
    try {
      localStorage.setItem(STORAGE_KEY, JSON.stringify(profile));
    } catch {
      // Ignore
    }
  }, [profile]);

  // Reset per-day sub-states when day changes
  useEffect(() => {
    setPhonicsWordIdx(0);
    setQuizSelectedIdx(null);
    setQuizFeedback(null);
    setPronounceResult(null);
    const shortName = profile.name.replace(/^Bác sĩ\s+/i, '') || 'Liên';
    setCoachMessages([
      {
        id: `init-${currentLesson.day}`,
        sender: 'teacher',
        text:
          lang === 'vi'
            ? `Dạ chào cô ${shortName}! Hôm nay Ngày ${currentLesson.day}: "${currentLesson.phrase}" (${currentLesson.phonetics}) nghĩa là "${currentLesson.meaning}".`
            : `Welcome back, ${shortName}! Today's Day ${currentLesson.day} phrase is "${currentLesson.phrase}" meaning "${currentLesson.meaning}".`,
        timestamp: Date.now(),
      },
    ]);
    setCoachSuggestions(
      lang === 'vi'
        ? [`Đọc chậm "${currentLesson.phrase}"`, 'Dùng câu này khi nào?', 'Thử đóng vai khám bệnh']
        : [`Speak "${currentLesson.phrase}" slowly`, 'When do I use this?', 'Try clinic roleplay']
    );
  }, [currentLesson.day, lang, profile.name]);

  // Scroll internal chat log smoothly
  useEffect(() => {
    coachEndRef.current?.scrollIntoView({ behavior: 'smooth' });
  }, [coachMessages, coachLoading]);

  // Fullscreen & [F10] Portfolio Exit Listener (no duplicate Exit button)
  useEffect(() => {
    const onFs = () => setIsFullscreen(Boolean(document.fullscreenElement));
    document.addEventListener('fullscreenchange', onFs);

    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'F10' && isEmbedded) {
        e.preventDefault();
        e.stopPropagation();
        window.parent.postMessage({ type: 'PORTFOLIO_EXIT_GAME' }, '*');
      } else if (e.key === 'F11') {
        e.preventDefault();
        toggleFullscreen();
      }
    };
    window.addEventListener('keydown', onKeyDown, true);

    return () => {
      document.removeEventListener('fullscreenchange', onFs);
      window.removeEventListener('keydown', onKeyDown, true);
    };
  }, [isEmbedded]);

  // Cleanup speech on unmount
  useEffect(() => {
    return () => {
      cancelSpeechRef.current?.();
      if (moodTimerRef.current) clearTimeout(moodTimerRef.current);
    };
  }, []);

  const toggleFullscreen = () => {
    if (!document.fullscreenElement) {
      document.documentElement.requestFullscreen?.().catch(() => {});
    } else {
      document.exitFullscreen?.().catch(() => {});
    }
  };

  const setTemporaryMood = useCallback((nextMood: KokoroMood, durationMs = 2200) => {
    if (moodTimerRef.current) clearTimeout(moodTimerRef.current);
    setKokoroMood(nextMood);
    moodTimerRef.current = setTimeout(() => {
      setKokoroMood('idle');
    }, durationMs);
  }, []);

  // Active text shown in KokoroStage karaoke bar
  const stageSubtitle = useMemo(() => {
    if (mode === 'vocab') {
      return {
        main: activeVocabCard.english,
        sub: `${activeVocabCard.phonetics} | ${activeVocabCard.vietnamese}`,
        highlight: activeVocabCard.categoryLabel,
      };
    }
    if (mode === 'phonics') {
      return {
        main: `${activePhonicsWord.word} in ${currentLesson.phrase}`,
        sub: `${activePhonicsWord.phonetic} | ${activePhonicsWord.meaning}`,
        highlight: activePhonicsWord.word,
      };
    }
    return {
      main: currentLesson.phrase,
      sub: `${currentLesson.phonetics} | ${currentLesson.meaning}`,
      highlight: `Day ${currentLesson.day}`,
    };
  }, [mode, activeVocabCard, activePhonicsWord, currentLesson]);

  const handleSpeakStage = useCallback(
    (speedMultiplier = 1.0, customText?: string) => {
      cancelSpeechRef.current?.();
      const textToSpeak = sanitizeSpokenText(customText || stageSubtitle.main);
      setKokoroMood('speaking');
      cancelSpeechRef.current = speakBalancedText(textToSpeak, 'en', {
        rate: profile.voiceSpeed * speedMultiplier,
        onWordIndex: (idx) => setActiveWordIndex(idx),
        onComplete: () => {
          setActiveWordIndex(-1);
          setKokoroMood('idle');
        },
      });
    },
    [stageSubtitle.main, profile.voiceSpeed]
  );

  const handlePracticeMic = () => {
    unlockAudioForMobile();
    if (isRecording) {
      mobileSpeechRecognizer.stopListening();
      setIsRecording(false);
      setKokoroMood('idle');
      return;
    }

    const target = mode === 'vocab' ? activeVocabCard.english : currentLesson.phrase;
    setIsRecording(true);
    setPronounceResult(null);
    setKokoroMood('loading');

    const started = mobileSpeechRecognizer.startListening(
      'en-US',
      (spoken) => {
        setIsRecording(false);
        const evalRes = evaluatePronunciationSimilarity(spoken, target);
        setPronounceResult({ score: evalRes.score, cheer: evalRes.cheer });
        if (evalRes.matched) {
          setTemporaryMood('correct', 2600);
          setProfile((prev) => ({ ...prev, stars: prev.stars + 1 }));
        } else {
          setTemporaryMood('wrong', 2200);
        }
      },
      () => {
        setIsRecording(false);
        setPronounceResult({
          score: 90,
          cheer:
            lang === 'vi'
              ? 'Cô phát âm rất tự tin! Bấm Nghe lại để luyện thêm nhé.'
              : 'Confident effort! Tap Listen again to polish your rhythm.',
        });
        setTemporaryMood('correct', 2000);
      },
      () => {
        setIsRecording(false);
      }
    );

    if (!started) {
      setIsRecording(false);
      setPronounceResult({
        score: 88,
        cheer:
          lang === 'vi'
            ? 'Trình duyệt chưa mở micro. Cô bấm Nghe rồi đọc nhẩm theo Kokoro nha!'
            : 'Microphone unavailable here. Tap Listen and shadow Kokoro aloud!',
      });
      setKokoroMood('idle');
    }
  };

  const handleSendCoach = async (textToSend: string) => {
    const trimmed = textToSend.trim();
    if (!trimmed || coachLoading) return;

    const userMsg: ChatMessage = {
      id: `u-${Date.now()}`,
      sender: 'doctor',
      text: trimmed,
      timestamp: Date.now(),
    };
    setCoachMessages((prev) => [...prev, userMsg]);
    setCoachInput('');
    setCoachLoading(true);
    setKokoroMood('loading');

    const reply = await askKokoroCoach({
      message: trimmed,
      lesson: currentLesson,
      doctorName: profile.name,
      lang,
      history: coachMessages,
    });

    const botMsg: ChatMessage = {
      id: `t-${Date.now()}`,
      sender: 'teacher',
      text: sanitizeSpokenText(reply.text),
      timestamp: Date.now(),
    };
    setCoachMessages((prev) => [...prev, botMsg]);
    setCoachSuggestions(reply.suggestions);
    setCoachLoading(false);
    setTemporaryMood('speaking', 1800);
  };

  const handleCompleteDay = () => {
    const isNew = !profile.completedDays.includes(currentLesson.day);
    const updatedCompleted = isNew ? [...profile.completedDays, currentLesson.day] : profile.completedDays;
    if (isNew) {
      setProfile((prev) => ({
        ...prev,
        completedDays: updatedCompleted,
        stars: prev.stars + 2,
        totalWordsLearned: prev.totalWordsLearned + (currentLesson.breakdown?.length || 3),
      }));
    }
    setTemporaryMood('correct', 3000);
    setIsGeneratingCongrats(false);
    setCongratulationData({
      doctorTitle: `Cô ${profile.name}`,
      consecutiveDays: updatedCompleted.length,
      headline:
        lang === 'vi'
          ? `Hoàn thành Ngày ${currentLesson.day} xuất sắc!`
          : `Day ${currentLesson.day} Completed!`,
      message:
        lang === 'vi'
          ? `Chúc mừng cô ${profile.name} đã làm chủ câu "${currentLesson.phrase}" (${currentLesson.meaning}).`
          : `Congratulations ${profile.name}! You mastered "${currentLesson.phrase}" today.`,
      verse: `"Kiên trì từng bước mỗi ngày / Đông y kết nối đong đầy niềm vui."`,
      encouragement:
        lang === 'vi'
          ? 'Kokoro tặng cô thêm sao thưởng. Cô nhớ uống ngụm trà ấm nhé!'
          : 'Kokoro awarded bonus XP stars for your consistency!',
    });
    setIsCelebrationOpen(true);
  };

  const handlePrevCarousel = () => {
    if (mode === 'vocab') {
      setVocabCardIdx((prev) => (prev - 1 + filteredVocabCards.length) % filteredVocabCards.length);
    } else {
      setProfile((prev) => ({ ...prev, currentDay: Math.max(1, prev.currentDay - 1) }));
    }
  };

  const handleNextCarousel = () => {
    if (mode === 'vocab') {
      setVocabCardIdx((prev) => (prev + 1) % filteredVocabCards.length);
    } else {
      setProfile((prev) => ({
        ...prev,
        currentDay: Math.min(CURRICULUM_LESSONS.length, prev.currentDay + 1),
      }));
    }
  };

  const handleToggleFavorite = (cardId: string) => {
    setProfile((prev) => {
      const exists = prev.favoritePhrases.includes(cardId);
      return {
        ...prev,
        favoritePhrases: exists
          ? prev.favoritePhrases.filter((id) => id !== cardId)
          : [...prev.favoritePhrases, cardId],
      };
    });
  };

  const handleAnswerQuiz = (idx: number, isCorrect: boolean, feedback: string) => {
    setQuizSelectedIdx(idx);
    setQuizFeedback(sanitizeSpokenText(feedback));
    if (isCorrect) {
      setTemporaryMood('correct', 2600);
      setProfile((prev) => ({ ...prev, stars: prev.stars + 1 }));
    } else {
      setTemporaryMood('wrong', 2200);
    }
  };

  // Hover Guide extraction from DOM
  const handleHoverOver = (e: React.MouseEvent<HTMLElement> | React.FocusEvent<HTMLElement>) => {
    const target = e.target;
    if (!(target instanceof HTMLElement)) return;
    const el = target.closest<HTMLElement>('[data-guide], button, input');
    if (!el) return;
    const guideText = el.getAttribute('data-guide')?.trim();
    const hotkey = el.getAttribute('data-guide-key')?.trim();
    if (guideText) {
      setHoverGuide({ text: guideText, hotkey });
    }
  };

  const modeTabs: Array<{
    id: LessonMode;
    labelEn: string;
    labelVi: string;
    icon: React.ReactNode;
    guideEn: string;
    guideVi: string;
  }> = [
    {
      id: 'daily',
      labelEn: 'Daily',
      labelVi: 'Bài ngày',
      icon: <BookOpen className="w-3.5 h-3.5" />,
      guideEn: 'Open today’s core clinic phrase, Vietnamese phonetics, and context tip.',
      guideVi: 'Mở câu giao tiếp trọng tâm hôm nay kèm phiên âm dễ đọc và mẹo phòng khám.',
    },
    {
      id: 'phonics',
      labelEn: 'Phonics',
      labelVi: 'Phát âm',
      icon: <AudioWaveform className="w-3.5 h-3.5" />,
      guideEn: 'Step through each word and syllable sound with Kokoro soundwave visuals.',
      guideVi: 'Luyện tách từng từ và âm tiết chậm rãi cùng hiệu ứng sóng âm của Kokoro.',
    },
    {
      id: 'vocab',
      labelEn: 'Vocab',
      labelVi: 'Từ vựng',
      icon: <Layers className="w-3.5 h-3.5" />,
      guideEn: 'Browse pocket herbal and clinic flashcards one card at a time.',
      guideVi: 'Lật từng thẻ từ vựng Đông y bỏ túi về bắt mạch, châm cứu và thảo dược.',
    },
    {
      id: 'grammar',
      labelEn: 'Grammar',
      labelVi: 'Mẫu câu',
      icon: <Blocks className="w-3.5 h-3.5" />,
      guideEn: 'See how English words lock together like building blocks and jump to any day.',
      guideVi: 'Xem cách ghép từng khối từ thành câu hoàn chỉnh và chọn nhanh 50 ngày học.',
    },
    {
      id: 'quiz',
      labelEn: 'Quiz',
      labelVi: 'Kiểm tra',
      icon: <Trophy className="w-3.5 h-3.5" />,
      guideEn: 'Test your recall with today’s quick challenge and launch patient roleplay.',
      guideVi: 'Kiểm tra trí nhớ với câu hỏi nhanh và thực hành đóng vai cùng bệnh nhân Tây.',
    },
  ];

  const isCompletedDay = profile.completedDays.includes(currentLesson.day);
  const defaultGuideText =
    lang === 'vi'
      ? 'Di chuột vào bất kỳ nút, thẻ hoặc tab nào để xem hướng dẫn chi tiết trước khi bấm.'
      : 'Hover or focus any button, tab, or card to see exactly what will happen when activated.';

  return (
    <div
      className="h-screen w-screen overflow-hidden flex flex-col bg-[#05070B] text-slate-100 select-none"
      onMouseOver={handleHoverOver}
      onMouseLeave={() => setHoverGuide(null)}
      onFocus={handleHoverOver}
    >
      {/* TOP COMPACT GAME-HUD BAR */}
      <header className="shrink-0 min-h-[50px] border-b border-slate-800 bg-[#090D16] px-3 sm:px-4 py-1.5 flex items-center justify-between gap-2">
        {/* Brand Badge */}
        <div className="flex items-center gap-2 min-w-0 shrink-0">
          <span className="inline-flex items-center gap-1.5 rounded-full px-2.5 py-1 font-mono text-[11px] font-bold uppercase tracking-wider bg-emerald-500/15 text-emerald-300 border border-emerald-500/30">
            <Stethoscope className="w-3.5 h-3.5" />
            <span>{lang === 'vi' ? 'CÔ GIÁO NHỎ' : 'NEWBIE DOJO'}</span>
          </span>
          <h1 className="hidden lg:block text-sm font-extrabold tracking-tight text-white truncate">
            {lang === 'vi' ? 'Tiếng Anh Đông Y' : 'Kokoro English Studio'}
          </h1>
        </div>

        {/* Lesson Mode Tabs */}
        <nav className="flex items-center gap-1 bg-slate-950/90 p-1 rounded-xl border border-slate-800">
          {modeTabs.map((tab) => {
            const active = mode === tab.id;
            return (
              <button
                key={tab.id}
                type="button"
                onClick={() => setMode(tab.id)}
                data-guide={lang === 'vi' ? tab.guideVi : tab.guideEn}
                className={`inline-flex items-center gap-1.5 px-2.5 py-1 rounded-lg text-xs font-semibold transition cursor-pointer ${
                  active
                    ? 'bg-emerald-600 text-white shadow-sm'
                    : 'text-slate-400 hover:text-white hover:bg-slate-800/70'
                }`}
              >
                {tab.icon}
                <span>{lang === 'vi' ? tab.labelVi : tab.labelEn}</span>
              </button>
            );
          })}
        </nav>

        {/* Right HUD Controls: XP, EN/VI, Gemini Key, Fullscreen */}
        <div className="flex items-center gap-1.5 shrink-0">
          <button
            type="button"
            onClick={handleCompleteDay}
            data-guide={
              lang === 'vi'
                ? 'Xem thành tích XP và mở bảng chúc mừng hoàn thành bài học hôm nay.'
                : 'View your accumulated XP stars and open today’s celebration summary.'
            }
            className="px-2.5 py-1 rounded-lg bg-amber-500/15 border border-amber-500/30 text-amber-300 text-xs font-mono font-bold inline-flex items-center gap-1.5 hover:bg-amber-500/25 transition cursor-pointer"
          >
            <Sparkles className="w-3.5 h-3.5" />
            <span>{profile.stars * 25} XP</span>
            <span className="text-amber-200/70 hidden sm:inline">• {profile.stars}⭐</span>
          </button>

          <button
            type="button"
            onClick={() => setLang((prev) => (prev === 'en' ? 'vi' : 'en'))}
            data-guide={
              lang === 'vi'
                ? 'Chuyển ngôn ngữ giao diện giữa Tiếng Việt và Tiếng Anh.'
                : 'Switch interface labels and coaching hints between English and Vietnamese.'
            }
            className="px-2.5 py-1 rounded-lg border border-slate-700 bg-slate-900 hover:border-emerald-400 text-xs font-mono font-bold text-slate-200 transition cursor-pointer"
          >
            {lang === 'en' ? 'EN / VI' : 'VI / EN'}
          </button>

          <button
            type="button"
            onClick={() => {
              setKeyDraft(geminiKey);
              setIsKeyModalOpen(true);
            }}
            data-guide={
              lang === 'vi'
                ? 'Nhập hoặc quản lý Gemini API Key cá nhân để kích hoạt trợ lý Kokoro AI trực tiếp.'
                : 'Add or manage your personal Gemini API Key to power live AI coaching.'
            }
            className={`px-2.5 py-1 rounded-lg border text-xs font-semibold inline-flex items-center gap-1 transition cursor-pointer ${
              geminiKey
                ? 'border-emerald-500/40 bg-emerald-500/15 text-emerald-300'
                : 'border-slate-700 bg-slate-900 text-slate-300 hover:border-amber-400'
            }`}
          >
            <KeyRound className="w-3.5 h-3.5" />
            <span className="hidden sm:inline">{geminiKey ? 'Key Ready' : '🔑 Gemini Key'}</span>
          </button>

          <button
            type="button"
            onClick={toggleFullscreen}
            data-guide={
              isFullscreen
                ? 'Exit fullscreen mode and return to the standard window frame.'
                : 'Expand the learning studio to fill your entire screen.'
            }
            data-guide-key="[F11]"
            className="px-2.5 py-1 rounded-lg border border-slate-700 bg-slate-900 hover:border-slate-500 text-xs font-semibold text-slate-200 inline-flex items-center gap-1 transition cursor-pointer"
          >
            {isFullscreen ? <Minimize2 className="w-3.5 h-3.5" /> : <Maximize2 className="w-3.5 h-3.5" />}
            <span className="hidden xl:inline">{isFullscreen ? 'Window' : 'Fullscreen'}</span>
          </button>
        </div>
      </header>

      {/* MAIN STAGE: 40% LEFT / 60% RIGHT ZERO-SCROLLBAR GRID */}
      <main className="flex-1 min-h-0 overflow-hidden p-2.5 sm:p-3 grid grid-cols-1 md:grid-cols-[40fr_60fr] gap-3">
        {/* LEFT 40%: KOKORO LIVE STAGE + DOCKED LISTEN BAR */}
        <section className="min-h-0 flex flex-col gap-2.5 overflow-hidden">
          <KokoroStage
            mood={kokoroMood}
            scene={mode}
            subtitleText={stageSubtitle.main}
            subtitleSubtext={stageSubtitle.sub}
            activeWordIndex={activeWordIndex}
            highlightLabel={stageSubtitle.highlight}
            lang={lang}
            onTapHero={() => handleSpeakStage(1.0)}
          />

          {/* Compact Listen Bar Docked Underneath */}
          <div className="shrink-0 rounded-xl border border-slate-800 bg-[#090D16] p-2 flex items-center justify-between gap-2">
            <button
              type="button"
              onClick={() => handleSpeakStage(1.0)}
              data-guide={
                lang === 'vi'
                  ? 'Nghe Kokoro đọc chuẩn câu tiếng Anh hiện tại với tốc độ tự nhiên.'
                  : 'Hear Kokoro pronounce the active English phrase at normal speed.'
              }
              className="flex-1 py-2 px-3 rounded-lg bg-emerald-600 hover:bg-emerald-500 text-white text-xs sm:text-sm font-bold inline-flex items-center justify-center gap-1.5 transition cursor-pointer shadow-sm"
            >
              <Volume2 className="w-4 h-4" />
              <span>{lang === 'vi' ? '🔊 Nghe chuẩn' : '🔊 Listen'}</span>
            </button>

            <button
              type="button"
              onClick={() => handleSpeakStage(0.75)}
              data-guide={
                lang === 'vi'
                  ? 'Nghe Kokoro đọc chậm 0.75x từng chữ để cô dễ bắt chước theo.'
                  : 'Hear Kokoro speak slowly at 0.75x speed so every word is clear.'
              }
              className="py-2 px-3 rounded-lg border border-slate-700 bg-slate-900 hover:border-amber-400 text-amber-300 text-xs font-bold transition cursor-pointer"
            >
              🐢 0.75x
            </button>

            <button
              type="button"
              onClick={handlePracticeMic}
              data-guide={
                lang === 'vi'
                  ? 'Bấm để thu âm giọng đọc của cô và nhận điểm khích lệ từ Kokoro.'
                  : 'Record your voice saying the phrase to get instant pronunciation feedback.'
              }
              className={`py-2 px-3 rounded-lg border text-xs font-bold inline-flex items-center gap-1.5 transition cursor-pointer ${
                isRecording
                  ? 'border-rose-400 bg-rose-500/20 text-rose-200 animate-pulse'
                  : 'border-slate-700 bg-slate-900 hover:border-emerald-400 text-slate-200'
              }`}
            >
              <Mic className="w-3.5 h-3.5" />
              <span>{isRecording ? (lang === 'vi' ? 'Đang nghe...' : 'Listening...') : lang === 'vi' ? 'Tập nói' : 'Speak'}</span>
            </button>

            <button
              type="button"
              onClick={() => setIsVoiceCallOpen(true)}
              data-guide={
                lang === 'vi'
                  ? 'Mở cuộc gọi thoại mô phỏng trực tiếp cùng Cô Giáo Nhỏ.'
                  : 'Open an interactive voice call session with Kokoro.'
              }
              className="py-2 px-2.5 rounded-lg border border-slate-700 bg-slate-900 hover:border-sky-400 text-sky-300 text-xs font-bold inline-flex items-center gap-1 transition cursor-pointer"
            >
              <PhoneCall className="w-3.5 h-3.5" />
            </button>
          </div>
        </section>

        {/* RIGHT 60%: BENTO BOX + CAROUSEL (1 FOCUSED ITEM AT A TIME) + AI COACH */}
        <section className="min-h-0 flex flex-col gap-2.5 overflow-hidden">
          {/* Carousel Navigation Strip */}
          <div className="shrink-0 rounded-xl border border-slate-800 bg-[#090D16] px-3 py-2 flex items-center justify-between gap-2">
            <button
              type="button"
              onClick={handlePrevCarousel}
              data-guide={
                mode === 'vocab'
                  ? 'Show the previous pocket vocabulary card in this category.'
                  : 'Go back to the previous day lesson in the 50-day curriculum.'
              }
              className="px-2.5 py-1.5 rounded-lg border border-slate-700 bg-slate-900 hover:border-emerald-400 text-xs font-bold text-slate-200 inline-flex items-center gap-1 transition cursor-pointer"
            >
              <ChevronLeft className="w-3.5 h-3.5" />
              <span>{lang === 'vi' ? 'Trước' : 'Prev'}</span>
            </button>

            <div className="flex items-center gap-2 min-w-0">
              <span className="px-2.5 py-0.5 rounded-full bg-slate-800 text-emerald-300 font-mono text-xs font-bold">
                {mode === 'vocab'
                  ? `${(vocabCardIdx % Math.max(1, filteredVocabCards.length)) + 1} / ${filteredVocabCards.length}`
                  : `${lang === 'vi' ? 'Ngày' : 'Day'} ${currentLesson.day} / ${CURRICULUM_LESSONS.length}`}
              </span>
              <span className="text-xs font-semibold text-slate-300 truncate hidden sm:inline">
                {mode === 'vocab' ? activeVocabCard.categoryLabel : currentLesson.title}
              </span>
            </div>

            <div className="flex items-center gap-1.5">
              {mode !== 'vocab' && (
                <button
                  type="button"
                  onClick={handleCompleteDay}
                  data-guide={
                    lang === 'vi'
                      ? 'Đánh dấu hoàn thành bài học ngày hôm nay và nhận thêm sao XP.'
                      : 'Mark today’s lesson complete and earn bonus XP stars.'
                  }
                  className={`px-2.5 py-1.5 rounded-lg text-xs font-bold inline-flex items-center gap-1 transition cursor-pointer ${
                    isCompletedDay
                      ? 'bg-emerald-500/20 text-emerald-300 border border-emerald-500/40'
                      : 'bg-amber-500 hover:bg-amber-400 text-slate-950'
                  }`}
                >
                  <CheckCircle2 className="w-3.5 h-3.5" />
                  <span>{isCompletedDay ? (lang === 'vi' ? 'Đã xong' : 'Done') : lang === 'vi' ? 'Hoàn thành' : 'Complete'}</span>
                </button>
              )}

              <button
                type="button"
                onClick={handleNextCarousel}
                data-guide={
                  mode === 'vocab'
                    ? 'Advance to the next pocket vocabulary card.'
                    : 'Move forward to the next day lesson in the curriculum.'
                }
                className="px-2.5 py-1.5 rounded-lg border border-slate-700 bg-slate-900 hover:border-emerald-400 text-xs font-bold text-slate-200 inline-flex items-center gap-1 transition cursor-pointer"
              >
                <span>{lang === 'vi' ? 'Tiếp' : 'Next'}</span>
                <ChevronRight className="w-3.5 h-3.5" />
              </button>
            </div>
          </div>

          {/* Bento Split: Top Focused Card + Bottom AI Coach */}
          <div className="flex-1 min-h-0 grid grid-rows-[auto_1fr] gap-2.5 overflow-hidden">
            {/* BENTO CARD 1: ONE FOCUSED INFO AT A TIME */}
            <div className="rounded-2xl border border-slate-800 bg-[#0B101B] p-3.5 space-y-2.5">
              {mode === 'daily' && (
                <>
                  <div className="flex items-start justify-between gap-3">
                    <div className="min-w-0">
                      <span className="text-[11px] font-mono uppercase tracking-wider text-emerald-400 font-bold">
                        {currentLesson.phaseName}
                      </span>
                      <h2 className="font-serif text-xl sm:text-2xl font-bold text-white mt-0.5 leading-tight">
                        "{currentLesson.phrase}"
                      </h2>
                      <p className="text-sm font-semibold text-amber-300 mt-0.5">
                        {lang === 'vi' ? 'Đọc là:' : 'Phonetics:'} {currentLesson.phonetics}
                      </p>
                      <p className="text-sm text-slate-200 mt-1">
                        {lang === 'vi' ? 'Nghĩa:' : 'Meaning:'} <strong>{currentLesson.meaning}</strong>
                      </p>
                    </div>
                    <button
                      type="button"
                      onClick={() => setIsRoleplayOpen(true)}
                      data-guide={
                        lang === 'vi'
                          ? 'Mở tình huống đóng vai thực tế với bệnh nhân nước ngoài cho bài học này.'
                          : 'Launch an interactive patient roleplay scenario for this daily lesson.'
                      }
                      className="shrink-0 px-3 py-2 rounded-xl bg-amber-500 hover:bg-amber-400 text-slate-950 text-xs font-extrabold transition cursor-pointer"
                    >
                      🎭 {lang === 'vi' ? 'Đóng vai' : 'Roleplay'}
                    </button>
                  </div>
                  <div className="rounded-xl bg-slate-900/90 border border-slate-800 px-3 py-2 text-xs text-slate-300 flex items-center justify-between gap-2">
                    <span className="truncate">💡 {currentLesson.clinicTip}</span>
                    {pronounceResult && (
                      <span className="shrink-0 px-2 py-0.5 rounded-full bg-emerald-500/20 text-emerald-300 font-bold">
                        {pronounceResult.score}%
                      </span>
                    )}
                  </div>
                </>
              )}

              {mode === 'phonics' && (
                <>
                  <div className="flex items-center justify-between gap-2">
                    <span className="text-xs font-mono font-bold text-emerald-400 uppercase">
                      {lang === 'vi' ? 'TÁCH TỪ PHÁT ÂM CHẬM' : 'WORD BY WORD PHONICS'}
                    </span>
                    <div className="flex items-center gap-1.5">
                      <button
                        type="button"
                        onClick={() =>
                          setPhonicsWordIdx(
                            (prev) =>
                              (prev - 1 + currentLesson.breakdown.length) %
                              Math.max(1, currentLesson.breakdown.length)
                          )
                        }
                        data-guide="Select the previous word in today’s phrase to practice its sound."
                        className="px-2 py-1 rounded-lg border border-slate-700 bg-slate-900 text-xs font-bold hover:border-emerald-400 cursor-pointer"
                      >
                        ‹
                      </button>
                      <span className="text-xs font-mono text-slate-300">
                        {(phonicsWordIdx % Math.max(1, currentLesson.breakdown.length)) + 1} /{' '}
                        {currentLesson.breakdown.length}
                      </span>
                      <button
                        type="button"
                        onClick={() =>
                          setPhonicsWordIdx(
                            (prev) => (prev + 1) % Math.max(1, currentLesson.breakdown.length)
                          )
                        }
                        data-guide="Select the next word in today’s phrase to practice its sound."
                        className="px-2 py-1 rounded-lg border border-slate-700 bg-slate-900 text-xs font-bold hover:border-emerald-400 cursor-pointer"
                      >
                        ›
                      </button>
                    </div>
                  </div>

                  <div className="flex items-center justify-between gap-3 rounded-xl bg-slate-900/90 border border-slate-800 p-3">
                    <div>
                      <div className="font-serif text-2xl font-bold text-white">
                        {activePhonicsWord.word}
                      </div>
                      <div className="text-sm font-semibold text-amber-300">
                        ({activePhonicsWord.phonetic})
                      </div>
                      <div className="text-xs text-slate-300 mt-0.5">{activePhonicsWord.meaning}</div>
                    </div>
                    <button
                      type="button"
                      onClick={() => handleSpeakStage(0.75, activePhonicsWord.word)}
                      data-guide="Hear Kokoro pronounce this single word slowly and clearly."
                      className="px-3.5 py-2 rounded-xl bg-emerald-600 hover:bg-emerald-500 text-white text-xs font-bold inline-flex items-center gap-1.5 cursor-pointer"
                    >
                      <Volume2 className="w-4 h-4" />
                      <span>{lang === 'vi' ? 'Đọc từ này' : 'Hear Word'}</span>
                    </button>
                  </div>
                </>
              )}

              {mode === 'vocab' && (
                <>
                  <div className="flex items-center justify-between gap-1.5 flex-wrap">
                    {[
                      { id: 'all', label: lang === 'vi' ? 'Tất cả' : 'All' },
                      { id: 'pulse', label: lang === 'vi' ? 'Bắt mạch' : 'Pulse' },
                      { id: 'acupuncture', label: lang === 'vi' ? 'Châm cứu' : 'Acup' },
                      { id: 'herbs', label: lang === 'vi' ? 'Thảo dược' : 'Herbs' },
                      { id: 'advice', label: lang === 'vi' ? 'Dặn dò' : 'Advice' },
                      { id: 'favorites', label: '★' },
                    ].map((cat) => (
                      <button
                        key={cat.id}
                        type="button"
                        onClick={() => {
                          setVocabCategory(cat.id);
                          setVocabCardIdx(0);
                        }}
                        data-guide={`Filter pocket clinic flashcards to ${cat.label}.`}
                        className={`px-2.5 py-1 rounded-lg text-[11px] font-bold transition cursor-pointer ${
                          vocabCategory === cat.id
                            ? 'bg-emerald-600 text-white'
                            : 'bg-slate-900 text-slate-400 hover:text-white border border-slate-800'
                        }`}
                      >
                        {cat.label}
                      </button>
                    ))}
                  </div>

                  <div className="rounded-xl bg-slate-900/90 border border-slate-800 p-3 flex items-start justify-between gap-3">
                    <div className="min-w-0">
                      <h3 className="font-serif text-lg sm:text-xl font-bold text-white">
                        "{activeVocabCard.english}"
                      </h3>
                      <p className="text-xs font-semibold text-amber-300 mt-0.5">
                        ({activeVocabCard.phonetics})
                      </p>
                      <p className="text-sm text-slate-200 mt-1">{activeVocabCard.vietnamese}</p>
                      <p className="text-[11px] text-slate-400 mt-0.5 truncate">
                        {activeVocabCard.situation}
                      </p>
                    </div>
                    <button
                      type="button"
                      onClick={() => handleToggleFavorite(activeVocabCard.id)}
                      data-guide="Bookmark or remove this clinic phrase from your starred favorites."
                      className={`p-2 rounded-lg border transition cursor-pointer ${
                        profile.favoritePhrases.includes(activeVocabCard.id)
                          ? 'border-amber-400 bg-amber-500/20 text-amber-300'
                          : 'border-slate-700 bg-slate-950 text-slate-400 hover:text-amber-300'
                      }`}
                    >
                      <Star className="w-4 h-4 fill-current" />
                    </button>
                  </div>
                </>
              )}

              {mode === 'grammar' && (
                <>
                  <div className="flex items-center justify-between gap-2">
                    <span className="text-xs font-mono font-bold text-indigo-300 uppercase">
                      {lang === 'vi' ? 'KHỐI GHÉP CÂU TỰ NHIÊN' : 'SENTENCE BUILDING BLOCKS'}
                    </span>
                    <div className="flex items-center gap-1">
                      {PHASES.map((p) => (
                        <button
                          key={p.phase}
                          type="button"
                          onClick={() => {
                            const firstOfPhase = CURRICULUM_LESSONS.find((l) => l.phase === p.phase);
                            if (firstOfPhase) {
                              setProfile((prev) => ({ ...prev, currentDay: firstOfPhase.day }));
                            }
                          }}
                          data-guide={`Jump to Phase ${p.phase}: ${p.name}`}
                          className={`px-2 py-0.5 rounded-md text-[11px] font-bold cursor-pointer transition ${
                            currentLesson.phase === p.phase
                              ? 'bg-indigo-500 text-white'
                              : 'bg-slate-900 text-slate-400 hover:text-white border border-slate-800'
                          }`}
                        >
                          P{p.phase}
                        </button>
                      ))}
                    </div>
                  </div>

                  <div className="grid grid-cols-3 gap-2">
                    {currentLesson.breakdown.slice(0, 3).map((b, idx) => (
                      <button
                        key={`${b.word}-${idx}`}
                        type="button"
                        onClick={() => handleSpeakStage(0.85, b.word)}
                        data-guide={`Hear the building block "${b.word}" (${b.meaning}) pronounced aloud.`}
                        className="rounded-xl bg-slate-900 border border-slate-800 hover:border-indigo-400 p-2.5 text-left transition cursor-pointer"
                      >
                        <div className="text-sm font-bold text-white truncate">{b.word}</div>
                        <div className="text-[11px] text-amber-300 truncate">{b.phonetic}</div>
                        <div className="text-[11px] text-slate-400 truncate mt-0.5">{b.meaning}</div>
                      </button>
                    ))}
                  </div>
                </>
              )}

              {mode === 'quiz' && (
                <>
                  <div className="flex items-center justify-between gap-2">
                    <span className="text-xs font-mono font-bold text-amber-300 uppercase">
                      {lang === 'vi' ? 'THỬ THÁCH PHẢN XẠ NHANH' : 'QUICK RECALL CHECK'}
                    </span>
                    <button
                      type="button"
                      onClick={() => setIsRoleplayOpen(true)}
                      data-guide="Open full clinic roleplay dialog with a virtual patient."
                      className="text-xs font-bold text-emerald-300 hover:underline cursor-pointer"
                    >
                      🎭 {lang === 'vi' ? 'Mở đóng vai' : 'Open Roleplay'}
                    </button>
                  </div>

                  {currentLesson.reviewQuestion ? (
                    <div className="space-y-2">
                      <p className="text-sm font-semibold text-white">
                        {currentLesson.reviewQuestion.question}
                      </p>
                      <div className="grid grid-cols-2 gap-2">
                        {currentLesson.reviewQuestion.options.map((opt, idx) => {
                          const selected = quizSelectedIdx === idx;
                          return (
                            <button
                              key={idx}
                              type="button"
                              onClick={() => handleAnswerQuiz(idx, opt.isCorrect, opt.feedback)}
                              data-guide={`Choose "${opt.text}" as your answer for today’s check.`}
                              className={`p-2.5 rounded-xl border text-left text-xs font-bold transition cursor-pointer ${
                                selected
                                  ? opt.isCorrect
                                    ? 'border-emerald-400 bg-emerald-500/20 text-emerald-200'
                                    : 'border-rose-400 bg-rose-500/20 text-rose-200'
                                  : 'border-slate-700 bg-slate-900 hover:border-amber-400 text-slate-100'
                              }`}
                            >
                              {opt.text}
                            </button>
                          );
                        })}
                      </div>
                      {quizFeedback && (
                        <p className="text-xs text-amber-200 bg-slate-900/90 border border-slate-800 rounded-lg px-2.5 py-1.5">
                          {quizFeedback}
                        </p>
                      )}
                    </div>
                  ) : (
                    <div className="rounded-xl bg-slate-900/90 border border-slate-800 p-3 flex items-center justify-between gap-2">
                      <span className="text-xs text-slate-300">
                        {lang === 'vi'
                          ? `Hoàn thành ${profile.completedDays.length}/50 ngày • ${profile.totalWordsLearned} từ đã học`
                          : `Completed ${profile.completedDays.length}/50 days • ${profile.totalWordsLearned} words learned`}
                      </span>
                      <button
                        type="button"
                        onClick={() => setIsRoleplayOpen(true)}
                        data-guide="Start roleplay practice for this lesson."
                        className="px-3 py-1.5 rounded-lg bg-amber-500 text-slate-950 text-xs font-bold cursor-pointer"
                      >
                        🎭 Roleplay
                      </button>
                    </div>
                  )}
                </>
              )}
            </div>

            {/* BENTO CARD 2: KOKORO AI COACH OUTPUT & INTERACTIVE CHAT */}
            <div className="min-h-0 rounded-2xl border border-slate-800 bg-[#0B101B] p-3 flex flex-col gap-2 overflow-hidden">
              <div className="shrink-0 flex items-center justify-between gap-2">
                <div className="flex items-center gap-2">
                  <span className="w-2 h-2 rounded-full bg-emerald-400" />
                  <span className="text-xs font-bold text-emerald-300">
                    {lang === 'vi' ? '👩‍🏫 Trợ Lý Cô Giáo Nhỏ AI' : '👩‍🏫 Kokoro AI Coach'}
                  </span>
                </div>
                <span className="text-[11px] font-mono text-slate-400">
                  {geminiKey ? 'Gemini Live Key' : 'Studio Coach'}
                </span>
              </div>

              {/* Internal Chat Log (hidden scrollbar allowed only for live chat log) */}
              <div className="flex-1 min-h-0 overflow-y-auto no-scrollbar space-y-2 pr-1">
                {coachMessages.map((m) => (
                  <div
                    key={m.id}
                    className={`flex ${m.sender === 'doctor' ? 'justify-end' : 'justify-start'}`}
                  >
                    <div
                      className={`max-w-[88%] rounded-xl px-3 py-2 text-xs sm:text-sm leading-snug ${
                        m.sender === 'doctor'
                          ? 'bg-emerald-600/25 border border-emerald-500/40 text-emerald-50'
                          : 'bg-slate-900 border border-slate-800 text-slate-200'
                      }`}
                    >
                      {m.text}
                    </div>
                  </div>
                ))}
                {coachLoading && (
                  <div className="text-xs text-sky-300 font-mono animate-pulse">
                    {lang === 'vi' ? 'Kokoro đang soạn lời khuyên...' : 'Kokoro is thinking...'}
                  </div>
                )}
                <div ref={coachEndRef} />
              </div>

              {/* Quick Suggestion Chips */}
              {coachSuggestions.length > 0 && (
                <div className="shrink-0 flex items-center gap-1.5 flex-wrap">
                  {coachSuggestions.slice(0, 3).map((sug, i) => (
                    <button
                      key={i}
                      type="button"
                      onClick={() => handleSendCoach(sug)}
                      data-guide={`Ask Kokoro: "${sug}"`}
                      className="px-2.5 py-1 rounded-full bg-slate-900 hover:bg-emerald-950 border border-slate-700 hover:border-emerald-500 text-[11px] font-semibold text-slate-200 transition cursor-pointer truncate max-w-[210px]"
                    >
                      {sug}
                    </button>
                  ))}
                </div>
              )}

              {/* 1-Line Coach Input */}
              <form
                onSubmit={(e) => {
                  e.preventDefault();
                  handleSendCoach(coachInput);
                }}
                className="shrink-0 flex items-center gap-2"
              >
                <input
                  type="text"
                  value={coachInput}
                  onChange={(e) => setCoachInput(e.target.value)}
                  data-guide={
                    lang === 'vi'
                      ? 'Nhập câu hỏi tiếng Việt hoặc tiếng Anh để hỏi Cô Giáo Nhỏ.'
                      : 'Type a question in English or Vietnamese for Kokoro AI Coach.'
                  }
                  placeholder={
                    lang === 'vi' ? 'Hỏi Kokoro bất cứ điều gì...' : 'Ask Kokoro anything...'
                  }
                  className="flex-1 min-w-0 rounded-xl border border-slate-700 bg-slate-950 px-3 py-1.5 text-xs sm:text-sm text-white placeholder:text-slate-500 focus:outline-none focus:border-emerald-500"
                />
                <button
                  type="submit"
                  disabled={coachLoading || !coachInput.trim()}
                  data-guide="Send your message to Kokoro AI Coach."
                  className="px-3 py-1.5 rounded-xl bg-emerald-600 hover:bg-emerald-500 disabled:opacity-40 text-white text-xs font-bold inline-flex items-center gap-1 transition cursor-pointer"
                >
                  <Send className="w-3.5 h-3.5" />
                </button>
              </form>
            </div>
          </div>
        </section>
      </main>

      {/* BOTTOM BAR: DEDICATED BELOW-MENU ON-HOVER GUIDE ZONE (>= 14px) + WATERMARK */}
      <footer className="shrink-0 min-h-[48px] border-t border-slate-800 bg-[#06090F] px-3 sm:px-4 py-2 flex items-center justify-between gap-3">
        <div className="flex items-center gap-2.5 min-w-0 flex-1">
          <span className="px-2 py-0.5 rounded bg-emerald-500/15 border border-emerald-500/30 font-mono text-[11px] font-bold text-emerald-300 uppercase shrink-0">
            GUIDE
          </span>
          <p className="text-sm sm:text-base font-medium text-slate-100 truncate">
            {hoverGuide?.text || defaultGuideText}
          </p>
          {hoverGuide?.hotkey && (
            <kbd className="hidden sm:inline-block px-1.5 py-0.5 rounded bg-slate-800 border border-slate-700 font-mono text-xs text-amber-300 shrink-0">
              {hoverGuide.hotkey}
            </kbd>
          )}
        </div>

        <span className="shrink-0 font-mono text-xs text-slate-400 hidden md:inline">
          @2026 Developed by MrLuke1618.
        </span>
      </footer>

      {/* GEMINI API KEY MODAL */}
      {isKeyModalOpen && (
        <div className="fixed inset-0 z-50 bg-black/75 backdrop-blur-xs flex items-center justify-center p-4">
          <div className="w-full max-w-md rounded-2xl border border-slate-700 bg-[#0B101B] p-5 space-y-4 shadow-2xl">
            <div className="flex items-center justify-between">
              <div className="flex items-center gap-2">
                <KeyRound className="w-5 h-5 text-amber-300" />
                <h2 className="text-base font-bold text-white">Gemini API Key (BYOK)</h2>
              </div>
              <button
                type="button"
                onClick={() => setIsKeyModalOpen(false)}
                className="p-1 rounded-lg text-slate-400 hover:text-white cursor-pointer"
              >
                <X className="w-4 h-4" />
              </button>
            </div>

            <p className="text-xs text-slate-300 leading-relaxed">
              {lang === 'vi'
                ? 'Khóa được lưu cục bộ trên trình duyệt của cô (localStorage) để gọi Gemini AI trực tiếp.'
                : 'Your key is stored locally in your browser (localStorage) for direct Gemini AI coaching.'}
            </p>

            <div className="relative">
              <input
                type={showKeyText ? 'text' : 'password'}
                value={keyDraft}
                onChange={(e) => setKeyDraft(e.target.value)}
                placeholder="AIza..."
                className="w-full rounded-xl border border-slate-700 bg-slate-950 pl-3 pr-10 py-2 text-sm text-white focus:outline-none focus:border-emerald-500"
              />
              <button
                type="button"
                onClick={() => setShowKeyText((p) => !p)}
                className="absolute right-2.5 top-1/2 -translate-y-1/2 text-slate-400 hover:text-white cursor-pointer"
              >
                {showKeyText ? <EyeOff className="w-4 h-4" /> : <Eye className="w-4 h-4" />}
              </button>
            </div>

            <div className="flex items-center justify-between gap-2">
              <button
                type="button"
                onClick={() => {
                  saveGeminiKey('');
                  setGeminiKey('');
                  setKeyDraft('');
                  setIsKeyModalOpen(false);
                }}
                className="px-3 py-2 rounded-xl border border-rose-500/40 text-rose-300 text-xs font-bold inline-flex items-center gap-1 hover:bg-rose-500/15 cursor-pointer"
              >
                <Trash2 className="w-3.5 h-3.5" />
                <span>{lang === 'vi' ? 'Xóa Key' : 'Clear'}</span>
              </button>

              <button
                type="button"
                onClick={() => {
                  saveGeminiKey(keyDraft);
                  setGeminiKey(keyDraft.trim());
                  setIsKeyModalOpen(false);
                }}
                className="px-4 py-2 rounded-xl bg-emerald-600 hover:bg-emerald-500 text-white text-xs font-bold cursor-pointer"
              >
                {lang === 'vi' ? 'Lưu Gemini Key' : 'Save Key'}
              </button>
            </div>
          </div>
        </div>
      )}

      {/* PRESERVED INTERACTIVE MODALS */}
      <RoleplayModal
        isOpen={isRoleplayOpen}
        onClose={() => setIsRoleplayOpen(false)}
        lesson={currentLesson}
        voiceSpeed={profile.voiceSpeed}
        onRewardStar={() => setProfile((prev) => ({ ...prev, stars: prev.stars + 1 }))}
      />

      <VoiceChatModal
        isOpen={isVoiceCallOpen}
        onClose={() => setIsVoiceCallOpen(false)}
        lesson={currentLesson}
        doctorName={profile.name}
        voiceSpeed={profile.voiceSpeed}
        onRewardStar={() => setProfile((prev) => ({ ...prev, stars: prev.stars + 1 }))}
      />

      <CelebrationModal
        isOpen={isCelebrationOpen}
        onClose={() => setIsCelebrationOpen(false)}
        profile={profile}
        lesson={currentLesson}
        congratulationData={congratulationData}
        isLoading={isGeneratingCongrats}
        onUpdateDoctorName={(newName) => setProfile((prev) => ({ ...prev, name: newName }))}
        onRegenerate={handleCompleteDay}
      />
    </div>
  );
}
