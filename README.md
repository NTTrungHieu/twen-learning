# Twen-Learning Monorepo 🚀

Hệ sinh thái học ngôn ngữ đa nền tảng (Web & Mobile) sử dụng Fullstack TypeScript. Dự án áp dụng **Clean Architecture** và các nguyên lý **SOLID** để tối ưu hóa khả năng mở rộng và bảo trì.

---

## 🛠️ Stack Công Nghệ

- **Backend:** NestJS, TypeORM (kết nối PostgreSQL Neon DB), JWT Authentication, OpenAI API Integration (định dạng JSON).
- **Shared Library:** Chứa các Interfaces dùng chung cho cả Client và Server.
- **Database:** PostgreSQL (Neon DB Cloud).

---

## 📂 Cấu Trúc Monorepo Hiện Tại

```text
twen-learning/
├── apps/
│   └── api/                           # NestJS Backend Application
│       ├── src/
│       │   ├── app.module.ts          # Root module cấu hình TypeORM và các modules con
│       │   ├── main.ts                # Khởi chạy cổng API (CORS & Global Prefix)
│       │   └── modules/
│       │       ├── auth/              # JWT Auth (Guards, Passport Strategies, AuthService)
│       │       ├── users/             # TypeORM User Entity và UsersService
│       │       └── writing/           # Clean Architecture AI Writing Module (OpenAI Adapter)
│       └── .env                       # Biến môi trường kết nối Postgres & OpenAI API Key
│
├── libs/
│   └── shared/                        # Thư viện dùng chung (TypeScript Interfaces)
│       ├── src/
│       │   ├── index.ts               # Điểm xuất khẩu chung (Public API)
│       │   └── interfaces/            # Chứa IWord, IWritingTask, IWritingSubmission, IWritingFeedback
│       └── tsconfig.lib.json
│
├── tsconfig.base.json                 # Ánh xạ đường dẫn @twen-learning/shared toàn hệ thống
├── package.json                       # Cấu hình NPM Workspaces Monorepo
└── README.md
```

---

## ⚡ Hướng Dẫn Cài Đặt & Chạy Thử

### Bước 1: Cài đặt Dependencies
Từ thư mục gốc của dự án (`twen-learning`), chạy lệnh sau để cài đặt toàn bộ gói thư viện cho các workspaces:
```bash
npm install
```

### Bước 2: Cấu hình biến môi trường
File `.env` đã được cấu hình sẵn tại `apps/api/.env` chứa chuỗi kết nối **PostgreSQL (Neon Cloud)** của bạn:
```env
DATABASE_URL=postgresql://neondb_owner:npg_EVNPna0OY1JF@ep-damp-forest-aoxikpg5-pooler.c-2.ap-southeast-1.aws.neon.tech/neondb?sslmode=require&channel_binding=require
JWT_SECRET=twen_learning_super_secret_jwt_key_2026
JWT_EXPIRATION=7d

# Để sử dụng OpenAI thực tế, điền API Key tại đây:
OPENAI_API_KEY=sk-your-openai-key
USE_MOCK_AI=true # Mặc định là 'true' để test ngay lập tức mà không cần key
```

### Bước 3: Chạy NestJS Backend ở chế độ Development (Hot Reload)
```bash
npm run dev:api
```
Server sẽ được khởi động tại địa chỉ: `http://localhost:3001/api`

---

## 🧪 Hướng Dẫn Kiểm Tra API Endpoints (Testing)

Bạn có thể sử dụng Postman hoặc bất kỳ công cụ HTTP Client nào để gọi các endpoints sau:

### 1. Đăng ký tài khoản (Register)
- **POST** `http://localhost:3001/api/auth/register`
- **Body (JSON):**
  ```json
  {
    "email": "test@twen.edu.vn",
    "password": "mySecurePassword123",
    "name": "Nguyễn Văn Học"
  }
  ```
- **Phản hồi:** Trả về thông tin User và một `accessToken` (JWT).

### 2. Đăng nhập tài khoản (Login)
- **POST** `http://localhost:3001/api/auth/login`
- **Body (JSON):**
  ```json
  {
    "email": "test@twen.edu.vn",
    "password": "mySecurePassword123"
  }
  ```
- **Phản hồi:** Trả về thông tin User và `accessToken` để sử dụng cho các API tiếp theo.

### 3. Gửi bài viết để AI chấm và sửa lỗi (AI Writing Feedback)
- **POST** `http://localhost:3001/api/writing/submit`
- **Headers:** `Authorization: Bearer <accessToken_của_bạn>`
- **Body (JSON):**
  ```json
  {
    "prompt": "Write about your daily routine",
    "text": "He go to school early but yesterday i was late. This is beautifuler."
  }
  ```
- **Phản hồi (JSON định dạng chuẩn từ OpenAI):**
  ```json
  {
    "score": 79,
    "errorsList": [
      {
        "originalText": "he go",
        "correctedText": "he goes",
        "errorType": "grammar",
        "explanation": "Chủ ngữ là ngôi thứ ba số ít 'He', động từ hiện tại đơn 'go' cần chia thành 'goes'."
      },
      {
        "originalText": "i",
        "correctedText": "I",
        "errorType": "punctuation",
        "explanation": "Đại từ nhân xưng 'I' (tôi) luôn luôn phải viết hoa trong tiếng Anh."
      },
      {
        "originalText": "beautifuler",
        "correctedText": "more beautiful",
        "errorType": "grammar",
        "explanation": "'Beautiful' là tính từ dài, dạng so sánh hơn phải sử dụng 'more beautiful' thay vì đuôi '-er'."
      }
    ],
    "suggestions": [
      "Hãy thử viết các câu phức bằng cách sử dụng liên từ (because, although, while, so that).",
      "Đa dạng hóa vốn từ vựng bằng cách tra cứu từ đồng nghĩa (synonyms) cho các từ phổ biến như: happy, bad, important."
    ],
    "overallEvaluation": "Bài viết có độ dài 15 từ. Bạn đã mắc khoảng 3 lỗi về ngữ pháp/diễn đạt. Hãy rà soát lại theo hướng dẫn.",
    "cefrLevel": "A2"
  }
  ```
