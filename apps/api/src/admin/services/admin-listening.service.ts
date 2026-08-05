import { Injectable, Logger, BadRequestException } from '@nestjs/common';
import { InjectRepository } from '@nestjs/typeorm';
import { Repository } from 'typeorm';
import { ConfigService } from '@nestjs/config';
import { v2 as cloudinary } from 'cloudinary';
import { ListeningLesson } from '../../modules/listening/entities/listening-lesson.entity';
import { LessonSentence } from '../../modules/listening/entities/lesson-sentence.entity';
import { extractVideoId, getYoutubeSubtitles } from '../../modules/listening/infrastructure/utils/youtube.util';

@Injectable()
export class AdminListeningService {
  private readonly logger = new Logger(AdminListeningService.name);

  constructor(
    @InjectRepository(ListeningLesson)
    private readonly lessonRepository: Repository<ListeningLesson>,
    @InjectRepository(LessonSentence)
    private readonly sentenceRepository: Repository<LessonSentence>,
    private readonly configService: ConfigService,
  ) {
    // Cấu hình Cloudinary từ Env values
    cloudinary.config({
      cloud_name: this.configService.get<string>('CLOUDINARY_CLOUD_NAME'),
      api_key: this.configService.get<string>('CLOUDINARY_API_KEY'),
      api_secret: this.configService.get<string>('CLOUDINARY_API_SECRET'),
    });
  }

  /**
   * Tải tệp Audio lên Cloudinary với resource_type: 'video'
   */
  async uploadAudioToCloudinary(fileBuffer: Buffer): Promise<string> {
    try {
      this.logger.log('📤 Đang tải tệp audio lên Cloudinary...');
      return new Promise((resolve, reject) => {
        const uploadStream = cloudinary.uploader.upload_stream(
          {
            resource_type: 'video',
            folder: 'twen-learning/listening',
          },
          (error, result) => {
            if (error) {
              this.logger.error(`❌ Lỗi upload Cloudinary: ${error.message}`);
              reject(error);
            } else {
              this.logger.log(`✅ Upload thành công. URL: ${result.secure_url}`);
              resolve(result.secure_url);
            }
          }
        );
        uploadStream.end(fileBuffer);
      });
    } catch (err: any) {
      throw new BadRequestException(`Không thể tải tệp âm thanh lên Cloudinary: ${err.message}`);
    }
  }

  /**
   * Thuật toán phân tách dòng kịch bản chữ thủ công (Non-AI)
   */
  private parseRawScriptToSentences(rawScript: string, lessonType: string, blankCount = 1): any[] {
    const lines = rawScript.split('\n').map(l => l.trim()).filter(l => l.length > 0);
    const result: any[] = [];
    let currentTime = 0;

    lines.forEach((line, index) => {
      const words = line.split(/\s+/).filter(w => w.length > 0);
      const estimatedDuration = Math.max(2, Math.round(words.length * 0.4 * 100) / 100);
      const startTime = parseFloat(currentTime.toFixed(2));
      const endTime = parseFloat((currentTime + estimatedDuration).toFixed(2));
      currentTime += estimatedDuration;

      let blanks: number[] = [];
      if (lessonType === 'fill_blank' && words.length > 0) {
        // Tự động tìm vị trí các từ dài nhất để đục lỗ (Rule-based)
        const wordIndices = words.map((w, i) => ({ word: w.replace(/[^a-zA-Z]/g, ''), index: i }))
                                 .filter(item => item.word.length >= 3)
                                 .sort((a, b) => b.word.length - a.word.length);

        blanks = wordIndices.slice(0, Math.min(blankCount, words.length)).map(item => item.index);
      }

      result.push({
        sentenceIndex: index,
        text: line,
        startTime,
        endTime,
        blanks: blanks.length > 0 ? blanks : null,
        translation: null,
      });
    });

    return result;
  }

