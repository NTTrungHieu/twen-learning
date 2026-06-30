# Thiết Kế Cơ Sở Dữ Liệu PostgreSQL - Twen-Learning 🗄️

Hệ thống cơ sở dữ liệu của **Twen-Learning** sử dụng **PostgreSQL** để đảm bảo tính toàn vẹn dữ liệu, khả năng mở rộng tốt và hỗ trợ định dạng dữ liệu phức tạp (như danh sách lỗi sai dạng JSON của OpenAI) thông qua kiểu dữ liệu `JSONB`.

---

## 1. Sơ Đồ Thực Thể Quan Hệ (Entity Relationship Model)

Dưới đây là sơ đồ mô tả các thực thể chính và mối quan hệ giữa chúng trong hệ thống:

```mermaid
erDiagram
    USERS {
        uuid id PK
        string email UK
        string password
        string name
        timestamp created_at
    }
    WORDS {
        uuid id PK
        string word
        string phonetic
        string part_of_speech
        string meaning_vi
        text definition_en
        text example_en
        text example_vi
        string difficulty_level
        uuid lesson_id FK
    }
    USER_VOCAB_PROGRESS {
        uuid id PK
        uuid user_id FK
        uuid word_id FK
        float easiness_factor
        integer interval_days
        integer repetitions
        timestamp next_review_date
        timestamp last_reviewed_at
    }
    LESSONS {
        uuid id PK
        string title
        text description
        string type "vocab | listening | reading"
        text content
        string difficulty_level
        timestamp created_at
    }
    WRITING_SUBMISSIONS {
        uuid id PK
        uuid user_id FK
        uuid lesson_id FK
        text prompt
        text user_text
        integer score
        jsonb feedback
        timestamp created_at
    }
    AUDIO_CONVERSATIONS {
        uuid id PK
        uuid user_id FK
        string type "shadowing | ai_coach"
        string audio_url
        text transcript
        text target_text
        integer score
        jsonb feedback
        timestamp created_at
    }

    USERS ||--o{ USER_VOCAB_PROGRESS : tracks
    WORDS ||--o{ USER_VOCAB_PROGRESS : evaluated_in
    LESSONS ||--o{ WORDS : contains
    USERS ||--o{ WRITING_SUBMISSIONS : submits
    LESSONS ||--o{ WRITING_SUBMISSIONS : optional_linked_to
    USERS ||--o{ AUDIO_CONVERSATIONS : speaks
```

### Giải thích các mối quan hệ (Relationships):
1.  **`users` và `user_vocab_progress` (Quan hệ 1 - Nhiều):** một người dùng có thể học và theo dõi tiến độ của nhiều từ vựng khác nhau. Một bản ghi tiến trình chỉ thuộc về duy nhất một người dùng.
2.  **`words` và `user_vocab_progress` (Quan hệ 1 - Nhiều):** một từ vựng có thể được học bởi nhiều người dùng khác nhau.
    *   *Lưu ý:* Thực chất, quan hệ giữa `users` và `words` là **Nhiều - Nhiều (n-n)**, và `user_vocab_progress` chính là **Bảng trung gian (Junction Table)** được thêm các thuộc tính tiến trình (SM-2 parameters) để giải quyết mối quan hệ n-n này một cách tối ưu.
3.  **`lessons` và `words` (Quan hệ 1 - Nhiều):** một bài học từ vựng (`vocab` type) chứa danh sách nhiều từ vựng (`words`) thuộc bài học đó. Một từ vựng nằm trong một bài học chính.
4.  **`users` và `writing_submissions` (Quan hệ 1 - Nhiều):** một học viên có thể nộp nhiều bài viết khác nhau theo thời gian.
5.  **`lessons` và `writing_submissions` (Quan hệ 1 - Nhiều - Không bắt buộc):** một bài viết có thể gắn liền với đề bài của một bài học luyện viết cụ thể trong hệ thống, hoặc là một bài viết tự do (trường `lesson_id` nhận giá trị `NULL`).
6.  **`users` và `audio_conversations` (Quan hệ 1 - Nhiều):** một người dùng có thể thực hiện nhiều cuộc nói chuyện hoặc bài luyện nói shadowing khác nhau với AI Coach.

---

## 2. Mã SQL DDL Tạo Bảng (PostgreSQL)

Mã DDL chuẩn hóa, tối ưu hóa các kiểu dữ liệu và chỉ mục (Indexing) phục vụ truy vấn tốc độ cao:

