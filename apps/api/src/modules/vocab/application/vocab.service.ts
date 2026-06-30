import { Injectable, Logger } from '@nestjs/common';
import { HttpService } from '@nestjs/axios';
import { ConfigService } from '@nestjs/config';
import { firstValueFrom } from 'rxjs';
import { IWord } from '@twen-learning/shared';
import { GeminiService } from '../../gemini/gemini.service';
import { InjectRepository } from '@nestjs/typeorm';
import { Repository } from 'typeorm';
import { Topic } from '../entities/topic.entity';
import { UserVocabProgress } from '../entities/user-vocab-progress.entity';


@Injectable()
export class VocabService {
  private readonly logger = new Logger(VocabService.name);
  private readonly apiKey: string;
  private readonly useMock: boolean;

  constructor(
    private readonly httpService: HttpService,
    private readonly configService: ConfigService,
    @InjectRepository(Topic) private readonly topicRepository: Repository<Topic>,
    @InjectRepository(UserVocabProgress) private readonly progressRepository: Repository<UserVocabProgress>,
    private readonly geminiService: GeminiService
  ) {
    this.apiKey = this.configService.get<string>('GEMINI_API_KEY') || '';
    this.useMock = this.geminiService.isMockEnabled();
  }

  /**
   * Lấy danh sách các chủ đề (bộ từ vựng) cùng tiến trình học thực tế của user
   */
  async getTopics(userId: string) {
    const topics = await this.topicRepository.find({
      relations: ['words'],
      order: { createdAt: 'DESC' }
    });

    const progressList = await this.progressRepository.find({
      where: { userId }
    });

    const learnedWordIds = new Set(progressList.map(p => p.wordId));

    return topics.map(topic => {
      const topicWords = topic.words || [];
      const learnedCount = topicWords.filter(w => learnedWordIds.has(w.id)).length;

      return {
        id: topic.id,
        name: topic.name,
        description: topic.description,
        totalWords: topicWords.length,
        learnedCount,
        createdAt: topic.createdAt
      };
    });
  }

  /**
   * Lấy dữ liệu chi tiết của từ vựng từ DictionaryAPI + dịch nghĩa bằng Google Gemini
   * @param word Từ tiếng Anh cần tra cứu
   */
  async getWordData(word: string): Promise<Partial<IWord>> {
    const cleanWord = word.trim().toLowerCase();
    this.logger.log(`🔍 Bắt đầu tra cứu từ vựng: "${cleanWord}"...`);

    try {
      // 1. Sử dụng HttpService của NestJS để gọi tới DictionaryAPI
      const dictUrl = `https://api.dictionaryapi.dev/api/v2/entries/en/${cleanWord}`;
      const response = await firstValueFrom(this.httpService.get(dictUrl));
      
      const dictData = response.data?.[0];
      if (dictData) {
        this.logger.log(`✅ Đã tìm thấy từ "${cleanWord}" trên DictionaryAPI. Bắt đầu bóc tách dữ liệu...`);
        
        // Bóc tách phiên âm, file âm thanh khả dụng, định nghĩa Anh-Anh, loại từ và câu ví dụ
        const phonetic = dictData.phonetic || dictData.phonetics?.find((p: any) => p.text)?.text || '';
        const audioUrl = dictData.phonetics?.find((p: any) => p.audio)?.audio || '';
        const definitionEn = dictData.meanings?.[0]?.definitions?.[0]?.definition || '';
        const partOfSpeech = dictData.meanings?.[0]?.partOfSpeech || 'noun';
        const exampleEn = dictData.meanings?.[0]?.definitions?.[0]?.example || `This is a convenient context for "${cleanWord}".`;

        // 2. Gọi Google Gemini dịch nghĩa tiếng Việt & ví dụ dựa trên ngữ cảnh định nghĩa
        const translations = await this.translateWithGemini(cleanWord, definitionEn, exampleEn);
        const meaningVi = translations.definition_vi;
        const exampleVi = translations.example_vi;

        return {
          word: cleanWord,
          phonetic,
          partOfSpeech,
          meaningVi,
          definitionEn,
          exampleEn,
          exampleVi,
          difficultyLevel: this.determineDifficulty(cleanWord),
          createdAt: new Date(),
        };
      }
    } catch (err: any) {
      // 3. Nếu Dictionary API trả về lỗi (như 404 không tìm thấy từ) hoặc lỗi kết nối, chuyển sang sinh hoàn toàn bằng Gemini
      this.logger.warn(`⚠️ DictionaryAPI trả về lỗi hoặc 404 cho "${cleanWord}". Chuyển sang sinh hoàn toàn bằng Google Gemini...`);
      return this.generateFullyWithAi(cleanWord);
    }

    return this.generateFullyWithAi(cleanWord);
  }