  /**
   * Tạo/Xem trước bài học Audio thủ công
   */
  async createManualAudioLesson(
    title: string,
    difficulty: 'Beginner' | 'Intermediate' | 'Advanced',
    lessonType: 'dictation' | 'fill_blank',
    fileBuffer: Buffer,
    rawScript: string,
    blankCount: number,
    isConfirmSave = false,
  ): Promise<any> {
    let mediaUrl = '';
    if (isConfirmSave && fileBuffer && fileBuffer.length > 0) {
      try {
        mediaUrl = await this.uploadAudioToCloudinary(fileBuffer);
      } catch (uploadError: any) {
        this.logger.error(`❌ Lỗi upload file audio lên Cloudinary: ${uploadError.message}`);
        throw new BadRequestException('Không thể tải file âm thanh lên server Cloudinary!');
      }
    }

    const sentences = this.parseRawScriptToSentences(rawScript, lessonType, blankCount);

    if (isConfirmSave) {
      return this.saveLessonCombined(
        title,
        difficulty,
        'audio',
        lessonType,
        mediaUrl,
        sentences,
      );
    }

    return {
      title,
      difficulty,
      mediaType: 'audio',
      lessonType,
      mediaUrl,
      origin: 'manual',
      sentences,
    };
  }

  async createAudioLesson(
    title: string,
    difficulty: 'Beginner' | 'Intermediate' | 'Advanced',
    lessonType: 'dictation' | 'fill_blank',
    fileBuffer: Buffer,
    rawScript: string,
    blankCount: number,
  ): Promise<ListeningLesson> {
    return this.createManualAudioLesson(title, difficulty, lessonType, fileBuffer, rawScript, blankCount, true);
  }

  async createVideoLesson(
    title: string,
    difficulty: 'Beginner' | 'Intermediate' | 'Advanced',
    lessonType: 'dictation' | 'fill_blank',
    youtubeUrl: string,
    blankCount: number,
  ): Promise<ListeningLesson> {
    const videoId = extractVideoId(youtubeUrl);
    if (!videoId) {
      throw new BadRequestException('Đường dẫn YouTube không hợp lệ!');
    }

    const subtitles = await getYoutubeSubtitles(videoId, this.logger);
    const sentences = subtitles.map((sub, index) => {
      const words = sub.text.split(/\s+/);
      let blanks: number[] = [];
      if (lessonType === 'fill_blank' && words.length > 0) {
        const wordIndices = words.map((w, i) => ({ word: w.replace(/[^a-zA-Z]/g, ''), index: i }))
                                 .filter(item => item.word.length >= 3)
                                 .sort((a, b) => b.word.length - a.word.length);
        blanks = wordIndices.slice(0, Math.min(blankCount, words.length)).map(item => item.index);
      }
      return {
        sentenceIndex: index,
        text: sub.text,
        startTime: parseFloat(sub.start.toFixed(2)),
        endTime: parseFloat((sub.start + sub.duration).toFixed(2)),
        blanks: blanks.length > 0 ? blanks : null,
        translation: null,
      };
    });

    return this.saveLessonCombined(
      title,
      difficulty,
      'video',
      lessonType,
      videoId,
      sentences,
    );
  }
  
  async previewAudioLesson(
    title: string,
    difficulty: 'Beginner' | 'Intermediate' | 'Advanced',
    lessonType: 'dictation' | 'fill_blank',
    fileBuffer: Buffer,
    rawScript: string,
    blankCount: number,
  ): Promise<any> {
    return this.createManualAudioLesson(title, difficulty, lessonType, fileBuffer, rawScript, blankCount, false);
  }

