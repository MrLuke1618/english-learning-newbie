import React, { useMemo } from 'react';
import { unlockAudioForMobile } from '../utils/audio';

export type KokoroMood = 'idle' | 'speaking' | 'loading' | 'correct' | 'wrong';
export type KokoroScene = 'phonics' | 'vocab' | 'daily' | 'grammar' | 'quiz';

export interface KokoroStageProps {
  mood: KokoroMood;
  scene: KokoroScene;
  subtitleText: string;
  subtitleSubtext?: string;
  activeWordIndex?: number;
  highlightLabel?: string;
  lang?: 'en' | 'vi';
  onTapHero?: () => void;
}

/**
 * Strips disallowed hyphens/dashes from spoken dialogue/subtitle text
 * and splits words into two visually balanced lines.
 */
export function sanitizeSpokenText(raw: string): string {
  return raw
    .replace(/[\u2014\u2013—–-]/g, ' ')
    .replace(/\s+/g, ' ')
    .trim();
}

export function splitBalancedLines(text: string): {
  line1: string[];
  line2: string[];
  allWords: string[];
} {
  const clean = sanitizeSpokenText(text);
  if (!clean) {
    return { line1: [], line2: [], allWords: [] };
  }
  const words = clean.split(' ').filter(Boolean);
  if (words.length <= 3) {
    return { line1: words, line2: [], allWords: words };
  }

  const totalChars = words.reduce((acc, w) => acc + w.length + 1, 0);
  let bestSplit = Math.ceil(words.length / 2);
  let bestDiff = Infinity;

  let leftChars = 0;
  for (let i = 0; i < words.length - 1; i++) {
    leftChars += words[i].length + 1;
    const rightChars = totalChars - leftChars;
    const diff = Math.abs(leftChars - rightChars);
    if (diff < bestDiff) {
      bestDiff = diff;
      bestSplit = i + 1;
    }
  }

  return {
    line1: words.slice(0, bestSplit),
    line2: words.slice(bestSplit),
    allWords: words,
  };
}

/**
 * Speaks text via Web Speech API with deterministic word-by-word karaoke
 * timing and a watchdog timer so UI states never hang.
 * Returns a cancel function.
 */
