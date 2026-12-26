# Sổ Tay & Vấn Đáp Nội Trú Ung Bướu (2026–2029)

Progressive Web App (PWA) tối ưu cho iPhone (**Mobile-first**, **Add to Home Screen**, **thao tác 1 tay**, **Dark Mode ban đêm trực**) dành cho Bác sĩ Nội trú Ung bướu.

## Tính năng chính

1. **Cấu trúc 12 Khoa Lâm Sàng (3 Khối)** trong `src/config/rotations.ts`:
   - **Khối Ngoại (6 khoa):** Ngoại 2, Ngoại 3, Ngoại 4, Ngoại 5, Ngoại 6, Ngoại Gan Lồng Ngực.
   - **Khối Nội (3 khoa):** Nội 1, Nội 2, Nội 4.
   - **Khối Xạ (3 khoa):** Xạ 1, Xạ 2, Xạ 3.
   - Ghim **Khoa đang luân chuyển (Active Rotation)** lên đầu màn hình.
2. **Tab 1 — Báo Bệnh & Lưu Ca Nhanh (2 chế độ):**
   - **Chế độ A (Soạn Báo Bệnh Trực):** 9 mẫu thủ thuật/hội chẩn nhanh; hành chính tạm (`Họ tên`, `Năm sinh`, `Giới`, `ID`) chỉ lưu trên RAM trình duyệt, tự động xóa sạch khi bấm **Copy gửi Viber & Lưu kỷ niệm** (chỉ giữ Giới tính + Tuổi ước lượng).
   - **Chế độ B (Dán Ca Hay Từ Viber):** Bộ lọc Regex tự động xóa họ tên in hoa/thường, năm sinh, mã ID (8–10 số), số phòng; bóc tách tự động `CĐ`, `GPB`, `ĐT`, `Hướng xử trí` và ghi chú bài học cá nhân.
3. **Tab 2 — Luyện Vấn Đáp Lâm Sàng (Active Recall + `ts-fsrs`):**
   - Tích hợp thuật toán **FSRS** xếp lịch lặp lại ngắt quãng suốt 3 năm (tối đa 1095 ngày).
   - Nạp sẵn **6 tình huống vấn đáp chuẩn lâm sàng** trong `/data/rotations/*.json`.
   - Hỗ trợ nhập trả lời bằng giọng nói (**iOS Dictation** & Web Speech API `vi-VN`), chấm Rubric checklist, khung đỏ **Red Flags** và 4 mức chấm (`Quên` / `Khó` / `Đạt` / `Thành thạo`).
   - Nút **Tạo câu hỏi vấn đáp từ ca trực này** ngay trên từng ca đã lưu.
4. **Tab 3 — Hành Trình 12 Khoa & Kho Mặt Bệnh (2026–2029):**
   - Thẻ **Ngày này năm xưa** ở đầu trang.
   - Lọc theo 12 Khoa hoặc 7 Nhóm mặt bệnh + tìm kiếm nhanh (`Tắc ruột`, `Rò ruột`, `Khó thở thanh quản`, `Tràn dịch màng phổi`...).
   - **Xuất Kỷ Yếu 3 Năm** dạng `.JSON` (kèm khôi phục) và `.Markdown`.
5. **Đồng bộ bền vững 3 năm qua Firebase Firestore + Google 1 chạm:**
   - Tránh lỗi Safari iOS tự xóa bộ nhớ cục bộ sau 7 ngày không mở.

## Cách chạy trên máy tính & cài lên iPhone

### Bước 1: Cài Node.js LTS (nếu máy chưa có)
Mở PowerShell và chạy:
```powershell
winget install OpenJS.NodeJS.LTS
```
Sau đó mở lại PowerShell để nhận `node` và `npm`.

### Bước 2: Cài thư viện & chạy thử
```powershell
cd c:\Antigraivty\projects\SoTayNoiTru
npm install
npm run dev
```
Mở trình duyệt tại `http://localhost:5173` (hoặc truy cập bằng địa chỉ mạng LAN từ iPhone cùng Wi-Fi).

### Bước 3: Bật đồng bộ Firebase Firestore (tùy chọn nhưng khuyến nghị cho 3 năm)
1. Tạo project miễn phí trên [Firebase Console](https://console.firebase.google.com/).
2. Bật **Authentication → Google Sign-In**.
3. Tạo **Firestore Database** và dán nội dung file `firestore.rules` vào tab **Rules**.
4. Sao chép `.env.example` thành `.env.local` và điền `VITE_FIREBASE_*` (hoặc bấm biểu tượng **Sync** trên thanh tiêu đề trong app để dán trực tiếp `firebaseConfig` JSON).

### Bước 4: Cài lên màn hình chính iPhone (Add to Home Screen)
1. Deploy lên **Vercel** hoặc **Firebase Hosting** (HTTPS bắt buộc để Service Worker & Google Sign-In hoạt động ổn định).
2. Mở link trên **Safari iPhone → nút Chia sẻ (Share) → Thêm vào MH chính (Add to Home Screen)**.
