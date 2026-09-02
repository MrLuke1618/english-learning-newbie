import React, { useState, useEffect, useMemo, useCallback } from 'react';
import { Header, MainTabType } from './components/Header';
import { DayNavigator } from './components/DayNavigator';
import { DailyLessonCard } from './components/DailyLessonCard';
import { TutorChat } from './components/TutorChat';
import { HandbookView } from './components/HandbookView';
import { CurriculumView } from './components/CurriculumView';
import { WeeklyProgressChart, DailyVocabularyData } from './components/WeeklyProgressChart';
import { PocketHandbookModal } from './components/PocketHandbookModal';
import { CurriculumModal } from './components/CurriculumModal';
import { RoleplayModal } from './components/RoleplayModal';
import { CelebrationModal, CongratulationData } from './components/CelebrationModal';
import { VoiceChatModal } from './components/VoiceChatModal';
import { DoctorProfile, DailyLesson } from './types';
import { CURRICULUM_LESSONS } from './data/curriculum';
import { Sparkles, Volume2, Award, HeartPulse, CheckCircle2, TrendingUp, BookOpen, Stethoscope } from 'lucide-react';
import { speakEnglish, unlockAudioForMobile } from './utils/audio';

const STORAGE_KEY = 'co_giao_nho_doctor_profile_v1';

