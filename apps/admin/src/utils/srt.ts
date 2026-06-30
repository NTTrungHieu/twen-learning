export interface SrtSentence {
  sentenceIndex: number;
  text: string;
  startTime: number; // in seconds
  endTime: number;   // in seconds
}

function timecodeToSeconds(timecode: string): number {
  // Matches "HH:MM:SS,mmm" or "HH:MM:SS.mmm"
  const cleanTimecode = timecode.trim().replace(',', '.');
  const parts = cleanTimecode.split(':');
  if (parts.length !== 3) return 0;

  const hours = parseInt(parts[0], 10) || 0;
  const minutes = parseInt(parts[1], 10) || 0;
  const secondsFloat = parseFloat(parts[2]) || 0;

  return parseFloat((hours * 3600 + minutes * 60 + secondsFloat).toFixed(3));
}

/**
 * Parses raw SRT content string into SrtSentence array.
 */
export function parseSrt(srtContent: string): SrtSentence[] {
  const normalized = srtContent.replace(/\r\n/g, '\n').replace(/\r/g, '\n');
  // Split by double newlines (potential block separators)
  const rawBlocks = normalized.split(/\n\n+/);
  const sentences: SrtSentence[] = [];
  let indexCounter = 0;

  for (const block of rawBlocks) {
    const lines = block.split('\n').map(l => l.trim()).filter(Boolean);
    if (lines.length < 2) continue;

    // Check if the first line is the index (number)
    let timecodeLineIdx = 0;
    if (/^\d+$/.test(lines[0])) {
      timecodeLineIdx = 1;
    }

    const timecodeLine = lines[timecodeLineIdx];
    if (!timecodeLine || !timecodeLine.includes('-->')) continue;

    const timeParts = timecodeLine.split('-->');
    if (timeParts.length !== 2) continue;

    const startTime = timecodeToSeconds(timeParts[0]);
    const endTime = timecodeToSeconds(timeParts[1]);

    // Join remaining lines as the subtitle text
    const textLines = lines.slice(timecodeLineIdx + 1);
    const text = textLines.join(' ').replace(/<[^>]*>/g, ''); // strip HTML tags if present

    if (text) {
      sentences.push({
        sentenceIndex: indexCounter++,
        text,
        startTime,
        endTime,
      });
    }
  }

  return sentences;
}

/**
 * Align English and Vietnamese subtitles based on timing overlap.
 * Matches each English sentence to the closest Vietnamese sentence.
 */
export function alignSubtitles(english: SrtSentence[], vietnamese: SrtSentence[]): (SrtSentence & { translation: string })[] {
  return english.map((eng) => {
    // Find a Vietnamese sentence that has the highest time overlap with the English sentence
    let bestMatch: SrtSentence | null = null;
    let maxOverlap = 0;

    for (const vi of vietnamese) {
      const overlapStart = Math.max(eng.startTime, vi.startTime);
      const overlapEnd = Math.min(eng.endTime, vi.endTime);
      const overlap = overlapEnd - overlapStart;

      if (overlap > maxOverlap) {
        maxOverlap = overlap;
        bestMatch = vi;
      }
    }

    // Fallback: if no overlap, find the closest Vietnamese sentence by start time
    if (!bestMatch && vietnamese.length > 0) {
      let minDiff = Infinity;
      for (const vi of vietnamese) {
        const diff = Math.abs(eng.startTime - vi.startTime);
        if (diff < minDiff) {
          minDiff = diff;
          bestMatch = vi;
        }
      }
    }

    return {
      ...eng,
      translation: bestMatch ? bestMatch.text : '',
    };
  });
}
