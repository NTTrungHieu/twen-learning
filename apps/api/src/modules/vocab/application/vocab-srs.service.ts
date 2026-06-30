import { Injectable, NotFoundException, BadRequestException, Logger } from '@nestjs/common';
import { InjectRepository } from '@nestjs/typeorm';
import { Repository, LessThanOrEqual } from 'typeorm';
import { UserVocabProgress } from '../entities/user-vocab-progress.entity';
import { Word } from '../entities/word.entity';
import { User } from '../../users/entities/user.entity';
import { fsrs, Rating, Card, createEmptyCard } from 'ts-fsrs';

@Injectable()
export class VocabSrsService {
  private readonly logger = new Logger(VocabSrsService.name);
  private readonly scheduler = fsrs();

  constructor(
    @InjectRepository(UserVocabProgress)
    private readonly progressRepository: Repository<UserVocabProgress>,
    @InjectRepository(Word)
    private readonly wordRepository: Repository<Word>,
    @InjectRepository(User)
    private readonly userRepository: Repository<User>,
  ) {}

  /**
   * API Nạp từ mới (POST /vocab/learn-word)
   * Khởi tạo một bản ghi mới trong bảng UserVocabProgress với cấu hình mặc định của FSRS
   */
  async learnWord(userId: string, wordId: string): Promise<UserVocabProgress> {
    this.logger.log(`📥 Khởi tạo học từ mới: userId=${userId}, wordId=${wordId}`);

    // 1. Kiểm tra từ vựng có tồn tại không
    const wordExists = await this.wordRepository.findOne({ where: { id: wordId } });
    if (!wordExists) {
      throw new NotFoundException(`Không tìm thấy từ vựng với id: ${wordId}`);
    }

    // 2. Kiểm tra xem người dùng đã học từ này chưa
    const existingProgress = await this.progressRepository.findOne({
      where: { userId, wordId },
    });
    if (existingProgress) {
      throw new BadRequestException('Từ vựng này đã được thêm vào kế hoạch học tập của bạn!');
    }

    // 3. Khởi tạo FSRS Card trống mặc định
    const emptyCard = createEmptyCard();

    // 4. Thiết lập ngày ôn tập tiếp theo là 1 giờ sau (mới học) theo yêu cầu
    const oneHourLater = new Date();
    oneHourLater.setHours(oneHourLater.getHours() + 1);

    const progress = new UserVocabProgress();
    progress.userId = userId;
    progress.wordId = wordId;
    progress.state = emptyCard.state;
    progress.stability = emptyCard.stability;
    progress.difficulty = emptyCard.difficulty;
    progress.reps = emptyCard.reps;
    progress.lapses = emptyCard.lapses;
    progress.scheduled_days = emptyCard.scheduled_days;
    progress.learning_steps = emptyCard.learning_steps;
    progress.last_review = null;
    progress.next_review = oneHourLater;

    return await this.progressRepository.save(progress);
  }

  async getReviewToday(userId: string) {
    this.logger.log(`📅 Lấy danh sách ôn tập hôm nay cho userId=${userId}`);
    const now = new Date();

    const user = await this.userRepository.findOne({ where: { id: userId } });
    const limit = user?.maxReviewLimit || 20;

    const progressList = await this.progressRepository.find({
      where: {
        userId,
        next_review: LessThanOrEqual(now),
        isArchived: false,
      },
      relations: ['word'],
      order: {
        next_review: 'ASC', // Ưu tiên các từ trễ lâu nhất
      },
      take: limit,
    });

    return progressList.map((p) => ({
      wordId: p.wordId,
      word: p.word.word,
      phonetic: p.word.phonetic || '',
      audioUrl: '', // Trả về chuỗi rỗng do DB không có cột lưu file âm thanh, âm thanh do Client TTS xử lý
      definition_en: p.word.definitionEn || '',
      definition_vi: p.word.meaningVi || '',
      example_en: p.word.exampleEn || '',
      example_vi: p.word.exampleVi || '',
    }));
  }

