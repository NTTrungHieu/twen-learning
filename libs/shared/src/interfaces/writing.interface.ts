export interface IWritingTask {
  id: string;
  title: string;              // E.g., "Describe your favorite hobby"
  prompt: string;             // Broad instructions or prompt details
  minWords: number;           // Minimum required words
  difficultyLevel: string;    // E.g., "Intermediate", "A2", "IELTS 6.0"
  imageUrl?: string;
}

export type ErrorType = 'grammar' | 'spelling' | 'vocabulary' | 'punctuation' | 'coherence' | 'other';

export interface IWritingError {
  originalText: string;       // Incorrect snippet
  correctedText: string;      // Recommended correction
  errorType: ErrorType;       // Classification of the error
  explanation: string;        // In Vietnamese or English, explains why it's wrong
  indexStart?: number;        // Position of error (optional)
  indexEnd?: number;          // Position of error (optional)
}

export interface IWritingFeedback {
  score: number;              // Evaluated score from 0 to 100
  errorsList: IWritingError[];// Detailed list of errors spotted
  suggestions: string[];      // Practical suggestions for improvement
  overallEvaluation: string;  // Detailed assessment of the text
  cefrLevel?: string;         // Estimated CEFR level (A1-C2)
}

export interface IWritingSubmission {
  taskId?: string;            // Reference to standard task (optional)
  userText: string;           // The written text submitted by the user
}
