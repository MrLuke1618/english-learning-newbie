import React, { useState } from 'react';
import { X, Volume2, Star, Search, Stethoscope, HeartPulse, Sparkles, Droplets, Ban, ShieldAlert, RotateCcw } from 'lucide-react';
import { PocketCard } from '../types';
import { POCKET_HANDBOOK_CARDS } from '../data/curriculum';
import { speakEnglish } from '../utils/audio';

interface PocketHandbookModalProps {
  isOpen: boolean;
  onClose: () => void;
  voiceSpeed: number;
  favoriteIds: string[];
  onToggleFavorite: (id: string) => void;
}

export const PocketHandbookModal: React.FC<PocketHandbookModalProps> = ({
  isOpen,
  onClose,
  voiceSpeed,
  favoriteIds,
  onToggleFavorite,
}) => {
  const [selectedCategory, setSelectedCategory] = useState<string>('all');
  const [searchQuery, setSearchQuery] = useState('');
  const [playingId, setPlayingId] = useState<string | null>(null);

  if (!isOpen) return null;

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
    // Category filter
    if (selectedCategory === 'favorites') {
      if (!favoriteIds.includes(card.id)) return false;
    } else if (selectedCategory !== 'all' && card.category !== selectedCategory) {
      return false;
    }

    // Search query filter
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
    setPlayingId(cardId);
    await speakEnglish(englishText, voiceSpeed * speedMultiplier);
    setPlayingId(null);
  };

  return (
    <div className="fixed inset-0 z-50 bg-stone-900/60 backdrop-blur-xs flex items-center justify-center p-3 sm:p-6 animate-fadeIn">
      <div className="bg-white w-full max-w-4xl max-h-[90vh] rounded-3xl border border-emerald-200 shadow-xl flex flex-col overflow-hidden">
        
        {/* Modal Header */}
        <div className="bg-emerald-800 p-5 sm:p-6 text-white flex items-center justify-between shrink-0 border-b border-emerald-900">
          <div className="flex items-center gap-3">
            <div className="w-11 h-11 rounded-2xl bg-emerald-900/80 flex items-center justify-center text-2xl border border-emerald-700">
              🩺
            </div>
            <div>
              <h2 className="text-lg sm:text-xl font-serif font-bold tracking-wide flex items-center gap-2 text-amber-100">
                Sổ Tay Tiếng Anh Đông Y Bỏ Túi
              </h2>
              <p className="text-xs sm:text-sm text-emerald-100/90">
                Tra cứu nhanh các câu khám bệnh kinh điển • Bấm loa nghe ngay
              </p>
            </div>
          </div>

          <button
            id="btn-close-handbook"
            onClick={onClose}
            className="p-2 rounded-xl bg-white/10 hover:bg-white/20 text-white transition-colors cursor-pointer"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        {/* Search & Category Filter Toolbar */}
        <div className="p-4 sm:p-5 bg-stone-50 border-b border-stone-200 shrink-0 space-y-3">
          
          {/* Search bar */}
          <div className="relative">
            <Search className="w-4 h-4 text-stone-400 absolute left-3.5 top-1/2 -translate-y-1/2" />
            <input
              id="input-search-handbook"
              type="text"
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              placeholder="Tìm theo tiếng Việt, tiếng Anh hoặc phiên âm (vd: bắt mạch, nước ấm, đau ở đâu)..."
              className="w-full pl-10 pr-4 py-2 bg-white border border-stone-200 rounded-xl text-xs sm:text-sm focus:outline-none focus:ring-2 focus:ring-amber-500 text-stone-800"
            />
          </div>

          {/* Category Chips */}
          <div className="flex items-center gap-1.5 overflow-x-auto no-scrollbar pb-1">
            {categories.map((cat) => {
              const isSelected = selectedCategory === cat.id;
              return (
                <button
                  key={cat.id}
                  id={`btn-cat-${cat.id}`}
                  onClick={() => setSelectedCategory(cat.id)}
                  className={`flex items-center gap-1.5 px-3 py-1.5 rounded-full text-xs font-semibold whitespace-nowrap transition-all cursor-pointer ${
                    isSelected
                      ? 'bg-emerald-800 text-white shadow-2xs'
                      : 'bg-white text-stone-700 border border-stone-200 hover:bg-stone-100'
                  }`}
                >
                  <span>{cat.icon}</span>
                  <span>{cat.label}</span>
                </button>
              );
            })}
          </div>
        </div>

        {/* Card Grid Area */}
        <div className="flex-1 p-4 sm:p-6 overflow-y-auto space-y-3 sm:space-y-4 bg-[#FAF8F5]">
          {filteredCards.length === 0 ? (
            <div className="text-center py-12 text-stone-500 space-y-2">
              <p className="text-4xl">🍵</p>
              <p className="font-medium text-sm">Không tìm thấy câu nào phù hợp cô ơi.</p>
              <p className="text-xs text-stone-400">Cô thử chọn "Tất cả" hoặc xóa bớt từ khóa tìm kiếm nha!</p>
            </div>
          ) : (
            <div className="grid grid-cols-1 md:grid-cols-2 gap-3.5 sm:gap-4">
              {filteredCards.map((card) => {
                const isFav = favoriteIds.includes(card.id);
                const isPlaying = playingId === card.id;

                return (
                  <div
                    key={card.id}
                    className="bg-white border border-stone-200 hover:border-emerald-300 rounded-2xl p-4 sm:p-5 shadow-2xs hover:shadow-xs transition-all flex flex-col justify-between space-y-3"
                  >
                    <div>
                      {/* Top bar of card: Category badge & Favorite Star */}
                      <div className="flex items-center justify-between gap-2 mb-1.5">
                        <span className="text-[11px] font-semibold text-emerald-900 bg-emerald-50 px-2 py-0.5 rounded-md border border-emerald-200">
                          {card.categoryLabel}
                        </span>

                        <button
                          id={`btn-fav-${card.id}`}
                          onClick={() => onToggleFavorite(card.id)}
                          className={`p-1 rounded-lg hover:bg-stone-100 transition-colors cursor-pointer ${
                            isFav ? 'text-amber-600' : 'text-stone-300 hover:text-stone-500'
                          }`}
                          title="Lưu câu yêu thích"
                        >
                          <Star className={`w-4 h-4 ${isFav ? 'fill-amber-500' : ''}`} />
                        </button>
                      </div>

                      {/* English Phrase */}
                      <div className="font-serif font-bold text-stone-900 text-lg sm:text-xl tracking-tight">
                        "{card.english}"
                      </div>

                      {/* Vietnamese Phonetic Guide */}
                      <div className="mt-1 text-xs sm:text-sm font-medium text-amber-950 bg-amber-50 border border-amber-200 px-2.5 py-1 rounded-lg inline-block">
                        Đọc là: <strong className="text-amber-900 font-bold">{card.phonetics}</strong>
                      </div>

                      {/* Vietnamese Meaning */}
                      <div className="text-stone-700 text-sm mt-2 font-medium">
                        👉 <span className="font-semibold text-stone-900">{card.vietnamese}</span>
                      </div>

                      {/* Medical Context */}
                      <div className="text-[11px] text-stone-500 mt-1 italic">
                        💡 Ngữ cảnh: {card.situation}
                      </div>
                    </div>

                    {/* Audio Action Buttons */}
                    <div className="pt-2.5 border-t border-stone-100 flex items-center justify-between gap-2">
                      <button
                        id={`btn-play-card-${card.id}`}
                        onClick={() => handlePlayAudio(card.id, card.english, 1.0)}
                        disabled={isPlaying}
                        className="flex-1 flex items-center justify-center gap-1.5 py-2 rounded-xl bg-emerald-800 hover:bg-emerald-900 text-white text-xs font-semibold shadow-2xs transition-all cursor-pointer"
                      >
                        <Volume2 className={`w-3.5 h-3.5 ${isPlaying ? 'animate-bounce' : ''}`} />
                        <span>{isPlaying ? 'Đang phát...' : 'Nghe đọc chuẩn'}</span>
                      </button>

                      <button
                        id={`btn-play-slow-card-${card.id}`}
                        onClick={() => handlePlayAudio(card.id, card.english, 0.7)}
                        disabled={isPlaying}
                        className="px-3 py-2 rounded-xl bg-stone-100 hover:bg-stone-200 text-stone-700 text-xs font-medium transition-colors cursor-pointer"
                        title="Nghe thật chậm từng chữ"
                      >
                        Chậm 0.7x
                      </button>
                    </div>
                  </div>
                );
              })}
            </div>
          )}
        </div>

        {/* Footer Note */}
        <div className="px-6 py-3 bg-white border-t border-stone-200 text-center text-xs text-stone-500 shrink-0">
          🌱 Mẹo nhỏ: Cô có thể bấm ngôi sao ⭐ để ghim lại những câu phòng khám hay dùng nhất nhé!
        </div>

      </div>
    </div>
  );
};