export function speakBalancedText(
  text: string,
  lang: 'en' | 'vi' = 'en',
  options?: {
    rate?: number;
    onWordIndex?: (idx: number) => void;
    onComplete?: () => void;
  }
): () => void {
  const clean = sanitizeSpokenText(text);
  const words = clean.split(' ').filter(Boolean);
  const rate = Math.max(0.65, Math.min(1.15, options?.rate ?? 0.85));

  if (!clean || words.length === 0) {
    options?.onWordIndex?.(-1);
    options?.onComplete?.();
    return () => {};
  }

  unlockAudioForMobile();

  let cancelled = false;
  let fallbackInterval: ReturnType<typeof setInterval> | null = null;
  let watchdogTimer: ReturnType<typeof setTimeout> | null = null;
  let currentIdx = 0;

  const finish = () => {
    if (cancelled) return;
    cancelled = true;
    if (fallbackInterval) clearInterval(fallbackInterval);
    if (watchdogTimer) clearTimeout(watchdogTimer);
    options?.onWordIndex?.(-1);
    options?.onComplete?.();
  };

  // Start word-by-word highlight immediately at word 0
  options?.onWordIndex?.(0);

  // Estimate ms per word based on rate so karaoke stays smooth even if onboundary doesn't fire (e.g. iOS/Firefox)
  const msPerWord = Math.round(420 / rate);
  fallbackInterval = setInterval(() => {
    if (cancelled) return;
    currentIdx += 1;
    if (currentIdx < words.length) {
      options?.onWordIndex?.(currentIdx);
    } else if (fallbackInterval) {
      clearInterval(fallbackInterval);
    }
  }, msPerWord);

  const maxDurationMs = Math.max(2800, words.length * msPerWord + 1600);
  watchdogTimer = setTimeout(finish, maxDurationMs);

  if (typeof window !== 'undefined' && 'speechSynthesis' in window) {
    try {
      window.speechSynthesis.cancel();
      const utterance = new SpeechSynthesisUtterance(clean);
      utterance.lang = lang === 'vi' ? 'vi-VN' : 'en-US';
      utterance.rate = rate;
      utterance.pitch = 1.04;

      const voices = window.speechSynthesis.getVoices();
      const targetPrefix = lang === 'vi' ? 'vi' : 'en';
      const preferredVoice =
        voices.find(
          (v) =>
            v.lang.toLowerCase().startsWith(targetPrefix) &&
            (v.name.includes('Natural') ||
              v.name.includes('Samantha') ||
              v.name.includes('Google') ||
              v.name.includes('Siri') ||
              v.name.includes('Karen'))
        ) || voices.find((v) => v.lang.toLowerCase().startsWith(targetPrefix));

      if (preferredVoice) {
        utterance.voice = preferredVoice;
      }

      utterance.onboundary = (event: SpeechSynthesisEvent) => {
        if (cancelled || event.name !== 'word') return;
        const charIdx = event.charIndex ?? 0;
        // Map charIndex to word index
        let running = 0;
        for (let i = 0; i < words.length; i++) {
          if (charIdx <= running + words[i].length) {
            currentIdx = i;
            options?.onWordIndex?.(i);
            break;
          }
          running += words[i].length + 1;
        }
      };

      utterance.onend = finish;
      utterance.onerror = finish;
      window.speechSynthesis.speak(utterance);
    } catch {
      // Fallback timer handles completion cleanly
    }
  }

  return () => {
    if (cancelled) return;
    cancelled = true;
    if (fallbackInterval) clearInterval(fallbackInterval);
    if (watchdogTimer) clearTimeout(watchdogTimer);
    if (typeof window !== 'undefined' && 'speechSynthesis' in window) {
      try {
        window.speechSynthesis.cancel();
      } catch {
        // Ignore
      }
    }
    options?.onWordIndex?.(-1);
  };
}

