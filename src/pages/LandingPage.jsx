import './LandingPage.css'

const FEATURES = [
  {
    icon: '✋',
    title: 'Nhận diện cử chỉ theo thời gian thực',
    desc: 'Theo dõi 21 điểm mốc trên bàn tay bằng computer vision ngay trong trình duyệt, không độ trễ mạng.',
  },
  {
    icon: '🕸️',
    title: 'Hiệu ứng bắn tơ nhện',
    desc: 'Tạo hình chữ V bằng ngón trỏ và út để bắn ra một sợi tơ theo đúng hướng tay bạn chỉ.',
  },
  {
    icon: '🦸',
    title: 'Mặt nạ siêu anh hùng nhện',
    desc: 'Một mặt nạ nhện phong cách gốc, tự thiết kế, bám theo khuôn mặt bạn qua face tracking.',
  },
  {
    icon: '🔒',
    title: 'Riêng tư 100%',
    desc: 'Toàn bộ hình ảnh camera được xử lý cục bộ trên máy bạn — không video nào được tải lên máy chủ.',
  },
]

export default function LandingPage({ onStart }) {
  return (
    <div className="landing">
      <div className="landing__glow" aria-hidden="true" />

      <header className="landing__nav">
        <div className="landing__brand">
          <span className="landing__brand-mark">🕸️</span>
          Web-Shooter
        </div>
      </header>

      <main className="landing__hero">
        <p className="landing__eyebrow">Computer Vision · Trong trình duyệt</p>
        <h1 className="landing__title">
          Giơ tay lên, làm cử chỉ,
          <br />
          <span className="landing__title-accent">bắn tơ nhện.</span>
        </h1>
        <p className="landing__subtitle">
          Bật camera, đưa tay lên tạo hình cử chỉ bắn tơ kinh điển, và xem sợi tơ
          bắn ra ngay trên màn hình theo đúng hướng bạn chỉ. Kèm mặt nạ siêu anh
          hùng nhện phủ lên khuôn mặt bạn theo thời gian thực.
        </p>
        <button className="btn btn-primary landing__cta" onClick={onStart}>
          Bắt đầu <span aria-hidden="true">→</span>
        </button>
        <p className="landing__hint">
          Trình duyệt sẽ hỏi quyền truy cập camera ở bước tiếp theo.
        </p>
      </main>

      <section className="landing__features">
        {FEATURES.map((f) => (
          <div className="feature-card" key={f.title}>
            <div className="feature-card__icon">{f.icon}</div>
            <h3 className="feature-card__title">{f.title}</h3>
            <p className="feature-card__desc">{f.desc}</p>
          </div>
        ))}
      </section>

      <footer className="landing__footer">
        Dự án phi lợi nhuận, lấy cảm hứng từ thể loại siêu anh hùng nhện. Mặt nạ
        và hiệu ứng trong trang là thiết kế gốc, không sử dụng logo, hình ảnh hay
        tài sản thuộc bản quyền của Marvel/Sony. Không liên kết hay đại diện cho
        các đơn vị này.
      </footer>
    </div>
  )
}
