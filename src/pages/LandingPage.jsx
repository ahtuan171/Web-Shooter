import './LandingPage.css'
import heroCharacter from '../assets/hero-character.png'

const SKYLINE_BARS = [
  { height: 46, color: '#131629' },
  { height: 72, color: '#0f1120' },
  { height: 38, color: '#161a30' },
  { height: 88, color: '#0e1020' },
  { height: 56, color: '#141830' },
  { height: 64, color: '#0f1223' },
  { height: 34, color: '#171b33' },
  { height: 78, color: '#0d0f1e' },
  { height: 50, color: '#141731' },
  { height: 68, color: '#101324' },
  { height: 42, color: '#161a2f' },
  { height: 82, color: '#0e1020' },
]

const NAV_LINKS = [
  { label: 'Trang chủ', href: '#top', active: true },
  { label: 'Tính năng', href: '#tinh-nang' },
  { label: 'Giới thiệu', href: '#gioi-thieu' },
]

const FEATURES = [
  {
    mark: '01',
    title: 'Cử chỉ bắn tơ',
    body: 'Hand landmarker theo dõi 21 điểm, phân biệt cử chỉ bắn tơ theo thời gian thực ngay trong trình duyệt.',
  },
  {
    mark: '02',
    title: 'Mặt nạ nhện',
    body: 'Face mesh gắn mặt nạ siêu anh hùng gốc theo góc đầu, bám sát chuyển động khuôn mặt bạn.',
  },
  {
    mark: '03',
    title: 'Tơ vẽ tay',
    body: 'Vệt tơ dựng bằng canvas 2D với nét rung tự nhiên và hiệu ứng toé tơ khi chạm đích.',
  },
  {
    mark: '04',
    title: 'Riêng tư tuyệt đối',
    body: 'Toàn bộ suy luận chạy trong trình duyệt. Không khung hình camera nào rời khỏi máy bạn.',
  },
]

// Logo là một tấm mạng nhện dựng bằng hình học: 8 nan toả từ tâm + 3 vòng tơ
// nối giữa các nan. Mỗi đoạn tơ giữa 2 nan là một cung bậc 2 có điểm điều
// khiển kéo vào trong (LOGO_SAG) nên sợi tơ võng xuống như mạng thật, thay vì
// là đường tròn đồng tâm cứng đơ.
const LOGO_CENTER = 20
const LOGO_RADIUS = 17
const LOGO_SPOKES = 8
const LOGO_RINGS = [0.4, 0.68, 0.96]
const LOGO_SAG = 0.86

function polar(angle, radius) {
  return [LOGO_CENTER + Math.cos(angle) * radius, LOGO_CENTER + Math.sin(angle) * radius]
}

function buildWebGeometry() {
  const step = (Math.PI * 2) / LOGO_SPOKES
  const start = -Math.PI / 2
  const fmt = (n) => n.toFixed(2)

  let spokes = ''
  for (let i = 0; i < LOGO_SPOKES; i++) {
    const [x, y] = polar(start + i * step, LOGO_RADIUS)
    spokes += `M${LOGO_CENTER} ${LOGO_CENTER}L${fmt(x)} ${fmt(y)}`
  }

  const rings = LOGO_RINGS.map((ratio) => {
    const r = LOGO_RADIUS * ratio
    let d = ''
    for (let i = 0; i < LOGO_SPOKES; i++) {
      const a0 = start + i * step
      const a1 = a0 + step
      const [x0, y0] = polar(a0, r)
      const [x1, y1] = polar(a1, r)
      const [cx, cy] = polar((a0 + a1) / 2, r * LOGO_SAG)
      if (i === 0) d += `M${fmt(x0)} ${fmt(y0)}`
      d += `Q${fmt(cx)} ${fmt(cy)} ${fmt(x1)} ${fmt(y1)}`
    }
    return d + 'Z'
  })

  return { spokes, rings }
}

const WEB_GEOMETRY = buildWebGeometry()

function LogoMark() {
  return (
    <svg className="logo-mark" viewBox="0 0 40 40" aria-hidden="true">
      <circle className="logo-mark__disc" cx={LOGO_CENTER} cy={LOGO_CENTER} r="18.5" />
      <path className="logo-mark__web" d={WEB_GEOMETRY.spokes} />
      {WEB_GEOMETRY.rings.map((d) => (
        <path className="logo-mark__web" key={d} d={d} />
      ))}
      <circle className="logo-mark__hub" cx={LOGO_CENTER} cy={LOGO_CENTER} r="2.6" />
    </svg>
  )
}

