# 🎄 Cây Thông Noel 3D Tương Tác — Quà Tặng Giáng Sinh Gửi Bạn Bè

Dự án web tương tác 3D bắt trọn **trend tạo cây thông Noel bằng code** (Three.js + Shader hạt ánh sáng + Bloom + AI nhận diện cử chỉ tay + Thiệp cá nhân hóa gửi tặng bạn bè).

## ✨ Tính năng nổi bật

- **7.200+ hạt ánh sáng 3D tùy biến bằng GLSL Shader** kết hợp hậu kỳ `UnrealBloomPass` lung linh, mượt mà 60fps trên cả máy tính lẫn điện thoại.
- **3 chế độ biến hình (Morphing) mượt mà**:
  - 🎄 **Cây thông Noel** với tán phân tầng, 2 dải ruy-băng ánh sáng xoắn ốc, 150+ quả châu & hộp quà 3D cùng ngôi sao đỉnh tỏa sáng.
  - 🌌 **Dải ngân hà (Galaxy)** bung tỏa 360° cực ảo diệu.
  - 💖 **Trái tim ấm áp** đập theo nhịp.
- **AI điều khiển bằng cử chỉ tay (MediaPipe Hands)** chuẩn trend TikTok (tùy chọn bật/tắt):
  - ✊ Nắm tay: Gom hạt thành Cây thông Noel
  - 🖐 Xòe tay: Bung thành Dải ngân hà & xoay 3D theo chuyển động tay
  - ✌️ Chữ V: Biến hình Trái tim 3D + bắn pháo hoa
  - 👌 Giữ chụm ngón: Phóng to dần thiệp lời chúc (thả tay ra tự động thu nhỏ & tắt)
- **Treo ảnh kỷ niệm Polaroid 3D**: Bấm nút **Treo ảnh** để gắn ảnh của bạn và bạn bè quay quanh cây thông.
- **Pháo hoa 3D & Tuyết rơi đa chiều**: Bấm nút Pháo hoa hoặc nhấp đúp vào bầu trời đêm để bắn pháo hoa tại chỗ.
- **Hộp nhạc Giáng Sinh tích hợp sẵn (Web Audio API)**: Tự động chơi giai điệu *We Wish You a Merry Christmas* & *Jingle Bells* bằng âm sắc chuông pha lê êm dịu.
- **Tạo link cá nhân hóa gửi tặng bạn bè**: Bấm **Gửi bạn bè** để nhập tên người nhận, tên người gửi, lời chúc và chọn 1 trong 4 tông màu ánh sáng (*Vàng Kim*, *Cực Quang*, *Hồng Champagne*, *Đỏ Nhung*), sau đó sao chép link gửi ngay qua Messenger / Zalo!

## 🚀 Cách chạy trên máy

Do dự án sử dụng ES Modules (`<script type="module">`), hãy chạy qua một local server:

- **Cách 1 (VS Code)**: Cài extension **Live Server**, nhấp chuột phải vào `index.html` → chọn **Open with Live Server**.
- **Cách 2 (Terminal)**:
  ```bash
  npx serve .
  # hoặc dùng Python:
  python -m http.server 5500
  ```
  Sau đó mở trình duyệt tại `http://localhost:5500`.

## 🌐 Cách đưa lên web (GitHub Pages) để gửi link cho bạn bè

1. Đẩy code lên repo GitHub của bạn (`https://github.com/Hiep-205/chrismas`):
   ```bash
   git add .
   git commit -m "Add interactive 3D Christmas tree gift"
   git push -u origin main
   ```
2. Vào **Settings → Pages** trên GitHub repo → ở mục **Branch**, chọn `main` và thư mục `/ (root)` → bấm **Save**.
3. Sau 1–2 phút, trang web của bạn sẽ online tại:
   `https://hiep-205.github.io/chrismas/`
4. Mở trang web → bấm nút **Gửi bạn bè** ở góc phải trên cùng → nhập tên từng người bạn & lời chúc → bấm **Sao chép link** và gửi!
