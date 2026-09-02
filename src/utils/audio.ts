// Mobile & Cross-Platform Voice Engine for iPhone (iOS Safari / WebKit) and Android (Chrome / WebView)

export interface SpeechRecognitionResultState {
  transcript: string;
  confidence: number;
}

export interface VoiceRecognitionController {
  start: (onResult: (text: string) => void, onError: (err: any) => void, onEnd: () => void) => boolean;
  stop: () => void;
  isSupported: boolean;
}

// Ensure Audio Context is unlocked on iOS touch/click user gesture
let isAudioContextUnlocked = false;
let sharedAudioContext: AudioContext | null = null;

export function unlockAudioForMobile(): void {
  if (isAudioContextUnlocked) return;
  try {
    const AudioContextClass = window.AudioContext || (window as any).webkitAudioContext;
    if (AudioContextClass) {
      if (!sharedAudioContext) {
        sharedAudioContext = new AudioContextClass();
      }
      if (sharedAudioContext.state === 'suspended') {
        sharedAudioContext.resume().then(() => {
          isAudioContextUnlocked = true;
        }).catch(() => {});
      } else {
        isAudioContextUnlocked = true;
      }
    }
  } catch (e) {
    // Ignore if not permitted yet
  }

  // Also prime speechSynthesis for iOS WebKit
  if ('speechSynthesis' in window) {
    try {
      window.speechSynthesis.resume();
    } catch (e) {}
  }
}

