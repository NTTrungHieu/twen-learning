import { Module } from '@nestjs/common';
import { ConfigModule } from '@nestjs/config';
import { WritingController } from './infrastructure/controllers/writing.controller';
import { SubmitWritingUseCase } from './application/use-cases/submit-writing.use-case';
import { OpenAiAdapter } from './infrastructure/adapters/openai.adapter';

@Module({
  imports: [ConfigModule],
  controllers: [WritingController],
  providers: [
    SubmitWritingUseCase,
    // Bind the abstract token 'IAiService' to the concrete infrastructure adapter
    {
      provide: 'IAiService',
      useClass: OpenAiAdapter,
    },
  ],
  exports: [SubmitWritingUseCase],
})
export class WritingModule {}
