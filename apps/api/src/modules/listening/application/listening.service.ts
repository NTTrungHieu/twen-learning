import { Injectable, OnModuleInit, NotFoundException } from '@nestjs/common';
import { InjectRepository } from '@nestjs/typeorm';
import { Repository } from 'typeorm';
import { ConfigService } from '@nestjs/config';
import { deleteAudioFromCloudinary } from '../infrastructure/utils/cloudinary.util';

import { v2 as cloudinary } from 'cloudinary';
import axios from 'axios';
import { ListeningLesson } from '../entities/listening-lesson.entity';
import { LessonSentence } from '../entities/lesson-sentence.entity';
import { UserListeningProgress } from '../entities/user-listening-progress.entity';
import { User } from '../../users/entities/user.entity';

@Injectable()
export class ListeningService implements OnModuleInit {
  constructor(
    @InjectRepository(ListeningLesson)
    private readonly lessonRepository: Repository<ListeningLesson>,
    @InjectRepository(LessonSentence)
    private readonly sentenceRepository: Repository<LessonSentence>,
    @InjectRepository(UserListeningProgress)
    private readonly progressRepository: Repository<UserListeningProgress>,
    @InjectRepository(User)
    private readonly userRepository: Repository<User>,
    private readonly configService: ConfigService,
  ) {
    // Configure Cloudinary from Env values
    cloudinary.config({
      cloud_name: this.configService.get<string>('CLOUDINARY_CLOUD_NAME'),
      api_key: this.configService.get<string>('CLOUDINARY_API_KEY'),
      api_secret: this.configService.get<string>('CLOUDINARY_API_SECRET'),
    });
  }

  async onModuleInit() {
    await this.seedLessonsIfNeeded();
  }

  /**
   * Tự động seed dữ liệu mẫu chất lượng cao nếu chưa có bài học nào trong DB.
   */
  private async seedLessonsIfNeeded() {
    // Seeding of placeholder mock data disabled to support pure user-generated lessons.
  }

  /**
   * Lấy danh sách bài học nghe kèm theo tiến trình hoàn thành của User hiện tại.
   */
  async getLessons(userId: string, filters: { type?: 'dictation' | 'video'; difficulty?: 'Beginner' | 'Intermediate' | 'Advanced' }) {
    const queryBuilder = this.lessonRepository.createQueryBuilder('lesson')
      .leftJoinAndSelect('lesson.sentences', 'sentences');

    if (filters.type) {
      queryBuilder.andWhere('lesson.type = :type', { type: filters.type });
    }
    if (filters.difficulty) {
      queryBuilder.andWhere('lesson.difficulty = :difficulty', { difficulty: filters.difficulty });
    }

    const lessons = await queryBuilder.getMany();

    // Map tiến trình của user vào danh sách
    const progresses = await this.progressRepository.find({ where: { userId } });
    const progressMap = new Map(progresses.map((p) => [p.lessonId, p]));

    return lessons.map((lesson) => {
      const userProgress = progressMap.get(lesson.id);
      return {
        ...lesson,
        highestAccuracy: userProgress ? userProgress.highestAccuracy : 0,
        isCompleted: userProgress ? userProgress.isCompleted : false,
      };
    });
  }

  /**
   * Lấy chi tiết bài học nghe kèm theo danh sách các câu đã được sắp xếp tăng dần.
   */
  async getLessonById(id: string) {
    const lesson = await this.lessonRepository.findOne({ where: { id } });
    if (!lesson) {
      throw new NotFoundException('Không tìm thấy bài luyện nghe.');
    }

    const sentences = await this.sentenceRepository.find({
      where: { lessonId: id },
      order: { sentenceIndex: 'ASC' },
    });

    return {
      ...lesson,
      sentences,
    };
  }

  /**
   * Ghi nhận kết quả làm bài, cập nhật kỷ lục mới và cộng XP cho User.
   */
  async submitProgress(userId: string, lessonId: string, accuracy: number) {
    const lesson = await this.lessonRepository.findOne({ where: { id: lessonId } });
    if (!lesson) {
      throw new NotFoundException('Không tìm thấy bài luyện nghe.');
    }

    let progress = await this.progressRepository.findOne({ where: { userId, lessonId } });
    const user = await this.userRepository.findOne({ where: { id: userId } });
    if (!user) {
      throw new NotFoundException('Không tìm thấy người dùng.');
    }

    let oldAccuracy = 0;
    let isNewRecord = false;
    let xpGained = 0;

    if (!progress) {
      // Chưa từng làm bài học này
      isNewRecord = true;
      progress = this.progressRepository.create({
        userId,
        lessonId,
        highestAccuracy: accuracy,
        isCompleted: accuracy >= 70, // Đạt từ 70% trở lên được coi là hoàn thành
      });
      
      // Đạt tiến bộ: Tối thiểu được tặng 10 XP, tối đa 50 XP dựa trên điểm chính xác
      xpGained = Math.max(10, Math.round(accuracy * 0.5));
    } else {
      oldAccuracy = progress.highestAccuracy;
      if (accuracy > oldAccuracy) {
        isNewRecord = true;
        progress.highestAccuracy = accuracy;
        if (accuracy >= 70) {
          progress.isCompleted = true;
        }

        // Điểm thưởng dựa trên độ cải thiện: e.g. Tăng từ 50% lên 90% -> Tăng 40 điểm -> Được thưởng 20 XP
        // Bảo đảm tối thiểu 10 XP nếu có cải thiện
        xpGained = Math.max(10, Math.round((accuracy - oldAccuracy) * 0.5));
      }
    }

    if (isNewRecord) {
      await this.progressRepository.save(progress);
      user.xp = (user.xp || 0) + xpGained;
      await this.userRepository.save(user);
    }

    return {
      isNewRecord,
      oldAccuracy,
      highestAccuracy: progress.highestAccuracy,
      isCompleted: progress.isCompleted,
      xpGained,
      totalXp: user.xp,
    };
  }

