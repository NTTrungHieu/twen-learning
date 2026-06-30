import {
  Controller,
  Post,
  Body,
  UseGuards,
  BadRequestException,
  UseInterceptors,
  UploadedFile,
  HttpCode,
  HttpStatus,
} from '@nestjs/common';
import { FileInterceptor } from '@nestjs/platform-express';
import { JwtAuthGuard } from '../../modules/auth/guards/jwt-auth.guard';
import { AdminListeningService } from '../services/admin-listening.service';

@Controller('admin/listening')
@UseGuards(JwtAuthGuard)
export class AdminListeningController {
  constructor(private readonly adminListeningService: AdminListeningService) {}

  /**
   * POST /api/admin/listening/manual-create
   * Luồng 1: Thêm bài học luyện nghe thủ công bằng File Audio (.mp3/.m4a) + Kịch bản chữ (rawScript)
   * Sử dụng Gemini Pro để bẻ câu theo tốc độ 3 từ/giây, dịch thuật, và đục lỗ blanks.
   */
  @Post('manual-create')
  @UseInterceptors(FileInterceptor('audio'))
  @HttpCode(HttpStatus.CREATED)
  async createManualLesson(
    @UploadedFile() file: Express.Multer.File,
    @Body() body: any,
  ) {
    if (!file) {
      throw new BadRequestException('Vui lòng tải lên tệp âm thanh hoặc video (audio/video)!');
    }
    if (!body.title) {
      throw new BadRequestException('Tiêu đề bài học (title) là bắt buộc!');
    }
    if (!body.rawScript || !body.rawScript.trim()) {
      throw new BadRequestException('Kịch bản chữ (rawScript) là bắt buộc!');
    }

    const difficulty = body.difficulty || 'Beginner';
    const lessonType = (body.type === 'video' || body.type === 'fill_blank') ? 'fill_blank' : 'dictation';
    const blankCount = body.blankCount ? parseInt(body.blankCount, 10) : 1;

    // 1. Tải tệp Audio lên Cloudinary và chạy Gemini segmentation để sinh bản preview
    return this.adminListeningService.previewAudioLesson(
      body.title,
      difficulty,
      lessonType,
      file.buffer,
      body.rawScript,
      blankCount,
    );
  }

  /**
   * POST /api/admin/listening/youtube-create
   * Luồng 2: Tạo bản xem trước bài học từ YouTube
   */
  @Post('youtube-create')
  @HttpCode(HttpStatus.CREATED)
  async createYoutubeLesson(@Body() body: any) {
    if (!body.title) {
      throw new BadRequestException('Tiêu đề bài học (title) là bắt buộc!');
    }
    if (!body.youtubeUrl) {
      throw new BadRequestException('Đường dẫn YouTube (youtubeUrl) là bắt buộc!');
    }

    const difficulty = body.difficulty || 'Beginner';
    const lessonType = (body.type === 'video' || body.type === 'fill_blank') ? 'fill_blank' : 'dictation';
    const blankCount = body.blankCount ? parseInt(body.blankCount, 10) : 1;

    // Trích xuất và cào phụ đề để trả về bản preview
    return this.adminListeningService.previewVideoLesson(
      body.title,
      difficulty,
      lessonType,
      body.youtubeUrl,
      blankCount,
    );
  }

  /**
   * POST /api/admin/listening/srt-preview
   * Luồng 3: Tạo bản xem trước bài học từ tệp phụ đề SRT đã parse ở client
   */
  @Post('srt-preview')
  @HttpCode(HttpStatus.CREATED)
  async previewSrtLesson(@Body() body: any) {
    if (!body.title) {
      throw new BadRequestException('Tiêu đề bài học (title) là bắt buộc!');
    }
    if (!body.sentences || !Array.isArray(body.sentences) || body.sentences.length === 0) {
      throw new BadRequestException('Danh sách câu thoại (sentences) từ phụ đề là bắt buộc!');
    }

    const difficulty = body.difficulty || 'Beginner';
    const lessonType = (body.type === 'video' || body.type === 'fill_blank') ? 'fill_blank' : 'dictation';
    const blankCount = body.blankCount ? parseInt(body.blankCount, 10) : 1;
    const mediaType = body.mediaType || 'audio';
    const mediaUrl = body.mediaUrl || '';

    return this.adminListeningService.previewSrtLesson(
      body.title,
      difficulty,
      lessonType,
      mediaType,
      mediaUrl,
      body.sentences,
      blankCount,
    );
  }