  /**
   * Dịch định nghĩa và câu ví dụ của từ sang tiếng Việt bằng Google Gemini SDK (gemini-2.0-flash)
   */
  async translateWithGemini(
    word: string,
    definitionEn: string,
    exampleEn: string,
  ): Promise<{ definition_vi: string; example_vi: string }> {
    const mockResponse = {
      definition_vi: `nghĩa tiếng Việt mẫu của từ ${word}`,
      example_vi: `Bản dịch ví dụ mẫu tiếng Việt của từ ${word}.`,
    };

    try {
      this.logger.log(`🤖 Đang dịch song ngữ Anh-Việt bằng Gemini Service cho từ: "${word}"...`);
      
      const systemInstruction = 'Bạn là một dịch vụ từ điển song ngữ tối tân. Hãy luôn luôn trả về một đối tượng JSON hợp lệ gồm hai thuộc tính: "definition_vi" (nghĩa tiếng Việt cực kỳ ngắn gọn dưới 5 từ) và "example_vi" (bản dịch câu ví dụ trôi chảy). Không kèm theo bất kỳ văn bản giải thích nào khác ngoài cấu trúc JSON.';
      const prompt = `Từ cần dịch: "${word}"\nĐịnh nghĩa Tiếng Anh: "${definitionEn}"\nVí dụ Tiếng Anh: "${exampleEn}"`;

      const parsed = await this.geminiService.generateContentByTask(prompt, 'user', {
        systemInstruction,
        mockResponse,
      });

      return {
        definition_vi: parsed.definition_vi || `nghĩa của từ ${word}`,
        example_vi: parsed.example_vi || `Ví dụ tiếng Việt cho ${word}`,
      };
    } catch (err: any) {
      this.logger.error(`❌ Lỗi Gemini Service cho từ "${word}": ${err.message}`);
      return {
        definition_vi: `nghĩa của từ ${word}`,
        example_vi: `Bản dịch ví dụ mẫu tiếng Việt.`,
      };
    }
  }

  /**
   * Sinh hoàn toàn từ vựng giả lập bằng Google Gemini khi DictionaryAPI lỗi 404
   */
  private async generateFullyWithAi(word: string): Promise<Partial<IWord>> {
    const mockResponse = {
      phonetic: '/kənˈvɪniənt/',
      partOfSpeech: 'noun',
      definition_vi: 'tiện lợi, tiện ích',
      definitionEn: 'fitting in well with a person’s needs or plans',
      exampleEn: `This is a simulated example for "${word}".`,
      example_vi: `Đây là một ví dụ giả lập cho từ "${word}".`,
    };

    try {
      this.logger.log(`🤖 Đang sinh thông tin hoàn chỉnh bằng Gemini Service cho từ: "${word}"...`);
      const systemInstruction = 'Hãy đóng vai một nhà từ điển học kì cựu. Phân tích từ tiếng Anh được yêu cầu và trả về một đối tượng JSON duy nhất chứa đầy đủ thông tin chi tiết.';
      const prompt = `Hãy trả về thông tin từ vựng cho từ "${word}" theo định dạng JSON chính xác sau:
{
  "phonetic": "Phiên âm IPA của từ",
  "partOfSpeech": "noun/verb/adjective/adverb",
  "definition_vi": "Nghĩa tiếng Việt tự nhiên ngắn gọn dưới 5 từ",
  "definitionEn": "Định nghĩa tiếng Anh dễ hiểu",
  "exampleEn": "Một câu ví dụ tiếng Anh đời thường",
  "example_vi": "Bản dịch câu ví dụ trên sang tiếng Việt"
}`;

      const parsed = await this.geminiService.generateContentByTask(prompt, 'user', {
        systemInstruction,
        mockResponse,
      });

      return {
        word,
        phonetic: parsed.phonetic || '/ˈpəʊst/',
        partOfSpeech: parsed.partOfSpeech || 'noun',
        meaningVi: parsed.definition_vi || `nghĩa của từ ${word}`,
        definitionEn: parsed.definitionEn || `The English term representing "${word}".`,
        exampleEn: parsed.exampleEn || `We can learn more about "${word}".`,
        exampleVi: parsed.example_vi || `Ví dụ tiếng Việt cho từ ${word}`,
        difficultyLevel: this.determineDifficulty(word),
        createdAt: new Date(),
      };
    } catch (err: any) {
      this.logger.error(`❌ Lỗi sinh toàn bộ từ bằng Gemini: ${err.message}`);
      return {
        word,
        phonetic: '/ˈpəʊst/',
        partOfSpeech: 'noun',
        meaningVi: `nghĩa tiếng Việt cho từ ${word}`,
        definitionEn: `The English term representing "${word}".`,
        exampleEn: `We can learn more about the term "${word}" in daily life.`,
        exampleVi: `Ví dụ tiếng Việt cho từ ${word}`,
        difficultyLevel: 'Intermediate',
        createdAt: new Date(),
      };
    }
  }

  /**
   * Thuật toán phân cấp độ từ vựng tự động dựa trên chiều dài của từ
   */
  private determineDifficulty(word: string): 'Beginner' | 'Intermediate' | 'Advanced' {
    if (word.length <= 4) return 'Beginner';
    if (word.length <= 8) return 'Intermediate';
    return 'Advanced';
  }
}
