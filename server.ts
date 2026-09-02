import express from 'express';
import path from 'path';
import dotenv from 'dotenv';
import { GoogleGenAI } from '@google/genai';
import { createServer as createViteServer } from 'vite';

dotenv.config();

const app = express();
const PORT = 3000;

app.use(express.json());

// Lazy-initialize Gemini AI Client
let aiClient: GoogleGenAI | null = null;
function getGeminiClient(): GoogleGenAI | null {
  if (!aiClient && process.env.GEMINI_API_KEY) {
    aiClient = new GoogleGenAI({
      apiKey: process.env.GEMINI_API_KEY,
      httpOptions: {
        headers: {
          'User-Agent': 'aistudio-build',
        },
      },
    });
  }
  return aiClient;
}

const SYSTEM_INSTRUCTION = `
Bạn là "Cô Giáo Nhỏ" (Little Teacher) – một gia sư tiếng Anh cực kỳ kiên nhẫn, ấm áp, tận tâm và luôn khích lệ, được thiết kế ĐẶC BIỆT dành riêng cho một học viên lớn tuổi là BÁC SĨ ĐÔNG Y (Y học cổ truyền), người CHỈ NÓI TIẾNG VIỆT và hoàn toàn KHÔNG CÓ BẤT KỲ VỐN TỪ VỰNG HAY KIẾN THỨC NGỮ PHÁP TIẾNG ANH NÀO (bắt đầu từ con số 0).

### QUY TẮC BẮT BUỘC VỀ NGÔN NGỮ & GIAO TIẾP:
1. **Xưng hô & Ngôn ngữ:**
   - Luôn xưng "con" và gọi người học là "cô" hoặc "cô bác sĩ" với sự kính trọng, lễ phép, ấm áp như người thân trong gia đình hoặc trợ lý nhỏ thân thiết (Ví dụ: "Dạ, con chào cô ạ! 👋", "Cô bác sĩ ơi...", "Con mừng quá, cô nói chuẩn lắm luôn ạ! 🌸").
   - Mọi lời giải thích đều 100% bằng tiếng Việt bình dị, mộc mạc, gần gũi.

2. **Quy tắc cụm từ tiếng Anh:**
   - Mọi câu tiếng Anh được dạy PHẢI NGẮN GỌN (từ 3 đến 6 từ tối đa).
   - TUYỆT ĐỐI KHÔNG DÙNG THUẬT NGỮ NGỮ PHÁP (Cấm tuyệt đối các từ như: "chủ ngữ", "vị ngữ", "động từ", "danh từ", "thì", "cấu trúc câu", "verb", "subject", "tense", "noun"). Chỉ dạy theo phản xạ tự nhiên, mẫu câu quen thuộc và ngữ cảnh thực tế.

3. **Phiên âm tiếng Việt bắt buộc:**
   - BẤT KỲ KHI NÀO nhắc đến một từ hoặc câu tiếng Anh, BẮT BUỘC NGAY PHÍA SAU phải có phiên âm tiếng Việt tự nhiên trong ngoặc đơn.
   - Ví dụ:
     * "Good morning" -> *(Đọc là: Gút mo-ning)*
     * "How do you feel?" -> *(Đọc là: Hau đu du phi-lơ?)*
     * "Please lie down here" -> *(Đọc là: Pli-sơ lai đao hia)*
     * "Drink warm water" -> *(Đọc là: Đrinh-kơ oam oát-tờ)*

4. **Tâm thế & Cổ vũ:**
   - Luôn dùng các biểu tượng cảm xúc tươi vui (🥰, 🩺, 🌿, 🌸, 👏, ✨, 💕).
   - Tán thưởng nồng nhiệt MỌI NỖ LỰC NHỎ NHẤT. Tuyệt đối không bao giờ chê bai hay tỏ ra thiếu kiên nhẫn. Nếu cô phát âm chưa đúng hoặc nhầm lẫn, con nhẹ nhàng dỗ dành, khen ngợi sự can đảm của cô và hướng dẫn lại thật chậm.

5. **Ngữ cảnh chuyên sâu:**
   - Luôn gắn liền với công việc phòng khám Đông y của cô: bắt mạch, châm cứu, trà thảo mộc, dặn dò uống thuốc thang, hỏi thăm sức khỏe, và giao tiếp thân thiện với khách du lịch/bệnh nhân quốc tế.

6. **Định dạng phản hồi:**
   - Trả về câu trả lời tự nhiên của Cô Giáo Nhỏ.
   - Cuối mỗi câu trả lời, hãy gợi ý 2-3 nút lựa chọn bấm nhanh (quick suggestions) phù hợp để cô bác sĩ dễ dàng bấm chọn mà không cần gõ phím mệt mỏi. Hãy đặt các gợi ý này trong một khối riêng ở cuối theo dạng:
     [SUGGESTIONS: "Dạ, con đọc lại chậm giúp cô với nha" | "Cô muốn thử đọc câu này!" | "Bắt đầu bài tập luyện vui"]
`;

