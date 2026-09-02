import React from 'react';
import { BookOpen, Sparkles, Volume2, Stethoscope, PhoneCall, MessageSquare, TrendingUp, Compass, Award } from 'lucide-react';
import { DoctorProfile } from '../types';

export type MainTabType = 'lesson' | 'chat' | 'handbook' | 'curriculum' | 'progress';

interface HeaderProps {
  profile: DoctorProfile;
  activeTab: MainTabType;
  onSelectTab: (tab: MainTabType) => void;
  onChangeSpeed: (speed: number) => void;
  onOpenCelebration?: () => void;
  onOpenVoiceCall?: () => void;
}

export const Header: React.FC<HeaderProps> = ({
  profile,
  activeTab,
  onSelectTab,
  onChangeSpeed,
  onOpenCelebration,
  onOpenVoiceCall,
}) => {
  const navTabs: { id: MainTabType; label: string; icon: React.ReactNode; badge?: string }[] = [
    { id: 'lesson', label: 'Bài học', icon: <BookOpen className="w-4 h-4" /> },
    { id: 'chat', label: 'Cô Giáo Nhỏ AI', icon: <MessageSquare className="w-4 h-4" /> },
    { id: 'handbook', label: 'Sổ tay Đông y', icon: <Stethoscope className="w-4 h-4" /> },
    { id: 'curriculum', label: 'Lộ trình 50 ngày', icon: <Compass className="w-4 h-4" /> },
    { id: 'progress', label: 'Tiến độ', icon: <TrendingUp className="w-4 h-4" /> },
  ];

  return (
    <header className="sticky top-0 z-30 bg-[#FAF8F5]/95 backdrop-blur-md border-b border-stone-200 shadow-2xs">
      
      {/* Primary Bar */}
      <div className="max-w-6xl mx-auto px-4 sm:px-6 h-16 sm:h-18 flex items-center justify-between gap-3">
        
        {/* Left: Brand Identity */}
        <div
          onClick={() => onSelectTab('lesson')}
          className="flex items-center gap-3 cursor-pointer select-none group shrink-0"
        >
          <div className="relative w-10 h-10 sm:w-11 sm:h-11 rounded-2xl bg-emerald-800 p-0.5 shadow-2xs flex items-center justify-center group-hover:scale-105 transition-transform">
            <div className="w-full h-full bg-white rounded-[14px] flex items-center justify-center text-xl sm:text-2xl">
              👩‍🏫
            </div>
            <span
              className="absolute -bottom-1 -right-1 w-3.5 h-3.5 bg-emerald-600 rounded-full border-2 border-white flex items-center justify-center text-[8px] text-white font-bold"
              title="Cô Giáo Nhỏ đang trực tuyến"
            >
              ✓
            </span>
          </div>

          <div>
            <div className="flex items-center gap-2">
              <h1 className="font-serif font-bold text-base sm:text-lg text-stone-900 tracking-tight leading-none">
                Cô Giáo Nhỏ
              </h1>
              <span className="hidden xl:inline-block text-[10px] font-sans font-semibold px-2 py-0.5 rounded-full bg-emerald-50 text-emerald-800 border border-emerald-200">
                Tiếng Anh Bác sĩ Đông y
              </span>
            </div>
            <p className="text-[11px] sm:text-xs text-stone-500 mt-0.5 flex items-center gap-1.5">
              <span>Đồng hành:</span>
              <button
                id="btn-header-doctor-name"
                onClick={(e) => {
                  e.stopPropagation();
                  onOpenCelebration?.();
                }}
                className="font-bold text-emerald-950 hover:underline cursor-pointer flex items-center gap-0.5"
                title="Bấm để đổi tên hoặc xem thành tích"
              >
                <span>{profile.name}</span>
                <span className="text-[9px] text-stone-400">✏️</span>
              </button>
            </p>
          </div>
        </div>

        {/* Center: Desktop Navigation Tabs */}
        <nav className="hidden md:flex items-center gap-1 bg-stone-100/90 p-1 rounded-2xl border border-stone-200/80">
          {navTabs.map((tab) => {
            const isActive = activeTab === tab.id;
            return (
              <button
                key={tab.id}
                id={`tab-nav-${tab.id}`}
                onClick={() => onSelectTab(tab.id)}
                className={`flex items-center gap-1.5 px-3 py-1.5 rounded-xl text-xs font-semibold transition-all cursor-pointer ${
                  isActive
                    ? 'bg-white text-emerald-950 shadow-2xs font-bold'
                    : 'text-stone-600 hover:text-stone-900 hover:bg-stone-200/50'
                }`}
              >
                <span className={isActive ? 'text-emerald-700' : 'text-stone-400'}>
                  {tab.icon}
                </span>
                <span>{tab.label}</span>
              </button>
            );
          })}
        </nav>

        {/* Right: Quick Tools & Call CTA */}
        <div className="flex items-center gap-2 sm:gap-2.5">
          
          {/* Star & Streak Chip */}
          <button
            id="btn-header-stars"
            onClick={onOpenCelebration}
            className="flex items-center gap-1.5 px-2.5 py-1.5 bg-amber-50/90 hover:bg-amber-100 border border-amber-200/80 rounded-xl text-amber-950 text-xs font-semibold transition-colors cursor-pointer"
            title="Bấm xem lời chúc mừng và sao tích lũy"
          >
            <Sparkles className="w-3.5 h-3.5 text-amber-600 fill-amber-500" />
            <span>{profile.stars}⭐</span>
            <span className="text-stone-300 hidden sm:inline">•</span>
            <span className="text-emerald-800 font-bold hidden sm:inline">N.{profile.currentDay}</span>
          </button>

          {/* Audio Speed Selector */}
          <div className="hidden lg:flex items-center gap-0.5 bg-stone-100 p-0.5 rounded-xl border border-stone-200 text-[11px]">
            <Volume2 className="w-3 h-3 text-stone-400 ml-1.5 mr-0.5" />
            <button
              id="btn-speed-07"
              onClick={() => onChangeSpeed(0.72)}
              className={`px-2 py-1 rounded-lg font-medium transition-all ${
                profile.voiceSpeed <= 0.75
                  ? 'bg-white text-emerald-950 font-bold shadow-2xs'
                  : 'text-stone-500 hover:text-stone-800'
              }`}
              title="Phát âm chậm rõ từng chữ"
            >
              0.7x
            </button>
            <button
              id="btn-speed-085"
              onClick={() => onChangeSpeed(0.85)}
              className={`px-2 py-1 rounded-lg font-medium transition-all ${
                profile.voiceSpeed > 0.75
                  ? 'bg-white text-emerald-950 font-bold shadow-2xs'
                  : 'text-stone-500 hover:text-stone-800'
              }`}
              title="Phát âm chuẩn"
            >
              0.85x
            </button>
          </div>

          {/* Voice Call Button */}
          {onOpenVoiceCall && (
            <button
              id="btn-header-voice-call"
              onClick={onOpenVoiceCall}
              className="px-3 py-1.5 sm:px-3.5 sm:py-2 rounded-xl bg-amber-600 hover:bg-amber-700 active:scale-95 text-white font-bold text-xs sm:text-sm flex items-center gap-1.5 shadow-xs transition-all cursor-pointer"
              title="Đàm thoại trực tiếp bằng giọng nói cùng Cô Giáo Nhỏ AI"
            >
              <PhoneCall className="w-3.5 h-3.5 sm:w-4 sm:h-4 text-amber-100 animate-pulse" />
              <span>Gọi AI</span>
            </button>
          )}

        </div>

      </div>

      {/* Mobile Secondary Navigation Bar */}
      <div className="md:hidden border-t border-stone-200/80 bg-stone-50/80 px-2 py-1.5 overflow-x-auto no-scrollbar flex items-center gap-1">
        {navTabs.map((tab) => {
          const isActive = activeTab === tab.id;
          return (
            <button
              key={tab.id}
              id={`tab-mobile-nav-${tab.id}`}
              onClick={() => onSelectTab(tab.id)}
              className={`flex items-center gap-1.5 px-3 py-1.5 rounded-xl text-xs font-semibold whitespace-nowrap transition-all cursor-pointer shrink-0 ${
                isActive
                  ? 'bg-emerald-800 text-white shadow-2xs font-bold'
                  : 'bg-white text-stone-600 border border-stone-200/60'
              }`}
            >
              <span>{tab.icon}</span>
              <span>{tab.label}</span>
            </button>
          );
        })}
      </div>

    </header>
  );
};
