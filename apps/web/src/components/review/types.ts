export interface IWordReview {
  wordId: string;
  word: string;
  phonetic: string;
  audioUrl: string;
  definition_en: string;
  definition_vi: string;
  example_en: string;
  example_vi: string;
}

export type GameType = 1 | 2 | 3; // 1: Gõ từ theo nghĩa, 2: Trắc nghiệm điền khuyết ví dụ, 3: Nghe chép chính tả
export type SessionStatus = 'answering' | 'correct' | 'incorrect' | 'punishing';