export default function App() {
  const [profile, setProfile] = useState<DoctorProfile>(() => {
    try {
      const saved = localStorage.getItem(STORAGE_KEY);
      if (saved) {
        const parsed = JSON.parse(saved);
        // If it was previous default 'Bác sĩ Lan' or generic 'Bác sĩ', upgrade to 'Bác sĩ Liên'
        if (!parsed.name || parsed.name === 'Bác sĩ Lan' || parsed.name === 'Bác sĩ') {
          parsed.name = 'Bác sĩ Liên';
        }
        return parsed;
      }
    } catch (e) {
      console.warn('Could not load profile from localStorage:', e);
    }
    return {
      name: 'Bác sĩ Liên',
      currentDay: 1,
      completedDays: [1],
      stars: 5,
      voiceSpeed: 0.85,
      favoritePhrases: ['p1', 'a1', 'h1', 'd1'],
      totalWordsLearned: 3,
    };
  });

  const [activeTab, setActiveTab] = useState<MainTabType>('lesson');
  const [isHandbookOpen, setIsHandbookOpen] = useState(false);
  const [isCurriculumOpen, setIsCurriculumOpen] = useState(false);
  const [isRoleplayOpen, setIsRoleplayOpen] = useState(false);
  const [isVoiceCallOpen, setIsVoiceCallOpen] = useState(false);
  const [isCelebrationOpen, setIsCelebrationOpen] = useState(false);
  const [congratulationData, setCongratulationData] = useState<CongratulationData | null>(null);
  const [isGeneratingCongrats, setIsGeneratingCongrats] = useState(false);
  const [toastMessage, setToastMessage] = useState<string | null>(null);

  // Save profile changes to local storage
  useEffect(() => {
    try {
      localStorage.setItem(STORAGE_KEY, JSON.stringify(profile));
    } catch (e) {
      console.warn('Failed to save profile:', e);
    }
  }, [profile]);

  const showCelebrationToast = (msg: string) => {
    setToastMessage(msg);
    setTimeout(() => {
      setToastMessage(null);
    }, 4000);
  };

  const currentLesson: DailyLesson =
    CURRICULUM_LESSONS.find((l) => l.day === profile.currentDay) || CURRICULUM_LESSONS[0];

  // Fetch AI-generated personalized congratulations for doctor
  const fetchAiCongratulations = useCallback(
    async (doctorName: string, streakCount: number, lesson: DailyLesson) => {
      setIsGeneratingCongrats(true);
      setIsCelebrationOpen(true);

      try {
        const res = await fetch('/api/congratulate', {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({
            doctorName,
            consecutiveDays: streakCount,
            completedDay: lesson.day,
            lessonTitle: lesson.title,
            lessonPhrase: lesson.phrase,
            totalStars: profile.stars + 1,
          }),
        });

        if (res.ok) {
          const data = await res.json();
          setCongratulationData(data);
        } else {
          throw new Error('API request failed');
        }
      } catch (err) {
        console.error('Error fetching congratulations:', err);
        setCongratulationData({
          doctorTitle: `Cô ${doctorName}`,
          consecutiveDays: streakCount,
          headline: `Kỳ tích ${streakCount} ngày liền bền bỉ cùng Y đạo & Tiếng Anh! 🌿⭐`,
          message: `Dạ con chúc mừng cô ${doctorName}! Cô đã hoàn thành Ngày ${lesson.day} ("${lesson.title}") với câu trọng tâm "${lesson.phrase}". Nhìn cô kiên trì ${streakCount} ngày liên tục thế này, con tin chắc khách quốc tế đến phòng khám sẽ vô cùng an tâm và kính phục tay nghề lẫn sự ân cần của cô ạ! 🥰`,
          verse: `"Kiên trì ngày lại từng ngày / Đông y kết nối, dựng xây nụ cười."`,
          encouragement: `Con gái tặng cô thêm 1 Ngôi sao chăm chỉ ⭐. Cô nhớ uống ngụm trà ấm rồi nghỉ ngơi nha!`,
        });
      } finally {
        setIsGeneratingCongrats(false);
      }
    },
    [profile.stars]
  );

  const handleCompleteLesson = () => {
    const isNewCompletion = !profile.completedDays.includes(profile.currentDay);
    const updatedCompletedDays = isNewCompletion
      ? [...profile.completedDays, profile.currentDay]
      : profile.completedDays;
    const streakCount = updatedCompletedDays.length;

    if (isNewCompletion) {
      setProfile((prev) => ({
        ...prev,
        completedDays: updatedCompletedDays,
        stars: prev.stars + 1,
        totalWordsLearned: prev.totalWordsLearned + (currentLesson.breakdown?.length || 3),
      }));
      showCelebrationToast(`🎉 Chúc mừng cô ${profile.name} hoàn thành Ngày ${profile.currentDay}!`);
    }

    // Always trigger the AI personalized praise modal
    fetchAiCongratulations(profile.name, streakCount, currentLesson);
  };

  const handleUpdateDoctorName = (newName: string) => {
    setProfile((prev) => ({ ...prev, name: newName }));
    const streakCount = profile.completedDays.length || 1;
    fetchAiCongratulations(newName, streakCount, currentLesson);
  };

  const handleAddStar = () => {
    setProfile((prev) => ({
      ...prev,
      stars: prev.stars + 1,
    }));
  };

  const handleNextDay = () => {
    const next = profile.currentDay + 1;
    if (next <= CURRICULUM_LESSONS.length) {
      setProfile((prev) => ({ ...prev, currentDay: next }));
    }
  };

  const handlePrevDay = () => {
    const prev = profile.currentDay - 1;
    if (prev >= 1) {
      setProfile((prev) => ({ ...prev, currentDay: prev }));
    }
  };

  const handleSelectDay = (day: number) => {
    setProfile((prev) => ({ ...prev, currentDay: day }));
    setActiveTab('lesson'); // Switch back to lesson view when day selected
  };

  const handleChangeSpeed = (speed: number) => {
    setProfile((prev) => ({ ...prev, voiceSpeed: speed }));
  };

  const handleToggleFavorite = (cardId: string) => {
    setProfile((prev) => {
      const exists = prev.favoritePhrases.includes(cardId);
      const newFavs = exists
        ? prev.favoritePhrases.filter((id) => id !== cardId)
        : [...prev.favoritePhrases, cardId];
      return { ...prev, favoritePhrases: newFavs };
    });
  };

  // Dynamic weekly vocabulary breakdown reflecting doctor's progress
  const weeklyVocabData: DailyVocabularyData[] = useMemo(() => {
    const todayWords = currentLesson.breakdown?.length || 3;
    const isTodayDone = profile.completedDays.includes(profile.currentDay);

    return [
      { dayLabel: 'T2', fullDayName: 'Thứ Hai', wordsCount: 3, phrasesCount: 1 },
      { dayLabel: 'T3', fullDayName: 'Thứ Ba', wordsCount: 4, phrasesCount: 1 },
      { dayLabel: 'T4', fullDayName: 'Thứ Tư', wordsCount: 3, phrasesCount: 1 },
      { dayLabel: 'T5', fullDayName: 'Thứ Năm', wordsCount: 4, phrasesCount: 2 },
      { dayLabel: 'T6', fullDayName: 'Thứ Sáu', wordsCount: 3, phrasesCount: 1 },
      { dayLabel: 'T7', fullDayName: 'Thứ Bảy', wordsCount: 4, phrasesCount: 1 },
      {
        dayLabel: 'CN',
        fullDayName: 'Chủ Nhật (Hôm nay)',
        wordsCount: isTodayDone ? Math.max(todayWords, 4) : 3,
        phrasesCount: isTodayDone ? 2 : 1,
        isToday: true,
      },
    ];
  }, [profile.completedDays, profile.currentDay, currentLesson]);

  return (
    <div className="min-h-screen bg-[#FAF8F5] text-stone-800 flex flex-col font-sans selection:bg-amber-100 selection:text-amber-900">
      
      {/* Clean, Refined Header with Tab Navigation */}
      <Header
        profile={profile}
        activeTab={activeTab}
        onSelectTab={setActiveTab}
        onChangeSpeed={handleChangeSpeed}
        onOpenCelebration={() => {
          const streak = profile.completedDays.length || 1;
          fetchAiCongratulations(profile.name, streak, currentLesson);
        }}
        onOpenVoiceCall={() => setIsVoiceCallOpen(true)}
      />

      {/* Floating Toast Notification */}
      {toastMessage && (
        <div className="fixed top-20 left-1/2 -translate-x-1/2 z-50 bg-stone-900 text-white px-5 py-3 rounded-2xl shadow-xl border border-amber-400 flex items-center gap-2.5 text-xs sm:text-sm font-semibold animate-bounce">
          <Sparkles className="w-4 h-4 text-amber-300" />
          <span>{toastMessage}</span>
        </div>
      )}

      {/* Main Content Area: Split by Chunks & Modules */}
      <main className="flex-1 max-w-6xl w-full mx-auto px-4 sm:px-6 py-5 sm:py-6 space-y-6">
        
        {/* VIEW 1: DAILY LESSON CHUNK (Today's Focus) */}
        {activeTab === 'lesson' && (
          <div className="space-y-6 animate-fadeIn">
            
            {/* Clean, Compact Day Navigator & Topic Bar */}
            <DayNavigator
              currentLesson={currentLesson}
              profile={profile}
              onPrevDay={handlePrevDay}
              onNextDay={handleNextDay}
              hasPrev={profile.currentDay > 1}
              hasNext={profile.currentDay < CURRICULUM_LESSONS.length}
              onOpenRoleplay={() => setIsRoleplayOpen(true)}
              onOpenCelebration={() => {
                const streak = profile.completedDays.length || 1;
                fetchAiCongratulations(profile.name, streak, currentLesson);
              }}
              onOpenVoiceCall={() => setIsVoiceCallOpen(true)}
            />

            {/* 2-Column Responsive Workspace */}
            <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
              
              {/* Left Main Column: Lesson Card & Quick Phrases */}
              <div className="lg:col-span-7 space-y-6">
                <DailyLessonCard
                  lesson={currentLesson}
                  voiceSpeed={profile.voiceSpeed}
                  doctorName={profile.name}
                  isCompleted={profile.completedDays.includes(profile.currentDay)}
                  onCompleteLesson={handleCompleteLesson}
                  onNextDay={handleNextDay}
                  onPrevDay={handlePrevDay}
                  hasPrev={profile.currentDay > 1}
                  hasNext={profile.currentDay < CURRICULUM_LESSONS.length}
                  onStartRoleplay={() => setIsRoleplayOpen(true)}
                  onOpenPracticeChat={() => setActiveTab('chat')}
                />

                {/* Quick Doctor Sound Pad (4 Key Clinical Phrases) */}
                <div className="bg-white rounded-3xl border border-stone-200 p-5 sm:p-6 shadow-xs space-y-3">
                  <div className="flex items-center justify-between">
                    <h3 className="font-serif font-bold text-stone-900 text-sm sm:text-base flex items-center gap-2">
                      <span className="text-emerald-800">🩺</span>
                      <span>4 Câu Thần Chú Đông Y Dùng Ngay:</span>
                    </h3>
                    <button
                      id="btn-view-all-pocket-link"
                      onClick={() => setActiveTab('handbook')}
                      className="text-xs text-emerald-800 font-semibold hover:underline cursor-pointer"
                    >
                      Mở Sổ tay đầy đủ →
                    </button>
                  </div>

                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
                    {[
                      { en: 'Where does it hurt?', vi: 'Chỗ nào bị đau vậy?', pho: 'Goe-rơ đơ-sơ ít hợt?' },
                      { en: 'Please lie down here.', vi: 'Mời bạn nằm xuống đây.', pho: 'Pli-sơ lai đao hia.' },
                      { en: 'Drink warm water daily.', vi: 'Hãy uống nước ấm mỗi ngày.', pho: 'Đrinh-kơ oam oát-tờ đây-li.' },
                      { en: 'Avoid cold drinks, please.', vi: 'Làm ơn kiêng đồ lạnh.', pho: 'Ơ-vói côn-đơ đrinh-k-sơ, pli-sơ.' },
                    ].map((item, idx) => (
                      <div
                        key={idx}
                        onClick={() => {
                          unlockAudioForMobile();
                          speakEnglish(item.en, profile.voiceSpeed);
                        }}
                        className="p-3 bg-stone-50 hover:bg-emerald-50/70 border border-stone-200 hover:border-emerald-300 rounded-xl transition-all cursor-pointer flex items-center justify-between group"
                        title="Bấm để phát âm thanh chuẩn"
                      >
                        <div>
                          <div className="font-serif font-bold text-stone-900 text-sm group-hover:text-emerald-950">
                            "{item.en}"
                          </div>
                          <div className="text-[11px] text-amber-700 font-medium">
                            ({item.pho})
                          </div>
                          <div className="text-[11px] text-stone-500 mt-0.5">
                            {item.vi}
                          </div>
                        </div>
                        <div className="p-2 rounded-lg bg-white group-hover:bg-emerald-700 text-stone-500 group-hover:text-white transition-colors shadow-2xs">
                          <Volume2 className="w-3.5 h-3.5" />
                        </div>
                      </div>
                    ))}
                  </div>
                </div>

              </div>

              {/* Right Column: AI Companion Box */}
              <div className="lg:col-span-5 space-y-5">
                <TutorChat
                  currentLesson={currentLesson}
                  voiceSpeed={profile.voiceSpeed}
                  doctorName={profile.name}
                  onAddStar={handleAddStar}
                  onOpenVoiceCall={() => setIsVoiceCallOpen(true)}
                />
              </div>

            </div>

          </div>
        )}

        {/* VIEW 2: AI TUTOR & VOICE CHAT FULL TAB */}
        {activeTab === 'chat' && (
          <div className="max-w-3xl mx-auto space-y-4 animate-fadeIn">
            <div className="bg-emerald-800 text-white rounded-2xl p-4 sm:p-5 shadow-xs flex items-center justify-between gap-4">
              <div className="flex items-center gap-3">
                <div className="text-2xl">👩‍🏫</div>
                <div>
                  <h2 className="font-serif font-bold text-base sm:text-lg text-amber-100">
                    Phòng Học Riêng Cùng Cô Giáo Nhỏ AI
                  </h2>
                  <p className="text-xs text-emerald-100/90">
                    Trò chuyện kiên nhẫn 100%, không lo phát âm sai, luôn động viên cô {profile.name.replace(/^Bác sĩ\s+/i, '')}!
                  </p>
                </div>
              </div>

              <button
                id="btn-open-call-from-full-chat"
                onClick={() => setIsVoiceCallOpen(true)}
                className="px-3.5 py-2 rounded-xl bg-amber-500 hover:bg-amber-600 active:scale-95 text-stone-950 font-bold text-xs sm:text-sm shrink-0 shadow-xs transition-all cursor-pointer"
              >
                📞 Gọi Thoại Ngay
              </button>
            </div>

            <TutorChat
              currentLesson={currentLesson}
              voiceSpeed={profile.voiceSpeed}
              doctorName={profile.name}
              onAddStar={handleAddStar}
              onOpenVoiceCall={() => setIsVoiceCallOpen(true)}
            />
          </div>
        )}

        {/* VIEW 3: CLINICAL HANDBOOK FULL TAB */}
        {activeTab === 'handbook' && (
          <div className="animate-fadeIn">
            <HandbookView
              voiceSpeed={profile.voiceSpeed}
              favoriteIds={profile.favoritePhrases}
              onToggleFavorite={handleToggleFavorite}
            />
          </div>
        )}

        {/* VIEW 4: 50-DAY CURRICULUM ROADMAP TAB */}
        {activeTab === 'curriculum' && (
          <div className="animate-fadeIn">
            <CurriculumView
              currentDay={profile.currentDay}
              completedDays={profile.completedDays}
              onSelectDay={handleSelectDay}
            />
          </div>
        )}

        {/* VIEW 5: PROGRESS & VOCABULARY STATS TAB */}
        {activeTab === 'progress' && (
          <div className="space-y-6 animate-fadeIn">
            <WeeklyProgressChart
              data={weeklyVocabData}
              totalWordsLearned={profile.totalWordsLearned}
              completedDaysCount={profile.completedDays.length}
            />

            {/* Motivational Doctor Milestones */}
            <div className="bg-white rounded-3xl border border-stone-200 p-5 sm:p-6 shadow-xs space-y-4">
              <h3 className="font-serif font-bold text-stone-900 text-base sm:text-lg flex items-center gap-2">
                <span className="text-amber-600">🏆</span>
                <span>Huy Hiệu & Thành Tựu Y Đạo Của {profile.name}</span>
              </h3>

              <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
                <div className="p-4 rounded-2xl bg-amber-50/70 border border-amber-200/80 space-y-1">
                  <div className="text-2xl">⭐</div>
                  <div className="font-serif font-bold text-stone-900 text-sm">{profile.stars} Ngôi Sao Tích Lũy</div>
                  <p className="text-xs text-stone-600">Mỗi lần luyện tập chăm chỉ, cô được tặng thêm 1 ngôi sao may mắn.</p>
                </div>

                <div className="p-4 rounded-2xl bg-emerald-50/70 border border-emerald-200/80 space-y-1">
                  <div className="text-2xl">🌱</div>
                  <div className="font-serif font-bold text-stone-900 text-sm">Đã hoàn thành {profile.completedDays.length} Ngày</div>
                  <p className="text-xs text-stone-600">Hành trình 50 ngày kết nối Đông y với bạn bè quốc tế.</p>
                </div>

                <div className="p-4 rounded-2xl bg-stone-50 border border-stone-200 space-y-1">
                  <div className="text-2xl">🍵</div>
                  <div className="font-serif font-bold text-stone-900 text-sm">Tự Tin Thăm Khám</div>
                  <p className="text-xs text-stone-600">Không cần ngữ pháp phức tạp, chỉ cần sự ấm áp và từ khóa cốt lõi.</p>
                </div>
              </div>
            </div>
          </div>
        )}

      </main>

      {/* Clean Footer */}
      <footer className="border-t border-stone-200 bg-white py-5 mt-10 text-center text-xs text-stone-500">
        <div className="max-w-6xl mx-auto px-4 flex flex-col sm:flex-row items-center justify-between gap-3">
          <p className="flex items-center gap-1.5 justify-center">
            <span>🌿</span>
            <span><strong>Cô Giáo Nhỏ</strong> • Ứng dụng tiếng Anh chuyên biệt cho Bác sĩ Đông y</span>
          </p>
          <div className="flex items-center gap-4 text-stone-600 font-medium">
            <span>⭐ {profile.stars} Sao</span>
            <span>•</span>
            <span>Đã học {profile.completedDays.length}/50 ngày</span>
          </div>
        </div>
      </footer>

      {/* Modals for Quick Popup Actions */}
      <PocketHandbookModal
        isOpen={isHandbookOpen}
        onClose={() => setIsHandbookOpen(false)}
        voiceSpeed={profile.voiceSpeed}
        favoriteIds={profile.favoritePhrases}
        onToggleFavorite={handleToggleFavorite}
      />

      <CurriculumModal
        isOpen={isCurriculumOpen}
        onClose={() => setIsCurriculumOpen(false)}
        currentDay={profile.currentDay}
        completedDays={profile.completedDays}
        onSelectDay={handleSelectDay}
      />

      <RoleplayModal
        isOpen={isRoleplayOpen}
        onClose={() => setIsRoleplayOpen(false)}
        lesson={currentLesson}
        voiceSpeed={profile.voiceSpeed}
        onRewardStar={handleAddStar}
      />

      {/* Mobile-friendly Voice Chat Modal (iPhone 12+ and Android optimized) */}
      <VoiceChatModal
        isOpen={isVoiceCallOpen}
        onClose={() => setIsVoiceCallOpen(false)}
        lesson={currentLesson}
        doctorName={profile.name}
        voiceSpeed={profile.voiceSpeed}
        onRewardStar={handleAddStar}
      />

      {/* AI Personalized Congratulations Modal */}
      <CelebrationModal
        isOpen={isCelebrationOpen}
        onClose={() => setIsCelebrationOpen(false)}
        profile={profile}
        lesson={currentLesson}
        congratulationData={congratulationData}
        isLoading={isGeneratingCongrats}
        onUpdateDoctorName={handleUpdateDoctorName}
        onRegenerate={() => {
          const streak = profile.completedDays.length || 1;
          fetchAiCongratulations(profile.name, streak, currentLesson);
        }}
      />

    </div>
  );
}
