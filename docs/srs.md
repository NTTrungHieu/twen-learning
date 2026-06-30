# Tài Liệu Đặc Tả Yêu Cầu Phần Mềm (Software Requirements Specification - SRS)
## Dự Án: Hệ Sinh Thái Học Ngôn Ngữ Đa Nền Tảng Twen-Learning 🚀

---

## 1. Giới Thiệu Tổng Quan (Introduction)

### 1.1. Mục Tiêu Dự Án (Purpose)
Tài liệu SRS này xác định các yêu cầu nghiệp vụ, chức năng và phi chức năng cho hệ sinh thái học ngôn ngữ đa nền tảng **Twen-Learning** (Web & Mobile). Hệ thống tập trung vào việc cá nhân hóa trải nghiệm học tập của người dùng thông qua việc ứng dụng Trí Tuệ Nhân Tạo (Generative AI) kết hợp với các phương pháp sư phạm hiện đại như **Spaced Repetition (Lặp lại ngắt quãng)** và **Shadowing (Nhại giọng)**.

### 1.2. Phạm Vi Hệ Thống (Scope)
Hệ thống bao gồm:
- **Backend (API):** Sử dụng NestJS cung cấp API bảo mật, xử lý logic kinh doanh, lưu trữ cơ sở dữ liệu PostgreSQL và tích hợp các dịch vụ AI (OpenAI API, Google Cloud Speech-to-Text/Text-to-Speech).
- **Web App (React):** Ứng dụng quản trị viên (Admin) và học viên trên máy tính, tối ưu hóa các bài học viết dài (Writing) và đọc hiểu (Reading).
- **Mobile App (React Native Expo):** Ứng dụng di động tối ưu hóa trải nghiệm học từ vựng (Vocab), luyện nghe (Listening), luyện nói phản xạ (Speaking AI), học mọi lúc mọi nơi có hỗ trợ bộ nhớ đệm (Caching).

---

## 2. Đối Tượng Người Dùng & Chân Dung (User Personas)

Để tối ưu hóa trải nghiệm người dùng (UX), hệ thống được thiết kế hướng tới hai nhóm đối tượng người dùng mục tiêu cốt lõi sau:

### Chân Dung 1: Học Sinh / Sinh Viên Luyện Thi Chứng Chỉ
*   **Họ và tên:** Nguyễn Minh Anh (19 tuổi)
*   **Vai trò:** Sinh viên năm nhất Đại học Ngoại thương.
*   **Mục tiêu:** Đạt điểm IELTS từ 6.5 lên 7.5 trong vòng 6 tháng để chuẩn bị đi du học. Tập trung cải thiện hai kỹ năng yếu nhất là **Writing (Viết)** và **Speaking (Nói)**.
*   **Nỗi đau (Pain points):**
    *   Học phí thuê giáo viên bản xứ chấm bài viết và nói quá đắt đỏ.
    *   Không biết lỗi sai cụ thể của mình ở đâu khi tự học tại nhà.
    *   Gặp khó khăn trong việc nhớ các từ vựng học thuật (Academic vocabulary).
*   **Cách Twen-Learning giải quyết:**
    *   Cung cấp tính năng chấm bài viết tự động bằng OpenAI với phản hồi JSON chi tiết tức thì.
    *   Luyện nói 1v1 với AI Coach để tự tin phản xạ mà không sợ bị phán xét.

### Chân Dung 2: Người Đi Làm Bận Rộn (Busy Professional)
*   **Họ và tên:** Trần Tiến Đạt (28 tuổi)
*   **Vai trò:** Kỹ sư phần mềm (Software Engineer) tại một công ty công nghệ quốc tế.
*   **Mục tiêu:** Cải thiện tiếng Anh giao tiếp công sở (Business English) để báo cáo trực tiếp với quản lý nước ngoài và tham gia các cuộc họp toàn cầu.
*   **Nỗi đau (Pain points):**
    *   Thời gian cực kỳ hạn hẹp, không thể theo học các lớp cố định tại trung tâm.
    *   Thường xuyên quên từ vựng mới do không có thời gian ôn tập khoa học.
    *   Phát âm bị ảnh hưởng bởi tiếng mẹ đẻ (Accent nặng), đối tác khó nghe hiểu.
*   **Cách Twen-Learning giải quyết:**
    *   Module từ vựng áp dụng thuật toán **Spaced Repetition (SRS)** nhắc nhở ôn tập đúng "thời điểm vàng" thông qua thông báo đẩy (Push Notification) trên điện thoại chỉ mất 5 phút mỗi ngày.
    *   Tính năng **Shadowing** chấm điểm phát âm chi tiết tới từng âm tiết (IPA Phonemes) giúp cải thiện giọng nói chuẩn xác.

