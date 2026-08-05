import { Injectable, BadRequestException } from '@nestjs/common';
import { IWritingFeedback, IWritingSubmission, IWritingError } from '@twen-learning/shared';

@Injectable()
export class SubmitWritingUseCase {
  async execute(submission: IWritingSubmission, taskPrompt?: string): Promise<IWritingFeedback> {
    if (!submission || !submission.userText || submission.userText.trim().length === 0) {
      throw new BadRequestException('Nội dung bài viết không được để trống.');
    }

    const text = submission.userText.trim();
    const words = text.split(/\s+/).filter(w => w.length > 0);

    if (words.length < 5) {
      throw new BadRequestException('Nội dung bài viết quá ngắn (phải có ít nhất 5 từ).');
    }

    // Thuật toán đánh giá chỉ số thống kê văn bản thủ công (Non-AI)
    const sentences = text.split(/(?<=[.!?])\s+/).filter(s => s.length > 0);
    const uniqueWords = new Set(words.map(w => w.toLowerCase().replace(/[^a-z]/g, '')));
    const avgWordsPerSentence = Math.round((words.length / (sentences.length || 1)) * 10) / 10;
    const vocabRichness = Math.round((uniqueWords.size / words.length) * 100);

    // Tính điểm dựa trên thống kê
    let score = 70;
    if (words.length >= 30) score += 10;
    if (words.length >= 80) score += 10;
    if (vocabRichness > 60) score += 5;
    if (avgWordsPerSentence >= 8 && avgWordsPerSentence <= 20) score += 5;
    score = Math.min(100, Math.max(50, score));

    // Đánh giá cấp độ CEFR ước tính
    let cefrLevel = 'A1';
    if (words.length >= 100 && avgWordsPerSentence >= 14) cefrLevel = 'C1';
    else if (words.length >= 70 && avgWordsPerSentence >= 12) cefrLevel = 'B2';
    else if (words.length >= 40 && avgWordsPerSentence >= 10) cefrLevel = 'B1';
    else if (words.length >= 20) cefrLevel = 'A2';

    // Kiểm tra quy tắc ngữ pháp & chính tả căn bản (Rule-based)
    const errorsList: IWritingError[] = [];

    // Kiểm tra viết hoa đầu câu
    sentences.forEach(s => {
      const trimmed = s.trim();
      if (trimmed.length > 0 && trimmed[0] !== trimmed[0].toUpperCase() && /[a-z]/.test(trimmed[0])) {
        errorsList.push({
          originalText: trimmed.substring(0, 10),
          correctedText: trimmed[0].toUpperCase() + trimmed.substring(1, 10),
          errorType: 'punctuation',
          explanation: 'Chữ cái đầu tiên của câu nên được viết hoa.',
        });
      }
    });

    // Kiểm tra đại từ "i" độc lập
    words.forEach(w => {
      if (w === 'i') {
        errorsList.push({
          originalText: 'i',
          correctedText: 'I',
          errorType: 'punctuation',
          explanation: 'Đại từ xưng hô "I" trong tiếng Anh luôn được viết hoa.',
        });
      }
    });

    const suggestions: string[] = [
      `Bài viết của bạn có ${words.length} từ và ${sentences.length} câu.`,
      `Độ phong phú từ vựng đạt ${vocabRichness}%.`,
      'Hãy tiếp tục thực hành mở rộng câu bằng các liên từ (because, although, however).',
    ];

    const overallEvaluation = `Bài viết ghi nhận tổng cộng ${words.length} từ. Cấu trúc câu trung bình ${avgWordsPerSentence} từ/câu. Điểm đánh giá phân tích kỹ thuật đạt ${score}/100.`;

    return {
      score,
      errorsList,
      suggestions,
      overallEvaluation,
      cefrLevel,
    };
  }
}
