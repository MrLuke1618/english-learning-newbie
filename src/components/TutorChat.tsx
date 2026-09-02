import React, { useState, useEffect, useRef } from 'react';
import { Send, Volume2, Mic, Sparkles, RefreshCw, MessageSquare, Bot, User, Stethoscope, CheckCircle2, PhoneCall } from 'lucide-react';
import { ChatMessage, DailyLesson } from '../types';
import {
  speakEnglish,
  speakVietnamese,
  evaluatePronunciationSimilarity,
  mobileSpeechRecognizer,
  unlockAudioForMobile,
} from '../utils/audio';

interface TutorChatProps {
  currentLesson: DailyLesson;
  voiceSpeed: number;
  doctorName?: string;
  onAddStar: () => void;
  onOpenVoiceCall?: () => void;
}

export const TutorChat: React.FC<TutorChatProps> = ({
  currentLesson,
  voiceSpeed,
  doctorName = 'Bác sĩ Liên',
  onAddStar,
  onOpenVoiceCall,
}) => {
  const [messages, setMessages] = useState<ChatMessage[]>([]);
  const [inputText, setInputText] = useState('');
  const [isLoading, setIsLoading] = useState(false);
  const [isRecording, setIsRecording] = useState(false);
  const [activeSpeechEvaluation, setActiveSpeechEvaluation] = useState<string | null>(null);
  const messagesEndRef = useRef<HTMLDivElement>(null);

  const shortName = doctorName.replace(/^Bác sĩ\s+/i, '') || 'Liên';

  // Initialize first greeting from Cô Giáo Nhỏ according to the few-shot prompt
  useEffect(() => {
    const initialGreeting: ChatMessage = {
      id: 'msg-init-1',
      sender: 'teacher',
      text: `Dạ, con chào cô ${shortName}! 👋 Chào mừng cô ${shortName} đến với Ngày ${currentLesson.day} trên hành trình học tiếng Anh Đông y của mình nha! Hôm nay cô cảm thấy trong người khỏe khoắn và sẵn sàng chưa ạ? 😊\n\n` +
        `Hôm nay, con sẽ tặng cô một câu cực kỳ hữu ích khi có khách nước ngoài đến phòng khám hoặc du lịch hỏi thăm sức khỏe nhé:\n\n` +
        `Khi muốn hỏi "${currentLesson.meaning}", mình nói: **"${currentLesson.phrase}"** *(Đọc là: ${currentLesson.phonetics})* 🩺.\n\n` +
        `Có nghĩa là: "${currentLesson.meaning}"\n` +
        `Cô hãy bấm nút loa nghe con đọc hoặc thử đọc theo con từ **"${currentLesson.phrase}"** nhé! Cô ${shortName} đã nghe rõ chưa ạ?`,
      englishPhrase: currentLesson.phrase,
      phonetics: currentLesson.phonetics,
      timestamp: Date.now(),
      suggestedActions: [
        `Dạ, cô ${shortName} đã nghe rõ rồi con gái! 🥰`,
        'Con đọc chậm hơn một chút giúp cô với nha 🍵',
        `Cô muốn thử đọc câu "${currentLesson.phrase}"`,
        'Thử đóng vai khám bệnh thực tế luôn nha con!'
      ],
      dayNumber: currentLesson.day,
      isDailyIntro: true,
    };

    setMessages([initialGreeting]);
  }, [currentLesson.day, shortName]);

  // Scroll to bottom on new message
  useEffect(() => {
    messagesEndRef.current?.scrollIntoView({ behavior: 'smooth' });
  }, [messages, isLoading]);

  // Helper to extract suggestions and clean text from Gemini API response
  const parseResponse = (rawText: string) => {
    let clean = rawText;
    let suggestions: string[] = [];

    const match = rawText.match(/\[SUGGESTIONS:\s*(.*?)\]/is);
    if (match && match[1]) {
      suggestions = match[1]
        .split('|')
        .map((s) => s.replace(/["“”]/g, '').trim())
        .filter((s) => s.length > 0);
      clean = rawText.replace(/\[SUGGESTIONS:\s*.*?\]/is, '').trim();
    }

    // Extract english phrase in quotes if any
    const englishMatch = clean.match(/\*\*["“](.*?)["”]\*\*/);
    const englishPhrase = englishMatch ? englishMatch[1] : undefined;

    // Extract phonetics
    const phoneticMatch = clean.match(/\*\((?:Đọc là:\s*)?(.*?)\)\*/);
    const phonetics = phoneticMatch ? phoneticMatch[1] : undefined;

    return { cleanText: clean, suggestions, englishPhrase, phonetics };
  };

  const handleSendMessage = async (textToSend: string) => {
    if (!textToSend.trim() || isLoading) return;

    const userMsg: ChatMessage = {
      id: `usr-${Date.now()}`,
      sender: 'doctor',
      text: textToSend,
      timestamp: Date.now(),
    };

    setMessages((prev) => [...prev, userMsg]);
    setInputText('');
    setIsLoading(true);
    setActiveSpeechEvaluation(null);

    try {
      const response = await fetch('/api/chat', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          doctorName: doctorName || 'Bác sĩ Liên',
          message: textToSend,
          history: messages.map((m) => ({ sender: m.sender, text: m.text })),
          currentDay: currentLesson.day,
          lessonContext: {
            day: currentLesson.day,
            title: currentLesson.title,
            phrase: currentLesson.phrase,
            phonetics: currentLesson.phonetics,
            meaning: currentLesson.meaning,
          },
        }),
      });

      const data = await response.json();
      const { cleanText, suggestions, englishPhrase, phonetics } = parseResponse(data.text || '');

      const teacherMsg: ChatMessage = {
        id: `tch-${Date.now()}`,
        sender: 'teacher',
        text: cleanText || `Dạ con đây ạ! Cô ${shortName} cứ tự tin luyện tập cùng con nha! 🥰`,
        englishPhrase: englishPhrase || currentLesson.phrase,
        phonetics: phonetics || currentLesson.phonetics,
        timestamp: Date.now(),
        suggestedActions: suggestions.length > 0 ? suggestions : [
          `Cô ${shortName} đã hiểu rồi con gái!`,
          'Cho cô nghe lại câu tiếng Anh nha 🍵',
          'Tập đọc câu tiếp theo nào con'
        ],
        dayNumber: currentLesson.day,
      };

      setMessages((prev) => [...prev, teacherMsg]);
      onAddStar(); // Micro-win celebration
    } catch (error) {
      const fallbackMsg: ChatMessage = {
        id: `tch-${Date.now()}`,
        sender: 'teacher',
        text: `Dạ con đây ạ! Cô bác sĩ nói rất tuyệt vời! 🥰 Chúng mình cùng đọc lại câu **"${currentLesson.phrase}"** *(Đọc là: ${currentLesson.phonetics})* nha cô!`,
        englishPhrase: currentLesson.phrase,
        phonetics: currentLesson.phonetics,
        timestamp: Date.now(),
        suggestedActions: [
          'Dạ, cô đã nghe rõ!',
          'Đọc chậm lại giúp cô với nha',
          'Cô muốn thử nói câu này!'
        ],
      };
      setMessages((prev) => [...prev, fallbackMsg]);
    } finally {
      setIsLoading(false);
    }
  };

  const handlePlayMessageAudio = (phrase?: string, speedMultiplier: number = 1.0) => {
    unlockAudioForMobile();
    if (phrase) {
      speakEnglish(phrase, voiceSpeed * speedMultiplier);
    } else {
      speakEnglish(currentLesson.phrase, voiceSpeed * speedMultiplier);
    }
  };

  const handleVoiceRecord = () => {
    unlockAudioForMobile();

    if (isRecording) {
      mobileSpeechRecognizer.stopListening();
      setIsRecording(false);
      return;
    }

    setIsRecording(true);

    const started = mobileSpeechRecognizer.startListening(
      'en-US',
      (spoken) => {
        setIsRecording(false);
        const evaluation = evaluatePronunciationSimilarity(spoken, currentLesson.phrase);
        setActiveSpeechEvaluation(evaluation.cheer);
        handleSendMessage(`Cô vừa đọc câu này: "${spoken}". Con thấy cô đọc thế nào ạ?`);
      },
      (err) => {
        setIsRecording(false);
        console.warn('Chat mic recognition error fallback:', err);
        handleSendMessage(`Cô vừa đọc thử câu "${currentLesson.phrase}" bằng giọng rất tự tin!`);
      },
      () => {
        setIsRecording(false);
      }
    );

    if (!started) {
      setIsRecording(false);
      handleSendMessage(`Cô vừa đọc thử câu "${currentLesson.phrase}" đó con!`);
    }
  };

  const latestMessage = messages[messages.length - 1];

  return (
    <div className="flex flex-col h-[650px] bg-white rounded-3xl border border-stone-200 shadow-xs overflow-hidden">
      
      {/* Chat Room Header */}
      <div className="px-5 py-3.5 bg-stone-50 border-b border-stone-200 flex items-center justify-between">
        <div className="flex items-center gap-2.5">
          <div className="w-8 h-8 rounded-xl bg-emerald-800 text-white flex items-center justify-center text-base shadow-2xs">
            👩‍🏫
          </div>
          <div>
            <h3 className="font-serif font-bold text-stone-900 text-sm sm:text-base flex items-center gap-1.5">
              Phòng học cùng Cô Giáo Nhỏ
              <span className="w-2 h-2 rounded-full bg-emerald-600"></span>
            </h3>
            <p className="text-[11px] text-stone-500">
              Kiên nhẫn 100% • Tương thích iPhone & Android
            </p>
          </div>
        </div>

        <div className="flex items-center gap-2">
          {onOpenVoiceCall && (
            <button
              id="btn-start-voice-call-from-chat"
              onClick={() => {
                unlockAudioForMobile();
                onOpenVoiceCall();
              }}
              className="px-3 py-1.5 rounded-xl bg-emerald-700 hover:bg-emerald-800 active:scale-95 text-white font-semibold text-xs flex items-center gap-1.5 shadow-2xs transition-all cursor-pointer"
              title="Mở đàm thoại giọng nói toàn màn hình"
            >
              <PhoneCall className="w-3.5 h-3.5" />
              <span className="hidden sm:inline">Gọi giọng nói AI</span>
              <span className="sm:hidden">Đàm thoại</span>
            </button>
          )}

          <button
            id="btn-refresh-chat"
            onClick={() => {
              const resetMsg: ChatMessage = {
                id: `tch-${Date.now()}`,
                sender: 'teacher',
                text: `Dạ con đây ạ! Cô bác sĩ mình cùng bắt đầu lại Ngày ${currentLesson.day} nha! Câu hôm nay là: **"${currentLesson.phrase}"** *(Đọc là: ${currentLesson.phonetics})* 🌸`,
                englishPhrase: currentLesson.phrase,
                phonetics: currentLesson.phonetics,
                timestamp: Date.now(),
                suggestedActions: [
                  'Cô đã sẵn sàng rồi con!',
                  'Cho cô nghe con đọc trước nhé',
                  'Hôm nay phòng khám có khách Tây!'
                ],
              };
              setMessages([resetMsg]);
            }}
            className="p-1.5 text-stone-400 hover:text-stone-700 rounded-lg hover:bg-stone-200/60 transition-colors cursor-pointer"
            title="Bắt đầu lại buổi trò chuyện hôm nay"
          >
            <RefreshCw className="w-4 h-4" />
          </button>
        </div>
      </div>

      {/* Messages Scroll Area */}
      <div className="flex-1 p-4 sm:p-5 overflow-y-auto space-y-4 bg-[#FAF8F5]/60">
        {messages.map((msg) => {
          const isTeacher = msg.sender === 'teacher';

          return (
            <div
              key={msg.id}
              className={`flex gap-3 ${isTeacher ? 'justify-start' : 'justify-end'} animate-fadeIn`}
            >
              {isTeacher && (
                <div className="w-9 h-9 rounded-2xl bg-amber-100 border border-amber-200 text-amber-900 flex items-center justify-center text-lg shrink-0 shadow-2xs mt-0.5">
                  👩‍🏫
                </div>
              )}

              <div
                className={`max-w-[85%] sm:max-w-[78%] rounded-2xl p-4 shadow-2xs space-y-2.5 ${
                  isTeacher
                    ? 'bg-white border border-stone-200 text-stone-800'
                    : 'bg-emerald-800 text-white rounded-tr-xs'
                }`}
              >
                {/* Sender Title */}
                <div className="flex items-center justify-between text-[11px] font-semibold opacity-75">
                  <span>{isTeacher ? 'Cô Giáo Nhỏ' : 'Cô Bác Sĩ'}</span>
                  <span>{new Date(msg.timestamp).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })}</span>
                </div>

                {/* Message Content */}
                <div className="text-sm sm:text-base leading-relaxed whitespace-pre-line">
                  {msg.text}
                </div>

                {/* Audio playback button if teacher introduces English phrase */}
                {isTeacher && msg.englishPhrase && (
                  <div className="pt-2 border-t border-stone-100 flex flex-wrap items-center gap-2">
                    <button
                      id={`btn-play-msg-${msg.id}`}
                      onClick={() => handlePlayMessageAudio(msg.englishPhrase, 1.0)}
                      className="flex items-center gap-1.5 px-3 py-1.5 rounded-lg bg-amber-50 hover:bg-amber-100 text-amber-900 font-semibold text-xs transition-colors cursor-pointer border border-amber-200"
                    >
                      <Volume2 className="w-3.5 h-3.5 text-amber-700" />
                      <span>Nghe đọc câu này</span>
                    </button>
                    <button
                      id={`btn-play-slow-msg-${msg.id}`}
                      onClick={() => handlePlayMessageAudio(msg.englishPhrase, 0.7)}
                      className="flex items-center gap-1 px-2.5 py-1.5 rounded-lg bg-stone-100 hover:bg-stone-200 text-stone-700 text-xs transition-colors cursor-pointer"
                    >
                      <span>Nghe thật chậm</span>
                    </button>
                  </div>
                )}
              </div>

              {!isTeacher && (
                <div className="w-9 h-9 rounded-2xl bg-emerald-900 text-white flex items-center justify-center text-lg shrink-0 shadow-2xs mt-0.5">
                  🩺
                </div>
              )}
            </div>
          );
        })}

        {/* Loading Bubble */}
        {isLoading && (
          <div className="flex gap-3 justify-start animate-fadeIn">
            <div className="w-9 h-9 rounded-2xl bg-amber-100 border border-amber-200 text-amber-900 flex items-center justify-center text-lg shrink-0">
              👩‍🏫
            </div>
            <div className="bg-white border border-stone-200 rounded-2xl p-4 shadow-2xs flex items-center gap-2 text-stone-500 text-sm">
              <span className="w-2 h-2 rounded-full bg-amber-600 animate-bounce"></span>
              <span className="w-2 h-2 rounded-full bg-amber-600 animate-bounce delay-100"></span>
              <span className="w-2 h-2 rounded-full bg-amber-600 animate-bounce delay-200"></span>
              <span className="ml-1 text-xs">Cô Giáo Nhỏ đang chuẩn bị câu trả lời cho cô...</span>
            </div>
          </div>
        )}

        <div ref={messagesEndRef} />
      </div>

      {/* Suggested Quick Tap Buttons (So the Doctor Never Gets Stuck!) */}
      {latestMessage?.suggestedActions && latestMessage.suggestedActions.length > 0 && !isLoading && (
        <div className="px-4 py-2.5 bg-stone-50 border-t border-stone-200 flex items-center gap-2 overflow-x-auto no-scrollbar">
          <span className="text-[11px] font-semibold text-stone-700 shrink-0 flex items-center gap-1">
            <Sparkles className="w-3 h-3 text-amber-700" /> Bấm nhanh:
          </span>
          {latestMessage.suggestedActions.map((suggestion, idx) => (
            <button
              key={idx}
              id={`btn-suggestion-${idx}`}
              onClick={() => handleSendMessage(suggestion)}
              className="px-3 py-1.5 rounded-full bg-white hover:bg-amber-50 text-stone-900 text-xs font-medium border border-stone-200 shadow-2xs whitespace-nowrap transition-all cursor-pointer hover:border-amber-400"
            >
              {suggestion}
            </button>
          ))}
        </div>
      )}

      {/* Speech feedback card if any */}
      {activeSpeechEvaluation && (
        <div className="px-4 py-2 bg-emerald-50 border-t border-emerald-200 text-xs text-emerald-950 flex items-center gap-2">
          <CheckCircle2 className="w-4 h-4 text-emerald-700 shrink-0" />
          <span>{activeSpeechEvaluation}</span>
        </div>
      )}

      {/* Input Bar with Microphone and Send Button */}
      <div className="p-3 sm:p-4 bg-white border-t border-stone-200 flex items-center gap-2">
        
        {/* Speak Mic button */}
        <button
          id="btn-chat-mic"
          onClick={handleVoiceRecord}
          disabled={isRecording || isLoading}
          className={`p-2.5 rounded-xl transition-all cursor-pointer ${
            isRecording
              ? 'bg-amber-700 text-white animate-pulse'
              : 'bg-amber-100 hover:bg-amber-200 text-amber-950'
          }`}
          title="Bấm mic để nói trực tiếp với Cô Giáo Nhỏ"
        >
          <Mic className="w-5 h-5" />
        </button>

        <input
          id="input-chat-doctor"
          type="text"
          value={inputText}
          onChange={(e) => setInputText(e.target.value)}
          onKeyDown={(e) => {
            if (e.key === 'Enter') handleSendMessage(inputText);
          }}
          placeholder="Nhắn tin cho Cô Giáo Nhỏ (hoặc bấm các gợi ý phía trên nha cô)..."
          className="flex-1 px-4 py-2.5 bg-stone-50 border border-stone-200 rounded-xl text-sm focus:outline-none focus:ring-2 focus:ring-amber-500 focus:bg-white text-stone-800"
        />

        <button
          id="btn-send-message"
          onClick={() => handleSendMessage(inputText)}
          disabled={!inputText.trim() || isLoading}
          className="p-2.5 rounded-xl bg-emerald-800 hover:bg-emerald-900 disabled:opacity-40 disabled:cursor-not-allowed text-white shadow-xs transition-all cursor-pointer"
          title="Gửi tin nhắn"
        >
          <Send className="w-5 h-5" />
        </button>
      </div>

    </div>
  );
};
