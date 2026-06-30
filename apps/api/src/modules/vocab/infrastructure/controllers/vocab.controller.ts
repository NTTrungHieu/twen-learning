import { Controller, Get, Post, Patch, Body, UseGuards, Req, Query, Param, HttpCode, HttpStatus, BadRequestException } from '@nestjs/common';
import { JwtAuthGuard } from '../../../auth/guards/jwt-auth.guard';
import { VocabSrsService } from '../../application/vocab-srs.service';
import { VocabGeneratorService } from '../../application/vocab-generator.service';
import { VocabService } from '../../application/vocab.service';

@Controller('vocab')
@UseGuards(JwtAuthGuard)
export class VocabController {
  constructor(
    private readonly srsService: VocabSrsService,
    private readonly generatorService: VocabGeneratorService,
    private readonly vocabService: VocabService,
  ) {}

  /**
   * Lấy danh sách các chủ đề
   * GET /api/vocab/topics
   */
  @Get('topics')
  async getTopics(@Req() req: any) {
    const userId = req.user.id;
    return this.vocabService.getTopics(userId);
  }

  /**
   * Tra cứu từ điển trực tuyến + dịch nghĩa AI
   * GET /api/vocab/search?word={word}
   */
  @Get('search')
  async searchWord(@Query('word') word: string) {
    return await this.vocabService.getWordData(word);
  }

  /**
   * API Nạp từ mới cho thuật toán FSRS
   * POST /api/vocab/learn-word
   */
  @Post('learn-word')
  @HttpCode(HttpStatus.CREATED)
  async learnWord(
    @Req() req: any,
    @Body('wordId') wordId: string,
  ) {
    const userId = req.user.id;
    if (!wordId) throw new BadRequestException('wordId is required');
    return await this.srsService.learnWord(userId, wordId);
  }

  /**
   * API Lấy danh sách ôn tập FSRS của ngày hôm nay (tối đa 20 từ)
   * GET /api/vocab/review-today
   */
  @Get('review-today')
  async getReviewToday(@Req() req: any) {
    const userId = req.user.id;
    return await this.srsService.getReviewToday(userId);
  }

  /**
   * API Xử lý kết quả ôn tập FSRS (chấm điểm theo Rating và thời gian phản hồi)
   * POST /api/vocab/submit-review
   */
  @Post('submit-review')
  @HttpCode(HttpStatus.OK)
  async submitReview(
    @Req() req: any,
    @Body() body: { wordId: string; isCorrect: boolean; responseTime: number },
  ) {
    const userId = req.user.id;
    const { wordId, isCorrect, responseTime } = body;
    if (!wordId) throw new BadRequestException('wordId is required');
    if (isCorrect === undefined) throw new BadRequestException('isCorrect is required');
    if (responseTime === undefined) throw new BadRequestException('responseTime is required');
    
    return await this.srsService.submitReview(userId, wordId, isCorrect, responseTime);
  }

  /**
   * API Tương thích ngược: Lấy danh sách ôn tập (Daily Review)
   * GET /api/vocab/daily
   */
  @Get('daily')
  async getDailyReviews(@Req() req: any) {
    const userId = req.user.id;
    const progressList = await this.srsService.getReviewToday(userId);
    
    return progressList.map(p => ({
      word: {
        id: p.wordId,
        word: p.word,
        phonetic: p.phonetic,
        meaningVi: p.definition_vi,
        definitionEn: p.definition_en,
        exampleEn: p.example_en,
        exampleVi: p.example_vi,
        difficultyLevel: 'FSRS',
        partOfSpeech: 'noun'
      }
    }));
  }

  /**
   * API Tương thích ngược: Gửi phản hồi chấm điểm ôn tập (SRS)
   * POST /api/vocab/review
   */
  @Post('review')
  @HttpCode(HttpStatus.OK)
  async oldSubmitReview(
    @Req() req: any,
    @Body() body: { wordId: string; feedback: string },
  ) {
    const userId = req.user.id;
    const { wordId, feedback } = body;
    if (!wordId) throw new BadRequestException('wordId is required');
    
    let isCorrect = true;
    let responseTime = 5;

    if (feedback === 'forgot') {
      isCorrect = false;
      responseTime = 10;
    } else if (feedback === 'hard') {
      isCorrect = true;
      responseTime = 10;
    } else if (feedback === 'easy') {
      isCorrect = true;
      responseTime = 5;
    } else if (feedback === 'super') {
      isCorrect = true;
      responseTime = 2;
    }

    return await this.srsService.submitReview(userId, wordId, isCorrect, responseTime);
  }