---

## 3. Yêu Cầu Chức Năng (Functional Requirements)

Hệ thống được chia thành 5 module cốt lõi và hệ thống bổ trợ Gamification:

```mermaid
graph TD
    A[Twen-Learning System] --> B[Vocab Module - SRS]
    A --> C[Listening Module - Auto-Scroll]
    A --> D[Writing AI Module - JSON Feedback]
    A --> E[Speaking AI Module - Shadowing & Chat 1v1]
    A --> F[Reading Module - CEFR Levels]
    A --> G[Gamification & Profile System]
```

### 3.1. Module Vocab (Học Từ Vựng Thông Minh)
*   **FR-VOC-1 (Flashcard & Ghi nhớ):** Hiển thị từ vựng kèm theo: phiên âm chuẩn, nghĩa tiếng Việt, câu ví dụ song ngữ, hình ảnh trực quan và phát âm âm thanh (Audio).
*   **FR-VOC-2 (Thuật toán Spaced Repetition - SRS):** Áp dụng thuật toán SuperMemo-2 (SM-2) để tính toán ngày ôn tập tiếp theo dựa trên đánh giá độ thuộc bài của người dùng (1 đến 5 điểm).
*   **FR-VOC-3 (Bài tập đa dạng):** Tự động sinh bài tập trắc nghiệm chọn nghĩa, điền từ vào chỗ trống, sắp xếp từ để kiểm tra khả năng nhớ từ.
*   **FR-VOC-4 (Đồng bộ sổ tay từ vựng):** Người dùng có thể nhấn "Lưu từ" từ bất kỳ bài đọc (Reading) hoặc bài nghe (Listening) nào vào danh sách từ vựng cá nhân để học theo thuật toán SRS.

### 3.2. Module Listening (Luyện Nghe Chủ Động)
*   **FR-LIS-1 (Audio Player tích hợp):** Trình phát âm thanh bài nghe hỗ trợ điều chỉnh tốc độ phát (0.75x, 1x, 1.25x, 1.5x) và tua lại 5 giây nhanh chóng.
*   **FR-LIS-2 (Auto-scroll Transcript):** Hiển thị Transcript (văn bản) đồng bộ thời gian thực với Audio đang phát (sử dụng định dạng `.vtt` hoặc `.srt`). Đoạn text đang nói được highlight nổi bật.
*   **FR-LIS-3 (Tra từ tức thì - Tap-to-Translate):** Người học nhấn giữ vào bất kỳ từ nào trong đoạn Transcript để mở pop-up định nghĩa nhanh và nút lưu trực tiếp vào Module Vocab.

### 3.3. Module Writing AI (Luyện Viết & AI Sửa Lỗi)
*   **FR-WRI-1 (Thư viện chủ đề):** Cung cấp danh sách các chủ đề luyện viết phân cấp theo độ khó (A1-C2) hoặc chủ đề thi viết IELTS/TOEIC.
*   **FR-WRI-2 (Submit bài viết):** Người dùng nhập văn bản và gửi bài viết lên hệ thống. Hệ thống tự động đếm số từ thời gian thực và cảnh báo nếu chưa đạt số từ tối thiểu.
*   **FR-WRI-3 (AI Chấm & Chữa chi tiết):** Sử dụng OpenAI GPT-4o phân tích bài viết và trả về kết quả định dạng JSON nghiêm ngặt gồm:
    *   Điểm tổng thể (0 - 100).
    *   Danh sách lỗi sai cụ thể: Vị trí từ sai, từ đúng thay thế, phân loại lỗi (ngữ pháp, chính tả, dùng từ), giải thích cặn kẽ bằng tiếng Việt.
    *   Gợi ý các cách diễn đạt (Rewriting) nâng cao hơn.
    *   Đánh giá trình độ CEFR ước tính (A1 - C2).

### 3.4. Module Speaking AI (Luyện Nói Chuẩn Hóa)
*   **FR-SPE-1 (Luyện Shadowing):** Hệ thống phát một câu nói mẫu. Người dùng nhấn nút ghi âm và nhại lại (Shadowing).
*   **FR-SPE-2 (Chấm điểm phát âm chi tiết - Pronunciation Scoring):** Sử dụng mô hình AI chuyển đổi âm thanh thành văn bản (Speech-to-Text) đối chiếu với câu gốc, trả về điểm số phát âm (%) và đánh dấu màu sắc trực quan (Đỏ: phát âm sai, Xanh: phát âm chuẩn) cho từng âm tiết IPA (Phoneme level).
*   **FR-SPE-3 (AI Chatbot Coach 1v1):** Người dùng giao tiếp trực tiếp bằng giọng nói với AI Coach theo các kịch bản thực tế (Phỏng vấn xin việc, Đặt bàn nhà hàng, Nói chuyện tự do). AI Coach trả lời bằng giọng nói tự nhiên (sử dụng Text-to-Speech có cảm xúc) và hiển thị sửa lỗi ngữ pháp song song trên màn hình.