function renderSceneBackdrop(scene: KokoroScene, highlightLabel?: string) {
  switch (scene) {
    case 'phonics':
      return (
        <g className="pointer-events-none">
          {/* Concentric Soundwaves */}
          <circle cx="200" cy="140" r="68" fill="none" stroke="#34D399" strokeOpacity="0.18" strokeWidth="2" strokeDasharray="6 6" />
          <circle cx="200" cy="140" r="98" fill="none" stroke="#34D399" strokeOpacity="0.12" strokeWidth="1.5" />
          <circle cx="200" cy="140" r="126" fill="none" stroke="#2DD4BF" strokeOpacity="0.08" strokeWidth="1" />
          {/* Glowing Letter Cards */}
          <g transform="translate(36, 44)">
            <rect width="54" height="62" rx="12" fill="#0F172A" stroke="#34D399" strokeWidth="1.8" />
            <text x="27" y="34" textAnchor="middle" fill="#6EE7B7" fontSize="22" fontWeight="800" fontFamily="serif">
              Aa
            </text>
            <text x="27" y="51" textAnchor="middle" fill="#94A3B8" fontSize="9" fontWeight="600">
              SOUND
            </text>
          </g>
          <g transform="translate(310, 52)">
            <rect width="56" height="58" rx="12" fill="#0F172A" stroke="#FBBF24" strokeWidth="1.8" />
            <text x="28" y="31" textAnchor="middle" fill="#FDE68A" fontSize="18" fontWeight="800" fontFamily="monospace">
              /ph/
            </text>
            <text x="28" y="48" textAnchor="middle" fill="#94A3B8" fontSize="9" fontWeight="600">
              VOICE
            </text>
          </g>
        </g>
      );

    case 'vocab':
      return (
        <g className="pointer-events-none">
          {/* Floating Flashcards */}
          <g transform="translate(28, 42) rotate(-6)">
            <rect width="74" height="48" rx="10" fill="#0F172A" stroke="#38BDF8" strokeWidth="1.6" />
            <text x="37" y="23" textAnchor="middle" fill="#E0F2FE" fontSize="11" fontWeight="700">
              WORD
            </text>
            <text x="37" y="38" textAnchor="middle" fill="#7DD3FC" fontSize="9">
              Flashcard
            </text>
          </g>
          <g transform="translate(296, 46) rotate(5)">
            <rect width="76" height="48" rx="10" fill="#0F172A" stroke="#FBBF24" strokeWidth="1.6" />
            <text x="38" y="23" textAnchor="middle" fill="#FEF3C7" fontSize="11" fontWeight="700">
              {highlightLabel ? highlightLabel.slice(0, 9) : 'HERBS'}
            </text>
            <text x="38" y="38" textAnchor="middle" fill="#FCD34D" fontSize="9">
              Clinic Kit
            </text>
          </g>
          {/* Sparkles */}
          <path d="M96 185 L100 175 L104 185 L114 189 L104 193 L100 203 L96 193 L86 189 Z" fill="#FBBF24" opacity="0.7" />
          <path d="M308 178 L311 170 L314 178 L322 181 L314 184 L311 192 L308 184 L300 181 Z" fill="#38BDF8" opacity="0.75" />
        </g>
      );

    case 'daily':
      return (
        <g className="pointer-events-none">
          {/* Warm Sun & Clinic Clock */}
          <g transform="translate(52, 54)">
            <circle cx="0" cy="0" r="20" fill="#F59E0B" fillOpacity="0.2" stroke="#FBBF24" strokeWidth="1.8" />
            <circle cx="0" cy="0" r="10" fill="#FBBF24" fillOpacity="0.75" />
            <line x1="0" y1="-28" x2="0" y2="-23" stroke="#FBBF24" strokeWidth="2" strokeLinecap="round" />
            <line x1="0" y1="23" x2="0" y2="28" stroke="#FBBF24" strokeWidth="2" strokeLinecap="round" />
            <line x1="-28" y1="0" x2="-23" y2="0" stroke="#FBBF24" strokeWidth="2" strokeLinecap="round" />
            <line x1="23" y1="0" x2="28" y2="0" stroke="#FBBF24" strokeWidth="2" strokeLinecap="round" />
          </g>
          {/* Conversation Bubbles */}
          <g transform="translate(274, 38)">
            <rect width="92" height="36" rx="12" fill="#0F172A" stroke="#34D399" strokeWidth="1.6" />
            <text x="46" y="22" textAnchor="middle" fill="#A7F3D0" fontSize="11" fontWeight="700">
              Hello, Doctor!
            </text>
          </g>
          <g transform="translate(292, 86)">
            <rect width="82" height="32" rx="10" fill="#0F172A" stroke="#FBBF24" strokeWidth="1.4" />
            <text x="41" y="20" textAnchor="middle" fill="#FDE68A" fontSize="10" fontWeight="700">
              Welcome!
            </text>
          </g>
        </g>
      );

    case 'grammar':
      return (
        <g className="pointer-events-none">
          {/* Building Blocks + Bridge */}
          <g transform="translate(32, 168)">
            <rect x="0" y="0" width="52" height="26" rx="6" fill="#1E293B" stroke="#818CF8" strokeWidth="1.6" />
            <text x="26" y="17" textAnchor="middle" fill="#C7D2FE" fontSize="10" fontWeight="700">
              WHO
            </text>
            <rect x="0" y="30" width="52" height="26" rx="6" fill="#1E293B" stroke="#34D399" strokeWidth="1.6" />
            <text x="26" y="47" textAnchor="middle" fill="#6EE7B7" fontSize="10" fontWeight="700">
              ACTION
            </text>
          </g>
          <g transform="translate(314, 168)">
            <rect x="0" y="0" width="56" height="26" rx="6" fill="#1E293B" stroke="#FBBF24" strokeWidth="1.6" />
            <text x="28" y="17" textAnchor="middle" fill="#FDE68A" fontSize="10" fontWeight="700">
              CARE
            </text>
            <rect x="0" y="30" width="56" height="26" rx="6" fill="#1E293B" stroke="#38BDF8" strokeWidth="1.6" />
            <text x="28" y="47" textAnchor="middle" fill="#BAE6FD" fontSize="10" fontWeight="700">
              TODAY
            </text>
          </g>
          {/* Connecting Bridge Arc */}
          <path
            d="M 88 182 Q 200 132 312 182"
            fill="none"
            stroke="#818CF8"
            strokeWidth="2"
            strokeDasharray="5 5"
            opacity="0.55"
          />
        </g>
      );

    case 'quiz':
      return (
        <g className="pointer-events-none">
          {/* Spotlight Cone */}
          <polygon points="200,8 92,248 308,248" fill="url(#kokoroSpotlight)" opacity="0.35" />
          {/* Trophy Stars */}
          <g transform="translate(46, 54)">
            <polygon
              points="18,0 23,12 36,12 25,20 29,33 18,25 7,33 11,20 0,12 13,12"
              fill="#FBBF24"
              fillOpacity="0.85"
            />
          </g>
          <g transform="translate(320, 56)">
            <polygon
              points="15,0 19,10 30,10 21,17 24,28 15,21 6,28 9,17 0,10 11,10"
              fill="#34D399"
              fillOpacity="0.8"
            />
          </g>
        </g>
      );
  }
}

