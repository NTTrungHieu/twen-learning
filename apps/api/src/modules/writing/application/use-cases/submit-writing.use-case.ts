import { Injectable, Inject, BadRequestException } from '@nestjs/common';
import { IAiService } from '../../domain/ports/ai-service.interface';
import { IWritingFeedback, IWritingSubmission } from '@twen-learning/shared';

@Injectable()
export class SubmitWritingUseCase {
  constructor(
    @Inject('IAiService')
    private readonly aiService: IAiService,
  ) {}

  async execute(submission: IWritingSubmission, taskPrompt?: string): Promise<IWritingFeedback> {
    if (!submission || !submission.userText || submission.userText.trim().length === 0) {
      throw new BadRequestException('Nội dung bài viết không được để trống.');
    }

    if (submission.userText.trim().split(/\s+/).length < 5) {
      throw new BadRequestException('Nội dung bài viết quá ngắn (phải có ít nhất 5 từ).');
    }

    return this.aiService.evaluateWriting(submission.userText, taskPrompt);
  }
}
