import { Controller, Get, Post, Put, Delete, Body, Param, Query, UseGuards, Req, HttpCode, HttpStatus, BadRequestException, UseInterceptors, UploadedFile } from '@nestjs/common';
import { FileInterceptor } from '@nestjs/platform-express';
import { JwtAuthGuard } from '../../../auth/guards/jwt-auth.guard';
import { ListeningService } from '../../application/listening.service';

@Controller('listening')
@UseGuards(JwtAuthGuard)
export class ListeningController {
  constructor(private readonly listeningService: ListeningService) {}

  /**
   * GET /api/listening/lessons
   * Lấy danh sách tất cả các bài học luyện nghe có kèm bộ lọc (type, difficulty)
   * và tiến độ hoàn thành của User đăng nhập.
   */
  @Get('lessons')
  async getLessons(
    @Req() req: any,
    @Query('type') type?: 'dictation' | 'video',
    @Query('difficulty') difficulty?: 'Beginner' | 'Intermediate' | 'Advanced',
  ) {
    const userId = req.user.id;
    return this.listeningService.getLessons(userId, { type, difficulty });
  }

  /**
   * GET /api/listening/lessons/:id
   * Lấy chi tiết bài luyện nghe bao gồm đầy đủ danh sách câu hội thoại (LessonSentence)
   * được sắp xếp tuần tự theo sentenceIndex.
   */
  @Get('lessons/:id')
  async getLessonById(@Param('id') id: string) {
    if (!id) {
      throw new BadRequestException('lessonId is required');
    }
    return this.listeningService.getLessonById(id);
  }

  /**
   * GET /api/listening/lessons/:id/meta
   * Chỉ trả về thông tin chung của bài học (không kèm câu) và tổng số câu
   */
  @Get('lessons/:id/meta')
  async getLessonMeta(@Param('id') id: string) {
    if (!id) {
      throw new BadRequestException('lessonId is required');
    }
    return this.listeningService.getLessonMeta(id);
  }

  /**
   * GET /api/listening/lessons/:id/sentence?index=X
   * Chỉ tìm và trả về duy nhất dữ liệu của câu có sentenceIndex = X
   */
  @Get('lessons/:id/sentence')
  async getLessonSentence(
    @Param('id') id: string,
    @Query('index') index: string,
  ) {
    if (!id) {
      throw new BadRequestException('lessonId is required');
    }
    const parsedIndex = parseInt(index, 10);
    if (isNaN(parsedIndex)) {
      throw new BadRequestException('Index must be a number');
    }
    return this.listeningService.getLessonSentence(id, parsedIndex);
  }

  /**
   * POST /api/listening/submit-progress
   * Cập nhật tiến độ học tập bài nghe của user.
   * Tính toán nếu vượt qua kỷ lục độ chính xác cũ thì cộng XP cho User.
   */
  @Post('submit-progress')
  @HttpCode(HttpStatus.OK)
  async submitProgress(
    @Req() req: any,
    @Body() body: { lessonId: string; accuracy: number },
  ) {
    const userId = req.user.id;
    const { lessonId, accuracy } = body;

    if (!lessonId) {
      throw new BadRequestException('lessonId is required');
    }
    if (accuracy === undefined || accuracy < 0 || accuracy > 100) {
      throw new BadRequestException('accuracy must be a number between 0 and 100');
    }

    return this.listeningService.submitProgress(userId, lessonId, accuracy);
  }

  /**
   * POST /api/listening/lessons
   * Tạo một bài học luyện nghe mới kèm theo danh sách các câu chi tiết.
   */
  @Post('lessons')
  async createLesson(@Body() body: any) {
    if (!body.title) {
      throw new BadRequestException('title is required');
    }
    if (!body.mediaUrl) {
      throw new BadRequestException('mediaUrl is required');
    }
    return this.listeningService.createLesson(body);
  }


  /**
   * PUT /api/listening/lessons/:id
   * Cập nhật thông tin bài học nghe và/hoặc danh sách câu chi tiết.
   */
  @Put('lessons/:id')
  async updateLesson(
    @Param('id') id: string,
    @Body() body: any,
  ) {
    return this.listeningService.updateLesson(id, body);
  }

  /**
   * DELETE /api/listening/lessons/:id
   * Xoá bài học luyện nghe kèm theo toàn bộ dữ liệu phụ thuộc (cascade).
   */
  @Delete('lessons/:id')
  async deleteLesson(@Param('id') id: string) {
    return this.listeningService.deleteLesson(id);
  }
}

