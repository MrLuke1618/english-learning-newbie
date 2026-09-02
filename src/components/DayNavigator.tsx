import React from 'react';
import { ChevronLeft, ChevronRight, Sparkles, Award, PhoneCall, HeartHandshake, CheckCircle2 } from 'lucide-react';
import { DailyLesson, DoctorProfile } from '../types';
import { PHASES } from '../data/curriculum';

interface DayNavigatorProps {
  currentLesson: DailyLesson;
  profile: DoctorProfile;
  onPrevDay: () => void;
  onNextDay: () => void;
  hasPrev: boolean;
  hasNext: boolean;
  onOpenRoleplay: () => void;
  onOpenCelebration: () => void;
  onOpenVoiceCall: () => void;
}

export const DayNavigator: React.FC<DayNavigatorProps> = ({
  currentLesson,
  profile,
  onPrevDay,
  onNextDay,
  hasPrev,
  hasNext,
  onOpenRoleplay,
  onOpenCelebration,
  onOpenVoiceCall,
}) => {
  const currentPhase = PHASES.find((p) => p.phase === currentLesson.phase) || PHASES[0];
  const isCompleted = profile.completedDays.includes(currentLesson.day);

  return (
    <div className="bg-white rounded-2xl border border-stone-200/90 shadow-2xs p-4 sm:p-5 flex flex-col md:flex-row items-start md:items-center justify-between gap-4">
      
      {/* Left: Day & Topic Information */}
      <div className="flex items-start gap-3.5">
        <div className="w-12 h-12 rounded-2xl bg-emerald-50 border border-emerald-200 flex flex-col items-center justify-center shrink-0 text-emerald-900 shadow-2xs">
          <span className="text-[10px] font-semibold text-emerald-700 uppercase tracking-wider">Ngày</span>
          <span className="text-xl font-serif font-black leading-tight">{currentLesson.day}</span>
        </div>

        <div className="space-y-1">
          <div className="flex flex-wrap items-center gap-2">
            <span className="text-xs font-semibold px-2.5 py-0.5 rounded-full bg-emerald-100/70 text-emerald-900 border border-emerald-200/80">
              Giai đoạn {currentLesson.phase}: {currentPhase.name}
            </span>
            {isCompleted ? (
              <span className="inline-flex items-center gap-1 text-[11px] font-semibold text-emerald-800 bg-emerald-50 border border-emerald-200 px-2 py-0.5 rounded-md">
                <CheckCircle2 className="w-3 h-3 text-emerald-600" />
                Đã hoàn thành
              </span>
            ) : (
              <span className="text-[11px] font-medium text-amber-900 bg-amber-50 border border-amber-200/70 px-2 py-0.5 rounded-md">
                Chưa hoàn thành
              </span>
            )}
          </div>
          <h2 className="text-base sm:text-lg font-serif font-bold text-stone-900">
            {currentLesson.title}
          </h2>
        </div>
      </div>

      {/* Right: Quick actions & Day Switchers */}
      <div className="flex flex-wrap items-center gap-2 w-full md:w-auto justify-between md:justify-end pt-2 md:pt-0 border-t md:border-t-0 border-stone-100">
        
        {/* Quick Context Action Buttons */}
        <div className="flex items-center gap-1.5">
          <button
            id="btn-nav-roleplay"
            onClick={onOpenRoleplay}
            className="px-3 py-2 rounded-xl bg-stone-100 hover:bg-emerald-50 hover:border-emerald-200 text-stone-700 hover:text-emerald-900 border border-stone-200 text-xs font-semibold flex items-center gap-1.5 transition-colors cursor-pointer"
            title="Thực hành tình huống phòng khám"
          >
            <HeartHandshake className="w-3.5 h-3.5 text-emerald-700" />
            <span className="hidden sm:inline">Đóng vai</span>
          </button>

          <button
            id="btn-nav-celebrate"
            onClick={onOpenCelebration}
            className="px-3 py-2 rounded-xl bg-amber-50 hover:bg-amber-100 text-amber-900 border border-amber-200 text-xs font-semibold flex items-center gap-1.5 transition-colors cursor-pointer"
            title="Xem lời chúc và động viên từ Cô Giáo Nhỏ AI"
          >
            <Award className="w-3.5 h-3.5 text-amber-600" />
            <span className="hidden sm:inline">Lời chúc AI</span>
          </button>

          <button
            id="btn-nav-call"
            onClick={onOpenVoiceCall}
            className="px-3 py-2 rounded-xl bg-emerald-800 hover:bg-emerald-900 text-white text-xs font-semibold flex items-center gap-1.5 shadow-2xs transition-colors cursor-pointer"
            title="Đàm thoại trực tiếp bằng giọng nói"
          >
            <PhoneCall className="w-3.5 h-3.5 text-emerald-200 animate-pulse" />
            <span>Gọi AI</span>
          </button>
        </div>

        {/* Day Previous / Next Navigator */}
        <div className="flex items-center gap-1 bg-stone-100 p-1 rounded-xl border border-stone-200">
          <button
            id="btn-nav-prev-day"
            onClick={onPrevDay}
            disabled={!hasPrev}
            className={`p-1.5 rounded-lg transition-colors ${
              hasPrev
                ? 'text-stone-700 hover:bg-white hover:text-stone-900 cursor-pointer shadow-2xs'
                : 'text-stone-300 cursor-not-allowed'
            }`}
            title="Ngày học trước"
          >
            <ChevronLeft className="w-4 h-4" />
          </button>
          
          <span className="text-xs font-bold text-stone-700 px-1.5">
            {currentLesson.day}/50
          </span>

          <button
            id="btn-nav-next-day"
            onClick={onNextDay}
            disabled={!hasNext}
            className={`p-1.5 rounded-lg transition-colors ${
              hasNext
                ? 'text-stone-700 hover:bg-white hover:text-stone-900 cursor-pointer shadow-2xs'
                : 'text-stone-300 cursor-not-allowed'
            }`}
            title="Ngày học kế tiếp"
          >
            <ChevronRight className="w-4 h-4" />
          </button>
        </div>

      </div>

    </div>
  );
};
