// Các bảng màu "skin" cho mặt nạ — cùng một hình dạng mặt nạ gốc (spiderMask.js),
// chỉ đổi màu sắc để gợi nhớ tới từng phiên bản Spider-Man quen thuộc.
export const SPIDER_SKINS = [
  {
    id: 'peter-parker',
    name: 'Peter Parker',
    subtitle: 'Đỏ · Xanh',
    maskFill: '#a8121f',
    maskFillShade: '#5c0a12',
    trim: '#1b2a63',
    lens: '#f4f1ea',
    accent: null,
    swatch: 'linear-gradient(135deg, #d21f2e 50%, #24357f 50%)',
  },
  {
    id: 'miles-morales',
    name: 'Miles Morales',
    subtitle: 'Đen · Đỏ',
    maskFill: '#151316',
    maskFillShade: '#050506',
    trim: '#c81f34',
    lens: '#f4f1ea',
    accent: null,
    swatch: 'linear-gradient(135deg, #1a1a1c 50%, #c81f34 50%)',
  },
  {
    id: 'spider-noir',
    name: 'Spider-Noir',
    subtitle: 'Đơn sắc',
    maskFill: '#2b2b2e',
    maskFillShade: '#0d0d0e',
    trim: '#050506',
    lens: '#d9d2c2',
    accent: null,
    swatch: 'linear-gradient(135deg, #3a3a3d 50%, #101012 50%)',
  },
  {
    // Ngược với 3 skin kia: nền mặt nạ trắng, còn đường tơ + viền mắt kính là
    // hồng magenta (trim), mắt kính trắng tinh — đúng tạo hình gốc. Viền nhấn
    // (accent) là nét mực sẫm chạy sát mép để mặt nạ trắng không bị chìm khi
    // nền phía sau cũng sáng.
    id: 'spider-gwen',
    name: 'Spider-Gwen',
    subtitle: 'Trắng · Hồng',
    maskFill: '#fbfcff',
    maskFillShade: '#d3d9e8',
    trim: '#e51f6d',
    lens: '#ffffff',
    accent: '#1b1420',
    swatch: 'linear-gradient(135deg, #fbfcff 50%, #e51f6d 50%)',
  },
]
