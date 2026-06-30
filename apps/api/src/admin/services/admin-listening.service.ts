import { Injectable, Logger, BadRequestException } from '@nestjs/common';
import { InjectRepository } from '@nestjs/typeorm';
import { Repository } from 'typeorm';
import { ConfigService } from '@nestjs/config';
import { v2 as cloudinary } from 'cloudinary';
import { ListeningLesson } from '../../modules/listening/entities/listening-lesson.entity';
import { LessonSentence } from '../../modules/listening/entities/lesson-sentence.entity';
import OpenAI from 'openai';
import { extractVideoId, getYoutubeSubtitles } from '../../modules/listening/infrastructure/utils/youtube.util';
import { ListeningAiHelper } from './helpers/listening-ai.helper';

@Injectable()
export class AdminListeningService {
  private readonly logger = new Logger(AdminListeningService.name);

  constructor(
    @InjectRepository(ListeningLesson)
    private readonly lessonRepository: Repository<ListeningLesson>,
    @InjectRepository(LessonSentence)
    private readonly sentenceRepository: Repository<LessonSentence>,
    private readonly configService: ConfigService,
    private readonly listeningAiHelper: ListeningAiHelper,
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
   * Tạo/Xem trước bài học Audio luyện nghe sử dụng OpenAI Whisper và Gemini 1.5 Pro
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
    // 1. Tải tệp Audio lên Cloudinary chỉ khi lưu trực tiếp (hoặc xác nhận lưu)
    let mediaUrl = '';
    if (isConfirmSave) {
      try {
        mediaUrl = await this.uploadAudioToCloudinary(fileBuffer);
        this.logger.log(`✅ Upload audio lên Cloudinary thành công: ${mediaUrl}`);
      } catch (uploadError: any) {
        this.logger.error(`❌ Lỗi upload file audio lên Cloudinary: ${uploadError.message}`);
        throw new BadRequestException('Không thể tải file âm thanh lên server Cloudinary!');
      }
    }

    let sentences: any[] = [];

    // Khởi tạo OpenAI SDK v4
    const openaiKey = this.configService.get<string>('OPENAI_API_KEY');
    
    // Nếu có OpenAI API Key hợp lệ và không phải placeholder, thực hiện Whisper
    if (openaiKey && !openaiKey.includes('placeholder')) {
      try {
        this.logger.log('🎙️ Đang gửi file âm thanh lên OpenAI Whisper API...');
        const openai = new OpenAI({ apiKey: openaiKey });
        
        // Chuyển buffer sang file object bằng OpenAI.toFile()
        const fileObj = await OpenAI.toFile(fileBuffer, 'audio.mp3', { type: 'audio/mpeg' });
        
        const transcription = await openai.audio.transcriptions.create({
          file: fileObj,
          model: 'whisper-1',
          response_format: 'verbose_json',
          timestamp_granularities: ['word'],
        });

        const segments = (transcription as any).segments;
        const words = (transcription as any).words;

        if (segments && segments.length > 0) {
          this.logger.log(`✅ Whisper đã trích xuất thành công ${segments.length} phân đoạn (segments). Cắt câu theo dòng âm thanh OpenAI...`);
          let sentenceIdx = 0;
          for (const seg of segments) {
            const textVal = seg.text.trim();
            if (textVal) {
              sentences.push({
                sentenceIndex: sentenceIdx++,
                text: textVal,
                startTime: parseFloat(seg.start.toFixed(2)),
                endTime: parseFloat(seg.end.toFixed(2)),
              });
            }
          }
        } else if (words && words.length > 0) {
          this.logger.log(`✅ Whisper trích xuất được ${words.length} từ nhưng không có segments. Gom câu bằng khoảng lặng (silence-detection)...`);
          let currentWords: { word: string; start: number; end: number }[] = [];
          let sentenceIdx = 0;

          for (let i = 0; i < words.length; i++) {
            const w = words[i];
            const prevW = i > 0 ? words[i - 1] : null;

            const isSilenceGap = prevW ? (w.start - prevW.end > 1.0) : false;
            const textVal = w.word.trim();
            const isEndPunctuation = textVal.endsWith('.') || textVal.endsWith('?') || textVal.endsWith('!');
            const isTooLong = currentWords.length >= 16;

            if (currentWords.length > 0 && (isSilenceGap || isEndPunctuation || isTooLong)) {
              if (isEndPunctuation && !isSilenceGap && !isTooLong) {
                currentWords.push(w);
              }

              const sentenceText = currentWords.map(item => item.word.trim()).join(' ');
              sentences.push({
                sentenceIndex: sentenceIdx++,
                text: sentenceText,
                startTime: parseFloat(currentWords[0].start.toFixed(2)),
                endTime: parseFloat(currentWords[currentWords.length - 1].end.toFixed(2)),
              });

              if (!isEndPunctuation || isSilenceGap || isTooLong) {
                currentWords = [w];
              } else {
                currentWords = [];
              }
            } else {
              currentWords.push(w);
            }
          }

          if (currentWords.length > 0) {
            const sentenceText = currentWords.map(item => item.word.trim()).join(' ');
            sentences.push({
              sentenceIndex: sentenceIdx++,
              text: sentenceText,
              startTime: parseFloat(currentWords[0].start.toFixed(2)),
              endTime: parseFloat(currentWords[currentWords.length - 1].end.toFixed(2)),
            });
          }
        }
      } catch (whisperError: any) {
        this.logger.error(`❌ Lỗi Whisper API: ${whisperError.message}. Tự động fallback sang bẻ câu bằng Gemini.`);
      }
    } else {
      this.logger.warn('⚠️ OPENAI_API_KEY chưa được cấu hình hoặc là placeholder. Sử dụng fallback Gemini.');
    }

    // Nếu không có câu từ Whisper (hoặc lỗi), dùng bẻ câu tương đối bằng Gemini
    if (sentences.length === 0) {
      this.logger.log('🔄 Đang sử dụng phương pháp bẻ câu tương đối bằng Gemini Pro...');
      sentences = await this.listeningAiHelper.processScriptWithGeminiProCombined(
        rawScript,
        lessonType,
        blankCount,
      );
    } else {
      // Dịch và đục lỗ từ vựng qua AI helper
      sentences = await this.listeningAiHelper.translateAndBlankSentences(
        sentences,
        lessonType,
        blankCount,
      );
    }

    // 4. Đồng bộ và lưu Database / hoặc trả ra Preview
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

    // Preview Mode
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

  /**
   * Tạo bài học Audio (.mp3) thủ công kết hợp
   */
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

  /**
   * Tạo bài học Video YouTube tự động kết hợp
   */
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

    const sentences = await this.listeningAiHelper.processSubtitlesWithGeminiProCombined(
      subtitles,
      lessonType,
      blankCount,
    );

    return this.saveLessonCombined(
      title,
      difficulty,
      'video',
      lessonType,
      videoId,
      sentences,
    );
  }
  
