import React from 'react';
import {
  ResponsiveContainer,
  BarChart,
  Bar,
  XAxis,
  YAxis,
  Tooltip,
  Cell,
} from 'recharts';
import { TrendingUp, Award, Calendar, Sparkles } from 'lucide-react';

export interface DailyVocabularyData {
  dayLabel: string; // e.g. "T2", "T3", "T4", "T5", "T6", "T7", "CN"
  fullDayName: string; // e.g. "Thứ Hai", "Thứ Ba", ...
  wordsCount: number; // number of vocabulary words
  phrasesCount: number; // key clinical phrases practiced
  isToday?: boolean;
}

interface WeeklyProgressChartProps {
  data?: DailyVocabularyData[];
  totalWordsLearned: number;
  completedDaysCount: number;
}

// Default weekly learning progression for the Traditional Medicine doctor
const DEFAULT_WEEKLY_DATA: DailyVocabularyData[] = [
  { dayLabel: 'T2', fullDayName: 'Thứ Hai', wordsCount: 3, phrasesCount: 1 },
  { dayLabel: 'T3', fullDayName: 'Thứ Ba', wordsCount: 4, phrasesCount: 1 },
  { dayLabel: 'T4', fullDayName: 'Thứ Tư', wordsCount: 3, phrasesCount: 1 },
  { dayLabel: 'T5', fullDayName: 'Thứ Năm', wordsCount: 5, phrasesCount: 2 },
  { dayLabel: 'T6', fullDayName: 'Thứ Sáu', wordsCount: 4, phrasesCount: 1 },
  { dayLabel: 'T7', fullDayName: 'Thứ Bảy', wordsCount: 3, phrasesCount: 1 },
  { dayLabel: 'CN', fullDayName: 'Chủ Nhật (Hôm nay)', wordsCount: 4, phrasesCount: 2, isToday: true },
];

