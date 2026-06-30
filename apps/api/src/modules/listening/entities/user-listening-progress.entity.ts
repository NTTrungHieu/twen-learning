import { Entity, PrimaryGeneratedColumn, Column, UpdateDateColumn, ManyToOne, JoinColumn, Unique } from 'typeorm';
import { User } from '../../users/entities/user.entity';
import { ListeningLesson } from './listening-lesson.entity';

@Entity('user_listening_progress')
@Unique(['userId', 'lessonId'])
export class UserListeningProgress {
  @PrimaryGeneratedColumn('uuid')
  id: string;

  @Column({ name: 'user_id' })
  userId: string;

  @Column({ name: 'lesson_id' })
  lessonId: string;

  @Column({ name: 'highest_accuracy', type: 'integer', default: 0 })
  highestAccuracy: number;

  @Column({ name: 'is_completed', type: 'boolean', default: false })
  isCompleted: boolean;

  @ManyToOne(() => User, { onDelete: 'CASCADE' })
  @JoinColumn({ name: 'user_id' })
  user: User;

  @ManyToOne(() => ListeningLesson, (lesson) => lesson.progresses, { onDelete: 'CASCADE' })
  @JoinColumn({ name: 'lesson_id' })
  lesson: ListeningLesson;

  @UpdateDateColumn({ name: 'updated_at' })
  updatedAt: Date;
}