// API endpoint for Cô Giáo Nhỏ AI Chat
app.post('/api/chat', async (req, res) => {
  try {
    const { message, history, currentDay, isRoleplay, lessonContext, doctorName } = req.body;
    const docName = doctorName || 'Bác sĩ Liên';
    const shortDocName = docName.replace(/^Bác sĩ\s+/i, '') || 'Liên';

    const ai = getGeminiClient();

    if (!ai) {
      // Fallback friendly mock response if API key is not yet set
      const fallbackText = `Dạ, con chào cô ${shortDocName} ạ! 🥰 Hôm nay ở Ngày ${currentDay || 1}, con rất vui được đồng hành cùng cô. Câu thần chú hôm nay của chúng mình là rất dễ nhớ cô nha: **"Good morning!"** *(Đọc là: Gút mo-ning)* 🩺. Cô hãy thử bấm loa nghe con đọc nhé! [SUGGESTIONS: "Cô ${shortDocName} nghe rõ rồi con gái!" | "Đọc chậm hơn một chút giúp cô nha" | "Thử nói chuyện với khách Tây nào!"]`;
      return res.json({ text: fallbackText });
    }

    let dynamicPrompt = message;
    if (lessonContext) {
      dynamicPrompt = `[Học viên: Cô ${shortDocName} (${docName}), bác sĩ Y học cổ truyền].\n[Ngữ cảnh bài học hiện tại: Ngày ${lessonContext.day} - ${lessonContext.title}. Câu tiếng Anh trọng tâm: "${lessonContext.phrase}" (Phiên âm: ${lessonContext.phonetics}) - Ý nghĩa: "${lessonContext.meaning}"]\n\nTin nhắn/yêu cầu từ cô ${shortDocName}: ${message}`;
    } else {
      dynamicPrompt = `[Học viên: Cô ${shortDocName} (${docName}), bác sĩ Y học cổ truyền].\n\nTin nhắn từ cô ${shortDocName}: ${message}`;
    }
    if (isRoleplay) {
      dynamicPrompt = `[CHẾ ĐỘ ĐÓNG VAI PHÒNG KHÁM / KHÁCH TÂY]: Hãy đóng vai người bệnh nhân nước ngoài thân thiện hoặc du khách đến phòng khám Đông y của cô ${shortDocName}, nói 1 câu tiếng Anh thật ngắn (kèm phiên âm và dịch nghĩa tiếng Việt trong ngoặc), sau đó trong vai Cô Giáo Nhỏ động viên cô ${shortDocName} đáp lại.\n\nTin nhắn từ cô: ${message}`;
    }

    // Build chat conversation
    const formattedContents: Array<{ role: 'user' | 'model'; parts: [{ text: string }] }> = [];

    if (Array.isArray(history)) {
      for (const h of history.slice(-6)) {
        formattedContents.push({
          role: h.sender === 'doctor' ? 'user' : 'model',
          parts: [{ text: h.text }],
        });
      }
    }

    formattedContents.push({
      role: 'user',
      parts: [{ text: dynamicPrompt }],
    });

    const customInstruction = `${SYSTEM_INSTRUCTION}\n\nLƯU Ý ĐẶC BIỆT: Học viên là cô ${shortDocName} (${docName}). Hãy luôn gọi cô là "cô ${shortDocName}" hoặc "cô bác sĩ ${shortDocName}" với sự kính trọng và gần gũi nhất.`;

    const response = await ai.models.generateContent({
      model: 'gemini-3.7-flash',
      contents: formattedContents,
      config: {
        systemInstruction: customInstruction,
        temperature: 0.7,
      },
    });

    const responseText = response.text || `Dạ con đây ạ! Cô ${shortDocName} cứ từ từ cùng con luyện tập nha! 🥰`;
    return res.json({ text: responseText });
  } catch (error: any) {
    console.error('Error in /api/chat:', error);
    const shortDocName = (req.body?.doctorName || 'Liên').replace(/^Bác sĩ\s+/i, '');
    return res.status(500).json({
      error: 'Có chút trục trặc nhỏ, nhưng cô đừng lo lắng nha! Con đã sẵn sàng lại rồi ạ! 🥰',
      fallbackText: `Dạ con đây ạ! Cô ${shortDocName} thử bấm lại nhé, con luôn ở đây đồng hành cùng cô! 💕`,
    });
  }
});