export const WeeklyProgressChart: React.FC<WeeklyProgressChartProps> = ({
  data = DEFAULT_WEEKLY_DATA,
  totalWordsLearned,
  completedDaysCount,
}) => {
  const chartData = data;
  const totalWeekWords = chartData.reduce((sum, item) => sum + item.wordsCount, 0);
  const maxDay = chartData.reduce((prev, current) => (prev.wordsCount > current.wordsCount ? prev : current), chartData[0]);

  return (
    <div id="card-weekly-vocabulary-chart" className="bg-white rounded-3xl border border-stone-200 p-5 sm:p-6 shadow-xs space-y-4">
      
      {/* Chart Header */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2 pb-3 border-b border-stone-100">
        <div>
          <h3 className="font-serif font-bold text-stone-900 text-base sm:text-lg flex items-center gap-2">
            <span className="text-emerald-800">📊</span>
            <span>Tiến Độ Học Từ Vựng Trong Tuần</span>
          </h3>
          <p className="text-xs text-stone-500 mt-0.5">
            Theo dõi số lượng từ vựng & câu giao tiếp Đông y cô đã tích lũy mỗi ngày
          </p>
        </div>

        {/* Quick Summary Pill */}
        <div className="inline-flex items-center gap-1.5 self-start sm:self-auto px-3 py-1.5 rounded-full bg-emerald-50 border border-emerald-200 text-emerald-900 text-xs font-semibold">
          <TrendingUp className="w-3.5 h-3.5 text-emerald-700" />
          <span>Tuần này: <strong>{totalWeekWords} từ mới</strong></span>
        </div>
      </div>

      {/* Metric Cards Row */}
      <div className="grid grid-cols-3 gap-2.5 sm:gap-3">
        <div className="bg-stone-50 p-3 rounded-2xl border border-stone-200 text-center">
          <div className="text-[11px] text-stone-500 font-medium">Tổng từ tích lũy</div>
          <div className="text-lg sm:text-xl font-serif font-bold text-emerald-800 mt-0.5">
            {totalWordsLearned || totalWeekWords}
          </div>
          <div className="text-[10px] text-stone-400">từ vựng</div>
        </div>

        <div className="bg-stone-50 p-3 rounded-2xl border border-stone-200 text-center">
          <div className="text-[11px] text-stone-500 font-medium">Ngày học nhiều nhất</div>
          <div className="text-lg sm:text-xl font-serif font-bold text-amber-900 mt-0.5">
            {maxDay.wordsCount} từ
          </div>
          <div className="text-[10px] text-stone-400">{maxDay.dayLabel} ({maxDay.fullDayName.split(' ')[0]})</div>
        </div>

        <div className="bg-stone-50 p-3 rounded-2xl border border-stone-200 text-center">
          <div className="text-[11px] text-stone-500 font-medium">Mục tiêu mỗi ngày</div>
          <div className="text-lg sm:text-xl font-serif font-bold text-stone-800 mt-0.5">
            3 - 5
          </div>
          <div className="text-[10px] text-emerald-700 font-semibold">Đạt 100% ✨</div>
        </div>
      </div>

      {/* Recharts Bar Chart Container */}
      <div className="w-full h-52 sm:h-56 pt-2">
        <ResponsiveContainer width="100%" height="100%">
          <BarChart
            data={chartData}
            margin={{ top: 12, right: 10, left: -20, bottom: 0 }}
          >
            <XAxis
              dataKey="dayLabel"
              axisLine={false}
              tickLine={false}
              tick={{ fill: '#57534E', fontSize: 12, fontWeight: 500 }}
              dy={6}
            />
            <YAxis
              axisLine={false}
              tickLine={false}
              tick={{ fill: '#A8A29E', fontSize: 11 }}
              allowDecimals={false}
              domain={[0, 'dataMax + 1']}
            />
            <Tooltip
              cursor={{ fill: 'rgba(6, 95, 70, 0.04)', radius: 8 }}
              content={({ active, payload }) => {
                if (active && payload && payload.length) {
                  const item = payload[0].payload as DailyVocabularyData;
                  return (
                    <div className="bg-stone-900 text-white px-3.5 py-2.5 rounded-xl shadow-xl border border-stone-700 text-xs space-y-1">
                      <div className="font-bold flex items-center gap-1.5 text-amber-300">
                        <Calendar className="w-3.5 h-3.5" />
                        <span>{item.fullDayName}</span>
                      </div>
                      <div className="text-stone-200 font-medium">
                        • Số từ vựng học được: <strong className="text-white text-sm">{item.wordsCount} từ</strong>
                      </div>
                      <div className="text-stone-300 text-[11px]">
                        • Mẫu câu thực hành: <strong>{item.phrasesCount} câu</strong>
                      </div>
                      {item.isToday && (
                        <div className="text-[10px] text-emerald-300 pt-1 border-t border-stone-700 font-medium">
                          🌸 Hôm nay cô làm rất tốt ạ!
                        </div>
                      )}
                    </div>
                  );
                }
                return null;
              }}
            />
            <Bar
              dataKey="wordsCount"
              radius={[6, 6, 0, 0]}
              animationDuration={800}
            >
              {chartData.map((entry, index) => (
                <Cell
                  key={`cell-${index}`}
                  fill={entry.isToday ? '#D97706' : '#065F46'}
                  className="transition-all duration-300 hover:opacity-85 cursor-pointer"
                />
              ))}
            </Bar>
          </BarChart>
        </ResponsiveContainer>
      </div>

      {/* Chart Legend & Warm Note */}
      <div className="pt-2 border-t border-stone-100 flex flex-col sm:flex-row items-start sm:items-center justify-between gap-2 text-xs text-stone-500">
        <div className="flex items-center gap-4">
          <div className="flex items-center gap-1.5">
            <span className="w-3 h-3 rounded-xs bg-emerald-800 inline-block"></span>
            <span>Các ngày trong tuần</span>
          </div>
          <div className="flex items-center gap-1.5">
            <span className="w-3 h-3 rounded-xs bg-amber-600 inline-block"></span>
            <span className="font-medium text-stone-700">Hôm nay</span>
          </div>
        </div>

        <p className="italic text-emerald-800 flex items-center gap-1">
          <Sparkles className="w-3.5 h-3.5 text-amber-600 shrink-0" />
          <span>"Mưa dầm thấm lâu, mỗi ngày vài từ là cô đã giao tiếp rất tốt rồi ạ!"</span>
        </p>
      </div>

    </div>
  );
};