  /**
   * Tạo bài luyện nghe mới bao gồm thông tin bài học và danh sách các câu chi tiết.
   */
  async createLesson(dto: any) {
    const lesson = this.lessonRepository.create({
      title: dto.title,
      description: dto.description,
      duration: dto.duration || '1:00',
      difficulty: dto.difficulty || 'Beginner',
      type: dto.type || 'dictation',
      mediaUrl: dto.mediaUrl,
      imageUrl: dto.imageUrl || 'linear-gradient(135deg, #10b981 0%, #059669 100%)',
      topic: dto.topic || 'General',
    });
    const savedLesson = await this.lessonRepository.save(lesson);

    if (dto.sentences && Array.isArray(dto.sentences)) {
      for (const [idx, sent] of dto.sentences.entries()) {
        const sentence = this.sentenceRepository.create({
          lessonId: savedLesson.id,
          sentenceIndex: sent.sentenceIndex !== undefined ? sent.sentenceIndex : idx,
          text: sent.text,
          startTime: parseFloat(sent.startTime || 0),
          endTime: parseFloat(sent.endTime || 5),
          blanks: sent.blanks || null,
          translation: sent.translation || null,
        });
        await this.sentenceRepository.save(sentence);
      }
    }
    return this.getLessonById(savedLesson.id);
  }



  async deleteLesson(id: string) {
    const lesson = await this.lessonRepository.findOne({ where: { id } });
    if (!lesson) {
      throw new NotFoundException('Không tìm thấy bài học!');
    }

    if (lesson.mediaUrl) {
      try {
        await this.deleteAudioFromCloudinary(lesson.mediaUrl);
      } catch (err) {
        console.error('Lỗi khi xoá tệp tin trên Cloudinary:', err);
      }
    }

    await this.sentenceRepository.delete({ lessonId: id });
    await this.lessonRepository.delete({ id });
    return { success: true, message: 'Đã xóa bài học thành công!' };
  }

  async updateLesson(id: string, updateData: {
    title?: string;
    difficulty?: 'Beginner' | 'Intermediate' | 'Advanced';
    type?: 'dictation' | 'video';
    description?: string;
    topic?: string;
    duration?: string;
    mediaUrl?: string;
    sentences?: any[];
  }) {
    const lesson = await this.lessonRepository.findOne({ where: { id } });
    if (!lesson) {
      throw new NotFoundException('Không tìm thấy bài học!');
    }

    if (updateData.title !== undefined) lesson.title = updateData.title;
    if (updateData.difficulty !== undefined) lesson.difficulty = updateData.difficulty;
    if (updateData.type !== undefined) lesson.type = updateData.type;
    if (updateData.description !== undefined) lesson.description = updateData.description;
    if (updateData.topic !== undefined) lesson.topic = updateData.topic;
    if (updateData.duration !== undefined) lesson.duration = updateData.duration;
    if (updateData.mediaUrl !== undefined) lesson.mediaUrl = updateData.mediaUrl;

    await this.lessonRepository.save(lesson);

    if (updateData.sentences !== undefined) {
      await this.sentenceRepository.delete({ lessonId: id });
      for (const sent of updateData.sentences) {
        const sentence = this.sentenceRepository.create({
          lessonId: id,
          sentenceIndex: sent.sentenceIndex,
          text: sent.text,
          startTime: parseFloat(sent.startTime as any),
          endTime: parseFloat(sent.endTime as any),
          blanks: sent.blanks || null,
          translation: sent.translation || null,
        });
        await this.sentenceRepository.save(sentence);
      }
    }

    return this.getLessonById(id);
  }

  async deleteAudioFromCloudinary(url: string): Promise<boolean> {
    return deleteAudioFromCloudinary(url);
  }

  /**
   * Lấy thông tin chung bài học và tổng số lượng câu
   */
  async getLessonMeta(id: string) {
    const lesson = await this.lessonRepository.findOne({ where: { id } });
    if (!lesson) {
      throw new NotFoundException('Không tìm thấy bài học.');
    }
    const totalSentences = await this.sentenceRepository.count({ where: { lessonId: id } });
    return {
      id: lesson.id,
      title: lesson.title,
      mediaType: lesson.mediaType,
      lessonType: lesson.lessonType,
      mediaUrl: lesson.mediaUrl,
      difficulty: lesson.difficulty,
      totalSentences,
    };
  }

  /**
   * Lấy duy nhất một câu dựa trên lessonId và sentenceIndex
   */
  async getLessonSentence(lessonId: string, index: number) {
    const sentences = await this.sentenceRepository.find({
      where: { lessonId },
      order: { sentenceIndex: 'ASC' },
    });
    const sentence = sentences[index];
    if (!sentence) {
      throw new NotFoundException('Không tìm thấy câu tương ứng.');
    }
    return sentence;
  }
}

