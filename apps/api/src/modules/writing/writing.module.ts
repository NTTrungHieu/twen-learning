import { Module } from '@nestjs/common';
import { ConfigModule } from '@nestjs/config';
import { WritingController } from './infrastructure/controllers/writing.controller';
import { SubmitWritingUseCase } from './application/use-cases/submit-writing.use-case';

@Module({
  imports: [ConfigModule],
  controllers: [WritingController],
  providers: [SubmitWritingUseCase],
  exports: [SubmitWritingUseCase],
})
export class WritingModule {}
