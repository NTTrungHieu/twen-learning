import { Injectable, Logger } from '@nestjs/common';
import { ConfigService } from '@nestjs/config';
import { GoogleGenerativeAI } from '@google/generative-ai';

@Injectable()
export class GeminiService {
  private readonly logger = new Logger(GeminiService.name);
  private readonly apiKey: string;
  private readonly adminModel: string;
  private readonly userModel: string;
  private readonly useMock: boolean;
  private genAI: GoogleGenerativeAI | null = null;

  constructor(private readonly configService: ConfigService) {
    this.apiKey = this.configService.get<string>('GEMINI_API_KEY') || '';
    this.adminModel = this.configService.get<string>('GEMINI_ADMIN_MODEL') || 'gemini-2.0-flash';
    this.userModel = this.configService.get<string>('GEMINI_USER_MODEL') || 'gemini-2.0-flash';
    this.useMock =
      this.configService.get<string>('USE_MOCK_AI') === 'true' ||
      !this.apiKey ||
      this.apiKey.includes('placeholder');

    if (!this.useMock && this.apiKey) {
      try {
        this.genAI = new GoogleGenerativeAI(this.apiKey);
        this.logger.log(
          `🚀 GeminiService khởi tạo thành công. Admin Model: ${this.adminModel}, User Model: ${this.userModel}`
        );
      } catch (err: any) {
        this.logger.error(`❌ Lỗi khi khởi tạo GoogleGenerativeAI: ${err.message}`);
        this.useMock = true;
      }
    } else {
      this.logger.warn('⚠️ GeminiService đang chạy ở chế độ MOCK.');
    }
  }

  /**
   * Trả về chế độ Mock AI đang được cấu hình
   */
  isMockEnabled(): boolean {
    return this.useMock;
  }

  /**
   * Hàm tổng quát đa nhiệm hỗ trợ kiến trúc đa mô hình (Hybrid)
   * - taskType === 'admin' -> Gọi gemini-1.5-pro và áp dụng responseMimeType: "application/json"
   * - taskType === 'user'  -> Gọi gemini-2.0-flash tối ưu tốc độ phản hồi thấp (Low Latency)
   * 
   * @param prompt Văn bản prompt gửi tới mô hình AI
   * @param taskType Loại tác vụ ('admin' hoặc 'user')
   * @param options Các tuỳ chọn bổ sung (systemInstruction, responseMimeType, v.v.)
   */
  async generateContentByTask(
    prompt: string,
    taskType: 'admin' | 'user',
    options?: {
      systemInstruction?: string;
      responseMimeType?: string;
      temperature?: number;
      mockResponse?: any;
    }
  ): Promise<any> {
    if (this.useMock) {
      this.logger.warn(
        `[MOCK AI] generateContentByTask: taskType=${taskType}. Trả về dữ liệu giả lập.`
      );
      if (options?.mockResponse) {
        return options.mockResponse;
      }
      return {
        mock: true,
        taskType,
        message: 'Google Gemini API đang chạy ở chế độ Mock.',
      };
    }

    try {
      const modelName = taskType === 'admin' ? this.adminModel : this.userModel;
      this.logger.log(`🤖 Đang gửi yêu cầu tới model "${modelName}" (Tác vụ: ${taskType})...`);

      const generationConfig: any = {};
      
      // Admin task mặc định kích hoạt JSON Mode
      if (taskType === 'admin') {
        generationConfig.responseMimeType = 'application/json';
      } else if (options?.responseMimeType) {
        generationConfig.responseMimeType = options.responseMimeType;
      }

      if (options?.temperature !== undefined) {
        generationConfig.temperature = options.temperature;
      }

      const model = this.genAI!.getGenerativeModel({
        model: modelName,
        generationConfig,
        systemInstruction: options?.systemInstruction,
      });

      const result = await model.generateContent(prompt);
      const text = result.response.text();

      // Nếu yêu cầu JSON Mode, tiến hành parse sang object
      if (generationConfig.responseMimeType === 'application/json') {
        try {
          return JSON.parse(text.trim());
        } catch (parseError: any) {
          this.logger.error(`❌ Phản hồi từ Gemini không khớp định dạng JSON: ${text}`);
          throw new Error(`AI trả về định dạng JSON lỗi: ${parseError.message}`);
        }
      }

      return text;
    } catch (error: any) {
      this.logger.error(`❌ Lỗi khi thực thi tác vụ AI (${taskType}): ${error.message}`);
      throw error;
    }
  }
}