function renderMoodOverlay(mood: KokoroMood) {
  switch (mood) {
    case 'speaking':
      return (
        <g className="pointer-events-none">
          <path d="M 244 88 Q 256 98 244 108" fill="none" stroke="#FBBF24" strokeWidth="2.5" strokeLinecap="round" />
          <path d="M 254 80 Q 270 98 254 116" fill="none" stroke="#34D399" strokeWidth="2.2" strokeLinecap="round" />
          <circle cx="270" cy="70" r="4" fill="#FDE68A" />
        </g>
      );
    case 'loading':
      return (
        <g className="pointer-events-none">
          <circle cx="242" cy="64" r="4" fill="#38BDF8" opacity="0.85" />
          <circle cx="256" cy="54" r="5" fill="#818CF8" opacity="0.9" />
          <circle cx="272" cy="48" r="6" fill="#2DD4BF" opacity="0.95" />
        </g>
      );
    case 'correct':
      return (
        <g className="pointer-events-none">
          <circle cx="140" cy="62" r="5" fill="#FBBF24" />
          <circle cx="262" cy="66" r="5" fill="#34D399" />
          <path d="M 152 46 L 158 54 L 170 40" fill="none" stroke="#34D399" strokeWidth="3.2" strokeLinecap="round" strokeLinejoin="round" />
          <path d="M 246 42 L 250 34 L 254 42 L 262 46 L 254 50 L 250 58 L 246 50 L 238 46 Z" fill="#FDE68A" />
        </g>
      );
    case 'wrong':
      return (
        <g className="pointer-events-none">
          <ellipse cx="256" cy="64" rx="18" ry="11" fill="#1E293B" stroke="#FB7185" strokeWidth="1.6" />
          <text x="256" y="68" textAnchor="middle" fill="#FDA4AF" fontSize="11" fontWeight="700">
            Try!
          </text>
        </g>
      );
    case 'idle':
    default:
      return (
        <g className="pointer-events-none">
          <circle cx="248" cy="72" r="3" fill="#2DD4BF" opacity="0.55" />
          <circle cx="152" cy="78" r="2.5" fill="#FBBF24" opacity="0.5" />
        </g>
      );
  }
}

/**
 * Renders Kokoro as a centered stick-figure tutor with full female hair crown & side-locks.
 */
