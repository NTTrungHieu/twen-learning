import { Module } from '@nestjs/common';
import { TypeOrmModule } from '@nestjs/typeorm';
import { ConfigModule } from '@nestjs/config';
import { ListeningLesson } from '../modules/listening/entities/listening-lesson.entity';
import { LessonSentence } from '../modules/listening/entities/lesson-sentence.entity';
import { AdminListeningController } from './controllers/admin-listening.controller';
import { AdminListeningService } from './services/admin-listening.service';

@Module({
  imports: [
    TypeOrmModule.forFeature([ListeningLesson, LessonSentence]),
    ConfigModule,
  ],
  controllers: [AdminListeningController],
  providers: [AdminListeningService],
  exports: [AdminListeningService],
})
export class AdminModule {}
