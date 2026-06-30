import { Entity, PrimaryGeneratedColumn, Column, ManyToOne, JoinColumn } from 'typeorm';
import { ListeningLesson } from './listening-lesson.entity';

@Entity('lesson_sentences')
export class LessonSentence {
  @PrimaryGeneratedColumn('uuid')
  id: string;

  @Column({ name: 'lesson_id' })
  lessonId: string;

  @Column({ name: 'sentence_index', type: 'integer' })
  sentenceIndex: number;

  @Column({ type: 'text' })
  text: string;

  @Column({ name: 'start_time', type: 'double precision', nullable: true })
  startTime: number;

  @Column({ name: 'end_time', type: 'double precision', nullable: true })
  endTime: number;

  @Column({ type: 'json', nullable: true })
  blanks: number[]; // An array of indices representing the words to be blanked out (0-based)

  @Column({ name: 'translation', type: 'text', nullable: true })
  translation: string;

  @ManyToOne(() => ListeningLesson, (lesson) => lesson.sentences, { onDelete: 'CASCADE' })
  @JoinColumn({ name: 'lesson_id' })
  lesson: ListeningLesson;
}
