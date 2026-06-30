import { BadRequestException } from '@nestjs/common';
import { YoutubeTranscript } from 'youtube-transcript';

/**
 * Trích xuất videoId từ youtubeUrl
 */
export function extractVideoId(youtubeUrl: string): string {
  const regExp = /^.*(youtu.be\/|v\/|u\/\w\/|embed\/|watch\?v=|\&v=)([^#\&\?]*).*/;
  const match = youtubeUrl.match(regExp);
  return (match && match[2].length === 11) ? match[2] : '';
}

/**
 * Tải phụ đề từ video YouTube
 */
export async function getYoutubeSubtitles(
  videoId: string,
  logger?: { log: (msg: string) => void; warn: (msg: string) => void; error: (msg: string) => void }
): Promise<{ text: string; start: number; duration: number }[]> {
  const log = logger?.log || console.log;
  const warn = logger?.warn || console.warn;
  const error = logger?.error || console.error;

  try {
    log(`🔍 Bắt đầu bóc tách phụ đề tiếng Anh YouTube cho videoId: ${videoId}...`);
    
    let transcript;
    try {
      // Force English subtitle track first
      transcript = await YoutubeTranscript.fetchTranscript(videoId, { lang: 'en' });
      log('✅ Đã tải thành công phụ đề Tiếng Anh chính xác.');
    } catch (err: any) {
      warn(`Không thể lấy phụ đề Tiếng Anh riêng biệt: ${err.message}. Đang thử tải tự động mặc định...`);
      transcript = await YoutubeTranscript.fetchTranscript(videoId);
    }
    
    if (!transcript || transcript.length === 0) {
      throw new Error('Video này không có phụ đề gốc hoặc tự động công khai.');
    }

    const result = transcript.map(item => ({
      text: item.text
        .replace(/&amp;/g, '&')
        .replace(/&lt;/g, '<')
        .replace(/&gt;/g, '>')
        .replace(/&quot;/g, '"')
        .replace(/&#39;/g, "'")
        .replace(/&nbsp;/g, ' ')
        .replace(/\s+/g, ' ')
        .trim(),
      start: item.offset / 1000,
      duration: item.duration / 1000,
    }));

    log(`✅ Đã bóc tách thành công ${result.length} câu phụ đề.`);
    return result;
  } catch (err: any) {
    error(`❌ Lỗi bóc phụ đề YouTube: ${err.message}`);
    throw new BadRequestException('Không thể tải phụ đề gốc của video này từ YouTube. Vui lòng sử dụng tính năng Nhập Thủ Công.');
  }
}
