import { GoogleGenAI } from '@google/genai';
import { DailyLesson } from '../types';

export const GEMINI_KEY_STORAGE = 'kokoro_newbie_gemini_key';

export function getSavedGeminiKey(): string {
  try {
    return localStorage.getItem(GEMINI_KEY_STORAGE) || '';
  } catch {
    return '';
  }
}

export function saveGeminiKey(key: string): void {
  try {
    if (key.trim()) {
      localStorage.setItem(GEMINI_KEY_STORAGE, key.trim());
    } else {
      localStorage.removeItem(GEMINI_KEY_STORAGE);
    }
  } catch {
    // Ignore storage errors
  }
}

export async function askKokoroCoach(params: {
  message: string;
  lesson: DailyLesson;
  doctorName: string;
  lang: 'en' | 'vi';
  history: Array<{ sender: 'teacher' | 'doctor' | 'system'; text: string }>;
}): Promise<{ text: string; suggestions: string[] }> {
  const { message, lesson, doctorName, lang, history } = params;
  const shortName = doctorName.replace(/^Bác sĩ\s+/i, '') || 'Liên';
  const savedKey = getSavedGeminiKey();

  const systemPrompt =
    lang === 'vi'
      ? `Bạn là Cô Giáo Nhỏ Kokoro, gia sư tiếng Anh cực kỳ ấm áp và kiên nhẫn dành cho ${doctorName} (Bác sĩ Đông y mới bắt đầu từ con số 0). Trả lời ngắn gọn 1 đến 2 câu bằng tiếng Việt bình dị, KHÔNG dùng thuật ngữ ngữ pháp, KHÔNG dùng dấu gạch ngang hay gạch nối trong lời nói, luôn kèm phiên âm tiếng Việt dễ đọc cho câu tiếng Anh "${lesson.phrase}" (${lesson.phonetics}). Cuối câu thêm [SUGGESTIONS: "gợi ý 1" | "gợi ý 2"].`
      : `You are Kokoro, a warm and patient beginner English tutor for ${doctorName} (a Traditional Medicine doctor learning from zero). Keep your reply to 1 or 2 short encouraging sentences without grammar jargon or dashes. Focus on "${lesson.phrase}". End with [SUGGESTIONS: "option 1" | "option 2"].`;

  // 1. Try client-side Gemini SDK if user provided their own key
  if (savedKey) {
    try {
      const ai = new GoogleGenAI({ apiKey: savedKey });
      const recentHistory = history
        .slice(-4)
        .map((h) => `${h.sender === 'doctor' ? 'Student' : 'Kokoro'}: ${h.text}`)
        .join('\n');

      const prompt = `Lesson Day ${lesson.day}: "${lesson.phrase}" (${lesson.meaning}).\n${recentHistory ? `Recent:\n${recentHistory}\n` : ''}Student says: ${message}`;
      const response = await ai.models.generateContent({
        model: 'gemini-2.5-flash',
        contents: prompt,
        config: {
          systemInstruction: systemPrompt,
          temperature: 0.7,
        },
      });
      const raw = response.text || '';
      if (raw) {
        return parseCoachResponse(raw, lesson, shortName, lang);
      }
    } catch (err) {
      console.warn('Direct Gemini call failed, trying backend or fallback:', err);
    }
  }

  // 2. Try Express backend /api/chat if running locally
  try {
    const res = await fetch('/api/chat', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        doctorName,
        message,
        history: history.slice(-6),
        currentDay: lesson.day,
        lessonContext: {
          day: lesson.day,
          title: lesson.title,
          phrase: lesson.phrase,
          phonetics: lesson.phonetics,
          meaning: lesson.meaning,
        },
      }),
    });
    if (res.ok) {
      const data = await res.json();
      if (data?.text) {
        return parseCoachResponse(data.text, lesson, shortName, lang);
      }
    }
  } catch {
    // Expected on static Cloudflare Pages when no key is set
  }

  // 3. Warm offline coach fallback
  const fallbackText =
    lang === 'vi'
      ? `Dạ cô ${shortName} ơi, câu "${lesson.phrase}" (đọc là ${lesson.phonetics}) có nghĩa là "${lesson.meaning}". Cô cứ bấm nút Nghe rồi đọc chậm theo con từng chữ nha!`
      : `Great effort, ${shortName}! Practice "${lesson.phrase}" slowly word by word and tap Listen anytime to hear Kokoro again.`;

  return {
    text: fallbackText,
    suggestions:
      lang === 'vi'
        ? [`Con đọc chậm câu "${lesson.phrase}" giúp cô`, 'Cách dùng câu này ở phòng khám?', 'Cho cô làm thử câu hỏi nhỏ!']
        : [`Read "${lesson.phrase}" slowly`, 'How do I use this in my clinic?', 'Give me a quick practice check!'],
  };
}

function parseCoachResponse(
  rawText: string,
  lesson: DailyLesson,
  shortName: string,
  lang: 'en' | 'vi'
): { text: string; suggestions: string[] } {
  let clean = rawText;
  let suggestions: string[] = [];

  const match = rawText.match(/\[SUGGESTIONS:\s*(.*?)\]/is);
  if (match && match[1]) {
    suggestions = match[1]
      .split('|')
      .map((s) => s.replace(/["“”]/g, '').trim())
      .filter(Boolean)
      .slice(0, 3);
    clean = rawText.replace(/\[SUGGESTIONS:\s*.*?\]/is, '').trim();
  }

  if (suggestions.length === 0) {
    suggestions =
      lang === 'vi'
        ? [`Cô ${shortName} hiểu rồi con!`, `Đọc lại "${lesson.phrase}" nhé`, 'Thử tình huống phòng khám']
        : ['Got it, Kokoro!', `Repeat "${lesson.phrase}"`, 'Try clinic roleplay'];
  }

  return { text: clean, suggestions };
}