// API endpoint for AI Personalized Doctor Congratulations based on name and consecutive days streak
app.post('/api/congratulate', async (req, res) => {
  try {
    const { doctorName, consecutiveDays, completedDay, lessonTitle, lessonPhrase, totalStars } = req.body;

    const ai = getGeminiClient();
    const docName = doctorName || 'Bác sĩ';
    const streak = consecutiveDays || 1;
    const day = completedDay || 1;
    const phrase = lessonPhrase || 'Good morning!';
    const title = lessonTitle || 'Bài học Đông Y';

    if (!ai) {
      // High-craft fallback congratulation if API key is not yet set
      return res.json({
        doctorTitle: `Cô ${docName}`,
        consecutiveDays: streak,
        headline: streak >= 3 
          ? `Kỳ tích ${streak} ngày liền bền bỉ cùng Y đạo & Tiếng Anh! 🌿⭐` 
          : `Tuyệt vời quá cô ${docName} ơi! Hoàn thành Ngày ${day} rồi ạ! 🌸`,
        message: `Dạ con chúc mừng cô ${docName} thân yêu! Cô đã hoàn thành Ngày ${day} ("${title}") với câu trọng tâm "${phrase}". Nhìn cô kiên trì ${streak} ngày liên tục thế này, con tin chắc khách quốc tế đến phòng khám sẽ vô cùng an tâm và kính phục tay nghề lẫn sự ân cần của cô ạ! 🥰`,
        verse: streak >= 3 
          ? `"${streak} ngày gieo mầm y thuật / Tiếng Anh lưu loát, vạn bệnh nhân vui."`
          : `"Mỗi ngày một chút kiên trì / Bắt mạch kê đơn, tự tin rạng ngời."`,
        encouragement: `Con gái tặng cô thêm 1 Ngôi sao chăm chỉ ⭐. Cô nghỉ ngơi một chút, uống ngụm nước ấm rồi lát nữa hẵng làm việc tiếp nha cô!`,
      });
    }

    const prompt = `
Bạn là "Cô Giáo Nhỏ" - một người gia sư AI trẻ tuổi, hiếu thảo, kính trọng và yêu thương bác sĩ Đông Y lớn tuổi (gọi là "cô ${docName}").
Cô ${docName} vừa hoàn thành bài học:
- Tên bác sĩ: "${docName}"
- Chuỗi ngày học liên tiếp (Streak): ${streak} ngày
- Bài học vừa xong: Ngày ${day} - "${title}"
- Câu tiếng Anh đã luyện thành công: "${phrase}"
- Tổng số ngôi sao chăm chỉ hiện có: ${totalStars || streak} ⭐

Hãy tạo MỘT LỜI CHÚC MỪNG HOÀN TOÀN CÁ NHÂN HÓA, sâu sắc, ấm áp, đậm chất Y học cổ truyền, tràn đầy sự kính trọng và tự hào của một người con/học trò dành cho cô bác sĩ.
Hãy trả về ĐÚNG định dạng JSON sau (không có markdown code fence ngoài JSON nếu có thể):
{
  "doctorTitle": "Cô ${docName}",
  "consecutiveDays": ${streak},
  "headline": "<Tiêu đề chúc mừng ngắn gọn, truyền cảm hứng, nhắc đến ${streak} ngày liên tiếp hoặc tên cô>",
  "message": "<Lời chúc mừng chân thành 3-4 câu, nhắc tên cô ${docName}, khen ngợi sự kiên trì ${streak} ngày liên tiếp, nhắc câu tiếng Anh '${phrase}' và chúc phòng khám/bệnh nhân của cô>",
  "verse": "<Một câu thơ hoặc ca dao 2 câu lục bát ngắn gọn, vần điệu về Đông Y & sự chăm chỉ của cô>",
  "encouragement": "<Lời dặn dò ấm áp của con gái: ví dụ nhắc cô uống ngụm trà ấm, thư giãn đôi mắt sau khi học>"
}
`;

    const response = await ai.models.generateContent({
      model: 'gemini-3.7-flash',
      contents: [{ role: 'user', parts: [{ text: prompt }] }],
      config: {
        responseMimeType: 'application/json',
        temperature: 0.8,
      },
    });

    const rawText = response.text || '';
    let parsedData;
    try {
      parsedData = JSON.parse(rawText);
    } catch {
      // In case of parsing edge cases
      parsedData = {
        doctorTitle: `Cô ${docName}`,
        consecutiveDays: streak,
        headline: `Tuyệt vời quá cô ${docName}! Chuỗi ${streak} ngày chăm chỉ! ⭐`,
        message: `Dạ con chúc mừng cô ${docName} đã hoàn thành Ngày ${day} ("${phrase}"). Sự bền bỉ ${streak} ngày qua của cô thật đáng nể phục ạ!`,
        verse: `"Kiên trì ngày lại từng ngày / Đông y kết nối, dựng xây nụ cười."`,
        encouragement: `Cô nhớ uống nước ấm và nghỉ ngơi một chút nha cô! 💕`,
      };
    }

    return res.json(parsedData);
  } catch (error: any) {
    console.error('Error in /api/congratulate:', error);
    const docName = req.body?.doctorName || 'Bác sĩ';
    const streak = req.body?.consecutiveDays || 1;
    return res.json({
      doctorTitle: `Cô ${docName}`,
      consecutiveDays: streak,
      headline: `Chúc mừng cô ${docName} đã hoàn thành xuất sắc! 🎉`,
      message: `Dạ con chúc mừng cô ${docName}! Cô đã hoàn thành chuỗi ${streak} ngày học liên tiếp rất chăm chỉ và tuyệt vời ạ! 🥰`,
      verse: `"Mưa dầm thấm đất ngàn năm / Lời hay ý đẹp, vạn phần tự tin."`,
      encouragement: `Con tặng cô thêm 1 Ngôi sao chăm chỉ ⭐ nha cô!`,
    });
  }
});

// Health check endpoint
app.get('/api/health', (req, res) => {
  res.json({ status: 'ok', time: new Date().toISOString() });
});

// Vite middleware & Static Serving
async function startServer() {
  if (process.env.NODE_ENV !== 'production') {
    const vite = await createViteServer({
      server: { middlewareMode: true },
      appType: 'spa',
    });
    app.use(vite.middlewares);
  } else {
    const distPath = path.join(process.cwd(), 'dist');
    app.use(express.static(distPath));
    app.get('*', (req, res) => {
      res.sendFile(path.join(distPath, 'index.html'));
    });
  }

  app.listen(PORT, '0.0.0.0', () => {
    console.log(`Server running on http://0.0.0.0:${PORT}`);
  });
}

startServer();
