import { Injectable, Logger } from '@nestjs/common';
import { GeminiService } from '../../../modules/gemini/gemini.service';

@Injectable()
export class ListeningAiHelper {
  private readonly logger = new Logger(ListeningAiHelper.name);

  constructor(private readonly geminiService: GeminiService) {}

  /**
   * Trích xuất vị trí các từ đục lỗ theo quy luật tiếng Anh học thuật
   */
  extractKeyWordBlanks(text: string, numBlanks: number): number[] {
    const words = text.trim().split(/\s+/);
    if (words.length === 0) return [];
    
    const stopWords = new Set([
      'a', 'an', 'the', 'is', 'are', 'was', 'were', 'am', 'be', 'been', 'being',
      'to', 'of', 'in', 'on', 'at', 'for', 'from', 'by', 'with', 'about', 'against',
      'between', 'into', 'through', 'during', 'before', 'after', 'above', 'below',
      'up', 'down', 'out', 'off', 'over', 'under', 'again', 'further', 'then', 'once',
      'here', 'there', 'when', 'where', 'why', 'how', 'all', 'any', 'both', 'each',
      'few', 'more', 'most', 'other', 'some', 'such', 'no', 'nor', 'not', 'only',
      'own', 'same', 'so', 'than', 'too', 'very', 's', 't', 'can', 'will', 'just',
      'don', 'should', 'now', 'i', 'me', 'my', 'myself', 'we', 'our', 'ours', 'ourselves',
      'you', 'your', 'yours', 'yourself', 'yourselves', 'he', 'him', 'his', 'himself',
      'she', 'her', 'hers', 'herself', 'it', 'its', 'itself', 'they', 'them', 'their',
      'theirs', 'themselves', 'what', 'which', 'who', 'whom', 'this', 'that', 'these',
      'those', 'have', 'has', 'had', 'having', 'do', 'does', 'did', 'doing', 'but',
      'if', 'or', 'because', 'as', 'until', 'while', 'would', 'could'
    ]);

    const candidates: { index: number; word: string; score: number }[] = [];

    words.forEach((rawWord, idx) => {
      const clean = rawWord.replace(/[.,\/#!$%\^&\*;:{}=\-_`~()?]/g, "").trim().toLowerCase();
      if (!clean) return;

      let score = clean.length;

      if (stopWords.has(clean)) {
        score -= 15;
      }

      score += Math.random() * 2;

      candidates.push({ index: idx, word: clean, score });
    });

    candidates.sort((a, b) => b.score - a.score);

    const selectedIndices = candidates
      .slice(0, Math.min(numBlanks, candidates.length))
      .map(c => c.index);

    selectedIndices.sort((a, b) => a - b);

    if (selectedIndices.length < numBlanks) {
      const fallbackSet = new Set(selectedIndices);
      for (let i = 0; i < words.length && fallbackSet.size < numBlanks; i++) {
        fallbackSet.add(i);
      }
      return Array.from(fallbackSet).sort((a, b) => a - b);
    }

    return selectedIndices;
  }

  /**
   * Gọi Gemini dịch và đục lỗ (blanks) cho mảng các câu tiếng Anh đầu vào
   */
  async translateAndBlankSentences(
    sentences: any[],
    lessonType: 'dictation' | 'fill_blank',
    blankCount: number
  ): Promise<any[]> {
    const isFillBlank = lessonType === 'fill_blank';
    const numBlanks = Math.max(1, Math.min(5, blankCount));

    try {
      this.logger.log('🤖 Đang yêu cầu Gemini Pro dịch câu và xác định vị trí đục lỗ...');
      const geminiInput = sentences.map(s => ({
        sentenceIndex: s.sentenceIndex,
        text: s.text,
      }));

      const blanksExample = isFillBlank
        ? (numBlanks === 1 
            ? '[6]' 
            : numBlanks === 2 
              ? '[2, 7]' 
              : `[${Array.from({ length: numBlanks }, (_, i) => [2, 6, 7, 8, 3][i] || 0).join(', ')}]`)
        : 'null';

      const blankInstructions = isFillBlank
        ? `Hãy chọn chính xác đúng ĐỦ ${numBlanks} từ vựng quan trọng, mang ý nghĩa trọng tâm học thuật cao (danh từ, động từ chính, tính từ, trạng từ) phân bổ ngẫu nhiên trải rộng trong từng câu (tuyệt đối TRÁNH các chỉ mục liên tiếp kiểu [0, 1] ở đầu câu và TRÁNH các từ phụ trợ cực ngắn như 'a', 'an', 'the', 'is', 'are', 'to'). Trả về mảng số nguyên 'blanks' chứa vị trí index của các từ đó trong câu (tính từ 0). Ví dụ: câu "We are going to have a beautiful vacation", cần đục lỗ ${numBlanks} từ, blanks sẽ là ${blanksExample}.`
        : 'Trường blanks luôn luôn là null.';

      const prompt = `Dưới đây là danh sách câu tiếng Anh:
${JSON.stringify(geminiInput, null, 2)}

Yêu cầu:
1. Dịch từng câu sang tiếng Việt tự nhiên và đặt vào trường "translation".
2. ${blankInstructions}
3. Trả về mảng JSON chính xác cấu trúc mảng ban đầu kèm theo các trường bổ sung:
[
  {
    "sentenceIndex": 0,
    "text": "Câu tiếng Anh ban đầu",
    "translation": "Bản dịch tiếng Việt",
    "blanks": ${blanksExample}
  }
]`;

      const systemInstruction = 'Bạn là một chuyên gia ngôn ngữ học. Hãy trả về kết quả định dạng JSON là một MẢNG CHỨA CÁC ĐỐI TƯỢNG (Array of Objects) hoàn toàn hợp lệ.';

      const mockResponse = geminiInput.map(item => ({
        ...item,
        translation: 'Bản dịch tiếng Việt giả lập.',
        blanks: isFillBlank ? this.extractKeyWordBlanks(item.text, numBlanks) : null,
      }));

      const geminiResult = await this.geminiService.generateContentByTask(prompt, 'admin', {
        systemInstruction,
        mockResponse,
      });

      return sentences.map((s) => {
        const aiItem = Array.isArray(geminiResult)
          ? geminiResult.find(item => item.sentenceIndex === s.sentenceIndex)
          : null;
        
        let blanksVal = aiItem?.blanks;

        if (isFillBlank) {
          const hasConsecutiveZeroStart = Array.isArray(blanksVal) && 
            blanksVal.length > 0 && 
            blanksVal.every((val: number, idx: number) => val === idx);

          if (!Array.isArray(blanksVal) || blanksVal.length !== numBlanks || hasConsecutiveZeroStart) {
            blanksVal = this.extractKeyWordBlanks(s.text, numBlanks);
          }
        } else {
          blanksVal = null;
        }

        return {
          ...s,
          translation: aiItem?.translation || 'Bản dịch tiếng Việt đang cập nhật.',
          blanks: blanksVal,
        };
      });
    } catch (geminiError: any) {
      this.logger.error(`❌ Lỗi khi nhờ Gemini dịch/đục lỗ: ${geminiError.message}`);
      return sentences.map((s) => ({
        ...s,
        translation: 'Dịch nghĩa đang được cập nhật.',
        blanks: isFillBlank ? this.extractKeyWordBlanks(s.text, numBlanks) : null,
      }));
    }
  }

  /**
   * Sử dụng Gemini Pro để bẻ câu theo cấu trúc thời gian tương đối cho Audio
   */
  async processScriptWithGeminiProCombined(
    rawScript: string,
    lessonType: 'dictation' | 'fill_blank',
    blankCount: number
  ): Promise<any[]> {
    const isFillBlank = lessonType === 'fill_blank';
    const numBlanks = Math.max(1, Math.min(5, blankCount));
    
    const blanksExample = isFillBlank
      ? (numBlanks === 1 
          ? '[6]' 
          : numBlanks === 2 
            ? '[2, 7]' 
            : `[${Array.from({ length: numBlanks }, (_, i) => [2, 6, 7, 8, 3][i] || 0).join(', ')}]`)
      : 'null';

    const blankInstructions = isFillBlank
      ? `Hãy chọn chính xác đúng ĐỦ ${numBlanks} từ vựng quan trọng, mang ý nghĩa trọng tâm học thuật cao (danh từ, động từ chính, tính từ, trạng từ) phân bổ ngẫu nhiên trải rộng trong từng câu (tuyệt đối TRÁNH các chỉ mục liên tiếp kiểu [0, 1] ở đầu câu và TRÁNH các từ phụ trợ cực ngắn như 'a', 'an', 'the', 'is', 'are', 'to'). Trả về mảng số nguyên 'blanks' chứa vị trí index của các từ đó trong câu (tính từ 0). Ví dụ: câu "We are going to have a beautiful vacation", cần đục lỗ ${numBlanks} từ, blanks sẽ là ${blanksExample}.`
      : 'Trường blanks luôn luôn là null vì đây là bài chép chính tả.';

    const prompt = `Hãy bẻ đoạn văn bản sau thành các câu đơn lẻ:
"${rawScript}"

Yêu cầu:
1. Ước tính mốc thời gian startTime và endTime tương đối cho từng câu dựa trên độ dài từ vựng. Với tốc độ nói rõ ràng cho người học tiếng Anh, mỗi từ mất khoảng 0.33 giây để phát âm (tốc độ ~3 từ/giây), và cộng thêm khoảng nghỉ tĩnh (silence pause) khoảng 0.8 giây giữa mỗi câu để mốc thời gian khớp hoàn hảo và trải đều thực tế theo chiều dài của audio. Mốc thời gian của câu sau bắt đầu nối tiếp ngay sau câu trước (startTime của câu hiện tại = endTime của câu trước, bắt đầu từ 0.0).
2. Dịch câu đó sang tiếng Việt tự nhiên và đặt vào trường "translation".
3. ${blankInstructions}
4. Trả về mảng JSON cấu trúc chính xác:
[
  {
    "sentenceIndex": 0,
    "text": "Câu tiếng Anh đầy đủ",
    "startTime": 0.0,
    "endTime": 3.5,
    "translation": "Bản dịch tiếng Việt",
    "blanks": ${blanksExample}
  }
]`;

    const systemInstruction = 'Bạn là một chuyên gia ngôn ngữ học. Hãy trả về kết quả định dạng JSON là một MẢNG CHỨA CÁC ĐỐI TƯỢNG (Array of Objects) hoàn toàn hợp lệ. Không thêm markdown hay bất cứ text giải thích nào.';

    const mockResponse = [
      {
        sentenceIndex: 0,
        text: rawScript,
        startTime: 0.0,
        endTime: rawScript.split(' ').length * 0.33 + 0.8,
        translation: 'Bản dịch tiếng Việt giả lập.',
        blanks: isFillBlank ? this.extractKeyWordBlanks(rawScript, numBlanks) : null,
      }
    ];

    try {
      this.logger.log('🤖 Đang yêu cầu Gemini Pro xử lý kịch bản chữ (manual-create)...');
      const result = await this.geminiService.generateContentByTask(prompt, 'admin', {
        systemInstruction,
        mockResponse,
      });

      if (!Array.isArray(result)) {
        throw new Error('Dữ liệu AI trả về không phải là một mảng.');
      }

      // Hậu xử lý: Đảm bảo đục lỗ ngẫu nhiên vào các từ trọng tâm của câu
      if (isFillBlank) {
        for (const item of result) {
          const text = item.text || '';
          const hasConsecutiveZeroStart = Array.isArray(item.blanks) && 
            item.blanks.length > 0 && 
            item.blanks.every((val: number, idx: number) => val === idx);

          if (!Array.isArray(item.blanks) || item.blanks.length !== numBlanks || hasConsecutiveZeroStart) {
            item.blanks = this.extractKeyWordBlanks(text, numBlanks);
          }
        }
      }

      return result;
    } catch (err: any) {
      this.logger.error(`❌ Lỗi bẻ câu bằng Gemini: ${err.message}. Tự động fallback sang tách câu bằng Regex.`);
      
      // Tách câu bằng Regex thông minh (.?! hoặc theo khoảng trống nếu câu dài)
      const rawSentences = rawScript
        .match(/[^.!?]+[.!?]+|\S+/g)
        ?.map(s => s.trim())
        .filter(Boolean) || [rawScript];

      let lastEndTime = 0.0;
      return rawSentences.map((sentenceText, idx) => {
        const wordCount = sentenceText.split(/\s+/).length;
        // Giả lập 0.35s cho một từ, tối thiểu 2.0s
        const duration = Math.max(2.0, wordCount * 0.35);
        const start = lastEndTime;
        const end = parseFloat((start + duration).toFixed(1));
        lastEndTime = parseFloat((end + 0.6).toFixed(1)); // 0.6s nghỉ giữa câu

        return {
          sentenceIndex: idx,
          text: sentenceText,
          startTime: start,
          endTime: end,
          translation: 'Dịch nghĩa đang được cập nhật.',
          blanks: isFillBlank ? this.extractKeyWordBlanks(sentenceText, numBlanks) : null,
        };
      });
    }
  }

  /**
   * Sử dụng Gemini Pro dịch hàng loạt phụ đề YouTube và tính toán đục lỗ blanks cho Video
   */
  async processSubtitlesWithGeminiProCombined(
    subtitles: { text: string; start: number; duration: number }[],
    lessonType: 'dictation' | 'fill_blank',
    blankCount: number
  ): Promise<any[]> {
    const isFillBlank = lessonType === 'fill_blank';
    const numBlanks = Math.max(1, Math.min(5, blankCount));

    const blanksExample = isFillBlank
      ? (numBlanks === 1 
          ? '[6]' 
          : numBlanks === 2 
            ? '[2, 7]' 
            : `[${Array.from({ length: numBlanks }, (_, i) => [2, 6, 7, 8, 3][i] || 0).join(', ')}]`)
      : 'null';

    const blankInstructions = isFillBlank
      ? `Hãy chọn chính xác đúng ĐỦ ${numBlanks} từ vựng quan trọng, mang ý nghĩa trọng tâm học thuật cao (danh từ, động từ chính, tính từ, trạng từ) phân bổ ngẫu nhiên trải rộng trong từng câu (tuyệt đối TRÁNH các chỉ mục liên tiếp kiểu [0, 1] ở đầu câu và TRÁNH các từ phụ trợ cực ngắn như 'a', 'an', 'the', 'is', 'are', 'to'). Trả về mảng số nguyên 'blanks' chứa vị trí index của các từ đó trong câu (tính từ 0). Ví dụ: câu "We are going to have a beautiful vacation", cần đục lỗ ${numBlanks} từ, blanks sẽ là ${blanksExample}.`
      : 'Trường blanks luôn luôn là null.';

    const inputData = subtitles.map((sub, idx) => ({
      sentenceIndex: idx,
      text: sub.text,
      startTime: sub.start,
      endTime: sub.start + sub.duration
    }));

    const prompt = `Dưới đây là danh sách câu phụ đề kèm mốc thời gian:
${JSON.stringify(inputData, null, 2)}

Yêu cầu:
1. Dịch từng câu sang tiếng Việt tự nhiên và đặt vào trường "translation".
2. ${blankInstructions}
3. Trả về mảng JSON chính xác cấu trúc ban đầu kèm translation và blanks:
[
  {
    "sentenceIndex": 0,
    "text": "...",
    "startTime": ...,
    "endTime": ...,
    "translation": "Bản dịch tiếng Việt",
    "blanks": ${blanksExample}
  }
]`;

    const systemInstruction = 'Bạn là một chuyên gia ngôn ngữ học. Hãy trả về kết quả định dạng JSON là một MẢNG CHỨA CÁC ĐỐI TƯỢNG (Array of Objects) hoàn toàn hợp lệ.';

    const mockResponse = inputData.map((sub) => ({
      ...sub,
      translation: 'Bản dịch tiếng Việt giả lập.',
      blanks: isFillBlank ? this.extractKeyWordBlanks(sub.text, numBlanks) : null,
    }));

    try {
      this.logger.log('🤖 Đang yêu cầu Gemini Pro dịch hàng loạt phụ đề YouTube...');
      const result = await this.geminiService.generateContentByTask(prompt, 'admin', {
        systemInstruction,
        mockResponse,
      });

      if (!Array.isArray(result)) {
        throw new Error('Dữ liệu AI trả về không phải là một mảng.');
      }

      // Hậu xử lý: Đảm bảo đục lỗ ngẫu nhiên vào các từ trọng tâm của câu
      if (isFillBlank) {
        for (const item of result) {
          const text = item.text || '';
          const hasConsecutiveZeroStart = Array.isArray(item.blanks) && 
            item.blanks.length > 0 && 
            item.blanks.every((val: number, idx: number) => val === idx);

          if (!Array.isArray(item.blanks) || item.blanks.length !== numBlanks || hasConsecutiveZeroStart) {
            item.blanks = this.extractKeyWordBlanks(text, numBlanks);
          }
        }
      }

      return result;
    } catch (err: any) {
      this.logger.error(`❌ Lỗi dịch phụ đề bằng Gemini Pro: ${err.message}. Fallback sang dữ liệu giả lập dịch.`);
      return mockResponse;
    }
  }

  /**
   * Tạo bản xem trước (preview) bài học từ tệp phụ đề SRT đã parse
   */
  async previewSrtLesson(
    title: string,
    difficulty: 'Beginner' | 'Intermediate' | 'Advanced',
    lessonType: 'dictation' | 'fill_blank',
    mediaType: 'audio' | 'video',
    mediaUrl: string,
    parsedSentences: any[],
    blankCount: number,
  ): Promise<any> {
    const isFillBlank = lessonType === 'fill_blank';
    const numBlanks = Math.max(1, Math.min(5, blankCount));
    let sentences = [...parsedSentences];

    const needsGemini = sentences.some(s => 
      !s.translation || 
      s.translation.trim() === '' || 
      (isFillBlank && (!Array.isArray(s.blanks) || s.blanks.length === 0))
    );

    if (needsGemini) {
      try {
        this.logger.log('🤖 Đang gửi các câu thoại SRT sang Gemini AI để dịch và đục lỗ...');
        const geminiInput = sentences.map(s => ({
          sentenceIndex: s.sentenceIndex,
          text: s.text,
          translation: s.translation || '',
        }));

        const blanksExample = isFillBlank
          ? (numBlanks === 1 
              ? '[6]' 
              : numBlanks === 2 
                ? '[2, 7]' 
                : `[${Array.from({ length: numBlanks }, (_, i) => [2, 6, 7, 8, 3][i] || 0).join(', ')}]`)
          : 'null';

        const blankInstructions = isFillBlank
          ? `Hãy chọn chính xác đúng ĐỦ ${numBlanks} từ vựng quan trọng, mang ý nghĩa trọng tâm học thuật cao (danh từ, động từ chính, tính từ, trạng từ) phân bổ ngẫu nhiên trải rộng trong từng câu (tuyệt đối TRÁNH các chỉ mục liên tiếp kiểu [0, 1] ở đầu câu và TRÁNH các từ phụ trợ cực ngắn như 'a', 'an', 'the', 'is', 'are', 'to'). Trả về mảng số nguyên 'blanks' chứa vị trí index của các từ đó trong câu (tính từ 0). Ví dụ: câu "We are going to have a beautiful vacation", cần đục lỗ ${numBlanks} từ, blanks sẽ là ${blanksExample}.`
          : 'Trường blanks luôn luôn là null.';

        const prompt = `Dưới đây là danh sách câu tiếng Anh (một số câu có thể đã có sẵn bản dịch tiếng Việt):
${JSON.stringify(geminiInput, null, 2)}

Yêu cầu:
1. Đối với các câu chưa có bản dịch tiếng Việt (hoặc bản dịch rỗng ""), hãy dịch chúng sang tiếng Việt tự nhiên và đặt vào trường "translation". Nếu câu đã có bản dịch sẵn, vui lòng giữ nguyên bản dịch đó.
2. ${blankInstructions}
3. Trả về mảng JSON chính xác cấu trúc mảng ban đầu kèm theo các trường bổ sung:
[
  {
    "sentenceIndex": 0,
    "text": "Câu tiếng Anh ban đầu",
    "translation": "Bản dịch tiếng Việt",
    "blanks": ${blanksExample}
  }
]`;

        const systemInstruction = 'Bạn là một chuyên gia ngôn ngữ học. Hãy trả về kết quả định dạng JSON là một MẢNG CHỨA CÁC ĐỐI TƯỢNG (Array of Objects) hoàn toàn hợp lệ.';

        const mockResponse = geminiInput.map(item => ({
          ...item,
          translation: item.translation || 'Bản dịch tiếng Việt giả lập.',
          blanks: isFillBlank ? this.extractKeyWordBlanks(item.text, numBlanks) : null,
        }));

        const geminiResult = await this.geminiService.generateContentByTask(prompt, 'admin', {
          systemInstruction,
          mockResponse,
        });

        sentences = sentences.map((s) => {
          const aiItem = Array.isArray(geminiResult)
            ? geminiResult.find(item => item.sentenceIndex === s.sentenceIndex)
            : null;
          
          let blanksVal = aiItem?.blanks;

          if (isFillBlank) {
            const hasConsecutiveZeroStart = Array.isArray(blanksVal) && 
              blanksVal.length > 0 && 
              blanksVal.every((val: number, idx: number) => val === idx);

            if (!Array.isArray(blanksVal) || blanksVal.length !== numBlanks || hasConsecutiveZeroStart) {
              blanksVal = this.extractKeyWordBlanks(s.text, numBlanks);
            }
          } else {
            blanksVal = null;
          }

          return {
            ...s,
            translation: s.translation || aiItem?.translation || 'Bản dịch tiếng Việt đang cập nhật.',
            blanks: blanksVal,
          };
        });
      } catch (geminiError: any) {
        this.logger.error(`❌ Lỗi khi nhờ Gemini dịch/đục lỗ SRT: ${geminiError.message}`);
        sentences = sentences.map((s) => ({
          ...s,
          translation: s.translation || 'Dịch nghĩa đang được cập nhật.',
          blanks: isFillBlank ? this.extractKeyWordBlanks(s.text, numBlanks) : null,
        }));
      }
    } else {
      sentences = sentences.map(s => ({
        ...s,
        blanks: isFillBlank ? (Array.isArray(s.blanks) ? s.blanks : this.extractKeyWordBlanks(s.text, numBlanks)) : null
      }));
    }

    return {
      title,
      difficulty,
      mediaType,
      lessonType,
      mediaUrl,
      origin: 'manual',
      sentences,
    };
  }
}