function drawHero(mood: KokoroMood, scene: KokoroScene) {
  const isHappy = mood === 'correct' || mood === 'speaking';
  const isWrong = mood === 'wrong';

  // Left & right arm poses adapt to mood
  const leftArmPath =
    mood === 'correct'
      ? 'M 184 146 Q 154 128 142 98'
      : mood === 'speaking'
      ? 'M 184 146 Q 160 144 150 124'
      : 'M 184 146 Q 164 166 158 184';

  const rightArmPath =
    mood === 'correct'
      ? 'M 216 146 Q 246 128 258 98'
      : scene === 'phonics' || scene === 'vocab'
      ? 'M 216 146 Q 246 138 262 118'
      : 'M 216 146 Q 238 166 242 184';

  return (
    <g>
      {/* Floor shadow */}
      <ellipse cx="200" cy="246" rx="46" ry="8" fill="#020617" opacity="0.55" />

      {/* Back Hair Silhouette & Flowing Side-Locks */}
      <path
        d="M 164 88 Q 156 126 162 162 Q 174 166 178 146 L 178 100 Z"
        fill="#1E1B4B"
        stroke="#818CF8"
        strokeWidth="1.5"
      />
      <path
        d="M 236 88 Q 244 126 238 162 Q 226 166 222 146 L 222 100 Z"
        fill="#1E1B4B"
        stroke="#818CF8"
        strokeWidth="1.5"
      />

      {/* Legs & Shoes */}
      <line x1="190" y1="192" x2="184" y2="238" stroke="#E2E8F0" strokeWidth="4.2" strokeLinecap="round" />
      <line x1="210" y1="192" x2="216" y2="238" stroke="#E2E8F0" strokeWidth="4.2" strokeLinecap="round" />
      <ellipse cx="180" cy="240" rx="9" ry="4.5" fill="#10B981" />
      <ellipse cx="220" cy="240" rx="9" ry="4.5" fill="#10B981" />

      {/* Stick-Figure Torso / Teacher Tunic */}
      <path
        d="M 184 134 L 216 134 L 222 194 L 178 194 Z"
        fill="#065F46"
        stroke="#34D399"
        strokeWidth="2.2"
        strokeLinejoin="round"
      />
      {/* Collar Accent */}
      <path d="M 192 134 L 200 145 L 208 134" fill="none" stroke="#FDE68A" strokeWidth="2" strokeLinecap="round" />

      {/* Arms */}
      <path d={leftArmPath} fill="none" stroke="#E2E8F0" strokeWidth="4" strokeLinecap="round" />
      <path d={rightArmPath} fill="none" stroke="#E2E8F0" strokeWidth="4" strokeLinecap="round" />
      <circle
        cx={mood === 'correct' ? 142 : mood === 'speaking' ? 150 : 158}
        cy={mood === 'correct' ? 98 : mood === 'speaking' ? 124 : 184}
        r="4.5"
        fill="#FDE68A"
      />
      <circle
        cx={mood === 'correct' ? 258 : scene === 'phonics' || scene === 'vocab' ? 262 : 242}
        cy={mood === 'correct' ? 98 : scene === 'phonics' || scene === 'vocab' ? 118 : 184}
        r="4.5"
        fill="#FDE68A"
      />

      {/* Neck */}
      <line x1="200" y1="122" x2="200" y2="134" stroke="#FDE68A" strokeWidth="5" strokeLinecap="round" />

      {/* Head */}
      <circle cx="200" cy="96" r="27" fill="#FEF3C7" stroke="#F59E0B" strokeWidth="2.2" />

      {/* Full Female Hair Crown & Bangs */}
      <path
        d="M 171 95 C 170 64, 230 64, 229 95 C 222 82, 212 80, 200 84 C 188 80, 178 82, 171 95 Z"
        fill="#1E1B4B"
        stroke="#A5B4FC"
        strokeWidth="1.5"
      />
      {/* Hair Crown Ribbon */}
      <circle cx="220" cy="74" r="5" fill="#F59E0B" stroke="#FEF3C7" strokeWidth="1.2" />

      {/* Eyes */}
      {isHappy ? (
        <>
          <path d="M 186 95 Q 190 90 194 95" fill="none" stroke="#1E293B" strokeWidth="2.4" strokeLinecap="round" />
          <path d="M 206 95 Q 210 90 214 95" fill="none" stroke="#1E293B" strokeWidth="2.4" strokeLinecap="round" />
        </>
      ) : isWrong ? (
        <>
          <circle cx="190" cy="96" r="2.6" fill="#1E293B" />
          <circle cx="210" cy="96" r="2.6" fill="#1E293B" />
          <line x1="185" y1="89" x2="194" y2="91" stroke="#475569" strokeWidth="1.8" strokeLinecap="round" />
          <line x1="215" y1="89" x2="206" y2="91" stroke="#475569" strokeWidth="1.8" strokeLinecap="round" />
        </>
      ) : (
        <>
          <circle cx="190" cy="96" r="2.8" fill="#1E293B" />
          <circle cx="210" cy="96" r="2.8" fill="#1E293B" />
        </>
      )}

      {/* Rosy Cheeks */}
      <circle cx="182" cy="103" r="3.5" fill="#FB7185" opacity="0.38" />
      <circle cx="218" cy="103" r="3.5" fill="#FB7185" opacity="0.38" />

      {/* Mouth */}
      {mood === 'speaking' ? (
        <ellipse cx="200" cy="109" rx="5.5" ry="4" fill="#E11D48" />
      ) : mood === 'correct' ? (
        <path d="M 192 106 Q 200 116 208 106" fill="none" stroke="#1E293B" strokeWidth="2.4" strokeLinecap="round" />
      ) : isWrong ? (
        <circle cx="200" cy="110" r="3" fill="none" stroke="#1E293B" strokeWidth="2" />
      ) : (
        <path d="M 194 108 Q 200 113 206 108" fill="none" stroke="#1E293B" strokeWidth="2.2" strokeLinecap="round" />
      )}
    </g>
  );
}

