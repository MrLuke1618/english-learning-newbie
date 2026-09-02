export interface DailyLesson {
  day: number;
  phase: number; // 1 to 5
  phaseName: string;
  title: string;
  phrase: string;
  phonetics: string;
  meaning: string;
  breakdown: {
    word: string;
    phonetic: string;
    meaning: string;
  }[];
  context: string;
  clinicTip: string;
  reviewQuestion?: {
    question: string;
    options: { text: string; isCorrect: boolean; feedback: string }[];
  };
  roleplayScenario?: {
    patientName: string;
    patientAvatar: string;
    situation: string;
    patientSpeech: string;
    patientSpeechVi: string;
    expectedResponse: string;
    expectedResponsePhonetics: string;
    hint: string;
  };
}

export interface ChatMessage {
  id: string;
  sender: 'teacher' | 'doctor' | 'system';
  text: string;
  englishPhrase?: string;
  phonetics?: string;
  audioClip?: string;
  timestamp: number;
  suggestedActions?: string[];
  isRoleplay?: boolean;
  roleplayCharacter?: string;
  isDailyIntro?: boolean;
  dayNumber?: number;
}

export interface DoctorProfile {
  name: string;
  currentDay: number;
  completedDays: number[];
  stars: number;
  voiceSpeed: number; // 0.75, 0.85, 1.0
  favoritePhrases: string[];
  totalWordsLearned: number;
}

export interface PocketCard {
  id: string;
  category: 'pulse' | 'acupuncture' | 'herbs' | 'inquiry' | 'advice' | 'sos';
  categoryLabel: string;
  english: string;
  phonetics: string;
  vietnamese: string;
  situation: string;
  iconName: string;
}
