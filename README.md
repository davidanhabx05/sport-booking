 #  Hệ thống đặt sân thể thao trực tuyến

## Tên đề tài

**Xây dựng hệ thống đặt sân thể thao trực tuyến sử dụng Spring Boot và ReactJS theo kiến trúc RESTful Client–Server cho các cụm sân vừa và nhỏ tại Hà Nội**

Phân tích theo công thức `[Hành động] + [Sản phẩm/Hệ thống] + [Công nghệ cốt lõi] + [Đối tượng/Phạm vi]`:

| Thành phần | Nội dung |
|---|---|
| Hành động | Xây dựng |
| Sản phẩm / Hệ thống | Hệ thống đặt sân thể thao trực tuyến (web) |
| Công nghệ cốt lõi | Spring Boot 3 (Java 21), ReactJS, MySQL, JWT, Docker – kiến trúc RESTful Client–Server, backend phân tầng |
| Đối tượng / Phạm vi | Các cụm sân pickleball, cầu lông, bóng đá mini, tennis vừa và nhỏ tại Hà Nội |

Các cách đặt tên khác (chọn 1 nếu thầy muốn ngắn hơn):

- Phát triển website đặt sân và ghép kèo thể thao sử dụng Spring Boot, ReactJS và MySQL cho các cụm sân tại Hà Nội
- Xây dựng ứng dụng web quản lý và đặt lịch sân thể thao tích hợp thanh toán VNPay/MoMo sử dụng Java Spring Boot và ReactJS

---

## 1. Chức năng

**Khách hàng**
- Đăng ký, đăng nhập (JWT), cập nhật hồ sơ, trình độ chơi
- Tìm cụm sân theo môn, quận, tên sân / tên đường
- Xem **bảng giờ trống** theo ngày (sân × giờ), giá giờ thường / giờ cao điểm
- Đặt sân 1–4 giờ liên tục, hệ thống **giữ chỗ 10 phút** chờ thanh toán
- **Đặt định kỳ hàng tuần** 2–8 tuần, thanh toán một lần cho cả nhóm, từ 4 tuần **giảm 10%**
- **Thông báo realtime** (chuông thông báo + toast) qua Server-Sent Events: đặt sân thành công, hết hạn giữ chỗ, có người xin vào kèo, được nhận / từ chối
- **Email xác nhận** khi thanh toán thành công và khi chủ sân huỷ đơn
- Thanh toán **VNPay sandbox**, **MoMo sandbox** hoặc **thanh toán thử** (demo không cần tài khoản)
- Xem, huỷ đơn (trước giờ chơi ≥ 2 tiếng), lịch sử giao dịch
- **Ghép kèo**: đăng tin tìm thêm người cho sân đã đặt; người khác xin vào, chủ kèo duyệt; đủ người tự đóng
- Đánh giá cụm sân (chỉ người đã đặt thành công mới được đánh giá)

**Chủ sân (OWNER)**
- Quản lý cụm sân, giờ mở cửa, khung giờ cao điểm
- Thêm / sửa sân con, giá theo giờ, tạm ngưng sân
- **Tải ảnh cụm sân** (JPG/PNG/WEBP ≤ 5MB, kiểm tra nội dung tệp chứ không chỉ đuôi file)
- Nhận thông báo realtime khi có đơn mới đã thanh toán
- Danh sách đơn đặt, lọc theo ngày / trạng thái, check-in, huỷ đơn
- Thống kê: doanh thu theo ngày, theo môn, giờ đông khách, tỷ lệ lấp đầy, sân doanh thu cao nhất

**Quản trị viên (ADMIN)**
- Tất cả quyền của chủ sân trên mọi cụm sân
- Quản lý người dùng: đổi vai trò, khoá / mở khoá tài khoản

## 2. Điểm kỹ thuật nổi bật (nên trình bày khi bảo vệ)