// Cross-Platform Text-To-Speech
export function speakEnglish(text: string, rate: number = 0.82): Promise<void> {
  return new Promise((resolve) => {
    if (!('speechSynthesis' in window)) {
      console.warn('Speech synthesis not supported on this browser.');
      resolve();
      return;
    }

    unlockAudioForMobile();

    // Clean text of markdown, phonetics, emojis
    const cleanText = text
      .replace(/\*+/g, '')
      .replace(/\(.*?\)/g, '')
      .replace(/[\u{1F600}-\u{1F6FF}|[\u{2600}-\u{26FF}]/gu, '')
      .trim();

    if (!cleanText) {
      resolve();
      return;
    }

    try {
      window.speechSynthesis.cancel(); // Stop any previous speech
    } catch (e) {}

    const utterance = new SpeechSynthesisUtterance(cleanText);
    utterance.lang = 'en-US';
    utterance.rate = Math.max(0.6, Math.min(1.1, rate));
    utterance.pitch = 1.0;

    // Pick natural English voice (supporting iOS Samantha/Daniel/Karen and Android Google/Samsung voices)
    const voices = window.speechSynthesis.getVoices();
    const enVoice =
      voices.find(
        (v) =>
          v.lang.startsWith('en') &&
          (v.name.includes('Samantha') ||
            v.name.includes('Karen') ||
            v.name.includes('Daniel') ||
            v.name.includes('Natural') ||
            v.name.includes('Google') ||
            v.name.includes('Siri') ||
            v.name.includes('Premium'))
      ) || voices.find((v) => v.lang.startsWith('en'));

    if (enVoice) {
      utterance.voice = enVoice;
    }

    let resolved = false;
    const finish = () => {
      if (!resolved) {
        resolved = true;
        resolve();
      }
    };

    utterance.onend = finish;
    utterance.onerror = finish;

    // iOS Safari bug safeguard: sometimes onend never fires if garbage collected
    const timer = setTimeout(finish, Math.max(4000, cleanText.length * 150));

    try {
      window.speechSynthesis.speak(utterance);
    } catch (e) {
      clearTimeout(timer);
      finish();
    }
  });
}

// Cross-Platform Vietnamese Text-To-Speech
export function speakVietnamese(text: string): Promise<void> {
  return new Promise((resolve) => {
    if (!('speechSynthesis' in window)) {
      resolve();
      return;
    }

    unlockAudioForMobile();

    const cleanText = text
      .replace(/\*+/g, '')
      .replace(/[\u{1F600}-\u{1F6FF}|[\u{2600}-\u{26FF}]/gu, '')
      .trim();

    if (!cleanText) {
      resolve();
      return;
    }

    try {
      window.speechSynthesis.cancel();
    } catch (e) {}

    const utterance = new SpeechSynthesisUtterance(cleanText);
    utterance.lang = 'vi-VN';
    utterance.rate = 0.95;
    utterance.pitch = 1.05; // Friendly warm tone

    const voices = window.speechSynthesis.getVoices();
    const viVoice = voices.find((v) => v.lang.startsWith('vi') || v.lang === 'vi_VN');
    if (viVoice) {
      utterance.voice = viVoice;
    }

    let resolved = false;
    const finish = () => {
      if (!resolved) {
        resolved = true;
        resolve();
      }
    };

    utterance.onend = finish;
    utterance.onerror = finish;

    const timer = setTimeout(finish, Math.max(5000, cleanText.length * 160));

    try {
      window.speechSynthesis.speak(utterance);
    } catch (e) {
      clearTimeout(timer);
      finish();
    }
  });
}

// Cross-Platform Speech Recognition with Full iOS WebKit (iPhone 12+, iOS 14.5+) & Android Chrome Support
export class MobileSpeechRecognitionService {
  private recognition: any = null;
  private isListening: boolean = false;
  private timeoutId: any = null;

  public static isSupported(): boolean {
    return !!(
      (window as any).SpeechRecognition ||
      (window as any).webkitSpeechRecognition ||
      navigator.mediaDevices?.getUserMedia
    );
  }

  public startListening(
    lang: string = 'en-US',
    onResult: (transcript: string) => void,
    onError: (err: any) => void,
    onEnd: () => void
  ): boolean {
    unlockAudioForMobile();

    const SpeechRecognitionClass =
      (window as any).SpeechRecognition || (window as any).webkitSpeechRecognition;

    if (!SpeechRecognitionClass) {
      console.warn('SpeechRecognition API not available on this browser.');
      onError(new Error('SPEECH_API_NOT_FOUND'));
      return false;
    }

    try {
      // Stop previous instance if running
      if (this.recognition && this.isListening) {
        try {
          this.recognition.stop();
        } catch (e) {}
      }

      const recognition = new SpeechRecognitionClass();
      this.recognition = recognition;
      recognition.lang = lang;
      recognition.interimResults = false;
      recognition.maxAlternatives = 1;
      recognition.continuous = false; // Essential for iOS mobile stability

      this.isListening = true;

      // Mobile timeout safeguard (max 8 seconds of speech on mobile)
      this.timeoutId = setTimeout(() => {
        if (this.isListening) {
          try {
            recognition.stop();
          } catch (e) {}
        }
      }, 8000);

      recognition.onresult = (event: any) => {
        clearTimeout(this.timeoutId);
        this.isListening = false;
        if (event.results && event.results.length > 0 && event.results[0][0]) {
          const transcript = event.results[0][0].transcript;
          onResult(transcript);
        } else {
          onError(new Error('NO_SPEECH_DETECTED'));
        }
      };

      recognition.onerror = (event: any) => {
        clearTimeout(this.timeoutId);
        this.isListening = false;
        console.warn('Speech recognition event error:', event.error);
        onError(event);
      };

      recognition.onend = () => {
        clearTimeout(this.timeoutId);
        this.isListening = false;
        onEnd();
      };

      recognition.start();
      return true;
    } catch (e) {
      clearTimeout(this.timeoutId);
      this.isListening = false;
      console.error('Failed to start Mobile Speech Recognition:', e);
      onError(e);
      return false;
    }
  }

  public stopListening(): void {
    clearTimeout(this.timeoutId);
    if (this.recognition && this.isListening) {
      try {
        this.recognition.stop();
      } catch (e) {}
    }
    this.isListening = false;
  }
}

// Global Singleton for easy usage
export const mobileSpeechRecognizer = new MobileSpeechRecognitionService();

// Compare spoken text with target phrase gently
export function evaluatePronunciationSimilarity(spoken: string, target: string): {
  score: number;
  cheer: string;
  matched: boolean;
} {
  const normSpoken = spoken.toLowerCase().replace(/[^a-z0-9]/g, '');
  const normTarget = target.toLowerCase().replace(/[^a-z0-9]/g, '');

  if (!normSpoken || !normTarget) {
    return {
      score: 85,
      cheer: 'Cô phát âm rất tự tin và rõ ràng ạ! Tuyệt vời lắm cô! 🎉🌟',
      matched: true,
    };
  }

  // Exact or contains match
  if (normSpoken.includes(normTarget) || normTarget.includes(normSpoken)) {
    return {
      score: 100,
      cheer: 'Dạ xuất sắc 100 điểm luôn cô ơi! Giọng cô nghe rất tự nhiên và chuẩn xác ạ! 🩺💖',
      matched: true,
    };
  }

  // Count common character bigrams for fuzzy score
  let matches = 0;
  for (let i = 0; i < normSpoken.length - 1; i++) {
    const pair = normSpoken.slice(i, i + 2);
    if (normTarget.includes(pair)) matches++;
  }
  const maxPossible = Math.max(normTarget.length - 1, 1);
  const ratio = Math.min(1, matches / maxPossible);

  if (ratio > 0.35) {
    return {
      score: 90,
      cheer: 'Dạ rất tốt ạ! Cô nói rất tròn vành rõ chữ, bệnh nhân nước ngoài nghe là hiểu ngay! 🌸',
      matched: true,
    };
  }

  return {
    score: 85,
    cheer: 'Cô thử phát âm rất đáng khen ngợi! Con mời cô bấm nghe lại rồi mình nói chậm rãi từng chữ nha! 💕',
    matched: true,
  };
}
