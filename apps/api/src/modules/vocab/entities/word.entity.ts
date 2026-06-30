import { Entity, PrimaryGeneratedColumn, Column, CreateDateColumn, ManyToOne, JoinColumn } from 'typeorm';
import { Topic } from './topic.entity';

@Entity('words')
export class Word {
  @PrimaryGeneratedColumn('uuid')
  id: string;

  @Column({ length: 100 })
  word: string;

  @Column({ length: 100, nullable: true })
  phonetic: string;

  @Column({ name: 'part_of_speech', length: 50, nullable: true })
  partOfSpeech: string;

  @Column({ name: 'meaning_vi' })
  meaningVi: string;

  @Column({ type: 'text', name: 'definition_en', nullable: true })
  definitionEn: string;

  @Column({ type: 'text', name: 'example_en' })
  exampleEn: string;

  @Column({ type: 'text', name: 'example_vi' })
  exampleVi: string;

  @Column({ name: 'image_url', length: 512, nullable: true })
  imageUrl: string;

  @Column({ name: 'difficulty_level', length: 10, default: 'A1' })
  difficultyLevel: string;

  @Column({ name: 'topic_id', nullable: true })
  topicId: string;

  @ManyToOne(() => Topic, (topic) => topic.words, { onDelete: 'SET NULL' })
  @JoinColumn({ name: 'topic_id' })
  topic: Topic;

  @CreateDateColumn({ name: 'created_at' })
  createdAt: Date;
}