1. **Chống đặt trùng (double-booking)** khi nhiều người đặt cùng lúc: khoá bi quan `SELECT ... FOR UPDATE` trên dòng `courts`, kiểm tra chồng giờ trong cùng transaction rồi mới lưu. Có test 10 luồng đặt đồng thời cùng khung giờ → chỉ đúng 1 đơn thành công (`BookingServiceTest.concurrentBookingsOnlyOneSucceeds`).
2. **Giữ chỗ có thời hạn**: đơn `PENDING_PAYMENT` chiếm sân trong 10 phút; job `@Scheduled` mỗi phút chuyển đơn quá hạn sang `EXPIRED` để giải phóng sân.
3. **Thanh toán an toàn**: ký và xác thực chữ ký HMAC-SHA512 (VNPay) / HMAC-SHA256 (MoMo), kiểm tra số tiền, xử lý IPN idempotent (gọi lại nhiều lần không bị cộng trùng).
4. **Giá theo khung giờ**: tính tiền từng giờ, giờ cao điểm dùng giá riêng.
5. **Phân quyền** 3 vai trò bằng Spring Security + JWT; chủ sân chỉ thấy dữ liệu sân của mình.
6. **Quyền riêng tư khi ghép kèo**: số điện thoại chỉ hiện cho người đã được nhận vào kèo.
7. **Đặt định kỳ all-or-nothing**: N buổi được tạo trong một transaction; trùng một tuần là không tạo buổi nào và báo đúng những ngày bị trùng.
8. **Thông báo realtime bằng SSE**: server đẩy sự kiện qua kết nối HTTP dài, chỉ gửi **sau khi transaction commit** (không báo "thành công" cho dữ liệu bị rollback); heartbeat 25 giây giữ kết nối qua Nginx.
9. **Email bất đồng bộ** (`@Async`): request thanh toán không phải chờ máy chủ SMTP; lỗi email không làm hỏng nghiệp vụ.

Vòng đời đơn đặt sân:

```mermaid
stateDiagram-v2
    [*] --> PENDING_PAYMENT: Khách chọn giờ, bấm giữ chỗ
    PENDING_PAYMENT --> CONFIRMED: Thanh toán thành công
    PENDING_PAYMENT --> EXPIRED: Quá 10 phút chưa thanh toán
    PENDING_PAYMENT --> CANCELLED: Khách huỷ
    CONFIRMED --> COMPLETED: Check-in / qua ngày chơi
    CONFIRMED --> CANCELLED: Huỷ trước 2 tiếng / chủ sân huỷ
```

## 3. Kiến trúc

```mermaid
flowchart LR
    U[Trình duyệt<br/>ReactJS SPA] -- REST/JSON + JWT --> N[Nginx<br/>reverse proxy]
    N --> C[Controller]
    subgraph Spring Boot
      C --> S[Service<br/>nghiệp vụ]
      S --> R[Repository<br/>Spring Data JPA]
    end
    R --> DB[(MySQL 8)]
    S -- tạo URL thanh toán --> G[VNPay / MoMo sandbox]
    G -- IPN / Return --> C
```

Backend chia tầng: `controller` (nhận request, validate) → `service` (nghiệp vụ, transaction) → `repository` (truy vấn) → `entity` (ánh xạ bảng). DTO tách khỏi entity.

## 4. Cơ sở dữ liệu

```mermaid
erDiagram
    USERS ||--o{ VENUES : "sở hữu"
    VENUES ||--|{ COURTS : "gồm"
    USERS ||--o{ BOOKINGS : "đặt"
    COURTS ||--o{ BOOKINGS : "được đặt"
    BOOKINGS ||--o{ PAYMENTS : "thanh toán"
    BOOKINGS ||--o| MATCH_POSTS : "đăng kèo"
    USERS ||--o{ MATCH_POSTS : "chủ kèo"
    MATCH_POSTS ||--o{ MATCH_PARTICIPANTS : "có"
    USERS ||--o{ MATCH_PARTICIPANTS : "tham gia"
    VENUES ||--o{ REVIEWS : "được đánh giá"
    USERS ||--o{ REVIEWS : "viết"
    USERS ||--o{ NOTIFICATIONS : "nhận"
```

| Bảng | Ý nghĩa |
|---|---|
| `users` | Tài khoản, vai trò (CUSTOMER / OWNER / ADMIN), trình độ |
| `venues` | Cụm sân: địa chỉ, quận, giờ mở cửa, khung giờ cao điểm, chủ sân |
| `courts` | Sân con: môn, giá thường, giá cao điểm, trong nhà / ngoài trời |
| `bookings` | Đơn đặt: sân, ngày, giờ bắt đầu–kết thúc, tổng tiền, trạng thái, hạn giữ chỗ |
| `payments` | Giao dịch: phương thức, mã giao dịch, mã phản hồi cổng thanh toán |
| `match_posts` | Bài ghép kèo gắn với 1 đơn đã thanh toán |
| `match_participants` | Người xin vào kèo và trạng thái duyệt |
| `reviews` | Đánh giá 1–5 sao của khách cho cụm sân |
| `notifications` | Thông báo trong ứng dụng: loại, tiêu đề, nội dung, đường dẫn, đã đọc |

Đơn đặt định kỳ dùng chung cột `bookings.group_code`.