  async previewVideoLesson(
    title: string,
    difficulty: 'Beginner' | 'Intermediate' | 'Advanced',
    lessonType: 'dictation' | 'fill_blank',
    youtubeUrl: string,
    blankCount: number,
  ): Promise<any> {
    const videoId = extractVideoId(youtubeUrl);
    if (!videoId) {
      throw new BadRequestException('Đường dẫn YouTube không hợp lệ!');
    }

    const subtitles = await getYoutubeSubtitles(videoId, this.logger);
    const sentences = subtitles.map((sub, index) => {
      const words = sub.text.split(/\s+/);
      let blanks: number[] = [];
      if (lessonType === 'fill_blank' && words.length > 0) {
        const wordIndices = words.map((w, i) => ({ word: w.replace(/[^a-zA-Z]/g, ''), index: i }))
                                 .filter(item => item.word.length >= 3)
                                 .sort((a, b) => b.word.length - a.word.length);
        blanks = wordIndices.slice(0, Math.min(blankCount, words.length)).map(item => item.index);
      }
      return {
        sentenceIndex: index,
        text: sub.text,
        startTime: parseFloat(sub.start.toFixed(2)),
        endTime: parseFloat((sub.start + sub.duration).toFixed(2)),
        blanks: blanks.length > 0 ? blanks : null,
        translation: null,
      };
    });

    return {
      title,
      difficulty,
      mediaType: 'video',
      lessonType,
      mediaUrl: videoId,
      origin: 'youtube',
      sentences,
    };
  }

  async previewSrtLesson(
    title: string,
    difficulty: 'Beginner' | 'Intermediate' | 'Advanced',
    lessonType: 'dictation' | 'fill_blank',
    mediaType: 'audio' | 'video',
    mediaUrl: string,
    parsedSentences: any[],
    blankCount: number,
  ): Promise<any> {
    const sentences = parsedSentences.map((sent, index) => {
      const words = (sent.text || '').split(/\s+/);
      let blanks = sent.blanks || [];
      if (lessonType === 'fill_blank' && blanks.length === 0 && words.length > 0) {
        const wordIndices = words.map((w: string, i: number) => ({ word: w.replace(/[^a-zA-Z]/g, ''), index: i }))
                                 .filter((item: any) => item.word.length >= 3)
                                 .sort((a: any, b: any) => b.word.length - a.word.length);
        blanks = wordIndices.slice(0, Math.min(blankCount, words.length)).map((item: any) => item.index);
      }
      return {
        sentenceIndex: index,
        text: sent.text,
        startTime: parseFloat((sent.startTime || 0).toFixed(2)),
        endTime: parseFloat((sent.endTime || 0).toFixed(2)),
        blanks: blanks.length > 0 ? blanks : null,
        translation: sent.translation || null,
      };
    });

    return {
      title,
      difficulty,
      mediaType,
      lessonType,
      mediaUrl,
      origin: mediaType === 'video' ? 'youtube' : 'manual',
      sentences,
    };
  }

  async getAllLessons(difficulty?: string, type?: string, search?: string): Promise<ListeningLesson[]> {
    const query = this.lessonRepository.createQueryBuilder('lesson')
      .leftJoinAndSelect('lesson.sentences', 'sentence')
      .orderBy('lesson.createdAt', 'DESC')
      .addOrderBy('sentence.sentenceIndex', 'ASC');

    if (difficulty) {
      query.andWhere('lesson.difficulty = :difficulty', { difficulty });
    }

    if (type) {
      query.andWhere('lesson.type = :type', { type });
    }

    if (search) {
      query.andWhere('lesson.title ILIKE :search', { search: `%${search}%` });
    }

    return query.getMany();
  }

  async getLessonById(id: string): Promise<ListeningLesson> {
    const lesson = await this.lessonRepository.findOne({
      where: { id },
      relations: ['sentences'],
    });

    if (!lesson) {
      throw new BadRequestException('Không tìm thấy bài học!');
    }

    if (lesson.sentences) {
      lesson.sentences.sort((a, b) => a.sentenceIndex - b.sentenceIndex);
    }

    return lesson;
  }

