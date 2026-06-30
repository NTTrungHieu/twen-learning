import { Injectable, Logger } from '@nestjs/common';
import { ConfigService } from '@nestjs/config';
import { GeminiService } from '../../gemini/gemini.service';
import { InjectRepository } from '@nestjs/typeorm';
import { Repository } from 'typeorm';
import { Word } from '../entities/word.entity';
import { Topic } from '../entities/topic.entity';

export interface IGeneratedVocab {
  word: string;
  phonetic: string;
  partOfSpeech: string;
  meaningVi: string;
  definitionEn: string;
  exampleEn: string;
  exampleVi: string;
  imagePrompt: string; // Prompt used to search or generate illustrations
}

@Injectable()
export class VocabGeneratorService {
  private readonly logger = new Logger(VocabGeneratorService.name);
  private readonly apiKey: string;
  private readonly useMock: boolean;

  constructor(
    private readonly configService: ConfigService,
    @InjectRepository(Word) private readonly wordRepository: Repository<Word>,
    @InjectRepository(Topic) private readonly topicRepository: Repository<Topic>,
    private readonly geminiService: GeminiService
  ) {
    this.apiKey = this.configService.get<string>('GEMINI_API_KEY') || '';
    this.useMock = this.geminiService.isMockEnabled();

    if (this.useMock) {
      this.logger.warn('⚠️ Gemini Vocab Generator đang chạy ở chế độ MOCK.');
    }
  }

  /**
   * Tự động sinh nội dung từ vựng thông minh bằng Google Gemini hoặc Mock dữ liệu chất lượng cao
   * @param word Từ vựng tiếng Anh (e.g., "ubiquitous")
   */
  async generateVocabDetails(word: string): Promise<IGeneratedVocab> {
    const cleanWord = word.trim().toLowerCase();
    const mockResponse = this.getMockVocab(cleanWord);

    try {
      this.logger.log(`🤖 Đang yêu cầu Gemini Service sinh dữ liệu từ vựng cho: "${cleanWord}"...`);
      const systemInstruction = 'Bạn là một Giáo sư Anh ngữ bản xứ kỳ cựu kết hợp với một Chuyên gia ngôn ngữ song ngữ Việt - Anh. Hãy luôn luôn trả về một đối tượng JSON hợp lệ theo đúng cấu trúc yêu cầu.';
      const prompt = `Hãy phân tích từ vựng tiếng Anh "${cleanWord}" và trả về một cấu trúc JSON chuẩn định dạng sau, không thêm bất kỳ văn bản thừa nào:
{
  "phonetic": "Phiên âm IPA chuẩn của từ",
  "partOfSpeech": "Loại từ (noun/verb/adjective/adverb...)",
  "meaningVi": "Nghĩa tiếng Việt tự nhiên và chuẩn học thuật",
  "definitionEn": "Định nghĩa tiếng Anh súc tích, dễ hiểu",
  "exampleEn": "Một câu ví dụ tiếng Anh đời thường sinh động, chứa từ vựng trên ở ngữ cảnh thực tế",
  "exampleVi": "Bản dịch tiếng Việt hoàn toàn tự nhiên của câu ví dụ trên",
  "imagePrompt": "Một mô tả ngắn bằng tiếng Anh (dưới 15 từ) để dùng làm prompt vẽ hình minh họa cho từ vựng này trên Midjourney/DALL-E"
}`;

      return await this.geminiService.generateContentByTask(prompt, 'user', {
        systemInstruction,
        mockResponse,
      });
    } catch (error: any) {
      this.logger.error(`❌ Lỗi kết nối Gemini Service: ${error.message}. Chuyển sang dùng Mock.`);
      return mockResponse;
    }
  }