  /**
   * Tạo bản xem trước (preview) bài học Audio (.mp3) thủ công kết hợp mà không lưu vào Database
   */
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

  /**
   * Tạo bản xem trước (preview) bài học Video YouTube tự động kết hợp mà không lưu vào Database
   */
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

    const sentences = await this.listeningAiHelper.processSubtitlesWithGeminiProCombined(
      subtitles,
      lessonType,
      blankCount,
    );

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
    return this.listeningAiHelper.previewSrtLesson(
      title,
      difficulty,
      lessonType,
      mediaType,
      mediaUrl,
      parsedSentences,
      blankCount,
    );
  }

  /**
   * Lấy danh sách toàn bộ bài học
   */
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

  /**
   * Lấy chi tiết bài học theo ID
   */
  async getLessonById(id: string): Promise<ListeningLesson> {
    const lesson = await this.lessonRepository.findOne({
      where: { id },
      relations: ['sentences'],
    });

    if (!lesson) {
      throw new BadRequestException('Không tìm thấy bài học!');
    }

    // Đảm bảo sentences sắp xếp theo index tăng dần
    if (lesson.sentences) {
      lesson.sentences.sort((a, b) => a.sentenceIndex - b.sentenceIndex);
    }

    return lesson;
  }

  /**
   * Cập nhật bài học
   */
  async updateLesson(id: string, updateData: any): Promise<ListeningLesson> {
    const lesson = await this.getLessonById(id);

    // Cập nhật các trường chính của lesson
    lesson.title = updateData.title;
    lesson.difficulty = updateData.difficulty;
    lesson.type = updateData.type;
    lesson.description = updateData.description || lesson.description;
    lesson.topic = updateData.topic || lesson.topic;
    lesson.duration = updateData.duration || lesson.duration;
    lesson.mediaUrl = updateData.mediaUrl;

    const savedLesson = await this.lessonRepository.save(lesson);

    // Xóa các câu cũ và ghi đè câu mới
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

  /**
   * Xóa bài học
   */
  async deleteLesson(id: string): Promise<void> {
    const lesson = await this.getLessonById(id);
    await this.sentenceRepository.delete({ lessonId: id });
    await this.lessonRepository.remove(lesson);
  }

  /**
   * Lưu bài học kết hợp sạch vào Postgres
   */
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
        type: mediaType === 'video' ? 'video' : 'dictation', // for backwards compatibility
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
