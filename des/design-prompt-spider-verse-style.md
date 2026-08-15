# Prompt thiết kế: giao diện phong cách "Spider-Verse" (bản gốc, không vi phạm bản quyền)

> Dùng prompt này với công cụ thiết kế AI để tạo mockup giao diện cho web-shooter.
> Ảnh tham khảo là poster chính thức phim Spider-Man: Into the Spider-Verse —
> prompt bên dưới CHỦ ĐỘNG chỉ lấy cảm hứng phong cách đồ hoạ, không yêu cầu
> sao chép nhân vật/logo/chữ phim thật (xem mục "Ràng buộc bắt buộc" cuối file).

## Bối cảnh sản phẩm

Web app cho phép người dùng bật camera, dùng cử chỉ tay để kích hoạt hiệu ứng
bắn tơ nhện trên màn hình, kèm mặt nạ siêu anh hùng nhện phủ lên khuôn mặt
qua face tracking. Cần thiết kế lại cả **landing page** lẫn **trang trải
nghiệm (camera)** theo cùng một ngôn ngữ thị giác.

## Mood & phong cách tổng thể

Đêm đô thị neon, năng lượng truyện tranh động, cảm giác "chuẩn bị hành động".
Lấy cảm hứng từ mỹ học graphic-novel/glitch hiện đại: halftone dot, chromatic
aberration/glitch RGB nhẹ, đường speed-line, vệt sơn/vệt tơ toé ra như nét vẽ
comic — không phải ảnh chụp thực tế, mà là illustration/graphic có độ "vẽ tay".

## Bảng màu

- Nền chính: xanh navy đậm gần đen (#0b0d17 → #131629), pha tím ở vùng glow
  (giống ánh đèn thành phố ban đêm).
- Glow/thành phố: xanh dương–tím neon (khoảng #4d5bff, #7b5cff), dùng làm
  ánh sáng hắt từ skyline phía sau, mờ dần (blur lớn).
- Accent nhân vật/hành động: đỏ rực (#ff3b4e → #b0202f) cho tơ nhện, vệt sơn,
  chi tiết trang phục nhân vật, nút CTA.
- Chữ/đường nét chính: trắng ngà (#f5f7ff) và than đen (#161318) cho outline,
  giữ độ tương phản cao kiểu comic ink.

## Bố cục Landing page

1. **Thanh nav trên cùng**: logo/brand mark hình mạng nhện cách điệu (gốc,
   không phải logo Marvel) + tên "Web-Shooter", các mục điều hướng dạng chữ
   hoa cách đều (Trang chủ · Tính năng · Thư viện · Giới thiệu), nút "Bắt
   đầu" nổi bật bên phải thay cho social icon.
2. **Hero section**: bố cục chéo động — bên trái là tiêu đề lớn kiểu chữ
   comic đậm nét ("GIƠ TAY LÊN, BẮN TƠ NHỆN") + mô tả ngắn + nút CTA "Bắt
   đầu"; bên phải là minh hoạ nhân vật siêu anh hùng nhện **gốc** trong tư
   thế đang bật nhảy/tung tơ chéo qua khung hình, phía sau là skyline thành
   phố mờ glow xanh-tím, có vệt tơ trắng kéo chéo màn hình và vệt halftone
   đỏ toé ra như vụ nổ hành động phía sau nhân vật.
3. **Dải carousel/gallery nhỏ dưới hero**: 3 thẻ preview dạng thumbnail có
   icon play/mũi tên, giới thiệu nhanh 3 tính năng (Cử chỉ bắn tơ · Mặt nạ
   nhện · Xử lý riêng tư trên trình duyệt) — đóng vai trò tương tự dải
   trailer trong ảnh mẫu nhưng nội dung là tính năng sản phẩm.
4. **Khối feature grid** (4 thẻ hiện có): card nền kính mờ tối, viền phát
   sáng neon khi hover, icon có nền halftone dot nhỏ phía sau.
5. **Footer**: giữ đoạn disclaimer bản quyền hiện tại; thêm một dải "công
   nghệ sử dụng" dạng badge nhỏ (React · Vite · MediaPipe) thay cho vị trí
   logo hãng phim trong ảnh mẫu.

## Trang trải nghiệm (camera)

- Giữ khung video/canvas sạch, không che chi tiết, nhưng viền ngoài canvas
  có glow neon xanh-tím mảnh + 4 góc dạng ngoặc HUD (như khung ngắm) để tạo
  cảm giác "góc nhìn siêu anh hùng".
- Nút back, nút bật/tắt mặt nạ, banner gợi ý cử chỉ ở dưới: dùng cùng tông
  nền kính tối + viền neon + type chữ đậm như landing page.
- Màn hình loading/permission-denied: spinner và khối chữ có thể thêm hiệu
  ứng glitch/scanline nhẹ cho đồng bộ mood, nhưng vẫn rõ ràng, dễ đọc.

## Typography

- Heading/brand: font display đậm, nét góc cạnh kiểu comic (ví dụ hướng
  Bangers, Anton, hoặc font tương tự — không dùng chính font/kiểu chữ dập nổi
  đỏ-vàng của logo phim thật).
- Body/UI: sans-serif hiện đại, dễ đọc (ví dụ Inter, Manrope).

## Ràng buộc bắt buộc (không thương lượng)

- **Không** dùng logo Marvel, Sony Pictures Animation, Columbia Pictures hay
  bất kỳ studio nào.
- **Không** dùng chữ/logo "Spider-Man: Into the Spider-Verse" hay bất kỳ tên
  phim chính thức nào.
- **Không** sao chép thiết kế trang phục, khuôn mặt mặt nạ, hay ngoại hình
  chính xác của Miles Morales/Spider-Man thật — nhân vật minh hoạ phải là
  thiết kế **gốc**, chỉ lấy cảm hứng tư thế hành động và tông màu.
- Toàn bộ output (icon, mascot, wordmark) phải là tài sản mới, không dựa
  trên ảnh/asset có sẵn của bên thứ ba.

## Định dạng output mong muốn

Vì sẽ chuyển thành code React + CSS, khi mô tả kết quả thiết kế hãy kèm:
- Mã màu hex cụ thể cho từng vai trò (nền, glow, accent, text).
- Tên font đề xuất (ưu tiên có trên Google Fonts).
- Mô tả tách theo từng component (navbar, hero, feature card, nút CTA,
  overlay camera...) thay vì chỉ một ảnh tổng, để dễ implement lại bằng CSS.
