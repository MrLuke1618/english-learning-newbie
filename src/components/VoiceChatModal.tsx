import React, { useState, useEffect, useRef } from 'react';
import {
  Mic,
  MicOff,
  PhoneOff,
  Volume2,
  Sparkles,
  RefreshCw,
  X,
  Heart,
  AlertCircle,
  HelpCircle,
  ChevronDown,
} from 'lucide-react';
import { DailyLesson } from '../types';
import {
  speakEnglish,
  speakVietnamese,
  mobileSpeechRecognizer,
  evaluatePronunciationSimilarity,
  unlockAudioForMobile,
} from '../utils/audio';

interface VoiceChatModalProps {
  isOpen: boolean;
  onClose: () => void;
  lesson: DailyLesson;
  doctorName: string;
  voiceSpeed: number;
  onRewardStar: () => void;
}

interface VoiceDialogueTurn {
  id: string;
  role: 'teacher' | 'doctor';
  text: string;
  englishPhrase?: string;
  phonetics?: string;
  audioAutoPlayed?: boolean;
}

export const VoiceChatModal: React.FC<VoiceChatModalProps> = ({
  isOpen,
  onClose,
  lesson,
  doctorName,
  voiceSpeed,
  onRewardStar,
}) => {
  const [dialogue, setDialogue] = useState<VoiceDialogueTurn[]>([]);
  const [isListening, setIsListening] = useState(false);
  const [isAiThinking, setIsAiThinking] = useState(false);
  const [isSpeaking, setIsSpeaking] = useState(false);
  const [transcriptPreview, setTranscriptPreview] = useState('');
  const [callStatus, setCallStatus] = useState<
    'idle' | 'listening' | 'processing' | 'speaking' | 'permission_denied'
  >('idle');
  const [micPermissionState, setMicPermissionState] = useState<'prompt' | 'granted' | 'denied' | 'unknown'>('unknown');
  const [suggestedSpeechOptions, setSuggestedSpeechOptions] = useState<string[]>([]);
  const [showIosGuide, setShowIosGuide] = useState(false);

  const scrollContainerRef = useRef<HTMLDivElement>(null);

  // Initialize voice session on opening
  useEffect(() => {
    if (!isOpen) return;

    unlockAudioForMobile();

    const welcomeTurn: VoiceDialogueTurn = {
      id: `voice-turn-init-${Date.now()}`,
      role: 'teacher',
      text: `Dạ con chào cô ${doctorName}! 👋 Con đã kết nối đàm thoại trực tiếp cùng cô rồi ạ. Hôm nay chúng mình cùng luyện phản xạ câu "${lesson.phrase}" *(Đọc là: ${lesson.phonetics})* nha cô! Cô bấm nút Micro bên dưới hoặc bấm các câu mẫu để con nghe cô nói nhé!`,
      englishPhrase: lesson.phrase,
      phonetics: lesson.phonetics,
    };

    setDialogue([welcomeTurn]);
    setSuggestedSpeechOptions([
      `Cô muốn đọc thử: "${lesson.phrase}"`,
      'Con đọc lại thật chậm giúp cô với nha 🍵',
      'Ý nghĩa của câu này trong Đông y là gì con?',
      'Bệnh nhân đau mỏi cổ vai gáy thì hỏi thế nào con?',
    ]);

    // Speak initial welcome smoothly
    speakVietnamese(`Dạ con chào cô ${doctorName}! Con sẵn sàng luyện nghe nói tiếng Anh cùng cô rồi ạ.`)
      .catch(() => {});
  }, [isOpen, lesson.day, doctorName]);

  // Auto scroll
  useEffect(() => {
    scrollContainerRef.current?.scrollTo({
      top: scrollContainerRef.current.scrollHeight,
      behavior: 'smooth',
    });
  }, [dialogue, isListening, isAiThinking, transcriptPreview]);

  if (!isOpen) return null;

  const handleEndCall = () => {
    mobileSpeechRecognizer.stopListening();
    if ('speechSynthesis' in window) {
      window.speechSynthesis.cancel();
    }
    setIsListening(false);
    setIsSpeaking(false);
    onClose();
  };

  const handleSendSpokenDoctorInput = async (spokenText: string) => {
    if (!spokenText.trim() || isAiThinking) return;

    unlockAudioForMobile();
    setIsListening(false);
    setTranscriptPreview('');
    setCallStatus('processing');
    setIsAiThinking(true);

    const userTurn: VoiceDialogueTurn = {
      id: `doc-${Date.now()}`,
      role: 'doctor',
      text: spokenText,
    };

    setDialogue((prev) => [...prev, userTurn]);

    try {
      const response = await fetch('/api/chat', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          message: spokenText,
          history: dialogue.map((d) => ({
            sender: d.role === 'teacher' ? 'teacher' : 'doctor',
            text: d.text,
          })),
          currentDay: lesson.day,
          lessonContext: {
            day: lesson.day,
            title: lesson.title,
            phrase: lesson.phrase,
            phonetics: lesson.phonetics,
            meaning: lesson.meaning,
          },
        }),
      });

      const data = await response.json();
      const rawText = data.text || '';

      // Parse suggestions and clean text
      let cleanText = rawText;
      let suggestions: string[] = [];
      const match = rawText.match(/\[SUGGESTIONS:\s*(.*?)\]/is);
      if (match && match[1]) {
        suggestions = match[1]
          .split('|')
          .map((s: string) => s.replace(/["“”]/g, '').trim())
          .filter((s: string) => s.length > 0);
        cleanText = rawText.replace(/\[SUGGESTIONS:\s*.*?\]/is, '').trim();
      }

      const englishMatch = cleanText.match(/\*\*["“](.*?)["”]\*\*/);
      const englishPhrase = englishMatch ? englishMatch[1] : undefined;

      const phoneticMatch = cleanText.match(/\*\((?:Đọc là:\s*)?(.*?)\)\*/);
      const phonetics = phoneticMatch ? phoneticMatch[1] : undefined;

      const teacherTurn: VoiceDialogueTurn = {
        id: `tch-${Date.now()}`,
        role: 'teacher',
        text: cleanText || 'Dạ con nghe rõ cô nói rồi ạ! Cô phát âm rất hay và tiến bộ từng ngày luôn đó cô!',
        englishPhrase,
        phonetics,
      };

      setDialogue((prev) => [...prev, teacherTurn]);
      if (suggestions.length > 0) {
        setSuggestedSpeechOptions(suggestions);
      }
      onRewardStar();

      // Play vocal answer to simulate real phone conversation
      setCallStatus('speaking');
      setIsSpeaking(true);

      // If response has English phrase, pronounce it nicely
      if (englishPhrase) {
        await speakVietnamese(cleanText.replace(/\*\*.*?\*\*/g, ''));
        await speakEnglish(englishPhrase, voiceSpeed);
      } else {
        await speakVietnamese(cleanText);
      }

      setIsSpeaking(false);
      setCallStatus('idle');
    } catch (error) {
      console.error('Voice chat error:', error);
      const fallbackTurn: VoiceDialogueTurn = {
        id: `tch-err-${Date.now()}`,
        role: 'teacher',
        text: `Dạ con đây ạ! Giọng cô nghe rất ấm và tự tin! Chúng mình cùng đọc lại câu "${lesson.phrase}" *(Đọc là: ${lesson.phonetics})* nha cô!`,
        englishPhrase: lesson.phrase,
        phonetics: lesson.phonetics,
      };
      setDialogue((prev) => [...prev, fallbackTurn]);
      setCallStatus('idle');
    } finally {
      setIsAiThinking(false);
    }
  };

  const handleToggleListening = async () => {
    unlockAudioForMobile();

    if (isListening) {
      mobileSpeechRecognizer.stopListening();
      setIsListening(false);
      setCallStatus('idle');
      return;
    }

    if ('speechSynthesis' in window) {
      window.speechSynthesis.cancel();
      setIsSpeaking(false);
    }

    // Check media permission first for iPhone 12+ Safari & Android Chrome
    if (navigator.mediaDevices && navigator.mediaDevices.getUserMedia) {
      try {
        const stream = await navigator.mediaDevices.getUserMedia({ audio: true });
        // Release stream immediately so Web Speech API can grab the mic freely
        stream.getTracks().forEach((track) => track.stop());
        setMicPermissionState('granted');
      } catch (err: any) {
        console.warn('Microphone permission request error:', err);
        if (err.name === 'NotAllowedError' || err.name === 'PermissionDeniedError') {
          setMicPermissionState('denied');
          setCallStatus('permission_denied');
          setShowIosGuide(true);
          return;
        }
      }
    }

    setIsListening(true);
    setCallStatus('listening');
    setTranscriptPreview('Đang lắng nghe cô nói... (hãy nói vào micro)');

    const started = mobileSpeechRecognizer.startListening(
      'en-US',
      (transcript) => {
        setIsListening(false);
        setTranscriptPreview(transcript);
        handleSendSpokenDoctorInput(transcript);
      },
      (err) => {
        console.warn('Recognition error in Voice modal:', err);
        setIsListening(false);
        setCallStatus('idle');
        setTranscriptPreview('');
      },
      () => {
        setIsListening(false);
        if (callStatus === 'listening') {
          setCallStatus('idle');
        }
      }
    );

    if (!started) {
      setIsListening(false);
      setCallStatus('idle');
    }
  };

  return (
    <div
      id="modal-voice-call"
      className="fixed inset-0 z-50 flex items-center justify-center p-2 sm:p-4 bg-stone-950/80 backdrop-blur-sm animate-fadeIn"
    >
      <div className="bg-[#1C1F1D] text-white w-full max-w-lg h-[92vh] max-h-[780px] rounded-3xl border border-emerald-900/60 shadow-2xl flex flex-col overflow-hidden relative">
        
        {/* Top Header: Voice Call Status Bar */}
        <div className="px-5 py-4 bg-emerald-950/90 border-b border-emerald-800/40 flex items-center justify-between shrink-0">
          <div className="flex items-center gap-3">
            <div className="relative">
              <div className="w-11 h-11 rounded-2xl bg-gradient-to-tr from-emerald-800 to-amber-700 flex items-center justify-center text-2xl shadow-inner border border-emerald-400/30">
                👩‍🏫
              </div>
              <span className="absolute -bottom-1 -right-1 w-3.5 h-3.5 bg-emerald-400 border-2 border-[#1C1F1D] rounded-full animate-pulse"></span>
            </div>
            <div>
              <div className="flex items-center gap-1.5">
                <h3 className="font-serif font-bold text-base text-amber-100">
                  Cuộc Gọi Giọng Nói AI
                </h3>
                <span className="text-[10px] px-2 py-0.5 rounded-full bg-emerald-800/80 text-emerald-200 border border-emerald-600/50">
                  iPhone & Android OK
                </span>
              </div>
              <p className="text-xs text-emerald-300/80">
                {isListening
                  ? '🎙️ Đang nghe cô nói...'
                  : isAiThinking
                  ? '✨ Cô Giáo Nhỏ đang chuẩn bị câu trả lời...'
                  : isSpeaking
                  ? '🔊 Cô Giáo đang đọc cho cô nghe...'
                  : `Đang trò chuyện cùng ${doctorName}`}
              </p>
            </div>
          </div>

          <button
            id="btn-close-voice-call"
            onClick={handleEndCall}
            className="p-2 rounded-xl bg-white/10 hover:bg-white/20 active:scale-95 text-stone-300 hover:text-white transition-colors cursor-pointer min-h-[40px] min-w-[40px] flex items-center justify-center"
            title="Kết thúc đàm thoại"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        {/* Permission / Browser Notice for iPhone & Android */}
        {showIosGuide && (
          <div className="bg-amber-950/90 border-b border-amber-700/60 p-3 text-xs text-amber-200 flex items-start justify-between gap-2 animate-fadeIn">
            <div className="flex items-start gap-2">
              <AlertCircle className="w-4 h-4 text-amber-400 shrink-0 mt-0.5" />
              <div>
                <strong className="text-amber-100 font-semibold">
                  Mẹo mở Micro trên iPhone / Safari:
                </strong>
                <p className="text-[11px] text-amber-200/90 mt-0.5">
                  Trên Safari iOS, cô bấm vào biểu tượng <strong>"aA"</strong> hoặc ô ổ khóa trên thanh địa chỉ, chọn <strong>"Cài đặt trang web" (Website Settings)</strong> và gạt cho phép <strong>Micro (Microphone)</strong> là nói thoải mái ạ!
                </p>
              </div>
            </div>
            <button
              onClick={() => setShowIosGuide(false)}
              className="text-amber-400 hover:text-amber-200 text-xs px-2 py-1"
            >
              Đã hiểu
            </button>
          </div>
        )}

        {/* Dialogue Scroll Stream */}
        <div
          ref={scrollContainerRef}
          className="flex-1 p-4 sm:p-5 overflow-y-auto space-y-4 bg-gradient-to-b from-[#1C1F1D] to-[#141615]"
        >
          {dialogue.map((turn) => {
            const isTeacher = turn.role === 'teacher';
            return (
              <div
                key={turn.id}
                className={`flex gap-2.5 items-start ${
                  isTeacher ? 'justify-start' : 'justify-end'
                } animate-fadeIn`}
              >
                {isTeacher && (
                  <div className="w-8 h-8 rounded-xl bg-emerald-900/90 border border-emerald-700/60 text-white flex items-center justify-center text-sm shrink-0 mt-0.5">
                    👩‍🏫
                  </div>
                )}

                <div
                  className={`max-w-[85%] rounded-2xl p-3.5 text-xs sm:text-sm leading-relaxed shadow-sm ${
                    isTeacher
                      ? 'bg-[#262B28] border border-emerald-800/40 text-stone-100'
                      : 'bg-emerald-800 text-white border border-emerald-600'
                  }`}
                >
                  <p className="whitespace-pre-wrap">{turn.text}</p>

                  {/* Audio Replay for English target inside bubble */}
                  {turn.englishPhrase && (
                    <div className="mt-2.5 pt-2 border-t border-emerald-700/40 flex items-center justify-between gap-2">
                      <div className="text-[11px] text-amber-300 font-serif">
                        "{turn.englishPhrase}"
                      </div>
                      <button
                        onClick={() => {
                          unlockAudioForMobile();
                          speakEnglish(turn.englishPhrase!, voiceSpeed);
                        }}
                        className="px-2.5 py-1 rounded-lg bg-white/10 hover:bg-white/20 active:scale-95 text-amber-200 text-[11px] flex items-center gap-1 cursor-pointer transition-colors"
                      >
                        <Volume2 className="w-3 h-3 text-amber-300" />
                        <span>Nghe đọc</span>
                      </button>
                    </div>
                  )}
                </div>

                {!isTeacher && (
                  <div className="w-8 h-8 rounded-xl bg-amber-700 text-white flex items-center justify-center text-sm shrink-0 mt-0.5">
                    🩺
                  </div>
                )}
              </div>
            );
          })}

          {/* Transcript live preview while speaking */}
          {transcriptPreview && (
            <div className="flex justify-end animate-fadeIn">
              <div className="max-w-[85%] rounded-2xl p-3 bg-amber-900/40 border border-amber-600/50 text-amber-200 text-xs italic flex items-center gap-2">
                <span className="w-2 h-2 rounded-full bg-amber-400 animate-ping"></span>
                <span>{transcriptPreview}</span>
              </div>
            </div>
          )}

          {/* AI Thinking Animation */}
          {isAiThinking && (
            <div className="flex gap-2.5 items-start justify-start animate-fadeIn">
              <div className="w-8 h-8 rounded-xl bg-emerald-900/90 text-white flex items-center justify-center text-sm shrink-0">
                👩‍🏫
              </div>
              <div className="bg-[#262B28] border border-emerald-800/40 rounded-2xl p-3.5 text-stone-300 text-xs flex items-center gap-2">
                <RefreshCw className="w-3.5 h-3.5 text-amber-400 animate-spin" />
                <span>Cô Giáo Nhỏ đang suy nghĩ phản hồi cho cô...</span>
              </div>
            </div>
          )}
        </div>

        {/* Quick Tap Suggested Prompts (Essential for Mobile when noisy) */}
        <div className="px-3 py-2 bg-[#171A18] border-t border-emerald-900/30 overflow-x-auto no-scrollbar flex items-center gap-2 shrink-0">
          <span className="text-[10px] text-stone-400 font-semibold shrink-0 uppercase tracking-wider">
            Gợi ý nói:
          </span>
          {suggestedSpeechOptions.map((opt, i) => (
            <button
              key={i}
              onClick={() => handleSendSpokenDoctorInput(opt)}
              disabled={isListening || isAiThinking}
              className="px-3 py-1.5 rounded-full bg-[#262B28] hover:bg-emerald-900/80 active:scale-95 text-stone-200 text-xs border border-stone-700 whitespace-nowrap transition-colors cursor-pointer shrink-0"
            >
              {opt}
            </button>
          ))}
        </div>

        {/* Bottom Interactive Voice Dock with Large Touch-Friendly Microphone */}
        <div className="p-4 bg-[#141615] border-t border-emerald-900/40 flex flex-col items-center justify-center gap-3 shrink-0">
          
          <div className="flex items-center justify-center gap-6 w-full">
            
            {/* Sound playback toggle / status */}
            <button
              id="btn-voice-replay-lesson"
              onClick={() => {
                unlockAudioForMobile();
                speakEnglish(lesson.phrase, voiceSpeed);
              }}
              className="flex flex-col items-center justify-center w-14 h-14 rounded-2xl bg-[#262B28] hover:bg-[#323835] active:scale-95 border border-stone-700 text-stone-300 text-[10px] transition-all cursor-pointer"
              title="Nghe lại câu mẫu"
            >
              <Volume2 className="w-5 h-5 text-amber-400 mb-1" />
              <span>Nghe mẫu</span>
            </button>

            {/* Giant Central Microphone Button (Designed for thumb reach on iPhone 12+ / Android) */}
            <div className="relative flex items-center justify-center">
              {isListening && (
                <div className="absolute -inset-3 rounded-full bg-amber-500/20 animate-ping"></div>
              )}
              {isListening && (
                <div className="absolute -inset-1.5 rounded-full bg-amber-500/30 animate-pulse"></div>
              )}

              <button
                id="btn-voice-modal-mic"
                onClick={handleToggleListening}
                disabled={isAiThinking}
                className={`w-20 h-20 rounded-full flex flex-col items-center justify-center transition-all transform active:scale-95 cursor-pointer shadow-xl ${
                  isListening
                    ? 'bg-gradient-to-tr from-amber-600 to-rose-600 text-white ring-4 ring-amber-400/50'
                    : isAiThinking
                    ? 'bg-stone-700 text-stone-400 opacity-60'
                    : 'bg-gradient-to-tr from-emerald-700 to-emerald-600 hover:from-emerald-600 hover:to-emerald-500 text-white ring-4 ring-emerald-500/20'
                }`}
                title={isListening ? 'Bấm để dừng' : 'Bấm để nói'}
              >
                {isListening ? (
                  <>
                    <MicOff className="w-8 h-8 animate-bounce" />
                    <span className="text-[10px] font-bold mt-0.5">ĐANG NGHE</span>
                  </>
                ) : (
                  <>
                    <Mic className="w-8 h-8" />
                    <span className="text-[10px] font-bold mt-0.5">BẤM ĐỂ NÓI</span>
                  </>
                )}
              </button>
            </div>

            {/* End Call Button */}
            <button
              id="btn-voice-end-call"
              onClick={handleEndCall}
              className="flex flex-col items-center justify-center w-14 h-14 rounded-2xl bg-rose-950/60 hover:bg-rose-900/80 active:scale-95 border border-rose-800/60 text-rose-300 text-[10px] transition-all cursor-pointer"
              title="Kết thúc đàm thoại"
            >
              <PhoneOff className="w-5 h-5 text-rose-400 mb-1" />
              <span>Gác máy</span>
            </button>
          </div>

          <div className="text-[11px] text-stone-400 text-center flex items-center gap-1.5">
            <Heart className="w-3 h-3 text-rose-400 fill-rose-400" />
            <span>Chạm 1 lần để nói • Hoạt động mượt mà trên iPhone & Android</span>
          </div>

        </div>

      </div>
    </div>
  );
};