  /**
   * API Xử lý kết quả ôn tập (POST /vocab/submit-review)
   * Sử dụng ts-fsrs để tính toán trạng thái mới và cập nhật lại vào DB
   */
  async submitReview(
    userId: string,
    wordId: string,
    isCorrect: boolean,
    responseTime: number,
  ): Promise<UserVocabProgress> {
    this.logger.log(
      `✍️ Ghi nhận kết quả ôn tập: userId=${userId}, wordId=${wordId}, isCorrect=${isCorrect}, responseTime=${responseTime}s`,
    );

    // 1. Tìm bản ghi tiến trình hiện tại
    const progress = await this.progressRepository.findOne({
      where: { userId, wordId },
    });
    if (!progress) {
      throw new NotFoundException('Không tìm thấy tiến trình học tập cho từ vựng này.');
    }

    // 2. Quy đổi kết quả và thời gian phản hồi sang FSRS Rating (1-4)
    let rating: Rating;
    if (!isCorrect) {
      rating = Rating.Again; // 1
    } else {
      if (responseTime <= 3) {
        rating = Rating.Easy; // 4
      } else if (responseTime <= 8) {
        rating = Rating.Good; // 3
      } else {
        rating = Rating.Hard; // 2
      }
    }

    // 3. Khởi tạo đối tượng Card của ts-fsrs từ bản ghi DB hiện tại
    const now = new Date();
    const lastReviewDate = progress.last_review ? new Date(progress.last_review) : null;
    const nextReviewDate = new Date(progress.next_review);

    const card: Card = {
      due: nextReviewDate,
      stability: progress.stability,
      difficulty: progress.difficulty,
      elapsed_days: lastReviewDate
        ? Math.max(0, Math.floor((now.getTime() - lastReviewDate.getTime()) / (1000 * 60 * 60 * 24)))
        : 0,
      scheduled_days: progress.scheduled_days,
      learning_steps: progress.learning_steps,
      reps: progress.reps,
      lapses: progress.lapses,
      state: progress.state,
      last_review: lastReviewDate || undefined,
    };

    // 4. Gọi thuật toán FSRS để tính toán các hệ số mới
    const item = this.scheduler.next(card, now, rating);
    const updatedCard = item.card;

    // 5. Cập nhật lại vào đối tượng Entity
    progress.state = updatedCard.state;
    progress.stability = updatedCard.stability;
    progress.difficulty = updatedCard.difficulty;
    progress.reps = updatedCard.reps;
    progress.lapses = updatedCard.lapses;
    progress.scheduled_days = updatedCard.scheduled_days;
    progress.learning_steps = updatedCard.learning_steps;
    progress.last_review = now;

    // Thiết lập ngày ôn tập tiếp theo: 1 giờ đối với Quên (Again) hoặc Hard theo yêu cầu
    if (rating === Rating.Again || rating === Rating.Hard) {
      const oneHourLater = new Date(now.getTime() + 60 * 60 * 1000);
      progress.next_review = oneHourLater;
    } else {
      progress.next_review = updatedCard.due;
    }

    this.logger.log(
      `🎯 FSRS Cập nhật thành công: state=${progress.state}, stability=${progress.stability.toFixed(2)}, difficulty=${progress.difficulty.toFixed(2)}, reps=${progress.reps}, next_review=${progress.next_review.toISOString()}`,
    );

    return await this.progressRepository.save(progress);
  }

  /**
   * Lấy danh sách từ vựng thuộc một chủ đề cùng với tiến trình học (isLearned) của user
   */
  async getTopicWordsWithProgress(topicId: string, userId: string) {
    const words = await this.wordRepository.find({
      where: { topicId },
      order: { createdAt: 'ASC' }
    });

    const progressList = await this.progressRepository.find({
      where: { userId }
    });

    const learnedWordIds = new Set(progressList.map(p => p.wordId));

    return words.map(w => ({
      ...w,
      isLearned: learnedWordIds.has(w.id)
    }));
  }

  /**
   * API Nạp hàng loạt từ mới (POST /vocab/learn-words-batch)
   */
  async learnWordsBatch(userId: string, wordIds: string[]): Promise<any> {
    this.logger.log(`📥 Khởi tạo học hàng loạt từ mới: userId=${userId}, count=${wordIds.length}`);

    const results = [];
    for (const wordId of wordIds) {
      try {
        const progress = await this.learnWord(userId, wordId);
        results.push(progress);
      } catch (err: any) {
        this.logger.warn(`Lỗi khi nạp từ ${wordId} trong lô: ${err.message}`);
      }
    }
    return {
      message: `Đã nạp thành công ${results.length}/${wordIds.length} từ mới vào tiến trình học!`,
      count: results.length
    };
  }

