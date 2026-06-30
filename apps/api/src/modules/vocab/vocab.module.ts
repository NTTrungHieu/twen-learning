import { Module } from '@nestjs/common';
import { TypeOrmModule } from '@nestjs/typeorm';
import { ConfigModule } from '@nestjs/config';
import { HttpModule } from '@nestjs/axios';
import { User } from '../users/entities/user.entity';
import { Word } from './entities/word.entity';
import { Topic } from './entities/topic.entity';
import { UserVocabProgress } from './entities/user-vocab-progress.entity';
import { VocabSrsService } from './application/vocab-srs.service';
import { VocabGeneratorService } from './application/vocab-generator.service';
import { VocabService } from './application/vocab.service';
import { VocabController } from './infrastructure/controllers/vocab.controller';

@Module({
  imports: [
    TypeOrmModule.forFeature([Word, Topic, UserVocabProgress, User]),
    ConfigModule,
    HttpModule,
  ],
  controllers: [VocabController],
  providers: [VocabSrsService, VocabGeneratorService, VocabService],
  exports: [VocabSrsService, VocabGeneratorService, VocabService],
})
export class VocabModule {}