### 3.5. Module Reading (Luyện Đọc Phân Cấp)
*   **FR-REA-1 (Phân cấp bài đọc CEFR):** Phân loại bài đọc tự động theo trình độ từ A1 đến C2 dựa trên độ khó từ vựng và cấu trúc ngữ pháp của bài viết.
*   **FR-REA-2 (AI Đơn giản hóa văn bản - Text Simplifier):** Cho phép người học nhấn nút "AI Simplify" để chuyển đổi một bài báo phức tạp (C1/C2) thành một phiên bản dễ đọc hơn (B1/B2) phù hợp với trình độ hiện tại của họ.
*   **FR-REA-3 (Câu hỏi đọc hiểu):** Tự động sinh câu hỏi trắc nghiệm hoặc điền khuyết sau bài đọc để kiểm tra mức độ hiểu bài của người học.

### 3.6. Hệ Thống Gamification & Profile (Tạo Động Lực)
*   **FR-GAM-1 (Hệ thống Streak):** Theo dõi số ngày học liên tục của người dùng. Gửi thông báo nhắc nhở nếu người dùng chưa học trong ngày để tránh đứt Streak.
*   **FR-GAM-2 (Exp & Cấp độ):** Thưởng điểm kinh nghiệm (Exp) sau mỗi bài học hoàn thành. Thăng cấp độ (Level) người dùng để tăng tính cạnh tranh.
*   **FR-GAM-3 (Bảng xếp hạng - Leaderboard):** Xếp hạng người dùng hàng tuần dựa trên số Exp tích lũy trong nhóm 30 người học ngẫu nhiên cùng trình độ để kích thích thi đua.
*   **FR-GAM-4 (Placement Test):** Bài kiểm tra đầu vào nhanh (10 câu hỏi tổng hợp) để AI xác định trình độ CEFR ban đầu và đề xuất lộ trình học cá nhân hóa.

---

## 4. Yêu Cầu Phi Chức Năng (Non-functional Requirements)

Để đảm bảo hệ thống vận hành mượt mà với hàng trăm nghìn người dùng đồng thời, các tiêu chuẩn phi chức năng sau phải được tuân thủ nghiêm ngặt:

### 4.1. Tính Bảo Mật (Security)
-   **NFR-SEC-1 (Xác thực & Ủy quyền):** Toàn bộ API nhạy cảm phải được bảo vệ bằng **JWT (JSON Web Token)** với thời gian hết hạn ngắn (7 ngày). Sử dụng chuẩn mã hóa mật khẩu một chiều mạnh (PBKDF2-SHA512 hoặc bcrypt với salt vòng lặp tối thiểu 10) trước khi lưu vào PostgreSQL.
-   **NFR-SEC-2 (Bảo mật đường truyền):** Sử dụng giao thức **HTTPS (SSL/TLS 1.3)** cho tất cả các giao tiếp client-server để mã hóa dữ liệu trên đường truyền, tránh tấn công trung gian (Man-in-the-middle).
-   **NFR-SEC-3 (Row-Level Security):** Thiết lập phân quyền truy cập database để người dùng chỉ được quyền xem, sửa, xóa dữ liệu bài nộp (Writing/Speaking submissions) của chính mình.
-   **NFR-SEC-4 (Quản lý API Key):** Các thông tin cấu hình nhạy cảm như OpenAI API Key, Database URL tuyệt đối không viết cứng (hardcode) trong mã nguồn, phải quản lý tập trung thông qua biến môi trường (.env) và các dịch vụ quản lý Secret của AWS/GCP khi deploy.

### 4.2. Khả Năng Mở Rộng (Scalability)
-   **NFR-SCA-1 (Kiến trúc Monorepo):** Sử dụng **Nx Monorepo** đảm bảo cô lập mã nguồn giữa backend và frontend nhưng chia sẻ kiểu dữ liệu tức thì. Cho phép mở rộng thêm các ứng dụng mới (ví dụ: Desktop App, Admin Dashboard) mà không làm ảnh hưởng kiến trúc hiện tại.
-   **NFR-SCA-2 (Database Connection Pooling):** Sử dụng các công cụ tối ưu hóa kết nối như Connection Pooler của Neon DB để xử lý hàng ngàn kết nối đồng thời mà không làm quá tải CPU của PostgreSQL.
-   **NFR-SCA-3 (Caching với Redis):** Lưu trữ tạm thời (Caching) các bài đọc tĩnh, từ điển từ vựng, thông tin cấu hình hệ thống và bảng xếp hạng tuần vào **Redis** để giảm tải tối thiểu 40% truy vấn trực tiếp vào PostgreSQL.
-   **NFR-SCA-4 (Xử lý hàng đợi không đồng bộ - Queuing):** Đối với các tác vụ AI nặng như xử lý file ghi âm Speaking dài hoặc phân tích bài viết Writing, sử dụng hệ thống hàng đợi **BullMQ (Redis)** để xử lý ngầm dưới nền, tránh làm nghẽn luồng xử lý chính của NestJS.

