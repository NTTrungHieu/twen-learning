export interface DiffItem {
  type: 'correct' | 'missing' | 'extra';
  word: string;
}

export function cleanWord(w: string): string {
  if (!w) return "";
  return w.toLowerCase().replace(/[^\w\s]|_/g, "").trim();
}

export function alignWords(userText: string, originalText: string): DiffItem[] {
  const userWords = userText.trim().split(/\s+/).filter(Boolean);
  const origWords = originalText.trim().split(/\s+/).filter(Boolean);
  
  const n = userWords.length;
  const m = origWords.length;
  const dp: number[][] = Array(n + 1).fill(null).map(() => Array(m + 1).fill(0));

  for (let i = 1; i <= n; i++) {
    for (let j = 1; j <= m; j++) {
      if (cleanWord(userWords[i - 1]) === cleanWord(origWords[j - 1]) && cleanWord(userWords[i - 1]) !== "") {
        dp[i][j] = dp[i - 1][j - 1] + 1;
      } else {
        dp[i][j] = Math.max(dp[i - 1][j], dp[i][j - 1]);
      }
    }
  }

  const diffs: DiffItem[] = [];
  let i = n, j = m;
  while (i > 0 || j > 0) {
    if (i > 0 && j > 0 && cleanWord(userWords[i - 1]) === cleanWord(origWords[j - 1])) {
      diffs.unshift({ type: 'correct', word: origWords[j - 1] });
      i--; j--;
    } else if (j > 0 && (i === 0 || dp[i][j - 1] >= dp[i - 1][j])) {
      diffs.unshift({ type: 'missing', word: origWords[j - 1] });
      j--;
    } else {
      diffs.unshift({ type: 'extra', word: userWords[i - 1] });
      i--;
    }
  }
  return diffs;
}
