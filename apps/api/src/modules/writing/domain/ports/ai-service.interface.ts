import { IWritingFeedback } from '@twen-learning/shared';

export interface IAiService {
  /**
   * Evaluates the written text submitted by the user and provides comprehensive correction, scores, and feedback.
   * @param text The user's writing submission text.
   * @param prompt The instructions or question the user had to answer (optional).
   */
  evaluateWriting(text: string, prompt?: string): Promise<IWritingFeedback>;
}
