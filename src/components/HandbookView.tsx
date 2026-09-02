import React, { useState } from 'react';
import { Volume2, Star, Search, Stethoscope, Sparkles } from 'lucide-react';
import { PocketCard } from '../types';
import { POCKET_HANDBOOK_CARDS } from '../data/curriculum';
import { speakEnglish, unlockAudioForMobile } from '../utils/audio';

interface HandbookViewProps {
  voiceSpeed: number;
  favoriteIds: string[];
  onToggleFavorite: (id: string) => void;
}

export const HandbookView: React.FC<HandbookViewProps> = ({
  voiceSpeed,
  favoriteIds,
  onToggleFavorite,
}) => {
  const [selectedCategory, setSelectedCategory] = useState<string>('all');
  const [searchQuery, setSearchQuery] = useState('');
  const [playingId, setPlayingId] = useState<string | null>(null);

  const categories = [
    { id: 'all', label: 'Tất cả', icon: '🌟' },
    { id: 'pulse', label: 'Bắt mạch & Khám', icon: '🩺' },
    { id: 'acupuncture', label: 'Châm cứu & Xoa bóp', icon: '✨' },
    { id: 'herbs', label: 'Thảo dược & Trà', icon: '🌿' },
    { id: 'advice', label: 'Dặn dò dưỡng sinh', icon: '🍵' },
    { id: 'sos', label: 'Cứu nguy (SOS)', icon: '🚨' },
    { id: 'favorites', label: 'Yêu thích (★)', icon: '⭐' },
  ];

  const filteredCards = POCKET_HANDBOOK_CARDS.filter((card) => {
    if (selectedCategory === 'favorites') {
      if (!favoriteIds.includes(card.id)) return false;
    } else if (selectedCategory !== 'all' && card.category !== selectedCategory) {
      return false;
    }

    if (searchQuery.trim()) {
      const q = searchQuery.toLowerCase();
      return (
        card.english.toLowerCase().includes(q) ||
        card.phonetics.toLowerCase().includes(q) ||
        card.vietnamese.toLowerCase().includes(q) ||
        card.situation.toLowerCase().includes(q)
      );
    }

    return true;
  });

  const handlePlayAudio = async (cardId: string, englishText: string, speedMultiplier: number = 1.0) => {
    unlockAudioForMobile();
    setPlayingId(cardId);
    await speakEnglish(englishText, voiceSpeed * speedMultiplier);
    setPlayingId(null);
  };

  return (
    <div className="space-y-5">
      
      {/* Top Banner & Search */}
      <div className="bg-white rounded-3xl border border-stone-200 p-5 sm:p-6 shadow-xs space-y-4">
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
          <div>
            <h2 className="font-serif font-bold text-stone-900 text-lg sm:text-xl flex items-center gap-2">
              <span className="text-emerald-800">🩺</span>
              <span>Sổ Tay Tiếng Anh Đông Y Bỏ Túi</span>
            </h2>
            <p className="text-xs sm:text-sm text-stone-500 mt-0.5">
              Tra cứu nhanh mẫu câu giao tiếp khám bệnh, châm cứu, kê đơn thảo dược có sẵn phiên âm bồi
            </p>
          </div>

          {/* Quick Counter */}
          <div className="text-xs font-semibold px-3 py-1.5 rounded-full bg-emerald-50 text-emerald-900 border border-emerald-200 self-start sm:self-auto">
            {filteredCards.length} mẫu câu phù hợp
          </div>
        </div>

        {/* Search Bar & Category Chips */}
        <div className="space-y-3 pt-2 border-t border-stone-100">
          <div className="relative">
            <Search className="w-4 h-4 text-stone-400 absolute left-3.5 top-1/2 -translate-y-1/2" />
            <input
              id="input-search-handbook-tab"
              type="text"
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              placeholder="Tìm kiếm theo tiếng Anh, tiếng Việt hoặc triệu chứng..."
              className="w-full pl-10 pr-4 py-2.5 rounded-xl border border-stone-200 bg-stone-50 text-stone-900 text-sm placeholder:text-stone-400 focus:outline-none focus:ring-2 focus:ring-emerald-700/20 focus:border-emerald-700 transition-all"
            />
          </div>

          <div className="flex items-center gap-2 overflow-x-auto pb-1 no-scrollbar">
            {categories.map((cat) => {
              const isSelected = selectedCategory === cat.id;
              return (
                <button
                  key={cat.id}
                  id={`btn-cat-tab-${cat.id}`}
                  onClick={() => setSelectedCategory(cat.id)}
                  className={`flex items-center gap-1.5 px-3 py-1.5 rounded-xl text-xs font-semibold whitespace-nowrap transition-all cursor-pointer ${
                    isSelected
                      ? 'bg-emerald-800 text-white shadow-2xs'
                      : 'bg-stone-100 text-stone-600 hover:bg-stone-200/80 border border-stone-200/60'
                  }`}
                >
                  <span>{cat.icon}</span>
                  <span>{cat.label}</span>
                </button>
              );
            })}
          </div>
        </div>
      </div>

      {/* Cards Grid */}
      {filteredCards.length === 0 ? (
        <div className="bg-white rounded-3xl border border-stone-200 p-8 text-center space-y-2">
          <div className="text-3xl">🔍</div>
          <h3 className="font-serif font-bold text-stone-800 text-base">Không tìm thấy mẫu câu phù hợp</h3>
          <p className="text-xs text-stone-500">Cô thử đổi từ khóa tìm kiếm hoặc chọn danh mục "Tất cả" nha cô!</p>
        </div>
      ) : (
        <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
          {filteredCards.map((card) => {
            const isFav = favoriteIds.includes(card.id);
            const isPlaying = playingId === card.id;

            return (
              <div
                key={card.id}
                className="bg-white rounded-2xl border border-stone-200/90 hover:border-emerald-300 p-4 sm:p-5 shadow-xs transition-all flex flex-col justify-between gap-3 group"
              >
                <div className="space-y-2">
                  <div className="flex items-center justify-between gap-2">
                    <span className="text-[11px] font-semibold text-emerald-800 bg-emerald-50 border border-emerald-200 px-2 py-0.5 rounded-md">
                      {card.situation}
                    </span>
                    <button
                      id={`btn-fav-tab-${card.id}`}
                      onClick={() => onToggleFavorite(card.id)}
                      className={`p-1.5 rounded-lg transition-colors cursor-pointer ${
                        isFav ? 'text-amber-500 bg-amber-50' : 'text-stone-300 hover:text-amber-400'
                      }`}
                      title={isFav ? 'Bỏ lưu' : 'Lưu vào mục yêu thích'}
                    >
                      <Star className="w-4 h-4 fill-current" />
                    </button>
                  </div>

                  <div>
                    <h3 className="font-serif font-bold text-base sm:text-lg text-stone-900 leading-snug">
                      "{card.english}"
                    </h3>
                    <p className="text-xs sm:text-sm font-semibold text-amber-800 mt-1">
                      🗣️ Đọc bồi: <span className="font-mono">{card.phonetics}</span>
                    </p>
                    <p className="text-xs sm:text-sm text-stone-600 mt-0.5">
                      💡 Nghĩa: <strong>{card.vietnamese}</strong>
                    </p>
                  </div>
                </div>

                <div className="pt-3 border-t border-stone-100 flex items-center justify-between">
                  <div className="flex items-center gap-2">
                    <button
                      id={`btn-play-tab-${card.id}`}
                      onClick={() => handlePlayAudio(card.id, card.english, 1.0)}
                      disabled={isPlaying}
                      className="px-3 py-1.5 rounded-xl bg-emerald-800 hover:bg-emerald-900 active:scale-95 text-white font-semibold text-xs flex items-center gap-1.5 shadow-2xs transition-all cursor-pointer"
                    >
                      <Volume2 className="w-3.5 h-3.5" />
                      <span>{isPlaying ? 'Đang phát...' : 'Nghe đọc'}</span>
                    </button>

                    <button
                      id={`btn-play-slow-tab-${card.id}`}
                      onClick={() => handlePlayAudio(card.id, card.english, 0.75)}
                      className="px-2.5 py-1.5 rounded-xl bg-stone-100 hover:bg-stone-200 text-stone-700 text-xs font-medium transition-colors cursor-pointer"
                      title="Nghe thật chậm"
                    >
                      0.75x
                    </button>
                  </div>

                  <span className="text-[11px] text-stone-400 italic">
                    Đông y giao tiếp
                  </span>
                </div>
              </div>
            );
          })}
        </div>
      )}

    </div>
  );
};