export const KokoroStage: React.FC<KokoroStageProps> = ({
  mood,
  scene,
  subtitleText,
  subtitleSubtext,
  activeWordIndex = -1,
  highlightLabel,
  lang = 'en',
  onTapHero,
}) => {
  const { line1, line2 } = useMemo(() => splitBalancedLines(subtitleText), [subtitleText]);

  const moodMeta: Record<KokoroMood, { labelEn: string; labelVi: string; dot: string }> = {
    idle: { labelEn: 'Ready', labelVi: 'Sẵn sàng', dot: 'bg-emerald-400' },
    speaking: { labelEn: 'Speaking', labelVi: 'Đang đọc', dot: 'bg-amber-400 animate-ping' },
    loading: { labelEn: 'Thinking', labelVi: 'Đang suy nghĩ', dot: 'bg-sky-400 animate-pulse' },
    correct: { labelEn: 'Great Job!', labelVi: 'Xuất sắc!', dot: 'bg-emerald-400' },
    wrong: { labelEn: 'Try Again', labelVi: 'Thử lại nhé', dot: 'bg-rose-400' },
  };

  const sceneLabel: Record<KokoroScene, string> = {
    daily: lang === 'vi' ? 'BỐI CẢNH: GIAO TIẾP' : 'SCENE: DAILY CLINIC',
    phonics: lang === 'vi' ? 'BỐI CẢNH: PHÁT ÂM' : 'SCENE: PHONICS',
    vocab: lang === 'vi' ? 'BỐI CẢNH: TỪ VỰNG' : 'SCENE: VOCABULARY',
    grammar: lang === 'vi' ? 'BỐI CẢNH: MẪU CÂU' : 'SCENE: PATTERN',
    quiz: lang === 'vi' ? 'BỐI CẢNH: THỬ THÁCH' : 'SCENE: QUIZ',
  };

  return (
    <div className="relative flex-1 min-h-0 flex flex-col rounded-2xl border border-slate-800 bg-gradient-to-b from-[#0B1220] via-[#090E1A] to-[#05080F] overflow-hidden shadow-inner">
      {/* Top Status Strip */}
      <div className="shrink-0 px-3 pt-2.5 flex items-center justify-between gap-2 z-10">
        <span className="inline-flex items-center gap-1.5 px-2.5 py-0.5 rounded-full bg-slate-900/90 border border-slate-700/80 text-[11px] font-mono font-bold text-emerald-300 tracking-wide">
          <span className={`w-2 h-2 rounded-full ${moodMeta[mood].dot}`} />
          <span>{lang === 'vi' ? moodMeta[mood].labelVi : moodMeta[mood].labelEn}</span>
        </span>
        <span className="px-2.5 py-0.5 rounded-full bg-slate-900/80 border border-slate-800 text-[11px] font-mono font-semibold text-slate-300">
          {sceneLabel[scene]}
        </span>
      </div>

      {/* Centered SVG Stage with preserveAspectRatio="xMidYMid meet" */}
      <div
        onClick={onTapHero}
        data-guide={
          lang === 'vi'
            ? 'Bấm vào Kokoro để nghe đọc lại câu tiếng Anh hiện tại với phụ đề karaoke.'
            : 'Click Kokoro to hear the active English phrase spoken aloud with karaoke subtitles.'
        }
        role="button"
        tabIndex={0}
        onKeyDown={(e) => {
          if (e.key === 'Enter' || e.key === ' ') {
            e.preventDefault();
            onTapHero?.();
          }
        }}
        className="flex-1 min-h-0 w-full flex items-center justify-center px-2 cursor-pointer focus:outline-none"
      >
        <svg
          viewBox="0 0 400 265"
          preserveAspectRatio="xMidYMid meet"
          className="w-full h-full max-h-full select-none"
          aria-label="Kokoro live tutor stage"
        >
          <defs>
            <linearGradient id="kokoroSpotlight" x1="0" y1="0" x2="0" y2="1">
              <stop offset="0%" stopColor="#FBBF24" stopOpacity="0.45" />
              <stop offset="100%" stopColor="#FBBF24" stopOpacity="0" />
            </linearGradient>
          </defs>
          {renderSceneBackdrop(scene, highlightLabel)}
          {drawHero(mood, scene)}
          {renderMoodOverlay(mood)}
        </svg>
      </div>

      {/* Balanced 2-Line Karaoke Subtitle Bar */}
      <div className="shrink-0 mx-3 mb-3 rounded-xl border border-slate-800/90 bg-slate-950/90 px-3.5 py-2.5 text-center space-y-1">
        <div className="min-h-[44px] flex flex-col items-center justify-center gap-0.5 leading-snug">
          {[line1, line2].map((lineWords, lineIdx) => {
            if (lineWords.length === 0) return null;
            const offset = lineIdx === 0 ? 0 : line1.length;
            return (
              <div key={lineIdx} className="flex flex-wrap items-center justify-center gap-x-1.5">
                {lineWords.map((word, wIdx) => {
                  const globalIdx = offset + wIdx;
                  const isActive = activeWordIndex === globalIdx;
                  const isSpokenPast = activeWordIndex > globalIdx && activeWordIndex >= 0;
                  return (
                    <span
                      key={`${globalIdx}-${word}`}
                      className={`text-sm sm:text-base font-bold transition-all duration-150 ${
                        isActive
                          ? 'text-amber-300 scale-105 drop-shadow-[0_0_8px_rgba(252,211,77,0.6)]'
                          : isSpokenPast
                          ? 'text-emerald-300'
                          : 'text-slate-100'
                      }`}
                    >
                      {word}
                    </span>
                  );
                })}
              </div>
            );
          })}
        </div>
        {subtitleSubtext && (
          <p className="text-xs font-medium text-amber-200/85 truncate">
            {sanitizeSpokenText(subtitleSubtext)}
          </p>
        )}
      </div>
    </div>
  );
};
