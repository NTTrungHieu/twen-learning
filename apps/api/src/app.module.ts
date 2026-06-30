import { Module } from '@nestjs/common';
import { ConfigModule, ConfigService } from '@nestjs/config';
import { TypeOrmModule } from '@nestjs/typeorm';
import { UsersModule } from './modules/users/users.module';
import { AuthModule } from './modules/auth/auth.module';
import { WritingModule } from './modules/writing/writing.module';
import { VocabModule } from './modules/vocab/vocab.module';
import { User } from './modules/users/entities/user.entity';
import { Word } from './modules/vocab/entities/word.entity';
import { Topic } from './modules/vocab/entities/topic.entity';
import { UserVocabProgress } from './modules/vocab/entities/user-vocab-progress.entity';
import { ListeningModule } from './modules/listening/listening.module';
import { ListeningLesson } from './modules/listening/entities/listening-lesson.entity';
import { LessonSentence } from './modules/listening/entities/lesson-sentence.entity';
import { UserListeningProgress } from './modules/listening/entities/user-listening-progress.entity';


import { GeminiModule } from './modules/gemini/gemini.module';
import { AdminModule } from './admin/admin.module';

@Module({
  imports: [
    // Global configurations
    ConfigModule.forRoot({
      isGlobal: true,
      envFilePath: '.env',
    }),

    // Secure database connection with TypeORM and PostgreSQL (Neon optimized)
    TypeOrmModule.forRootAsync({
      imports: [ConfigModule],
      inject: [ConfigService],
      useFactory: (configService: ConfigService) => {
        const dbUrl = configService.get<string>('DATABASE_URL');
        if (!dbUrl) {
          throw new Error('DATABASE_URL is not defined in .env file!');
        }

        return {
          type: 'postgres',
          url: dbUrl,
          entities: [
            User, 
            Word, 
            Topic, 
            UserVocabProgress, 
            ListeningLesson, 
            LessonSentence, 
            UserListeningProgress
          ],
          synchronize: true, // Auto-create tables (use migrations in production!)
          ssl: dbUrl.includes('neon.tech') || dbUrl.includes('sslmode=require') 
            ? { rejectUnauthorized: false } 
            : false,
          logging: configService.get<string>('NODE_ENV') === 'development',
        };
      },
    }),

    // Feature Modules
    UsersModule,
    AuthModule,
    WritingModule,
    VocabModule,
    ListeningModule,
    GeminiModule,
    AdminModule,
  ],
})
export class AppModule {}
