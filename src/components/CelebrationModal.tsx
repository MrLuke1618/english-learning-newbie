import React, { useState } from 'react';
import { Sparkles, X, Volume2, Award, Heart, RefreshCw, Flame, UserCheck, CheckCircle2 } from 'lucide-react';
import { DoctorProfile, DailyLesson } from '../types';

export interface CongratulationData {
  doctorTitle: string;
  consecutiveDays: number;
  headline: string;
  message: string;
  verse?: string;
  encouragement?: string;
}

interface CelebrationModalProps {
  isOpen: boolean;
  onClose: () => void;
  profile: DoctorProfile;
  lesson: DailyLesson;
  congratulationData: CongratulationData | null;
  isLoading: boolean;
  onUpdateDoctorName: (newName: string) => void;
  onRegenerate: () => void;
}

export const CelebrationModal: React.FC<CelebrationModalProps> = ({
  isOpen,
  onClose,
  profile,
  lesson,
  congratulationData,
  isLoading,
  onUpdateDoctorName,
  onRegenerate,
}) => {
  const [isEditingName, setIsEditingName] = useState(false);
  const [tempName, setTempName] = useState(profile.name);
  const [isSpeaking, setIsSpeaking] = useState(false);

  if (!isOpen) return null;

  const handleSpeakCongratulation = () => {
    if (!congratulationData) return;
    if ('speechSynthesis' in window) {
      window.speechSynthesis.cancel();
      const textToSpeak = `${congratulationData.headline}. ${congratulationData.message}. ${congratulationData.verse || ''}. ${congratulationData.encouragement || ''}`;
      const utterance = new SpeechSynthesisUtterance(textToSpeak);
      utterance.lang = 'vi-VN';
      utterance.rate = profile.voiceSpeed || 0.85;
      utterance.onstart = () => setIsSpeaking(true);
      utterance.onend = () => setIsSpeaking(false);
      utterance.onerror = () => setIsSpeaking(false);
      window.speechSynthesis.speak(utterance);
    }
  };

  const handleSaveName = (e: React.FormEvent) => {
    e.preventDefault();
    if (tempName.trim()) {
      onUpdateDoctorName(tempName.trim());
      setIsEditingName(false);
    }
  };

  const streak = profile.completedDays.length || 1;

  return (
    <div
      id="modal-ai-celebration"
      className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-stone-900/60 backdrop-blur-xs animate-fadeIn"
    >
      <div className="bg-white w-full max-w-2xl rounded-3xl border border-amber-200 shadow-2xl flex flex-col overflow-hidden relative">
        
        {/* Decorative Top Accent Ribbon */}
        <div className="bg-linear-to-r from-emerald-800 via-amber-700 to-emerald-900 p-6 text-white text-center relative overflow-hidden">
          {/* Subtle star particle accents */}
          <div className="absolute top-2 left-6 text-amber-200 opacity-60 text-lg animate-bounce">✨</div>
          <div className="absolute bottom-2 right-8 text-amber-200 opacity-60 text-xl animate-pulse">⭐</div>
          <div className="absolute top-4 right-12 text-emerald-300 opacity-50 text-sm">🌿</div>

          {/* Close button */}
          <button
            id="btn-close-celebration-modal"
            onClick={() => {
              if ('speechSynthesis' in window) window.speechSynthesis.cancel();
              onClose();
            }}
            className="absolute top-4 right-4 p-2 rounded-full bg-black/20 hover:bg-black/30 text-white/90 hover:text-white transition-colors cursor-pointer min-h-[40px] min-w-[40px] flex items-center justify-center"
            title="Đóng lại"
          >
            <X className="w-5 h-5" />
          </button>

          {/* Badge & Trophy Avatar */}
          <div className="inline-flex items-center justify-center w-16 h-16 rounded-3xl bg-white/15 backdrop-blur-md border border-white/30 shadow-md mb-2">
            <span className="text-3xl">🏆</span>
          </div>

          <div className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full bg-amber-500/30 border border-amber-300/40 text-amber-100 text-xs font-semibold mb-2">
            <Flame className="w-3.5 h-3.5 text-amber-300 fill-amber-300" />
            <span>Chuỗi {congratulationData?.consecutiveDays || streak} Ngày Học Liên Tiếp</span>
          </div>

          <h2 className="font-serif font-bold text-xl sm:text-2xl text-amber-100 tracking-wide leading-snug">
            {isLoading ? 'Cô Giáo Nhỏ Đang Viết Lời Chúc Riêng Cho Cô...' : (congratulationData?.headline || 'Chúc Mừng Cô Bác Sĩ!')}
          </h2>
          <p className="text-xs sm:text-sm text-emerald-100/90 mt-1">
            Ghi nhận thành tích học tiếng Anh Đông Y • Ngày {lesson.day}
          </p>
        </div>

        {/* Content Body */}
        <div className="p-5 sm:p-7 space-y-5 overflow-y-auto max-h-[65vh] bg-[#FFFDF8]">
          
          {/* Doctor Name Tag & Personalized Switcher */}
          <div className="flex items-center justify-between bg-stone-100/80 p-3 rounded-2xl border border-stone-200">
            <div className="flex items-center gap-2.5">
              <div className="w-8 h-8 rounded-full bg-emerald-800 text-white flex items-center justify-center text-sm font-bold">
                🩺
              </div>
              <div>
                <div className="text-[11px] text-stone-500 font-medium">Người nhận lời chúc</div>
                <div className="text-sm font-serif font-bold text-emerald-950">
                  {profile.name}
                </div>
              </div>
            </div>

            {isEditingName ? (
              <form onSubmit={handleSaveName} className="flex items-center gap-1.5">
                <input
                  id="input-edit-doctor-name"
                  type="text"
                  value={tempName}
                  onChange={(e) => setTempName(e.target.value)}
                  placeholder="Nhập tên cô (vd: Bác sĩ Lan)..."
                  className="px-2.5 py-1 text-xs border border-amber-400 bg-white rounded-lg focus:outline-none focus:ring-1 focus:ring-amber-500 text-stone-800"
                  autoFocus
                />
                <button
                  type="submit"
                  className="px-2.5 py-1 bg-emerald-800 text-white text-xs font-semibold rounded-lg hover:bg-emerald-900 transition-colors"
                >
                  Lưu
                </button>
                <button
                  type="button"
                  onClick={() => setIsEditingName(false)}
                  className="px-2 py-1 bg-stone-200 text-stone-700 text-xs rounded-lg hover:bg-stone-300"
                >
                  Hủy
                </button>
              </form>
            ) : (
              <button
                id="btn-edit-doctor-name"
                onClick={() => setIsEditingName(true)}
                className="text-xs text-amber-900 hover:text-amber-950 font-semibold underline underline-offset-2 flex items-center gap-1 cursor-pointer"
              >
                <UserCheck className="w-3.5 h-3.5 text-amber-800" />
                <span>Đổi tên cô</span>
              </button>
            )}
          </div>

          {/* Loading Skeleton */}
          {isLoading && (
            <div className="space-y-3 py-6 text-center">
              <RefreshCw className="w-8 h-8 text-amber-600 animate-spin mx-auto" />
              <p className="text-sm font-serif text-stone-700 font-medium">
                Cô Giáo Nhỏ đang suy nghĩ những lời chúc mừng ấm áp và trân trọng nhất gửi đến {profile.name}...
              </p>
              <div className="flex justify-center gap-2 text-xs text-stone-400">
                <span>🩺 Đông Y</span> • <span>⭐ {streak} ngày bền bỉ</span> • <span>🌸 Tiếng Anh ân cần</span>
              </div>
            </div>
          )}

          {/* Main AI Congratulatory Card */}
          {!isLoading && congratulationData && (
            <div className="space-y-4">
              {/* Message Box */}
              <div className="bg-white rounded-2xl p-5 border border-amber-200/80 shadow-xs relative space-y-3">
                <div className="flex items-center gap-2 text-xs font-bold text-amber-900">
                  <span className="text-lg">💌</span>
                  <span>Tâm tình từ Cô Giáo Nhỏ AI gửi đến {congratulationData.doctorTitle}:</span>
                </div>

                <p className="text-stone-800 text-sm sm:text-base leading-relaxed font-sans">
                  {congratulationData.message}
                </p>

                {/* Poetic Verse Box */}
                {congratulationData.verse && (
                  <div className="p-3.5 bg-amber-50/90 rounded-xl border border-amber-200 text-center">
                    <p className="font-serif italic font-semibold text-amber-950 text-sm sm:text-base">
                      {congratulationData.verse}
                    </p>
                  </div>
                )}

                {/* Gentle Encouragement */}
                {congratulationData.encouragement && (
                  <div className="text-xs text-stone-600 flex items-start gap-2 pt-1 border-t border-stone-100">
                    <Heart className="w-4 h-4 text-rose-500 fill-rose-500 shrink-0 mt-0.5" />
                    <span>{congratulationData.encouragement}</span>
                  </div>
                )}
              </div>

              {/* Today's Accomplishment Capsule */}
              <div className="bg-emerald-50 rounded-2xl p-4 border border-emerald-200 flex flex-col sm:flex-row items-start sm:items-center justify-between gap-3">
                <div className="space-y-0.5">
                  <div className="text-[11px] font-semibold text-emerald-800">
                    Câu tiếng Anh đã làm chủ hôm nay:
                  </div>
                  <div className="font-serif font-bold text-emerald-950 text-base">
                    "{lesson.phrase}"
                  </div>
                  <div className="text-xs text-stone-600">
                    (Phiên âm: <strong className="text-amber-900">{lesson.phonetics}</strong> - {lesson.meaning})
                  </div>
                </div>

                <div className="flex items-center gap-1.5 px-3 py-1.5 bg-white rounded-xl border border-emerald-300 text-emerald-900 font-bold text-xs shrink-0">
                  <CheckCircle2 className="w-4 h-4 text-emerald-700" />
                  <span>+1 Ngôi Sao ⭐</span>
                </div>
              </div>
            </div>
          )}

          {/* Action Buttons */}
          <div className="flex flex-col sm:flex-row items-center justify-between gap-3 pt-2">
            
            {/* Audio Speech Button */}
            <button
              id="btn-speak-ai-congratulation"
              onClick={handleSpeakCongratulation}
              disabled={isLoading || !congratulationData}
              className={`w-full sm:w-auto flex items-center justify-center gap-2 px-5 py-3 rounded-2xl text-xs sm:text-sm font-semibold transition-all cursor-pointer min-h-[44px] ${
                isSpeaking
                  ? 'bg-amber-700 text-white animate-pulse'
                  : 'bg-amber-600 hover:bg-amber-700 text-white shadow-xs'
              }`}
            >
              <Volume2 className={`w-4 h-4 ${isSpeaking ? 'animate-bounce' : ''}`} />
              <span>{isSpeaking ? 'Đang đọc cho cô nghe...' : 'Bấm nghe Cô Giáo đọc chúc mừng'}</span>
            </button>

            <div className="flex items-center gap-2 w-full sm:w-auto">
              {/* Regenerate custom AI message */}
              <button
                id="btn-regenerate-ai-congratulation"
                onClick={onRegenerate}
                disabled={isLoading}
                className="flex-1 sm:flex-none flex items-center justify-center gap-1.5 px-4 py-3 rounded-2xl bg-white border border-stone-300 hover:bg-stone-100 text-stone-700 text-xs sm:text-sm font-medium transition-colors cursor-pointer min-h-[44px]"
                title="Tạo lời chúc mới"
              >
                <RefreshCw className={`w-3.5 h-3.5 ${isLoading ? 'animate-spin' : ''}`} />
                <span>Viết lời chúc khác</span>
              </button>

              {/* Done / Continue Button */}
              <button
                id="btn-finish-celebration"
                onClick={() => {
                  if ('speechSynthesis' in window) window.speechSynthesis.cancel();
                  onClose();
                }}
                className="flex-1 sm:flex-none flex items-center justify-center px-5 py-3 rounded-2xl bg-emerald-800 hover:bg-emerald-900 text-white text-xs sm:text-sm font-bold shadow-xs transition-colors cursor-pointer min-h-[44px]"
              >
                Tiếp tục học 🌸
              </button>
            </div>
          </div>

        </div>

      </div>
    </div>
  );
};