  /**
   * Tạo từ vựng mới và đồng thời nạp vào tiến trình FSRS của user
   */
  async createAndLearnWord(
    userId: string,
    data: {
      word: string;
      definitionEn?: string;
      exampleEn?: string;
      meaningVi: string;
      exampleVi?: string;
      phonetic?: string;
      partOfSpeech?: string;
      topicId?: string;
    }
  ): Promise<Word> {
    const wordStr = data.word.trim();
    this.logger.log(`✍️ Khởi tạo lưu từ vựng thủ công & FSRS: word=${wordStr}, userId=${userId}`);

    // 1. Kiểm tra xem từ đã tồn tại chưa
    let word = await this.wordRepository.findOne({
      where: { word: wordStr.toLowerCase() }
    });

    if (!word) {
      word = this.wordRepository.create({
        word: wordStr,
        phonetic: data.phonetic || '',
        partOfSpeech: data.partOfSpeech || 'noun',
        meaningVi: data.meaningVi,
        definitionEn: data.definitionEn || '',
        exampleEn: data.exampleEn || '',
        exampleVi: data.exampleVi || '',
        topicId: data.topicId || null,
        difficultyLevel: 'Custom'
      });
      word = await this.wordRepository.save(word);
      this.logger.log(`💾 Đã tạo từ vựng mới thành công trong CSDL: ID=${word.id}`);
    } else {
      this.logger.log(`⚠️ Từ vựng đã tồn tại trong CSDL, cập nhật thông tin mới nếu cần: ID=${word.id}`);
      word.phonetic = data.phonetic || word.phonetic;
      word.partOfSpeech = data.partOfSpeech || word.partOfSpeech;
      word.meaningVi = data.meaningVi || word.meaningVi;
      word.definitionEn = data.definitionEn || word.definitionEn;
      word.exampleEn = data.exampleEn || word.exampleEn;
      word.exampleVi = data.exampleVi || word.exampleVi;
      if (data.topicId) word.topicId = data.topicId;
      word = await this.wordRepository.save(word);
    }

    // 2. Nạp từ này vào tiến trình học tập của user
    try {
      await this.learnWord(userId, word.id);
      this.logger.log(`✅ Đã thêm từ vựng thành công vào danh sách FSRS của user: ${userId}`);
    } catch (err: any) {
      this.logger.warn(`Từ vựng này đã có trong danh sách FSRS của user trước đó: ${err.message}`);
    }

    return word;
  }

  /**
   * Đánh dấu từ vựng đã thuộc lòng vĩnh viễn (lưu trữ)
   */
  async archiveWord(userId: string, wordId: string): Promise<UserVocabProgress> {
    this.logger.log(`📥 Đang lưu trữ từ vựng (Đã thuộc lòng): userId=${userId}, wordId=${wordId}`);
    const progress = await this.progressRepository.findOne({
      where: { userId, wordId },
    });
    if (!progress) {
      throw new NotFoundException('Không tìm thấy tiến trình ôn tập cho từ vựng này.');
    }
    progress.isArchived = true;
    return await this.progressRepository.save(progress);
  }

  /**
   * Lấy số liệu thống kê ôn tập FSRS của người dùng
   */
  async getReviewStats(userId: string) {
    const now = new Date();
    const totalLearned = await this.progressRepository.count({
      where: { userId, isArchived: false },
    });
    const reviewCount = await this.progressRepository.count({
      where: {
        userId,
        next_review: LessThanOrEqual(now),
        isArchived: false,
      },
    });
    return { totalLearned, reviewCount };
  }

  async getSettings(userId: string) {
    const user = await this.userRepository.findOne({ where: { id: userId } });
    return { maxReviewLimit: user?.maxReviewLimit || 20 };
  }

  async updateSettings(userId: string, maxReviewLimit: number) {
    if (maxReviewLimit < 1) {
      throw new BadRequestException('Giới hạn từ vựng phải lớn hơn 0');
    }
    const user = await this.userRepository.findOne({ where: { id: userId } });
    if (!user) {
      throw new NotFoundException('Không tìm thấy người dùng');
    }
    user.maxReviewLimit = maxReviewLimit;
    await this.userRepository.save(user);
    return { maxReviewLimit: user.maxReviewLimit };
  }
}
