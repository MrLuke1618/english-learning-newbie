import React, { useState } from 'react';
import { X, CheckCircle2, Lock, ChevronRight, Sparkles, BookOpen, Star } from 'lucide-react';
import { PHASES, CURRICULUM_LESSONS } from '../data/curriculum';

interface CurriculumModalProps {
  isOpen: boolean;
  onClose: () => void;
  currentDay: number;
  completedDays: number[];
  onSelectDay: (day: number) => void;
}

export const CurriculumModal: React.FC<CurriculumModalProps> = ({
  isOpen,
  onClose,
  currentDay,
  completedDays,
  onSelectDay,
}) => {
  const [activePhaseTab, setActivePhaseTab] = useState<number>(1);

  if (!isOpen) return null;

  const currentPhaseData = PHASES.find((p) => p.phase === activePhaseTab) || PHASES[0];
  const phaseLessons = CURRICULUM_LESSONS.filter((l) => l.phase === activePhaseTab);

  return (
    <div className="fixed inset-0 z-50 bg-stone-900/60 backdrop-blur-xs flex items-center justify-center p-3 sm:p-6 animate-fadeIn">
      <div className="bg-white w-full max-w-4xl max-h-[90vh] rounded-3xl border border-amber-200 shadow-xl flex flex-col overflow-hidden">
        
        {/* Header */}
        <div className="bg-emerald-800 p-5 sm:p-6 text-white flex items-center justify-between shrink-0 border-b border-emerald-900">
          <div className="flex items-center gap-3">
            <div className="w-11 h-11 rounded-2xl bg-emerald-900/80 flex items-center justify-center text-2xl border border-emerald-700">
              🗺️
            </div>
            <div>
              <h2 className="text-lg sm:text-xl font-serif font-bold tracking-wide text-amber-100">
                Lộ Trình Học Tiếng Anh 50+ Ngày
              </h2>
              <p className="text-xs sm:text-sm text-emerald-100/90">
                Từ con số 0 đến tự tin khám chữa bệnh cho khách quốc tế
              </p>
            </div>
          </div>

          <button
            id="btn-close-curriculum"
            onClick={onClose}
            className="p-2 rounded-xl bg-white/10 hover:bg-white/20 text-white transition-colors cursor-pointer"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        {/* Phase Navigation Tabs */}
        <div className="p-3 sm:p-4 bg-stone-50 border-b border-stone-200 shrink-0 flex items-center gap-2 overflow-x-auto no-scrollbar">
          {PHASES.map((p) => {
            const isSelected = activePhaseTab === p.phase;
            return (
              <button
                key={p.phase}
                id={`btn-phase-${p.phase}`}
                onClick={() => setActivePhaseTab(p.phase)}
                className={`flex items-center gap-2 px-3.5 py-2 rounded-xl text-xs sm:text-sm font-semibold whitespace-nowrap transition-all cursor-pointer ${
                  isSelected
                    ? 'bg-emerald-800 text-white shadow-2xs'
                    : 'bg-white text-stone-700 border border-stone-200 hover:bg-stone-100'
                }`}
              >
                <span>{p.badge.split(' ')[0]}</span>
                <span>GĐ {p.phase}</span>
                <span className="text-[11px] opacity-80 hidden sm:inline">({p.days})</span>
              </button>
            );
          })}
        </div>

        {/* Phase Summary Banner */}
        <div className="bg-amber-50 p-4 px-6 border-b border-amber-200 shrink-0">
          <div className="flex items-center justify-between flex-wrap gap-2">
            <div>
              <h3 className="font-serif font-bold text-amber-950 text-sm sm:text-base">
                {currentPhaseData.name} ({currentPhaseData.days})
              </h3>
              <p className="text-xs text-amber-900 mt-0.5">
                {currentPhaseData.description}
              </p>
            </div>
            <span className="text-xs font-semibold px-2.5 py-1 rounded-full bg-amber-200 text-amber-950 border border-amber-300">
              {currentPhaseData.badge}
            </span>
          </div>
        </div>

        {/* Lessons List for this Phase */}
        <div className="flex-1 p-4 sm:p-6 overflow-y-auto space-y-3 bg-[#FAF8F5]">
          <div className="grid grid-cols-1 md:grid-cols-2 gap-3.5">
            {phaseLessons.map((l) => {
              const isCurrent = l.day === currentDay;
              const isDone = completedDays.includes(l.day);

              return (
                <div
                  key={l.day}
                  id={`card-curriculum-day-${l.day}`}
                  onClick={() => {
                    onSelectDay(l.day);
                    onClose();
                  }}
                  className={`p-4 rounded-2xl border transition-all cursor-pointer flex items-start justify-between gap-3 ${
                    isCurrent
                      ? 'bg-amber-50 border-amber-400 ring-2 ring-amber-300 shadow-xs'
                      : isDone
                      ? 'bg-white border-emerald-300 hover:border-emerald-400'
                      : 'bg-white border-stone-200 hover:border-amber-300'
                  }`}
                >
                  <div className="space-y-1.5 flex-1">
                    <div className="flex items-center gap-2">
                      <span className={`text-xs font-bold px-2 py-0.5 rounded-md ${
                        isCurrent
                          ? 'bg-amber-600 text-white'
                          : isDone
                          ? 'bg-emerald-100 text-emerald-900'
                          : 'bg-stone-100 text-stone-700'
                      }`}>
                        Ngày {l.day}
                      </span>
                      {isCurrent && (
                        <span className="text-[11px] font-semibold text-amber-900 bg-amber-100 px-1.5 py-0.2 rounded animate-pulse">
                          Đang học
                        </span>
                      )}
                    </div>

                    <h4 className="font-serif font-bold text-stone-900 text-sm sm:text-base">
                      "{l.phrase}"
                    </h4>

                    <p className="text-xs text-amber-800 font-semibold">
                      ({l.phonetics})
                    </p>

                    <p className="text-xs text-stone-600 pt-1 border-t border-stone-100">
                      👉 {l.meaning}
                    </p>
                  </div>

                  <div className="shrink-0 mt-1">
                    {isDone ? (
                      <CheckCircle2 className="w-5 h-5 text-emerald-700" />
                    ) : (
                      <ChevronRight className="w-5 h-5 text-stone-400" />
                    )}
                  </div>
                </div>
              );
            })}
          </div>
        </div>

        {/* Modal Footer */}
        <div className="p-4 bg-white border-t border-stone-200 flex items-center justify-between text-xs text-stone-500 shrink-0">
          <span>Cô có thể bấm vào bất kỳ ngày nào để xem lại bài học nha!</span>
          <span className="font-semibold text-emerald-800">
            Đã hoàn thành: {completedDays.length}/{CURRICULUM_LESSONS.length} ngày
          </span>
        </div>

      </div>
    </div>
  );
};