Bảng được Hibernate tự tạo (`ddl-auto: update`) khi chạy lần đầu, kèm dữ liệu mẫu.

## 5. Công nghệ

| Tầng | Công nghệ |
|---|---|
| Backend | Java 21, Spring Boot 3.5, Spring Web, Spring Data JPA (Hibernate), Spring Security, JWT (jjwt), Bean Validation, Lombok, springdoc-openapi (Swagger) |
| Frontend | ReactJS 18, React Router 6, Vite 6, CSS thuần (không framework) |
| Database | MySQL 8 (H2 cho chạy nhanh và test) |
| Thanh toán | VNPay sandbox 2.1.0, MoMo sandbox API v2 |
| Triển khai | Docker, Docker Compose, Nginx |
| Kiểm thử | JUnit 5, Spring Boot Test, MockMvc |

## 6. Cách chạy

### Cách 1 – IntelliJ + MySQL (khuyên dùng khi code)

Yêu cầu: JDK 21, MySQL 8, Node.js 20+.

1. Mở thư mục `backend` bằng IntelliJ → IntelliJ tự nhận `pom.xml` và tải thư viện (lần đầu mất vài phút).
2. Sửa mật khẩu MySQL trong `backend/src/main/resources/application.yml` (mặc định `root` / `123456`) hoặc đặt biến môi trường `DB_PASSWORD`. Database `sport_booking` sẽ tự được tạo.
3. Chạy `SportBookingApplication.java`. Backend chạy ở http://localhost:8080, tài liệu API ở http://localhost:8080/swagger-ui.html
4. Chạy frontend:
   ```bash
   cd frontend
   npm install
   npm run dev
   ```
   Mở http://localhost:5173

> Chưa cài MySQL? Trong IntelliJ: Run → Edit Configurations → Environment variables: `SPRING_PROFILES_ACTIVE=h2`. Dữ liệu lưu trong file `backend/data/`; xem bảng bằng tab Database của IntelliJ (URL `jdbc:h2:file:./data/sportbooking;AUTO_SERVER=TRUE`, user `sa`, không mật khẩu).

### Cách 2 – Docker Compose (chạy cả hệ thống 1 lệnh)

```bash
docker compose up -d --build
```

- Web: http://localhost:3000
- Swagger: http://localhost:3000/swagger-ui/index.html
- MySQL: `localhost:3307` (root / 123456)

### Chạy test

```bash
cd backend
mvn test
```

## 7. Tài khoản dùng thử

| Vai trò | Email | Mật khẩu |
|---|---|---|
| Quản trị viên | admin@sportbooking.vn | admin123 |
| Chủ sân (3 cụm) | owner@sportbooking.vn | owner123 |
| Chủ sân (3 cụm) | owner2@sportbooking.vn | owner123 |
| Khách hàng | an@gmail.com / binh@gmail.com / chi@gmail.com | 123456 |

Dữ liệu mẫu gồm 6 cụm sân ở Cầu Giấy, Đống Đa, Thanh Xuân, Hà Đông, Long Biên, Hai Bà Trưng; lịch sử đặt sân 14 ngày gần nhất (để có biểu đồ thống kê) và 3 kèo đang mở.

## 8. Bật thanh toán VNPay / MoMo sandbox

Mặc định chỉ bật **Thanh toán thử** để demo. Muốn dùng cổng thật (môi trường test):

1. Đăng ký tài khoản sandbox VNPay tại https://sandbox.vnpayment.vn/devreg/ → nhận `TMN Code` và `Hash Secret`.
2. Đặt biến môi trường (hoặc file `.env` khi dùng Docker, xem `.env.example`):
   ```
   VNPAY_TMN_CODE=...
   VNPAY_HASH_SECRET=...
   ```
3. MoMo tương tự với `MOMO_PARTNER_CODE`, `MOMO_ACCESS_KEY`, `MOMO_SECRET_KEY` lấy từ https://developers.momo.vn
4. IPN (cổng thanh toán gọi về server) cần URL công khai. Khi chạy local có thể dùng ngrok và đặt `BACKEND_URL` bằng địa chỉ ngrok. Không có IPN thì luồng Return URL vẫn cập nhật đơn bình thường.

Phương thức nào đã cấu hình sẽ tự hiện ở trang thanh toán.

### Bật gửi email thật

Mặc định email chỉ được ghi ra log (xem console khi chạy). Muốn gửi thật qua Gmail:

1. Bật xác minh 2 bước cho Gmail, tạo **App Password** tại https://myaccount.google.com/apppasswords
2. Đặt biến môi trường: `MAIL_ENABLED=true`, `MAIL_USERNAME=email@gmail.com`, `MAIL_PASSWORD=<app password 16 ký tự>`

