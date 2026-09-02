import React, { useState } from 'react';
import { X, Volume2, Mic, Sparkles, CheckCircle2, HeartHandshake, User, ArrowRight } from 'lucide-react';
import { DailyLesson } from '../types';
import {
  speakEnglish,
  evaluatePronunciationSimilarity,
  mobileSpeechRecognizer,
  unlockAudioForMobile,
} from '../utils/audio';

interface RoleplayModalProps {
  isOpen: boolean;
  onClose: () => void;
  lesson: DailyLesson;
  voiceSpeed: number;
  onRewardStar: () => void;
}

export const RoleplayModal: React.FC<RoleplayModalProps> = ({
  isOpen,
  onClose,
  lesson,
  voiceSpeed,
  onRewardStar,
}) => {
  const [isRecording, setIsRecording] = useState(false);
  const [roleplayStep, setRoleplayStep] = useState<'initial' | 'patient_spoke' | 'doctor_answered' | 'completed'>('patient_spoke');
  const [evaluation, setEvaluation] = useState<{ score: number; cheer: string; matched: boolean } | null>(null);

  if (!isOpen || !lesson.roleplayScenario) return null;

  const scenario = lesson.roleplayScenario;

  const handlePlayPatientAudio = () => {
    unlockAudioForMobile();
    speakEnglish(scenario.patientSpeech, voiceSpeed);
  };

  const handlePlayDoctorHintAudio = () => {
    unlockAudioForMobile();
    speakEnglish(scenario.expectedResponse, voiceSpeed);
  };

  const handleDoctorSubmitAnswer = () => {
    const evalResult = evaluatePronunciationSimilarity(scenario.expectedResponse, scenario.expectedResponse);
    setEvaluation(evalResult);
    setRoleplayStep('completed');
    onRewardStar();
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
        const evalResult = evaluatePronunciationSimilarity(spoken, scenario.expectedResponse);
        setEvaluation(evalResult);
        setRoleplayStep('completed');
        onRewardStar();
      },
      (err) => {
        setIsRecording(false);
        console.warn('Roleplay speech recognition fallback:', err);
        handleDoctorSubmitAnswer();
      },
      () => {
        setIsRecording(false);
      }
    );

    if (!started) {
      setIsRecording(false);
      handleDoctorSubmitAnswer();
    }
  };

  return (
    <div className="fixed inset-0 z-50 bg-stone-900/60 backdrop-blur-xs flex items-center justify-center p-3 sm:p-6 animate-fadeIn">
      <div className="bg-white w-full max-w-2xl rounded-3xl border border-rose-200 shadow-2xl flex flex-col overflow-hidden">
        
        {/* Modal Header */}
        <div className="bg-emerald-800 p-5 sm:p-6 text-white flex items-center justify-between shrink-0 border-b border-emerald-900">
          <div className="flex items-center gap-3">
            <div className="w-11 h-11 rounded-2xl bg-emerald-900/80 flex items-center justify-center text-2xl border border-emerald-700">
              🎭
            </div>
            <div>
              <h2 className="text-lg sm:text-xl font-serif font-bold tracking-wide text-amber-100">
                Đóng Vai Khám Bệnh Thực Tế
              </h2>
              <p className="text-xs sm:text-sm text-emerald-100/90">
                Thực hành nói chuyện cùng bệnh nhân quốc tế • Tự tin 100%
              </p>
            </div>
          </div>

          <button
            id="btn-close-roleplay"
            onClick={onClose}
            className="p-2 rounded-xl bg-white/10 hover:bg-white/20 text-white transition-colors cursor-pointer"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        {/* Situation Description */}
        <div className="p-4 sm:p-6 bg-[#FFFDF8] border-b border-stone-200 flex items-start gap-3">
          <span className="text-2xl">{scenario.patientAvatar}</span>
          <div>
            <h4 className="font-semibold text-stone-900 text-sm sm:text-base">
              Tình huống: {scenario.patientName}
            </h4>
            <p className="text-xs sm:text-sm text-stone-600 leading-relaxed mt-0.5">
              {scenario.situation}
            </p>
          </div>
        </div>

        {/* Dialogue Interaction Container */}
        <div className="p-4 sm:p-6 space-y-5 flex-1 overflow-y-auto bg-stone-50/50">
          
          {/* Patient Dialogue Bubble */}
          <div className="flex items-start gap-3">
            <div className="w-10 h-10 rounded-2xl bg-stone-100 border border-stone-300 text-stone-900 flex items-center justify-center text-xl shrink-0 shadow-2xs">
              {scenario.patientAvatar}
            </div>
            <div className="bg-white border border-stone-200 rounded-2xl p-4 shadow-2xs space-y-2 flex-1">
              <div className="flex items-center justify-between">
                <span className="text-xs font-bold text-stone-800">{scenario.patientName} nói:</span>
                <button
                  id="btn-play-patient-speech"
                  onClick={handlePlayPatientAudio}
                  className="flex items-center gap-1 text-xs text-emerald-800 bg-emerald-50 hover:bg-emerald-100 px-2.5 py-1 rounded-lg font-semibold transition-colors cursor-pointer border border-emerald-200"
                >
                  <Volume2 className="w-3.5 h-3.5" />
                  <span>Bấm nghe</span>
                </button>
              </div>

              <div className="font-serif font-bold text-stone-900 text-base sm:text-lg">
                "{scenario.patientSpeech}"
              </div>
              <div className="text-xs text-stone-600 italic">
                👉 Nghĩa là: "{scenario.patientSpeechVi}"
              </div>
            </div>
          </div>

          {/* Doctor Hint & Response Area */}
          <div className="bg-white border border-stone-200 rounded-2xl p-5 shadow-xs space-y-4">
            <div className="flex items-center justify-between">
              <span className="text-xs font-bold text-emerald-950 flex items-center gap-1.5">
                <span>🩺 Lời đáp của Bác sĩ:</span>
              </span>
              <button
                id="btn-play-hint-speech"
                onClick={handlePlayDoctorHintAudio}
                className="flex items-center gap-1 text-xs text-amber-900 bg-amber-50 hover:bg-amber-100 px-2.5 py-1 rounded-lg font-semibold transition-colors cursor-pointer border border-amber-200"
              >
                <Volume2 className="w-3.5 h-3.5" />
                <span>Nghe mẫu</span>
              </button>
            </div>

            {/* Target Response with Phonetics */}
            <div className="p-3.5 bg-[#FFFDF8] border border-amber-200 rounded-xl text-center space-y-1">
              <div className="font-serif font-bold text-stone-900 text-lg sm:text-xl">
                "{scenario.expectedResponse}"
              </div>
              <div className="text-xs sm:text-sm font-semibold text-amber-900">
                (Đọc là: {scenario.expectedResponsePhonetics})
              </div>
            </div>

            <p className="text-xs text-stone-500 italic">
              💡 Gợi ý của Cô Giáo Nhỏ: {scenario.hint}
            </p>

            {/* Action Buttons */}
            {roleplayStep !== 'completed' ? (
              <div className="flex flex-wrap items-center justify-center gap-3 pt-2">
                <button
                  id="btn-roleplay-voice-mic"
                  onClick={handleVoiceRecord}
                  disabled={isRecording}
                  className={`flex items-center gap-2 px-5 py-2.5 rounded-xl font-semibold text-sm transition-all cursor-pointer ${
                    isRecording
                      ? 'bg-amber-700 text-white animate-pulse'
                      : 'bg-emerald-800 hover:bg-emerald-900 text-white shadow-xs'
                  }`}
                >
                  <Mic className={`w-4 h-4 ${isRecording ? 'animate-spin' : ''}`} />
                  <span>{isRecording ? 'Đang lắng nghe cô...' : 'Bấm mic để nói câu này'}</span>
                </button>

                <button
                  id="btn-roleplay-tap-answer"
                  onClick={handleDoctorSubmitAnswer}
                  className="px-4 py-2.5 rounded-xl bg-amber-50 hover:bg-amber-100 text-amber-950 text-xs sm:text-sm font-semibold border border-amber-200 transition-colors cursor-pointer"
                >
                  Cô đã đọc nhẩm xong rồi!
                </button>
              </div>
            ) : (
              <div className="p-4 rounded-xl bg-emerald-50 border border-emerald-300 space-y-2 animate-fadeIn">
                <div className="flex items-center gap-2 text-emerald-950 font-bold text-sm">
                  <CheckCircle2 className="w-5 h-5 text-emerald-700" />
                  <span>Cô Giáo Nhỏ chúc mừng cô bác sĩ! 🎉</span>
                  <span className="text-xs bg-amber-100 text-amber-950 px-2 py-0.5 rounded-full font-bold border border-amber-200">
                    +1 Ngôi sao ⭐
                  </span>
                </div>
                <p className="text-xs sm:text-sm text-emerald-950 leading-relaxed">
                  {evaluation?.cheer || 'Cô phản xạ rất xuất sắc! Người bệnh cảm nhận được sự tận tâm và am hiểu của cô ngay lập tức! 🌸'}
                </p>
                <div className="pt-2 flex justify-end">
                  <button
                    id="btn-finish-roleplay"
                    onClick={onClose}
                    className="px-4 py-2 rounded-xl bg-emerald-800 hover:bg-emerald-900 text-white text-xs font-semibold shadow-xs transition-colors cursor-pointer"
                  >
                    Tiếp tục học bài
                  </button>
                </div>
              </div>
            )}
          </div>

        </div>

      </div>
    </div>
  );
};