### 4.3. Độ Trễ Của AI (AI Latency)
-   **NFR-LAT-1 (Thời gian phản hồi Writing):** Phản hồi sửa lỗi bài viết bằng OpenAI GPT-4o-mini phải hoàn thành và trả về JSON cho client trong vòng **dưới 3.5 giây**.
-   **NFR-LAT-2 (Streaming API cho Speaking AI):** Đối với tính năng hội thoại nói 1v1 với AI Coach, hệ thống bắt buộc sử dụng **WebSockets (NestJS Gateway)** kết hợp với cơ chế **Streaming (truyền tải dữ liệu luồng)** của OpenAI để truyền tải giọng nói dạng chunk âm thanh thời gian thực. Tránh việc đợi AI tạo xong toàn bộ câu trả lời mới phát, giảm độ trễ phản hồi giọng nói xuống **dưới 1.5 giây**.
-   **NFR-LAT-3 (Phân phối bài tập tĩnh qua CDN):** Toàn bộ file Audio luyện nghe (.mp3) và hình ảnh từ vựng phải được lưu trữ trên Cloud Storage (như AWS S3) và phân phối qua mạng lưới **CDN (Cloudflare)** để đảm bảo thời gian tải file âm thanh về máy người học dưới **500ms** trên toàn cầu.

---

## 5. Biện Luận Lựa Chọn Công Nghệ (Tech Stack Justification)

Quyết định lựa chọn **NestJS** cho Backend và **React Native (Expo)** cho Mobile là một sự kết hợp chiến lược tối ưu dựa trên các tiêu chí sau:

| Tiêu Chí | NestJS (Backend) | React Native Expo (Mobile) |
| :--- | :--- | :--- |
| **Tính Nhất Quán (Consistency)** | Sử dụng **TypeScript** đồng bộ với Client. Lập trình viên có thể chuyển đổi linh hoạt giữa làm frontend và backend trong monorepo. | Viết code một lần chạy tốt trên cả **iOS & Android** bằng TypeScript, chia sẻ chung 100% Interfaces từ thư viện `libs/shared`. |
| **Kiến Trúc Chuẩn Hóa (Architecture)** | Áp dụng cơ chế **Dependency Injection (DI)** chuẩn mực, phân tách Module rõ ràng giúp tuân thủ tuyệt đối **Clean Architecture** và **SOLID**. | Cung cấp hệ sinh thái mạnh mẽ (Expo Router, Expo AV cho xử lý ghi âm/phát âm thanh bài học). |
| **Hiệu Năng (Performance)** | Xây dựng trên nền tảng **Node.js (V8 engine)** có khả năng xử lý bất đồng bộ (Asynchronous I/O) cực tốt, cực kỳ phù hợp với các tác vụ gọi API dịch vụ AI liên tục. | Render các thành phần Native thực thụ (Native UI Components), cho trải nghiệm vuốt chạm Flashcard từ vựng và cuộn Transcript mượt mà 60 FPS, vượt trội so với Hybrid Webview. |
| **Khả Năng Bảo Trì (Maintainability)** | Cung cấp CLI mạnh mẽ để tự sinh code mẫu (boilerplate), dễ dàng viết Unit Test/Integration Test độc lập cho các Use Cases nhờ cấu trúc tách biệt. | Giảm thiểu chi phí bảo trì 2 dự án iOS/Android độc lập xuống chỉ còn 1 dự án duy nhất. Hỗ trợ cập nhật ứng dụng tức thì không qua App Store nhờ **Expo Updates (OTA)**. |

---

## 6. Kết Luận (Conclusion)

Tài liệu SRS này thiết lập khung tham chiếu kỹ thuật và nghiệp vụ vững chắc cho dự án **Twen-Learning**. Việc áp dụng **Clean Architecture** kết hợp hệ sinh thái Monorepo, NestJS bền bỉ và React Native cơ động sẽ bảo đảm hệ thống hoạt động ổn định, bảo mật cao, sẵn sàng phục vụ quy mô lớn và mang lại giá trị học tập vượt trội cho người học nhờ sức mạnh đột phá của Trí Tuệ Nhân Tạo.