export default function LandingPage({ onStart }) {
  return (
    <div className="landing">
      <div className="landing__scene" id="top">
        <div className="landing__glow-field" aria-hidden="true">
          <div className="landing__glow landing__glow--blue" />
          <div className="landing__glow landing__glow--red" />
        </div>
        <div className="landing__skyline" aria-hidden="true">
          {SKYLINE_BARS.map((bar, i) => (
            <span key={i} style={{ height: `${bar.height}%`, background: bar.color }} />
          ))}
        </div>

        <header className="landing__nav">
          <div className="landing__brand">
            <LogoMark />
            <span className="landing__wordmark">
              Web<span className="landing__wordmark-dash">-</span>Shooter
            </span>
          </div>

          <nav className="landing__nav-links">
            {NAV_LINKS.map((link) => (
              <a
                key={link.label}
                href={link.href}
                className={link.active ? 'landing__nav-link landing__nav-link--active' : 'landing__nav-link'}
              >
                {link.label}
              </a>
            ))}
          </nav>

          <div className="landing__nav-right">
            <span className="landing__nav-meta">CAM · WEBGL</span>
            <button className="btn btn-primary landing__nav-cta" onClick={onStart}>
              Bắt đầu
            </button>
          </div>
        </header>

        <section className="landing__hero">
          <div className="landing__hero-streak" aria-hidden="true" />
          <div className="landing__hero-speedlines" aria-hidden="true">
            <span className="speedline speedline--red" style={{ width: 180 }} />
            <span className="speedline speedline--purple" style={{ width: 300 }} />
            <span className="speedline speedline--white" style={{ width: 120 }} />
            <span className="speedline speedline--red" style={{ width: 240 }} />
          </div>

          <div className="landing__hero-content">
            <div className="landing__hero-eyebrow">
              <span className="landing__hero-eyebrow-line" />
              Nhận diện cử chỉ · thời gian thực
            </div>
            <h1 className="landing__title">
              Giơ tay lên,
              <br />
              <span className="landing__title-accent">bắn tơ nhện</span>
            </h1>
            <p className="landing__subtitle">
              Bật camera, giơ tay tạo cử chỉ — tơ nhện bắn ra ngay trên màn hình,
              mặt nạ siêu anh hùng tự phủ lên khuôn mặt bạn. Mọi khung hình được
              xử lý ngay trong trình duyệt.
            </p>
            <div className="landing__hero-actions">
              <button className="btn btn-primary landing__hero-cta" onClick={onStart}>
                Bắt đầu
              </button>
              <a href="#tinh-nang" className="btn btn-outline">
                Xem demo
              </a>
            </div>
            <div className="landing__hero-stats">
              <span>60 FPS</span>
              <span>KHÔNG UPLOAD</span>
              <span>3 CỬ CHỈ</span>
            </div>
          </div>

          <div className="landing__stage">
            <div className="landing__stage-halftone" aria-hidden="true" />
            <div className="landing__stage-ring" aria-hidden="true" />
            <img
              src={heroCharacter}
              alt="Nhân vật siêu anh hùng nhện của Web-Shooter"
              className="landing__stage-image"
            />
          </div>
        </section>
      </div>

      <section className="landing__features" id="tinh-nang">
        <div className="landing__features-head">
          <h2>
            Bên trong <span className="landing__features-head-accent">web-shooter</span>
          </h2>
          <span className="landing__features-count">04 mô-đun</span>
        </div>
        <div className="landing__features-grid">
          {FEATURES.map((f) => (
            <div className="feature-card" key={f.title}>
              <div className="feature-card__halftone" aria-hidden="true" />
              <div className="feature-card__mark">{f.mark}</div>
              <h3 className="feature-card__title">{f.title}</h3>
              <p className="feature-card__desc">{f.body}</p>
            </div>
          ))}
        </div>
      </section>

      <footer className="landing__footer" id="gioi-thieu">
        <p className="landing__footer-text">
          Dự án phi thương mại, tự luyện tập. Toàn bộ nhân vật, biểu tượng và
          wordmark là thiết kế gốc, không liên kết hay được bảo trợ bởi bất kỳ
          hãng phim hoặc chủ sở hữu bản quyền nào.
        </p>
        <div className="landing__footer-badges">
          <span className="footer-badge">React</span>
          <span className="footer-badge">Vite</span>
          <span className="footer-badge">MediaPipe</span>
        </div>
      </footer>
    </div>
  )
}