```sql
-- Kích hoạt extension sinh UUID tự động nếu chưa có
CREATE EXTENSION IF NOT EXISTS "uuid-ossp";

-- 1. Bảng Users (Người dùng)
CREATE TABLE users (
    id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
    email VARCHAR(255) UNIQUE NOT NULL,
    password VARCHAR(255) NOT NULL,
    name VARCHAR(255) NOT NULL,
    created_at TIMESTAMP WITH TIME ZONE DEFAULT CURRENT_TIMESTAMP,
    updated_at TIMESTAMP WITH TIME ZONE DEFAULT CURRENT_TIMESTAMP
);

-- 2. Bảng Lessons (Bài học)
CREATE TABLE lessons (
    id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
    title VARCHAR(255) NOT NULL,
    description TEXT,
    type VARCHAR(50) NOT NULL, -- 'vocab', 'listening', 'reading'
    content TEXT, -- Chứa bài đọc hoặc thông tin tệp audio
    difficulty_level VARCHAR(10) NOT NULL, -- 'A1', 'A2', 'B1', 'B2', 'C1', 'C2'
    created_at TIMESTAMP WITH TIME ZONE DEFAULT CURRENT_TIMESTAMP
);

-- 3. Bảng Words (Từ điển từ vựng)
CREATE TABLE words (
    id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
    word VARCHAR(100) NOT NULL,
    phonetic VARCHAR(100),
    part_of_speech VARCHAR(50), -- 'noun', 'verb', 'adjective'
    meaning_vi VARCHAR(255) NOT NULL,
    definition_en TEXT,
    example_en TEXT NOT NULL,
    example_vi TEXT NOT NULL,
    difficulty_level VARCHAR(10) NOT NULL,
    lesson_id UUID REFERENCES lessons(id) ON DELETE SET NULL,
    created_at TIMESTAMP WITH TIME ZONE DEFAULT CURRENT_TIMESTAMP
);

-- 4. Bảng User Vocab Progress (Tiến trình lặp lại ngắt quãng SRS)
CREATE TABLE user_vocab_progress (
    id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
    user_id UUID NOT NULL REFERENCES users(id) ON DELETE CASCADE,
    word_id UUID NOT NULL REFERENCES words(id) ON DELETE CASCADE,
    easiness_factor DOUBLE PRECISION DEFAULT 2.5, -- SM-2 factor
    interval_days INTEGER DEFAULT 0, -- Số ngày chờ
    repetitions INTEGER DEFAULT 0, -- Số lần trả lời đúng liên tiếp
    next_review_date TIMESTAMP WITH TIME ZONE NOT NULL,
    last_reviewed_at TIMESTAMP WITH TIME ZONE DEFAULT CURRENT_TIMESTAMP,
    CONSTRAINT uq_user_word UNIQUE (user_id, word_id)
);

-- Indexing cho SRS phục vụ câu lệnh lấy từ vựng cần ôn tập hôm nay cực nhanh:
-- SELECT * FROM user_vocab_progress WHERE user_id = x AND next_review_date <= NOW();
CREATE INDEX idx_user_vocab_review ON user_vocab_progress (user_id, next_review_date);

-- 5. Bảng Writing Submissions (Bài nộp luyện viết và sửa lỗi AI)
CREATE TABLE writing_submissions (
    id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
    user_id UUID NOT NULL REFERENCES users(id) ON DELETE CASCADE,
    lesson_id UUID REFERENCES lessons(id) ON DELETE SET NULL,
    prompt TEXT NOT NULL,
    user_text TEXT NOT NULL,
    score INTEGER NOT NULL,
    feedback JSONB NOT NULL, -- Lưu trữ cấu trúc lỗi sai phức tạp từ OpenAI
    created_at TIMESTAMP WITH TIME ZONE DEFAULT CURRENT_TIMESTAMP
);

CREATE INDEX idx_writing_user ON writing_submissions(user_id);

-- 6. Bảng Audio Conversations (Luyện nói Shadowing & AI Coach)
CREATE TABLE audio_conversations (
    id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
    user_id UUID NOT NULL REFERENCES users(id) ON DELETE CASCADE,
    type VARCHAR(50) NOT NULL, -- 'shadowing', 'ai_coach'
    audio_url VARCHAR(512), -- Đường dẫn file âm thanh nộp lên S3
    transcript TEXT NOT NULL, -- Bản dịch văn bản do STT nhận diện
    target_text TEXT, -- Đoạn văn mẫu bắt buộc nếu là Shadowing
    score INTEGER, -- Điểm phát âm tổng thể từ AI
    feedback JSONB, -- Chứa phân tích phát âm từng âm tiết IPA chi tiết
    created_at TIMESTAMP WITH TIME ZONE DEFAULT CURRENT_TIMESTAMP
);

CREATE INDEX idx_audio_user ON audio_conversations(user_id);
```

---

## 3. Khai Báo Mã Nguồn Mẫu TypeORM Entities (NestJS)

Dưới đây là cấu trúc định nghĩa các thực thể bằng **TypeORM** tương thích hoàn toàn với cơ sở dữ liệu trên, áp dụng đầy đủ các decorators quan hệ:

