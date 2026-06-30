import { Injectable, Logger } from '@nestjs/common';
import { ConfigService } from '@nestjs/config';
import { IAiService } from '../../domain/ports/ai-service.interface';
import { IWritingFeedback } from '@twen-learning/shared';
import { GoogleGenerativeAI } from '@google/generative-ai';

@Injectable()
export class OpenAiAdapter implements IAiService {
  private readonly logger = new Logger(OpenAiAdapter.name);
  private readonly apiKey: string;
  private readonly useMock: boolean;

  constructor(private readonly configService: ConfigService) {
    this.apiKey = this.configService.get<string>('GEMINI_API_KEY');
    this.useMock = this.configService.get<string>('USE_MOCK_AI') === 'true' || !this.apiKey || this.apiKey.includes('placeholder');
    
    if (this.useMock) {
      this.logger.warn('⚠️ Gemini Writing Adapter đang chạy ở chế độ MOCK do chưa cấu hình GEMINI_API_KEY hợp lệ.');
    } else {
      this.logger.log('🚀 Gemini Writing Adapter khởi động thành công với API Key cấu hình.');
    }
  }

  async evaluateWriting(text: string, prompt?: string): Promise<IWritingFeedback> {
    if (this.useMock) {
      return this.getMockFeedback(text, prompt);
    }

    try {
      this.logger.log('🤖 Đang đánh giá bài viết bằng Google Gemini...');
      const genAI = new GoogleGenerativeAI(this.apiKey);
      const model = genAI.getGenerativeModel({
        model: 'gemini-flash-latest',
        generationConfig: {
          responseMimeType: 'application/json',
        },
        systemInstruction: `You are an elite English as a Second Language (ESL) professor and examiner.
Analyze the user's submitted English text, optionally keeping in mind the task prompt provided.
Identify all grammatical, spelling, vocabulary, punctuation, or coherence errors.
You MUST respond with a JSON object ONLY conforming exactly to the requested schema.
All explanations and feedback MUST be written in Vietnamese for the learner to understand.`
      });

      const schemaPrompt = `Analyze the writing based on this JSON Schema structure:
{
  "score": number, // an integer from 0 to 100 based on grammar accuracy, vocabulary choice, and clarity
  "errorsList": [
    {
      "originalText": string,   // the exact incorrect phrase or sentence
      "correctedText": string,  // the suggested correction
      "errorType": "grammar" | "spelling" | "vocabulary" | "punctuation" | "coherence" | "other",
      "explanation": string     // a clear, helpful explanation in Vietnamese
    }
  ],
  "suggestions": string[],      // a list of 2-3 specific suggestions in Vietnamese to write better or use higher-level vocabulary
  "overallEvaluation": string,  // a summary of their performance in Vietnamese (1-3 sentences)
  "cefrLevel": "A1" | "A2" | "B1" | "B2" | "C1" | "C2" // estimated CEFR level
}

Task Prompt: ${prompt || 'None specified. General writing evaluation.'}
User's Submitted Text: "${text}"`;

      const result = await model.generateContent(schemaPrompt);
      const content = result.response.text();
      const feedback: IWritingFeedback = JSON.parse(content);
      return feedback;

    } catch (error: any) {
      this.logger.error(`Lỗi khi gọi Gemini API: ${error.message}. Tự động fallback sang Mock feedback để tránh crash.`);
      return this.getMockFeedback(text, prompt);
    }
  }

  // Pre-programmed smart mock evaluation for demonstration and offline testing
  private getMockFeedback(text: string, prompt?: string): IWritingFeedback {
    const wordCount = text.trim().split(/\s+/).length;
    const lowerText = text.toLowerCase();
    const errorsList = [];
    
    // Simulate smart error checking based on common errors
    if (lowerText.includes('he go ') || lowerText.includes('he go to')) {
      errorsList.push({
        originalText: 'he go',
        correctedText: 'he goes',
        errorType: 'grammar',
        explanation: "Chủ ngữ là ngôi thứ ba số ít 'He', động từ hiện tại đơn 'go' cần chia thành 'goes'.",
      });
    }
    
    if (text.includes(' i ') || text.startsWith('i ')) {
      errorsList.push({
        originalText: 'i',
        correctedText: 'I',
        errorType: 'punctuation',
        explanation: "Đại từ nhân xưng 'I' (tôi) luôn luôn phải viết hoa trong tiếng Anh.",
      });
    }

    if (lowerText.includes('beautifuler')) {
      errorsList.push({
        originalText: 'beautifuler',
        correctedText: 'more beautiful',
        errorType: 'grammar',
        explanation: "'Beautiful' là tính từ dài, dạng so sánh hơn phải sử dụng 'more beautiful' thay vì đuôi '-er'.",
      });
    }

    // Default mock errors if no specific ones matched
    if (errorsList.length === 0 && wordCount < 15) {
      errorsList.push({
        originalText: 'some simple sentences',
        correctedText: 'more complex sentences with linking words',
        errorType: 'vocabulary',
        explanation: "Từ vựng còn đơn giản. Nên sử dụng các liên từ như 'although', 'furthermore' để tăng tính mạch lạc.",
      });
    }

    const baseScore = Math.min(100, Math.max(45, 95 - errorsList.length * 8 + (wordCount > 30 ? 5 : 0)));

    return {
      score: baseScore,
      errorsList,
      suggestions: [
        'Hãy thử viết các câu phức bằng cách sử dụng liên từ (because, although, while, so that).',
        'Đa dạng hóa vốn từ vựng bằng cách tra cứu từ đồng nghĩa (synonyms) cho các từ phổ biến như: happy, bad, important.',
        'Đọc nhiều văn bản tiếng Anh để tích lũy phản xạ tự nhiên khi sử dụng giới từ.'
      ],
      overallEvaluation: `Bài viết có độ dài ${wordCount} từ. ${
        errorsList.length > 0 
          ? `Bạn đã mắc khoảng ${errorsList.length} lỗi về ngữ pháp/diễn đạt. Hãy rà soát lại theo hướng dẫn.`
          : 'Bài viết tương đối tốt, mạch lạc và ít lỗi sai nghiêm trọng. Hãy tiếp tục phát huy!'
      }`,
      cefrLevel: wordCount < 15 ? 'A1' : wordCount < 40 ? 'A2' : 'B1',
    };
  }
}
