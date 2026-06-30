import { Controller, Post, Body, UseGuards, Request, HttpCode, HttpStatus } from '@nestjs/common';
import { SubmitWritingUseCase } from '../../application/use-cases/submit-writing.use-case';
import { JwtAuthGuard } from '../../../auth/guards/jwt-auth.guard';
import { IWritingSubmission, IWritingFeedback } from '@twen-learning/shared';

@Controller('writing')
export class WritingController {
  constructor(private readonly submitWritingUseCase: SubmitWritingUseCase) {}

  @UseGuards(JwtAuthGuard)
  @Post('submit')
  @HttpCode(HttpStatus.OK)
  async submitWriting(
    @Request() req: any,
    @Body() body: { text: string; prompt?: string },
  ): Promise<IWritingFeedback> {
    const submission: IWritingSubmission = {
      userText: body.text,
    };

    // Orchestrate evaluation using UseCase
    return this.submitWritingUseCase.execute(submission, body.prompt);
  }
}
