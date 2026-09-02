import React, { useState } from 'react';
import { CheckCircle2, ChevronRight, Sparkles, BookOpen, Star, Stethoscope, ArrowRight } from 'lucide-react';
import { PHASES, CURRICULUM_LESSONS } from '../data/curriculum';
import { DailyLesson } from '../types';

interface CurriculumViewProps {
  currentDay: number;
  completedDays: number[];
  onSelectDay: (day: number) => void;
}

export const CurriculumView: React.FC<CurriculumViewProps> = ({
  currentDay,
  completedDays,
  onSelectDay,
}) => {
  const [activePhaseTab, setActivePhaseTab] = useState<number>(1);

  const currentPhaseData = PHASES.find((p) => p.phase === activePhaseTab) || PHASES[0];
  const phaseLessons = CURRICULUM_LESSONS.filter((l) => l.phase === activePhaseTab);

  return (
    <div className="space-y-5">
      
      {/* Overview Banner */}
      <div className="bg-white rounded-3xl border border-stone-200 p-5 sm:p-6 shadow-xs space-y-4">
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
          <div>
            <h2 className="font-serif font-bold text-stone-900 text-lg sm:text-xl flex items-center gap-2">
              <span className="text-emerald-800">🗺️</span>
              <span>Lộ Trình Tiếng Anh 50+ Ngày Dành Cho Bác Sĩ Đông Y</span>
            </h2>
            <p className="text-xs sm:text-sm text-stone-500 mt-0.5">
              Từ con số 0 đến tự tin đón tiếp, bắt mạch, châm cứu và dặn dò khách quốc tế
            </p>
          </div>

          <div className="text-xs font-semibold px-3 py-1.5 rounded-full bg-amber-50 text-amber-900 border border-amber-200 self-start sm:self-auto">
            Đã hoàn thành: <strong>{completedDays.length}/50 ngày</strong>
          </div>
        </div>

        {/* Phase Navigation Tabs */}
        <div className="pt-2 border-t border-stone-100 flex items-center gap-2 overflow-x-auto pb-1 no-scrollbar">
          {PHASES.map((p) => {
            const isSelected = activePhaseTab === p.phase;
            const phaseCompletedCount = CURRICULUM_LESSONS.filter(
              (l) => l.phase === p.phase && completedDays.includes(l.day)
            ).length;

            return (
              <button
                key={p.phase}
                id={`btn-curric-tab-phase-${p.phase}`}
                onClick={() => setActivePhaseTab(p.phase)}
                className={`flex items-center gap-2 px-3.5 py-2 rounded-xl text-xs sm:text-sm font-semibold whitespace-nowrap transition-all cursor-pointer ${
                  isSelected
                    ? 'bg-emerald-800 text-white shadow-2xs'
                    : 'bg-stone-100 text-stone-700 hover:bg-stone-200/80 border border-stone-200/60'
                }`}
              >
                <span>{p.badge.split(' ')[0]}</span>
                <span>GĐ {p.phase}</span>
                <span className="text-[11px] opacity-85 hidden sm:inline">
                  ({phaseCompletedCount}/10 ngày)
                </span>
              </button>
            );
          })}
        </div>
      </div>

      {/* Phase Info Box */}
      <div className="bg-amber-50/80 rounded-2xl border border-amber-200/80 p-4 sm:p-5 flex flex-col sm:flex-row items-start sm:items-center justify-between gap-3">
        <div>
          <span className="text-[11px] font-bold text-amber-900 uppercase tracking-wider">
            {currentPhaseData.badge} • {currentPhaseData.days}
          </span>
          <h3 className="font-serif font-bold text-base sm:text-lg text-amber-950 mt-0.5">
            {currentPhaseData.name}
          </h3>
          <p className="text-xs sm:text-sm text-amber-900/90 mt-1">
            {currentPhaseData.description}
          </p>
        </div>
      </div>

      {/* Lessons List for this Phase */}
      <div className="grid grid-cols-1 md:grid-cols-2 gap-3.5">
        {phaseLessons.map((l) => {
          const isCurrent = l.day === currentDay;
          const isDone = completedDays.includes(l.day);

          return (
            <div
              key={l.day}
              onClick={() => onSelectDay(l.day)}
              className={`p-4 sm:p-5 rounded-2xl border transition-all cursor-pointer flex flex-col justify-between gap-3 ${
                isCurrent
                  ? 'bg-amber-50/90 border-amber-400 shadow-sm ring-2 ring-amber-300/40'
                  : isDone
                  ? 'bg-white border-emerald-200 hover:border-emerald-300 shadow-xs'
                  : 'bg-white border-stone-200/80 hover:border-stone-300 opacity-90'
              }`}
            >
              <div className="space-y-1.5">
                <div className="flex items-center justify-between">
                  <span
                    className={`text-xs font-bold px-2.5 py-0.5 rounded-full ${
                      isCurrent
                        ? 'bg-amber-500 text-stone-950'
                        : isDone
                        ? 'bg-emerald-100 text-emerald-900'
                        : 'bg-stone-100 text-stone-600'
                    }`}
                  >
                    Ngày {l.day}
                  </span>

                  {isDone ? (
                    <span className="flex items-center gap-1 text-xs font-bold text-emerald-800">
                      <CheckCircle2 className="w-4 h-4 text-emerald-600" />
                      Đã thuộc
                    </span>
                  ) : isCurrent ? (
                    <span className="text-xs font-bold text-amber-900 flex items-center gap-1">
                      <Sparkles className="w-3.5 h-3.5 text-amber-600" />
                      Đang học hôm nay
                    </span>
                  ) : (
                    <span className="text-xs text-stone-400 font-medium">
                      Bấm để học
                    </span>
                  )}
                </div>

                <h4 className="font-serif font-bold text-stone-900 text-sm sm:text-base">
                  {l.title}
                </h4>

                <div className="p-2.5 rounded-xl bg-stone-50 border border-stone-100">
                  <div className="font-semibold text-emerald-950 text-xs sm:text-sm">
                    "{l.phrase}"
                  </div>
                  <div className="text-[11px] text-amber-800 font-mono mt-0.5">
                    🗣️ {l.phonetics}
                  </div>
                  <div className="text-[11px] text-stone-500 mt-0.5">
                    💡 {l.meaning}
                  </div>
                </div>
              </div>

              <div className="pt-2 border-t border-stone-100 flex items-center justify-between text-xs">
                <span className="text-stone-500 font-medium flex items-center gap-1">
                  <span>🎯 {l.breakdown?.length || 3} từ vựng</span>
                </span>
                <span className="text-emerald-800 font-bold flex items-center gap-1">
                  <span>Học ngày này</span>
                  <ArrowRight className="w-3.5 h-3.5" />
                </span>
              </div>
            </div>
          );
        })}
      </div>

    </div>
  );
};