### 3.1. User Progress Entity (`user-vocab-progress.entity.ts`)
```typescript
import { Entity, PrimaryGeneratedColumn, Column, ManyToOne, Unique, JoinColumn, Index } from 'typeorm';
import { User } from '../../users/entities/user.entity';
import { Word } from './word.entity';

@Entity('user_vocab_progress')
@Unique(['userId', 'wordId'])
@Index(['userId', 'nextReviewDate'])
export class UserVocabProgress {
  @PrimaryGeneratedColumn('uuid')
  id: string;

  @Column({ name: 'user_id' })
  userId: string;

  @Column({ name: 'word_id' })
  wordId: string;

  @ManyToOne(() => User, { onDelete: 'CASCADE' })
  @JoinColumn({ name: 'user_id' })
  user: User;

  @ManyToOne(() => Word, { onDelete: 'CASCADE' })
  @JoinColumn({ name: 'word_id' })
  word: Word;

  @Column('double precision', { name: 'easiness_factor', default: 2.5 })
  easinessFactor: number;

  @Column({ name: 'interval_days', default: 0 })
  intervalDays: number;

  @Column({ default: 0 })
  repetitions: number;

  @Column('timestamp with time zone', { name: 'next_review_date' })
  nextReviewDate: Date;

  @Column('timestamp with time zone', { name: 'last_reviewed_at', default: () => 'CURRENT_TIMESTAMP' })
  lastReviewedAt: Date;
}
```

### 3.2. Word Entity (`word.entity.ts`)
```typescript
import { Entity, PrimaryGeneratedColumn, Column, CreateDateColumn, ManyToOne, JoinColumn } from 'typeorm';
import { Lesson } from '../../lessons/entities/lesson.entity';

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

  @Column('text', { name: 'definition_en', nullable: true })
  definitionEn: string;

  @Column('text', { name: 'example_en' })
  exampleEn: string;

  @Column('text', { name: 'example_vi' })
  exampleVi: string;

  @Column({ name: 'difficulty_level', length: 10 })
  difficultyLevel: string;

  @Column({ name: 'lesson_id', nullable: true })
  lessonId: string;

  @ManyToOne(() => Lesson, { onDelete: 'SET NULL' })
  @JoinColumn({ name: 'lesson_id' })
  lesson: Lesson;

  @CreateDateColumn({ name: 'created_at' })
  createdAt: Date;
}
```

### 3.3. Writing Submission Entity (`writing-submission.entity.ts`)
```typescript
import { Entity, PrimaryGeneratedColumn, Column, ManyToOne, JoinColumn, CreateDateColumn, Index } from 'typeorm';
import { User } from '../../users/entities/user.entity';
import { Lesson } from '../../lessons/entities/lesson.entity';

@Entity('writing_submissions')
@Index(['userId'])
export class WritingSubmission {
  @PrimaryGeneratedColumn('uuid')
  id: string;

  @Column({ name: 'user_id' })
  userId: string;

  @ManyToOne(() => User, { onDelete: 'CASCADE' })
  @JoinColumn({ name: 'user_id' })
  user: User;

  @Column({ name: 'lesson_id', nullable: true })
  lessonId: string;

  @ManyToOne(() => Lesson, { onDelete: 'SET NULL' })
  @JoinColumn({ name: 'lesson_id' })
  lesson: Lesson;

  @Column('text')
  prompt: string;

  @Column('text', { name: 'user_text' })
  userText: string;

  @Column()
  score: number;

  @Column('jsonb')
  feedback: any; // Cấu trúc JSON trả về từ OpenAI (lỗi sai, gợi ý)

  @CreateDateColumn({ name: 'created_at' })
  createdAt: Date;
}
```

### 3.4. Audio Conversation Entity (`audio-conversation.entity.ts`)
```typescript
import { Entity, PrimaryGeneratedColumn, Column, ManyToOne, JoinColumn, CreateDateColumn, Index } from 'typeorm';
import { User } from '../../users/entities/user.entity';

@Entity('audio_conversations')
@Index(['userId'])
export class AudioConversation {
  @PrimaryGeneratedColumn('uuid')
  id: string;

  @Column({ name: 'user_id' })
  userId: string;

  @ManyToOne(() => User, { onDelete: 'CASCADE' })
  @JoinColumn({ name: 'user_id' })
  user: User;

  @Column({ length: 50 })
  type: string; // 'shadowing', 'ai_coach'

  @Column({ name: 'audio_url', length: 512, nullable: true })
  audioUrl: string;

  @Column('text')
  transcript: string;

  @Column('text', { name: 'target_text', nullable: true })
  targetText: string;

  @Column({ nullable: true })
  score: number;

  @Column('jsonb', { nullable: true })
  feedback: any; // Phân tích ngữ âm và sửa lỗi từ AI

  @CreateDateColumn({ name: 'created_at' })
  createdAt: Date;
}
```
