import { Injectable, Logger } from '@nestjs/common';
import { HttpService } from '@nestjs/axios';
import { ConfigService } from '@nestjs/config';
import { firstValueFrom } from 'rxjs';
import { IWord } from '@twen-learning/shared';
import { InjectRepository } from '@nestjs/typeorm';
import { Repository } from 'typeorm';
import { Topic } from '../entities/topic.entity';
import { UserVocabProgress } from '../entities/user-vocab-progress.entity';

@Injectable()
export class VocabService {
  private readonly logger = new Logger(VocabService.name);

  constructor(
    private readonly httpService: HttpService,
    private readonly configService: ConfigService,
    @InjectRepository(Topic) private readonly topicRepository: Repository<Topic>,
    @InjectRepository(UserVocabProgress) private readonly progressRepository: Repository<UserVocabProgress>,
  ) {}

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
   * Tra cứu dữ liệu từ vựng từ Free Dictionary API (không sử dụng AI)
   * @param word Từ tiếng Anh cần tra cứu
   */
  async getWordData(word: string): Promise<Partial<IWord>> {
    const cleanWord = word.trim().toLowerCase();
    this.logger.log(`🔍 Bắt đầu tra cứu từ vựng trực tuyến: "${cleanWord}"...`);

    try {
      // Gọi tới Free Dictionary API
      const dictUrl = `https://api.dictionaryapi.dev/api/v2/entries/en/${cleanWord}`;
      const response = await firstValueFrom(this.httpService.get(dictUrl));
      
      const dictData = response.data?.[0];
      if (dictData) {
        this.logger.log(`✅ Đã tìm thấy từ "${cleanWord}" trên DictionaryAPI.`);
        
        const phonetic = dictData.phonetic || dictData.phonetics?.find((p: any) => p.text)?.text || '';
        const definitionEn = dictData.meanings?.[0]?.definitions?.[0]?.definition || '';
        const partOfSpeech = dictData.meanings?.[0]?.partOfSpeech || 'noun';
        const exampleEn = dictData.meanings?.[0]?.definitions?.[0]?.example || `This is an example sentence for "${cleanWord}".`;

        return {
          word: cleanWord,
          phonetic,
          partOfSpeech,
          meaningVi: `Nghĩa tiếng Việt của ${cleanWord}`,
          definitionEn,
          exampleEn,
          exampleVi: `Ví dụ tiếng Việt cho ${cleanWord}`,
          difficultyLevel: this.determineDifficulty(cleanWord),
          createdAt: new Date(),
        };
      }
    } catch (err: any) {
      this.logger.warn(`⚠️ DictionaryAPI không tìm thấy dữ liệu cho "${cleanWord}". Trả về mẫu từ trống để nhập thủ công.`);
    }

    // Nếu không tìm thấy, trả về bản mẫu thủ công
    return {
      word: cleanWord,
      phonetic: '',
      partOfSpeech: 'noun',
      meaningVi: '',
      definitionEn: '',
      exampleEn: '',
      exampleVi: '',
      difficultyLevel: this.determineDifficulty(cleanWord),
      createdAt: new Date(),
    };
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
