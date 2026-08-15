# Web-Shooter 🕸️

Website nhận diện cử chỉ tay bằng computer vision ngay trong trình duyệt: đưa
tay lên tạo hình cử chỉ "bắn tơ" kinh điển để bắn ra một sợi tơ nhện theo
đúng hướng tay bạn chỉ, kèm mặt nạ siêu anh hùng nhện — thiết kế gốc, tự vẽ.

Toàn bộ xử lý hình ảnh diễn ra **cục bộ trên trình duyệt** (MediaPipe Tasks
Vision chạy bằng WebAssembly) — không video nào được tải lên máy chủ.

## Tính năng

- Landing page giới thiệu, xin quyền camera khi bấm "Bắt đầu".
- Nhận diện 21 điểm mốc trên bàn tay theo thời gian thực để phát hiện cử chỉ
  bắn tơ (ngón trỏ + út duỗi, ngón giữa + áp út gập, ngón cái gập vào lòng
  bàn tay).
- Hiệu ứng tơ nhện bắn ra từ cổ tay theo hướng ngón trỏ chỉ, kèm âm thanh
  "thwip" tổng hợp bằng Web Audio API.
- Mặt nạ siêu anh hùng nhện phủ lên khuôn mặt qua face tracking — hình dạng,
  hoạ tiết và bảng màu đều là thiết kế gốc, không dùng logo/bộ đồ/màu sắc
  của Marvel/Sony.

## Công nghệ

- [React](https://react.dev/) + [Vite](https://vite.dev/)
- [`@mediapipe/tasks-vision`](https://ai.google.dev/edge/mediapipe/solutions/vision/hand_landmarker)
  (`HandLandmarker` + `FaceLandmarker`)

## Chạy dự án

```bash
npm install
npm run dev
```

Mở trình duyệt tại địa chỉ được in ra (mặc định `http://localhost:5173`).
Cần trình duyệt hỗ trợ WebAssembly + `getUserMedia` (Chrome/Edge/Firefox bản
mới) và kết nối mạng ở lần chạy đầu để tải mô hình nhận diện qua CDN.

```bash
npm run build   # build production vào thư mục dist/
npm run lint    # chạy oxlint
```

## Ghi chú bản quyền

Đây là dự án phi lợi nhuận, lấy cảm hứng từ thể loại siêu anh hùng nhện. Mặt
nạ và hiệu ứng trong ứng dụng là thiết kế gốc, không sử dụng logo, hình ảnh
hay tài sản thuộc bản quyền của Marvel/Sony, và không liên kết hay đại diện
cho các đơn vị này.