  /**
   * POST /api/admin/listening/save-confirm
   * Xác nhận lưu bài học đã preview/hiệu chỉnh vào database
   */
  @Post('save-confirm')
  @UseInterceptors(FileInterceptor('audio'))
  @HttpCode(HttpStatus.CREATED)
  async saveConfirmedLesson(
    @UploadedFile() file: Express.Multer.File,
    @Body() body: any,
  ) {
    if (!body.title) {
      throw new BadRequestException('Tiêu đề bài học (title) là bắt buộc!');
    }
    const mediaType = body.mediaType || 'audio';
    const lessonType = body.lessonType || 'dictation';
    const difficulty = body.difficulty || 'Beginner';
    let mediaUrl = body.mediaUrl;

    let sentences = body.sentences || [];
    if (typeof sentences === 'string') {
      try {
        sentences = JSON.parse(sentences);
      } catch (e) {
        throw new BadRequestException('Danh sách câu (sentences) không đúng định dạng JSON!');
      }
    }

    // Nếu là audio thủ công mới (chưa có mediaUrl), thực hiện upload lên Cloudinary tại đây!
    if (mediaType === 'audio' && (!mediaUrl || mediaUrl.trim() === '')) {
      if (!file) {
        throw new BadRequestException('Vui lòng cung cấp tệp âm thanh để lưu vào Database!');
      }
      try {
        mediaUrl = await this.adminListeningService.uploadAudioToCloudinary(file.buffer);
      } catch (uploadError: any) {
        throw new BadRequestException(`Lỗi tải file âm thanh lên Cloudinary: ${uploadError.message}`);
      }
    }

    return this.adminListeningService.saveLessonCombined(
      body.title,
      difficulty,
      mediaType,
      lessonType,
      mediaUrl,
      sentences,
    );
  }

  /**
   * POST /api/admin/listening/create
   * Luồng hợp nhất: Tạo bài học luyện nghe với 4 chế độ học
   * mediaType: 'audio' | 'video'
   * lessonType: 'dictation' | 'fill_blank'
   */
  @Post('create')
  @UseInterceptors(FileInterceptor('audio'))
  @HttpCode(HttpStatus.CREATED)
  async createLessonCombined(
    @UploadedFile() file: Express.Multer.File,
    @Body() body: any,
  ) {
    if (!body.title) {
      throw new BadRequestException('Tiêu đề bài học (title) là bắt buộc!');
    }
    const mediaType = body.mediaType || 'audio';
    const lessonType = body.lessonType || 'dictation';
    const difficulty = body.difficulty || 'Beginner';
    const blankCount = body.blankCount ? parseInt(body.blankCount, 10) : 1;

    if (mediaType === 'audio') {
      if (!file) {
        throw new BadRequestException('Vui lòng tải lên tệp âm thanh (.mp3) cho bài học audio!');
      }
      if (!body.rawScript || !body.rawScript.trim()) {
        throw new BadRequestException('Kịch bản chữ (rawScript) là bắt buộc cho bài học audio!');
      }
      return this.adminListeningService.createAudioLesson(
        body.title,
        difficulty,
        lessonType,
        file.buffer,
        body.rawScript,
        blankCount,
      );
    } else {
      if (!body.youtubeUrl) {
        throw new BadRequestException('Đường dẫn YouTube (youtubeUrl) là bắt buộc cho bài học video!');
      }
      return this.adminListeningService.createVideoLesson(
        body.title,
        difficulty,
        lessonType,
        body.youtubeUrl,
        blankCount,
      );
    }
  }
}
