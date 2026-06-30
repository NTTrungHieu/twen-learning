export interface Sentence {
  id: string;
  sentenceIndex: number;
  text: string;
  startTime: number;
  endTime: number;
  blanks: number[] | null;
  translation?: string;
}

export interface Lesson {
  id: string;
  title: string;
  description: string;
  duration: string;
  difficulty: 'Beginner' | 'Intermediate' | 'Advanced';
  type: 'dictation' | 'video';
  mediaUrl: string;
  imageUrl: string;
  topic: string;
  origin?: 'manual' | 'youtube';
  mediaType?: 'audio' | 'video';
  lessonType?: 'dictation' | 'fill_blank';
  sentences?: Sentence[];
}
