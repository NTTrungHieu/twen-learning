import { Module } from '@nestjs/common';
import { TypeOrmModule } from '@nestjs/typeorm';
import { ListeningLesson } from './entities/listening-lesson.entity';
import { LessonSentence } from './entities/lesson-sentence.entity';
import { UserListeningProgress } from './entities/user-listening-progress.entity';
import { User } from '../users/entities/user.entity';
import { ListeningService } from './application/listening.service';
import { ListeningController } from './infrastructure/controllers/listening.controller';

@Module({
  imports: [
    TypeOrmModule.forFeature([
      ListeningLesson,
      LessonSentence,
      UserListeningProgress,
      User,
    ]),
  ],
  providers: [ListeningService],
  controllers: [ListeningController],
  exports: [ListeningService],
})
export class ListeningModule {}
