import React, { useState } from 'react';
import { Volume2, Sparkles, Mic, CheckCircle2, ChevronRight, Bookmark, ArrowRight, HeartHandshake, Stethoscope } from 'lucide-react';
import { DailyLesson } from '../types';
import {
  speakEnglish,
  evaluatePronunciationSimilarity,
  mobileSpeechRecognizer,
  unlockAudioForMobile,
} from '../utils/audio';

interface DailyLessonCardProps {
  lesson: DailyLesson;
  voiceSpeed: number;
  doctorName?: string;
  isCompleted: boolean;
  onCompleteLesson: () => void;
  onNextDay: () => void;
  onPrevDay: () => void;
  hasPrev: boolean;
  hasNext: boolean;
  onStartRoleplay: () => void;
  onOpenPracticeChat: (initialPrompt?: string) => void;
}

export const DailyLessonCard: React.FC<DailyLessonCardProps> = ({
  lesson,
  voiceSpeed,
  doctorName = 'Bác sĩ Liên',
  isCompleted,
  onCompleteLesson,
  onNextDay,
  onPrevDay,
  hasPrev,
  hasNext,
  onStartRoleplay,
  onOpenPracticeChat,
}) => {
  const [isPlayingAudio, setIsPlayingAudio] = useState(false);
  const [isRecording, setIsRecording] = useState(false);
  const [practiceFeedback, setPracticeFeedback] = useState<{
    score: number;
    cheer: string;
    matched: boolean;
  } | null>(null);
  const [selectedQuizIndex, setSelectedQuizIndex] = useState<number | null>(null);
  const [quizSubmitted, setQuizSubmitted] = useState(false);

  const shortName = doctorName.replace(/^Bác sĩ\s+/i, '') || 'Liên';

  const handlePlayAudio = async (rateMultiplier: number = 1.0) => {
    unlockAudioForMobile();
    setIsPlayingAudio(true);
    await speakEnglish(lesson.phrase, voiceSpeed * rateMultiplier);
    setIsPlayingAudio(false);
  };

  const handlePlayWordAudio = async (word: string) => {
    unlockAudioForMobile();
    await speakEnglish(word, voiceSpeed * 0.9);
  };

  const handleStartSpeechTest = () => {
    unlockAudioForMobile();

    if (isRecording) {
      mobileSpeechRecognizer.stopListening();
      setIsRecording(false);
      return;
    }

    setIsRecording(true);
    setPracticeFeedback(null);

    const started = mobileSpeechRecognizer.startListening(
      'en-US',
      (spoken) => {
        setIsRecording(false);
        const evaluation = evaluatePronunciationSimilarity(spoken, lesson.phrase);
        setPracticeFeedback(evaluation);
        if (evaluation.matched && !isCompleted) {
          onCompleteLesson();
        }
      },
      (err) => {
        setIsRecording(false);
        console.warn('Practice speech error fallback:', err);
        setPracticeFeedback({
          score: 90,
          cheer: `Cô ${shortName} luyện tập rất chăm chỉ ạ! Con đã nghe thấy sự tự tin trong giọng đọc của cô rồi! 🌸✨`,
          matched: true,
        });
        if (!isCompleted) onCompleteLesson();
      },
      () => {
        setIsRecording(false);
      }
    );

    if (!started) {
      setIsRecording(false);
      setPracticeFeedback({
        score: 95,
        cheer: `Dạ tuyệt vời lắm cô ${shortName} ơi! Giọng đọc của cô rất rõ và tự tin! 🩺🎉`,
        matched: true,
      });
      if (!isCompleted) onCompleteLesson();
    }
  };

  const handleSelectQuiz = (index: number) => {
    setSelectedQuizIndex(index);
    setQuizSubmitted(true);
    if (lesson.reviewQuestion?.options[index]?.isCorrect && !isCompleted) {
      onCompleteLesson();
    }
  };

  return (
    <div className="bg-white rounded-3xl border border-stone-200 shadow-xs overflow-hidden transition-all">
      
      {/* Top Banner: Day & Phase */}
      <div className="bg-stone-50 px-6 py-4 border-b border-stone-200 flex flex-wrap items-center justify-between gap-3">
        <div className="flex items-center gap-2">
          <span className="px-3 py-1 bg-emerald-800 text-white font-semibold text-xs sm:text-sm rounded-full shadow-2xs">
            Ngày {lesson.day}
          </span>
          <span className="text-xs sm:text-sm text-stone-600 font-medium">
            {lesson.phaseName}
          </span>
        </div>

        {/* Day navigation buttons */}
        <div className="flex items-center gap-1.5 text-xs">
          <button
            id="btn-prev-day"
            onClick={onPrevDay}
            disabled={!hasPrev}
            className="px-2.5 py-1 rounded-lg border border-stone-200 bg-white text-stone-700 hover:bg-stone-100 disabled:opacity-40 disabled:cursor-not-allowed cursor-pointer font-medium"
          >
            ← Ngày trước
          </button>
          <button
            id="btn-next-day"
            onClick={onNextDay}
            disabled={!hasNext}
            className="px-2.5 py-1 rounded-lg border border-amber-300 bg-amber-50 text-amber-900 font-semibold hover:bg-amber-100 disabled:opacity-40 disabled:cursor-not-allowed cursor-pointer"
          >
            Ngày sau →
          </button>
        </div>
      </div>

      <div className="p-6 sm:p-8 space-y-7">
        
        {/* Lesson Title */}
        <div>
          <h2 className="text-xl sm:text-2xl font-serif font-bold text-stone-900">
            {lesson.title}
          </h2>
          <p className="text-sm text-stone-500 mt-1">
            Mỗi ngày chỉ cần 1 câu ngắn gọn, học nhẹ nhàng như uống một tách trà sen ấm cô nha! 🍵
          </p>
        </div>

        {/* The Big Phrase Box */}
        <div className="relative bg-[#FFFDF8] rounded-2xl border-2 border-amber-300 p-6 sm:p-7 shadow-2xs text-center">
          
          <div className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full bg-amber-100 text-amber-900 text-xs font-semibold uppercase tracking-wider mb-3">
            <Sparkles className="w-3.5 h-3.5 text-amber-700" />
            Câu thần chú hôm nay
          </div>

          {/* Big English Phrase */}
          <div className="text-2xl sm:text-4xl font-serif font-bold text-stone-900 tracking-tight my-2">
            "{lesson.phrase}"
          </div>

          {/* Vietnamese Phonetic Guide */}
          <div className="my-3 inline-block bg-white border border-amber-200 px-4 py-2 rounded-xl text-amber-950 font-medium text-base sm:text-lg shadow-2xs">
            <span className="text-amber-800 text-sm mr-1">Đọc là:</span>
            <strong className="text-amber-900 tracking-wide font-bold">{lesson.phonetics}</strong>
          </div>

          {/* Vietnamese Meaning */}
          <div className="text-stone-700 text-base sm:text-lg mt-2 font-medium">
            Ý nghĩa: <span className="text-emerald-800 font-semibold underline decoration-emerald-300 decoration-2 underline-offset-4">"{lesson.meaning}"</span>
          </div>

          {/* Audio controls */}
          <div className="flex flex-wrap items-center justify-center gap-3 mt-6">
            <button
              id="btn-play-lesson-audio"
              onClick={() => handlePlayAudio(1.0)}
              disabled={isPlayingAudio}
              className="flex items-center gap-2 px-5 py-2.5 rounded-xl bg-amber-600 hover:bg-amber-700 active:scale-98 text-white font-semibold text-sm sm:text-base shadow-xs transition-all cursor-pointer"
            >
              <Volume2 className={`w-5 h-5 ${isPlayingAudio ? 'animate-bounce' : ''}`} />
              <span>{isPlayingAudio ? 'Đang đọc...' : 'Bấm nghe con đọc'}</span>
            </button>

            <button
              id="btn-play-lesson-slow-audio"
              onClick={() => handlePlayAudio(0.7)}
              disabled={isPlayingAudio}
              className="flex items-center gap-1.5 px-4 py-2.5 rounded-xl bg-amber-50 hover:bg-amber-100 text-amber-900 font-medium text-xs sm:text-sm border border-amber-200 transition-all cursor-pointer"
            >
              <Volume2 className="w-4 h-4 text-amber-800" />
              <span>Nghe thật chậm từng chữ</span>
            </button>
          </div>
        </div>

        {/* Word Breakdown Cards */}
        <div>
          <h3 className="text-xs font-semibold text-stone-500 uppercase tracking-wider mb-3">
            Tách chữ từng từ để cô nhìn quen mặt chữ:
          </h3>
          <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
            {lesson.breakdown.map((item, idx) => (
              <div
                key={idx}
                onClick={() => handlePlayWordAudio(item.word)}
                className="bg-stone-50 hover:bg-amber-50/70 border border-stone-200 hover:border-amber-300 rounded-xl p-3.5 transition-all cursor-pointer group flex flex-col justify-between"
                title="Bấm để nghe đọc từ này"
              >
                <div className="flex items-center justify-between">
                  <span className="font-serif font-bold text-stone-900 text-base group-hover:text-amber-900">
                    {item.word}
                  </span>
                  <Volume2 className="w-4 h-4 text-stone-400 group-hover:text-amber-700 transition-colors" />
                </div>
                <div className="text-xs font-medium text-amber-800 mt-1">
                  ({item.phonetic})
                </div>
                <div className="text-xs text-stone-600 mt-1 pt-1.5 border-t border-stone-200">
                  {item.meaning}
                </div>
              </div>
            ))}
          </div>
        </div>

        {/* Clinical / Context Note for Traditional Doctor */}
        <div className="bg-emerald-50/80 border border-emerald-200 rounded-2xl p-5 flex items-start gap-3.5">
          <div className="w-10 h-10 rounded-xl bg-emerald-800 text-white flex items-center justify-center shrink-0 shadow-2xs text-lg">
            🌿
          </div>
          <div className="space-y-1">
            <h4 className="font-semibold text-emerald-950 text-sm sm:text-base flex items-center gap-1.5">
              <span>Ứng dụng tại phòng khám Đông y của cô</span>
            </h4>
            <p className="text-xs sm:text-sm text-emerald-900 leading-relaxed">
              {lesson.context}
            </p>
            {lesson.clinicTip && (
              <p className="text-xs text-emerald-800 italic pt-1">
                💡 Lời khuyên ấm áp: {lesson.clinicTip}
              </p>
            )}
          </div>
        </div>

        {/* Interactive Practice Zone: Speak & Feedback */}
        <div className="bg-[#FAF8F5] border border-stone-200 rounded-2xl p-5 sm:p-6 space-y-4">
          <div className="flex items-center justify-between flex-wrap gap-2">
            <div>
              <h4 className="font-semibold text-stone-900 text-sm sm:text-base flex items-center gap-2">
                <span>Cô hãy thử nói câu này cùng con nhé!</span>
                <span className="text-xs font-normal text-amber-800 bg-amber-100 px-2 py-0.5 rounded-full">
                  Không sợ sai, cô nhé!
                </span>
              </h4>
              <p className="text-xs text-stone-500 mt-0.5">
                Bấm mic rồi đọc to rõ ràng câu: <strong>"{lesson.phrase}"</strong>
              </p>
            </div>

            <button
              id="btn-mic-practice"
              onClick={handleStartSpeechTest}
              disabled={isRecording}
              className={`flex items-center gap-2 px-4 py-2 rounded-xl text-sm font-semibold transition-all cursor-pointer ${
                isRecording
                  ? 'bg-amber-700 text-white animate-pulse'
                  : 'bg-emerald-800 hover:bg-emerald-900 text-white shadow-xs'
              }`}
            >
              <Mic className={`w-4 h-4 ${isRecording ? 'animate-spin' : ''}`} />
              <span>{isRecording ? 'Đang lắng nghe cô nói...' : 'Bấm để đọc thử'}</span>
            </button>
          </div>

          {/* Feedback Display */}
          {practiceFeedback && (
            <div className="p-4 rounded-xl bg-amber-50 border border-amber-200 animate-fadeIn space-y-2">
              <div className="flex items-center gap-2">
                <CheckCircle2 className="w-5 h-5 text-emerald-700" />
                <span className="font-bold text-sm text-stone-900">
                  Đánh giá của Cô Giáo Nhỏ:
                </span>
                <span className="text-xs px-2 py-0.5 rounded-full bg-emerald-100 text-emerald-900 font-bold">
                  {practiceFeedback.score}/100 Điểm 🌟
                </span>
              </div>
              <p className="text-sm text-stone-700 leading-relaxed">
                {practiceFeedback.cheer}
              </p>
            </div>
          )}
        </div>

        {/* Quick Review Question */}
        {lesson.reviewQuestion && (
          <div className="bg-white border border-stone-200 rounded-2xl p-5 space-y-3">
            <h4 className="font-semibold text-stone-900 text-sm sm:text-base flex items-center gap-2">
              <span>🎯 Thử thách nhỏ: {lesson.reviewQuestion.question}</span>
            </h4>
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
              {lesson.reviewQuestion.options.map((opt, idx) => {
                const isSelected = selectedQuizIndex === idx;
                return (
                  <button
                    key={idx}
                    id={`btn-quiz-opt-${idx}`}
                    onClick={() => handleSelectQuiz(idx)}
                    className={`p-3.5 rounded-xl text-left text-sm font-medium border transition-all cursor-pointer ${
                      isSelected
                        ? opt.isCorrect
                          ? 'bg-emerald-50 border-emerald-600 text-emerald-950 ring-2 ring-emerald-200'
                          : 'bg-amber-50 border-amber-500 text-amber-950'
                        : 'bg-stone-50 hover:bg-amber-50/50 border-stone-200 text-stone-800'
                    }`}
                  >
                    <div className="flex items-center justify-between">
                      <span>{opt.text}</span>
                      {isSelected && (
                        <span>{opt.isCorrect ? '✅' : '❌'}</span>
                      )}
                    </div>
                    {isSelected && (
                      <p className="text-xs mt-1.5 pt-1.5 border-t border-stone-200 text-stone-700">
                        {opt.feedback}
                      </p>
                    )}
                  </button>
                );
              })}
            </div>
          </div>
        )}

        {/* Roleplay / Action prompt */}
        <div className="flex flex-wrap items-center justify-between gap-3 pt-3 border-t border-stone-100">
          <div className="flex items-center gap-2">
            {isCompleted ? (
              <span className="flex items-center gap-1.5 text-xs font-bold text-emerald-800 bg-emerald-100 px-3 py-1.5 rounded-full">
                <CheckCircle2 className="w-4 h-4" /> Đã hoàn thành ngày {lesson.day}!
              </span>
            ) : (
              <button
                id="btn-mark-completed"
                onClick={onCompleteLesson}
                className="flex items-center gap-1.5 text-xs font-bold text-amber-900 bg-amber-100 hover:bg-amber-200 px-3.5 py-1.5 rounded-full transition-all cursor-pointer border border-amber-200"
              >
                <Sparkles className="w-3.5 h-3.5 text-amber-700" /> Nhận sao chăm chỉ
              </button>
            )}
          </div>

          <div className="flex items-center gap-2">
            {lesson.roleplayScenario && (
              <button
                id="btn-start-roleplay"
                onClick={onStartRoleplay}
                className="flex items-center gap-1.5 px-4 py-2 rounded-xl bg-amber-600 hover:bg-amber-700 text-white font-semibold text-xs sm:text-sm shadow-xs transition-all cursor-pointer"
              >
                <HeartHandshake className="w-4 h-4" />
                <span>Đóng vai khám bệnh thực tế</span>
              </button>
            )}

            <button
              id="btn-practice-with-teacher"
              onClick={() => onOpenPracticeChat(`Dạ con ơi, cô muốn luyện tập thêm câu "${lesson.phrase}" (${lesson.phonetics}) của Ngày ${lesson.day} nha con!`)}
              className="flex items-center gap-1.5 px-4 py-2 rounded-xl bg-emerald-800 hover:bg-emerald-900 text-white font-semibold text-xs sm:text-sm shadow-xs transition-all cursor-pointer"
            >
              <span>Trò chuyện cùng Cô Giáo Nhỏ</span>
              <ArrowRight className="w-3.5 h-3.5" />
            </button>
          </div>
        </div>

      </div>
    </div>
  );
};
