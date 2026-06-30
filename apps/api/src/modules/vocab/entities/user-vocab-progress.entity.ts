import { Entity, PrimaryColumn, Column, ManyToOne, JoinColumn, Index, CreateDateColumn, UpdateDateColumn } from 'typeorm';
import { User } from '../../users/entities/user.entity';
import { Word } from './word.entity';

@Entity('user_vocab_progress')
@Index(['userId', 'next_review'])
export class UserVocabProgress {
  @PrimaryColumn({ name: 'user_id' })
  userId: string;

  @PrimaryColumn({ name: 'word_id' })
  wordId: string;

  @ManyToOne(() => User, { onDelete: 'CASCADE' })
  @JoinColumn({ name: 'user_id' })
  user: User;

  @ManyToOne(() => Word, { onDelete: 'CASCADE' })
  @JoinColumn({ name: 'word_id' })
  word: Word;

  @Column({ type: 'integer', default: 0 })
  state: number;

  @Column({ type: 'float', default: 0 })
  stability: number;

  @Column({ type: 'float', default: 0 })
  difficulty: number;

  @Column({ type: 'integer', default: 0 })
  reps: number;

  @Column({ type: 'integer', default: 0 })
  lapses: number;

  @Column({ name: 'scheduled_days', type: 'integer', default: 0 })
  scheduled_days: number;

  @Column({ name: 'learning_steps', type: 'integer', default: 0 })
  learning_steps: number;

  @Column({ name: 'last_review', type: 'timestamp with time zone', nullable: true })
  last_review: Date;

  @Column({ name: 'next_review', type: 'timestamp with time zone' })
  next_review: Date;

  @Column({ name: 'is_archived', type: 'boolean', default: false })
  isArchived: boolean;

  @CreateDateColumn({ name: 'created_at' })
  createdAt: Date;

  @UpdateDateColumn({ name: 'updated_at' })
  updatedAt: Date;
}