  /**
   * Tự động sinh nghĩa, ví dụ và hình ảnh minh họa bằng AI cho từ vựng mới
   * POST /api/vocab/generate
   */
  @Post('generate')
  @HttpCode(HttpStatus.OK)
  async generateVocab(
    @Req() req: any,
    @Body() body: any,
  ) {
    const { word, meaningVi, definitionEn, exampleEn } = body;
    if (!word) throw new BadRequestException('word is required');

    // Nếu có nghĩa tiếng Việt -> Đây là yêu cầu lưu từ vựng hoàn chỉnh của người dùng
    if (meaningVi && (definitionEn || exampleEn)) {
      const userId = req.user.id;
      return await this.srsService.createAndLearnWord(userId, body);
    }

    // Nếu không -> Đây là yêu cầu xem trước sinh từ vựng bằng AI
    return await this.generatorService.generateVocabDetails(word);
  }

  /**
   * Tạo hàng loạt từ vựng bằng AI theo chủ đề
   * POST /api/vocab/generate-batch
   */
  @Post('generate-batch')
  @HttpCode(HttpStatus.CREATED)
  async generateVocabBatch(
    @Body('prompt') prompt: string,
    @Body('count') count: number = 10,
  ) {
    if (!prompt) throw new BadRequestException('Prompt is required');
    const topic = await this.generatorService.generateVocabBatch(prompt, count);
    return {
      message: 'Generated successfully',
      topicId: topic.id,
      topicName: topic.name,
    };
  }

  /**
   * Lấy danh sách từ vựng thuộc một chủ đề cùng với trạng thái đã học của user
   * GET /api/vocab/topics/:id/words
   */
  @Get('topics/:id/words')
  async getTopicWords(
    @Req() req: any,
    @Param('id') topicId: string,
  ) {
    const userId = req.user.id;
    return await this.srsService.getTopicWordsWithProgress(topicId, userId);
  }

  /**
   * Nạp hàng loạt từ mới cho thuật toán FSRS
   * POST /api/vocab/learn-words-batch
   */
  @Post('learn-words-batch')
  @HttpCode(HttpStatus.OK)
  async learnWordsBatch(
    @Req() req: any,
    @Body('wordIds') wordIds: string[],
  ) {
    const userId = req.user.id;
    if (!wordIds || !Array.isArray(wordIds)) {
      throw new BadRequestException('wordIds array is required');
    }
    return await this.srsService.learnWordsBatch(userId, wordIds);
  }

  /**
   * API Lấy số liệu thống kê ôn tập FSRS của người dùng
   * GET /api/vocab/stats
   */
  @Get('stats')
  async getStats(@Req() req: any) {
    const userId = req.user.id;
    return await this.srsService.getReviewStats(userId);
  }

  /**
   * API Đánh dấu thuộc lòng vĩnh viễn (lưu trữ)
   * PATCH /api/vocab/archive-word
   */
  @Patch('archive-word')
  @HttpCode(HttpStatus.OK)
  async archiveWord(
    @Req() req: any,
    @Body('wordId') wordId: string,
  ) {
    const userId = req.user.id;
    if (!wordId) throw new BadRequestException('wordId is required');
    return await this.srsService.archiveWord(userId, wordId);
  }

  /**
   * API Lấy cấu hình ôn tập
   * GET /api/vocab/settings
   */
  @Get('settings')
  async getSettings(@Req() req: any) {
    const userId = req.user.id;
    return await this.srsService.getSettings(userId);
  }

  /**
   * API Cập nhật cấu hình ôn tập
   * PATCH /api/vocab/settings
   */
  @Patch('settings')
  @HttpCode(HttpStatus.OK)
  async updateSettings(
    @Req() req: any,
    @Body('maxReviewLimit') maxReviewLimit: number,
  ) {
    const userId = req.user.id;
    if (maxReviewLimit === undefined) throw new BadRequestException('maxReviewLimit is required');
    return await this.srsService.updateSettings(userId, maxReviewLimit);
  }
}