  async updateLesson(id: string, updateData: any): Promise<ListeningLesson> {
    const lesson = await this.getLessonById(id);

    lesson.title = updateData.title;
    lesson.difficulty = updateData.difficulty;
    lesson.type = updateData.type;
    lesson.description = updateData.description || lesson.description;
    lesson.topic = updateData.topic || lesson.topic;
    lesson.duration = updateData.duration || lesson.duration;
    lesson.mediaUrl = updateData.mediaUrl;

    const savedLesson = await this.lessonRepository.save(lesson);

    await this.sentenceRepository.delete({ lessonId: id });

    if (updateData.sentences && Array.isArray(updateData.sentences)) {
      const sentenceEntities = updateData.sentences.map((sent: any) =>
        this.sentenceRepository.create({
          lessonId: savedLesson.id,
          sentenceIndex: sent.sentenceIndex,
          text: sent.text,
          startTime: parseFloat(sent.startTime || 0),
          endTime: parseFloat(sent.endTime || 0),
          blanks: sent.blanks || null,
          translation: sent.translation || null,
        })
      );
      await this.sentenceRepository.save(sentenceEntities);
    }

    return this.getLessonById(id);
  }

  async deleteLesson(id: string): Promise<void> {
    const lesson = await this.getLessonById(id);
    await this.sentenceRepository.delete({ lessonId: id });
    await this.lessonRepository.remove(lesson);
  }

  async saveLessonCombined(
    title: string,
    difficulty: 'Beginner' | 'Intermediate' | 'Advanced',
    mediaType: 'audio' | 'video',
    lessonType: 'dictation' | 'fill_blank',
    mediaUrl: string,
    sentences: any[]
  ): Promise<ListeningLesson> {
    try {
      this.logger.log(`💾 Đang lưu bài học ${mediaType} - ${lessonType} vào database...`);
      const durationSec = sentences.length > 0 ? sentences[sentences.length - 1].endTime : 60;
      const minutes = Math.floor(durationSec / 60);
      const seconds = Math.floor(durationSec % 60);

      const lesson = this.lessonRepository.create({
        title,
        difficulty,
        mediaType,
        lessonType,
        type: mediaType === 'video' ? 'video' : 'dictation',
        mediaUrl,
        origin: mediaType === 'video' ? 'youtube' : 'manual',
        description: `Bài học luyện nghe ${lessonType === 'dictation' ? 'Chép chính tả' : 'Điền khuyết'} trên nền ${mediaType === 'audio' ? 'Audio' : 'Video YouTube'}.`,
        imageUrl: mediaType === 'audio'
          ? (lessonType === 'dictation'
              ? 'linear-gradient(135deg, #10b981 0%, #059669 100%)'
              : 'linear-gradient(135deg, #3b82f6 0%, #1d4ed8 100%)')
          : 'linear-gradient(135deg, #f97316 0%, #c2410c 100%)',
        topic: mediaType === 'audio' ? 'Admin Uploaded' : 'YouTube Auto',
        duration: `${minutes}:${seconds.toString().padStart(2, '0')}`,
      });

      const savedLesson = await this.lessonRepository.save(lesson);

      const sentenceEntities = sentences.map((sent) =>
        this.sentenceRepository.create({
          lessonId: savedLesson.id,
          sentenceIndex: sent.sentenceIndex,
          text: sent.text,
          startTime: parseFloat(sent.startTime || 0),
          endTime: parseFloat(sent.endTime || 0),
          blanks: sent.blanks || null,
          translation: sent.translation || null,
        })
      );

      await this.sentenceRepository.save(sentenceEntities);

      return this.lessonRepository.findOne({
        where: { id: savedLesson.id },
        relations: ['sentences'],
      });
    } catch (err: any) {
      this.logger.error(`❌ Lỗi khi lưu bài học kết hợp: ${err.message}`);
      throw new BadRequestException(`Không thể tạo bài học: ${err.message}`);
    }
  }
}
