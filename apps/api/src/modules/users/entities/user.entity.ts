import { Entity, PrimaryGeneratedColumn, Column, CreateDateColumn, UpdateDateColumn } from 'typeorm';

@Entity('users')
export class User {
  @PrimaryGeneratedColumn('uuid')
  id: string;

  @Column({ unique: true })
  email: string;

  @Column()
  password?: string; // Hashed with bcrypt

  @Column()
  name: string;

  @Column({ name: 'max_review_limit', type: 'integer', default: 20 })
  maxReviewLimit: number;

  @Column({ type: 'integer', default: 0 })
  xp: number;

  @CreateDateColumn()
  createdAt: Date;

  @UpdateDateColumn()
  updatedAt: Date;
}
