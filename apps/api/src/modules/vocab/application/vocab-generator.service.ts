import { Injectable, Logger } from '@nestjs/common';
import { ConfigService } from '@nestjs/config';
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
  imagePrompt?: string;
}

@Injectable()
export class VocabGeneratorService {
  private readonly logger = new Logger(VocabGeneratorService.name);

  constructor(
    private readonly configService: ConfigService,
    @InjectRepository(Word) private readonly wordRepository: Repository<Word>,
    @InjectRepository(Topic) private readonly topicRepository: Repository<Topic>,
  ) {}

  /**
   * Tạo bản mẫu chi tiết từ vựng để người dùng/admin xem trước và chỉnh sửa thủ công (không dùng AI)
   * @param word Từ vựng tiếng Anh
   */
  async generateVocabDetails(word: string): Promise<IGeneratedVocab> {
    const cleanWord = word.trim().toLowerCase();
    
    // Kiểm tra xem từ đã có sẵn trong CSDL chưa
    const existing = await this.wordRepository.findOne({ where: { word: cleanWord } });
    if (existing) {
      return {
        word: existing.word,
        phonetic: existing.phonetic || '',
        partOfSpeech: existing.partOfSpeech || 'noun',
        meaningVi: existing.meaningVi || '',
        definitionEn: existing.definitionEn || '',
        exampleEn: existing.exampleEn || '',
        exampleVi: existing.exampleVi || '',
      };
    }

    return {
      word: cleanWord,
      phonetic: '',
      partOfSpeech: 'noun',
      meaningVi: `Nghĩa tiếng Việt cho từ ${cleanWord}`,
      definitionEn: `Definition for ${cleanWord}`,
      exampleEn: `Example sentence using ${cleanWord}`,
      exampleVi: `Bản dịch ví dụ tiếng Việt cho ${cleanWord}`,
    };
  }

  /**
   * Tạo thủ công một chủ đề bộ từ vựng mới
   */
  async generateVocabBatch(promptText: string, wordsInputOrCount?: Partial<Word>[] | number): Promise<Topic> {
    const newTopic = this.topicRepository.create({
      name: promptText.substring(0, 50) + (promptText.length > 50 ? '...' : ''),
      description: `Bộ từ vựng chủ đề: ${promptText}`,
    });
    const savedTopic = await this.topicRepository.save(newTopic);

    const wordsInput = Array.isArray(wordsInputOrCount) ? wordsInputOrCount : [];
    if (wordsInput.length > 0) {
      const wordsToSave = wordsInput.map(v => this.wordRepository.create({
        word: v.word || 'new_word',
        phonetic: v.phonetic || '',
        partOfSpeech: v.partOfSpeech || 'noun',
        meaningVi: v.meaningVi || '',
        definitionEn: v.definitionEn || '',
        exampleEn: v.exampleEn || '',
        exampleVi: v.exampleVi || '',
        imageUrl: v.imageUrl || '',
        difficultyLevel: v.difficultyLevel || 'Beginner',
        topicId: savedTopic.id,
      }));
      await this.wordRepository.save(wordsToSave);
    }
    
    return savedTopic;
  }
}