  /**
   * Tự động sinh hàng loạt từ vựng dựa trên chủ đề (Prompt)
   * Có kiểm tra chống trùng lặp với CSDL hiện tại.
   */
  async generateVocabBatch(promptText: string, count: number): Promise<Topic> {
    if (count <= 0 || count > 50) {
      throw new Error('Số lượng từ phải từ 1 đến 50.');
    }

    // 1. Lấy danh sách từ hiện có để tránh trùng lặp
    const existingWords = await this.wordRepository.find({ select: ['word'] });
    const existingWordsList = existingWords.map(w => w.word.toLowerCase());
    
    // 2. Gọi AI
    let generatedVocabs: IGeneratedVocab[] & { word?: string }[] = [];
    
    if (this.useMock) {
      // Sinh giả lập
      generatedVocabs = Array.from({ length: count }).map((_, i) => ({
        word: `MockWord${i + 1}`,
        ...this.getMockVocab('ubiquitous')
      }));
    } else {
      try {
        this.logger.log(`🤖 Gemini Service đang sinh ${count} từ vựng cho chủ đề: "${promptText}"...`);
        const systemInstruction = 'Bạn là một chuyên gia ngôn ngữ học. Hãy trả về kết quả định dạng JSON là một MẢNG CHỨA CÁC ĐỐI TƯỢNG (Array of Objects) hoàn toàn hợp lệ. Không thêm markdown hay văn bản thừa.';
        const existingStr = existingWordsList.length > 0 
          ? `\nLƯU Ý CỰC KỲ QUAN TRỌNG: KHÔNG ĐƯỢC sinh ra các từ sau đây vì chúng đã có trong CSDL: [${existingWordsList.slice(-100).join(', ')}].`
          : '';

        const aiPrompt = `Hãy sinh ra ĐÚNG ${count} từ vựng tiếng Anh theo yêu cầu sau: "${promptText}". ${existingStr}
Mỗi đối tượng trong mảng phải có cấu trúc:
{
  "word": "Từ tiếng Anh (phải là từ ĐƠN hoặc cụm từ ngắn)",
  "phonetic": "Phiên âm IPA chuẩn",
  "partOfSpeech": "Loại từ (noun/verb/adjective/adverb...)",
  "meaningVi": "Nghĩa tiếng Việt ngắn gọn",
  "definitionEn": "Định nghĩa tiếng Anh súc tích",
  "exampleEn": "Ví dụ tiếng Anh",
  "exampleVi": "Bản dịch ví dụ tiếng Việt",
  "imagePrompt": "Mô tả ngắn tiếng Anh để vẽ minh họa"
}
Chú ý: Các từ trong mảng không được trùng lặp lẫn nhau!`;

        generatedVocabs = await this.geminiService.generateContentByTask(aiPrompt, 'user', {
          systemInstruction,
          mockResponse: Array.from({ length: count }).map((_, i) => ({
            word: `MockWord${i + 1}`,
            ...this.getMockVocab('ubiquitous')
          })),
        });

        if (!Array.isArray(generatedVocabs)) {
          if (generatedVocabs['words']) generatedVocabs = generatedVocabs['words'];
          else throw new Error('AI did not return an array');
        }

        generatedVocabs = generatedVocabs.slice(0, count);
      } catch (error: any) {
        this.logger.error(`❌ Lỗi sinh batch từ Gemini: ${error.message}`);
        throw new Error('Không thể sinh từ vựng lúc này, vui lòng thử lại.');
      }
    }

    // 3. Lọc lại một lần nữa để chắc chắn AI không cố tình trả về từ trùng
    const finalVocabs = generatedVocabs.filter(
      v => v.word && !existingWordsList.includes(v.word.toLowerCase())
    );

    if (finalVocabs.length === 0) {
      throw new Error('AI không thể tạo thêm từ mới (Tất cả từ đã có trong thư viện).');
    }

    // 4. Lưu vào CSDL
    const newTopic = this.topicRepository.create({
      name: promptText.substring(0, 50) + (promptText.length > 50 ? '...' : ''),
      description: `Được tạo tự động bởi AI (${finalVocabs.length} từ). Yêu cầu gốc: ${promptText}`,
    });
    const savedTopic = await this.topicRepository.save(newTopic);

    const wordsToSave = finalVocabs.map(v => this.wordRepository.create({
      word: v.word,
      phonetic: v.phonetic,
      partOfSpeech: v.partOfSpeech,
      meaningVi: v.meaningVi,
      definitionEn: v.definitionEn,
      exampleEn: v.exampleEn,
      exampleVi: v.exampleVi,
      imageUrl: '', // Có thể tích hợp DALL-E sau
      difficultyLevel: 'Generated',
      topicId: savedTopic.id,
    }));

    await this.wordRepository.save(wordsToSave);
    
    return savedTopic;
  }

  /**
   * Bộ từ vựng mẫu chất lượng cao phục vụ chế độ offline / Mock
   */
  private getMockVocab(word: string): IGeneratedVocab {
    const mockDatabase: Record<string, IGeneratedVocab> = {
      ubiquitous: {
        word: 'ubiquitous',
        phonetic: '/juːˈbɪkwɪtəs/',
        partOfSpeech: 'adjective',
        meaningVi: 'phổ biến, nhan nhản, đâu cũng có',
        definitionEn: 'present, appearing, or found everywhere at the same time',
        exampleEn: 'Smartphones have become ubiquitous in modern society.',
        exampleVi: 'Điện thoại thông minh đã trở nên cực kỳ phổ biến trong xã hội hiện đại.',
        imagePrompt: 'A glowing futuristic smartphone appearing everywhere in a busy neon city, digital art',
      },
      resilient: {
        word: 'resilient',
        phonetic: '/rɪˈzɪliənt/',
        partOfSpeech: 'adjective',
        meaningVi: 'kiên cường, dẻo dai, phục hồi nhanh chóng',
        definitionEn: 'able to withstand or recover quickly from difficult conditions',
        exampleEn: 'She is a resilient girl who always smiles after hardships.',
        exampleVi: 'Cô ấy là một cô gái kiên cường luôn nở nụ cười sau những khó khăn.',
        imagePrompt: 'A small green sprout growing out of dry cracked earth under beautiful sunrise, cinematic',
      },
      ephemeral: {
        word: 'ephemeral',
        phonetic: '/ɪˈfemərəl/',
        partOfSpeech: 'adjective',
        meaningVi: 'phù du, chóng vánh, ngắn ngủi',
        definitionEn: 'lasting for a very short time; transient',
        exampleEn: 'Fame in the internet age is often ephemeral.',
        exampleVi: 'Sự nổi tiếng trong thời đại internet thường rất chóng vánh.',
        imagePrompt: 'A beautiful cherry blossom falling onto calm water surface creating ripples, macro shot',
      }
    };

    const defaultMock: IGeneratedVocab = {
      word,
      phonetic: '/kənˈvɪniənt/',
      partOfSpeech: 'adjective',
      meaningVi: 'tiện lợi, phù hợp',
      definitionEn: 'fitting in well with a person’s needs or plans',
      exampleEn: `This new app makes learning "${word}" very convenient.`,
      exampleVi: `Ứng dụng mới này giúp việc học từ "${word}" trở nên vô cùng tiện lợi.`,
      imagePrompt: `A person happily holding a phone with learning progress on screen, minimalist flat illustration`,
    };

    return mockDatabase[word] || defaultMock;
  }
}