## 9. Danh sách API chính

| Method | Endpoint | Quyền | Mô tả |
|---|---|---|---|
| POST | `/api/auth/register` | Công khai | Đăng ký |
| POST | `/api/auth/login` | Công khai | Đăng nhập, trả JWT |
| GET/PUT | `/api/auth/me` | Đăng nhập | Xem / sửa hồ sơ |
| GET | `/api/meta` | Công khai | Danh sách môn, quận, phương thức thanh toán |
| GET | `/api/venues?sport=&district=&keyword=` | Công khai | Tìm cụm sân |
| GET | `/api/venues/{id}` | Công khai | Chi tiết cụm sân |
| GET | `/api/venues/{id}/availability?date=` | Công khai | Bảng giờ trống |
| GET/POST | `/api/venues/{id}/reviews` | Công khai / Đăng nhập | Đánh giá |
| POST | `/api/bookings` | Đăng nhập | Tạo đơn, giữ chỗ |
| POST | `/api/bookings/recurring` | Đăng nhập | Đặt định kỳ hàng tuần |
| GET | `/api/bookings/my` | Đăng nhập | Đơn của tôi |
| POST | `/api/bookings/{id}/cancel` | Đăng nhập | Huỷ đơn |
| POST | `/api/payments/bookings/{id}?method=VNPAY\|MOMO\|MOCK` | Đăng nhập | Tạo URL thanh toán |
| GET | `/api/payments/vnpay/return`, `/vnpay/ipn` | Cổng VNPay | Nhận kết quả |
| GET/POST | `/api/payments/momo/return`, `/momo/ipn` | Cổng MoMo | Nhận kết quả |
| GET | `/api/matches` | Công khai | Kèo đang mở |
| POST | `/api/matches` | Đăng nhập | Đăng kèo |
| POST | `/api/matches/{id}/join` | Đăng nhập | Xin vào kèo |
| POST | `/api/matches/{id}/participants/{pid}/accept` | Chủ kèo | Nhận người |
| GET | `/api/notifications` | Đăng nhập | 30 thông báo gần nhất |
| GET | `/api/notifications/stream?token=` | Đăng nhập | Kết nối SSE nhận thông báo realtime |
| POST | `/api/notifications/read-all` | Đăng nhập | Đánh dấu đã đọc |
| POST | `/api/admin/venues/{id}/image` | OWNER, ADMIN | Tải ảnh cụm sân (multipart) |
| GET | `/api/admin/stats` | OWNER, ADMIN | Thống kê |
| GET | `/api/admin/bookings` | OWNER, ADMIN | Quản lý đơn |
| POST/PUT | `/api/admin/venues`, `/api/admin/courts/{id}` | OWNER, ADMIN | Quản lý sân |
| GET/PUT | `/api/admin/users` | ADMIN | Quản lý người dùng |

Đầy đủ và thử trực tiếp tại Swagger UI.

## 10. Cấu trúc thư mục

```
sport-booking/
├── backend/                         Spring Boot REST API
│   ├── src/main/java/vn/sportbooking/
│   │   ├── config/                  Security, Swagger, dữ liệu mẫu
│   │   ├── controller/              REST controller
│   │   ├── dto/                     Request / Response
│   │   ├── entity/                  JPA entity + enum
│   │   ├── exception/               Xử lý lỗi tập trung
│   │   ├── repository/              Spring Data JPA
│   │   ├── security/                JWT filter, UserPrincipal
│   │   └── service/                 Nghiệp vụ (+ payment/ VNPay, MoMo)
│   ├── src/test/                    Unit test, integration test
│   ├── Dockerfile
│   └── pom.xml
├── frontend/                        ReactJS + Vite
│   ├── src/
│   │   ├── components/              Navbar, SlotGrid (bảng giờ), UI chung
│   │   ├── pages/                   Trang khách hàng
│   │   ├── pages/admin/             Trang chủ sân / quản trị
│   │   ├── api.js                   Gọi REST API
│   │   └── auth.jsx                 Quản lý đăng nhập
│   ├── nginx.conf
│   └── Dockerfile
├── docker-compose.yml
└── README.md
```

## 11. Hướng phát triển

- Ứng dụng di động (React Native / Flutter) dùng chung REST API
- Nhắc lịch trước giờ chơi qua email / thông báo đẩy trên điện thoại
- Mã giảm giá, gói thành viên, chat trong kèo
- Hoàn tiền tự động qua API hoàn tiền của VNPay / MoMo
- Bản đồ cụm sân và gợi ý sân gần vị trí người dùng
