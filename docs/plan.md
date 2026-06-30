# Kế hoạch Phát triển Ứng dụng Học Ngôn ngữ (Language Learning App)

## 1. Tổng quan dự án
Xây dựng hệ sinh thái học ngôn ngữ đa nền tảng (Web & Mobile) sử dụng Fullstack TypeScript, tập trung vào trải nghiệm học tập cá nhân hóa thông qua AI.

## 2. Stack Công nghệ
* **Backend:** NestJS (TypeScript), PostgreSQL (Database chính), Redis (Caching/Queue cho AI).
* **Web App:** React (TypeScript), Tailwind CSS, React Query.
* **Mobile App:** React Native (TypeScript), React Navigation, Expo hoặc CLI.
* **AI Integration:** OpenAI API (GPT-4o cho Writing/Speaking), Google Cloud Text-to-Speech (TTS) & Speech-to-Text (STT).

## 3. Các Module Tính năng & Giải pháp Kỹ thuật

### A. Vocab (Từ vựng)
* **Tính năng:** Flashcard, chọn nghĩa, điền từ.
* **Cố vấn:** Nên tích hợp thuật toán **Spaced Repetition (SRS)** (Lặp lại ngắt quãng) như SuperMemo hoặc Anki để tối ưu việc ghi nhớ.
* **Kỹ thuật:** Lưu trạng thái "độ thuộc bài" của từ vựng trong DB để tính toán ngày nhắc lại.

### B. Listening (Luyện nghe)
* **Tính năng:** Nghe podcast/mẫu truyện, có transcript chạy theo (Auto-scroll).
* **Cố vấn:** Thêm tính năng "Chạm vào từ trong transcript để tra nghĩa" – kết nối trực tiếp với module Vocab.
* **Kỹ thuật:** Sử dụng định dạng file `.vtt` hoặc `.srt` để đồng bộ thời gian audio và text.

### C. Writing (Luyện viết & AI chấm chữa)
* **Tính năng:** Viết theo chủ đề, AI sửa lỗi ngữ pháp, gợi ý cách diễn đạt hay hơn.
* **Cố vấn:** Nên có phần "Viết lại câu" (Rewriting) dựa trên lỗi sai để người dùng thực hành ngay lập tức.
* **Kỹ thuật:** Dùng Prompt Engineering trong NestJS để yêu cầu AI trả về kết quả định dạng JSON (lỗi, vị trí lỗi, giải thích).

### D. Speaking (Luyện nói & Shadowing)
* **Tính năng:** Shadowing (nhại lại), giao tiếp 1v1 với AI Coach.
* **Cố vấn:** Đây là module khó nhất. AI Coach cần có "Tính cách" (Persona) để người dùng bớt ngại. Cần có thêm phần chấm điểm phát âm (Pronunciation Scoring) theo từng âm tiết (IPA).
* **Kỹ thuật:** Dùng WebSockets (NestJS) để xử lý luồng âm thanh thời gian thực hoặc OpenAI Realtime API.

### E. Reading (Đọc hiểu)
* **Tính năng:** Thu thập báo chí, bài blog từ Internet.
* **Cố vấn:** Cần một bộ lọc trình độ (CEFR: A1-C2). AI có thể giúp đơn giản hóa một bài báo khó thành một bài đọc phù hợp với trình độ người học.
* **Kỹ thuật:** Sử dụng thư viện Scraper (như Puppeteer hoặc Cheerio) ở Backend để lấy nội dung sạch (Clean text).

## 4. Lộ trình Triển khai (Roadmap)
1.  **Giai đoạn 1:** Thiết kế Database & Xây dựng Base (Auth, Common Types). Triển khai Module Vocab & Reading.
2.  **Giai đoạn 2:** Xây dựng Module Listening & Writing (Tích hợp AI API). Phát triển Web App song song Mobile App.
3.  **Giai đoạn 3:** Tập trung vào Module Speaking (Xử lý Audio/STT). Hoàn thiện UI/UX.
4.  **Giai đoạn 4:** Beta Test, sửa lỗi và tối ưu hiệu năng.

## 5. Phân tích điểm thiếu & Góp ý cải thiện
1.  **Gamification (Game hóa):** App học tập dễ gây chán. Bạn cần: Streak (số ngày học liên tiếp), Bảng xếp hạng (Leaderboard), và Hệ thống điểm thưởng (Exp).
2.  **Offline Mode:** Người học thường tranh thủ học trên xe bus/tàu điện. React Native cần được cấu hình để lưu trữ dữ liệu offline (SQLite hoặc WatermelonDB).
3.  **Learning Path (Lộ trình):** Người dùng sẽ bị ngộp nếu có quá nhiều tài liệu. Hãy tạo một bài "Placement Test" (Kiểm tra đầu vào) để cá nhân hóa nội dung.
4.  **AI Voice Identity:** Ở phần Speaking, hãy cho người dùng chọn giọng (Nam/Nữ, Anh/Mỹ/Úc) để tăng tính trải nghiệm.
