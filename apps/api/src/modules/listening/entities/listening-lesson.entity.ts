import { Entity, PrimaryGeneratedColumn, Column, CreateDateColumn, OneToMany } from 'typeorm';
import { LessonSentence } from './lesson-sentence.entity';
import { UserListeningProgress } from './user-listening-progress.entity';

@Entity('listening_lessons')
export class ListeningLesson {
  @PrimaryGeneratedColumn('uuid')
  id: string;

  @Column({ length: 255 })
  title: string;

  @Column({ type: 'varchar', length: 50 })
  type: 'dictation' | 'video';

  @Column({ name: 'media_type', type: 'varchar', length: 50, default: 'audio' })
  mediaType: 'audio' | 'video';

  @Column({ name: 'lesson_type', type: 'varchar', length: 50, default: 'dictation' })
  lessonType: 'dictation' | 'fill_blank';

  @Column({ name: 'media_url', length: 512 })
  mediaUrl: string;

  @Column({ name: 'image_url', length: 512, nullable: true })
  imageUrl: string;

  @Column({ length: 20 })
  difficulty: 'Beginner' | 'Intermediate' | 'Advanced';

  @Column({ type: 'text', nullable: true })
  description: string;

  @Column({ length: 100, nullable: true })
  topic: string;

  @Column({ length: 20, nullable: true })
  duration: string;

  @Column({ name: 'origin', type: 'varchar', length: 50, default: 'manual' })
  origin: 'manual' | 'youtube';

  @OneToMany(() => LessonSentence, (sentence) => sentence.lesson, { cascade: true })
  sentences: LessonSentence[];

  @OneToMany(() => UserListeningProgress, (progress) => progress.lesson)
  progresses: UserListeningProgress[];

  @CreateDateColumn({ name: 'created_at' })
  createdAt: Date;
}
