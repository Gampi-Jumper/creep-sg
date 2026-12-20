// Every article as a small drawing, 60 wide and 80 high, standing on the lower edge.
const text = (value, x, y, size, fill, more = '') =>
  `<text x="${x}" y="${y}" font-family="Barlow,Arial,sans-serif" font-weight="800" font-size="${size}" text-anchor="middle" fill="${fill}" ${more}>${value}</text>`
// Crimped ends of a foil bag
const crimp = (x, y, w, fill) => `<path fill="${fill}" d="M${x} ${y}${Array.from({ length: w / 4 }, () => 'l2 -3l2 3').join('')}v5H${x}Z"/>`

const art = {
  bar: `<rect x="17" y="10" width="26" height="70" rx="2" fill="#7d1f24"/><path fill="#d8d3c6" d="M17 10h26v9l-4 3-4-3-5 3-4-3-5 3-4-3Z"/>
    <rect x="17" y="34" width="26" height="30" fill="#f0dfb4"/>${text('SCHOGGI', 0, 0, 7.4, '#5a1518', 'transform="translate(32.500 49) rotate(-90)"')}<path d="M20 22v56" stroke="#ffffff38" stroke-width="3"/>`,
  biberli: `<ellipse cx="30" cy="55" rx="25" ry="24" fill="#d9c9a5"/><ellipse cx="30" cy="55" rx="20" ry="19" fill="#8a5426"/>
    <path fill="none" stroke="#e8c88f" stroke-width="2" d="M23 66c-2-8 0-14 4-17l-2-5 4 2 3-3 1 4c5 2 6 9 3 13l2 6M26 66v-6M34 66l-1-6"/>${crimp(8, 33, 44, '#efe6cd')}`,
  sandwich: `<path fill="#d9dfd9" fill-opacity=".5" stroke="#eef3ee" stroke-width="1.500" d="M5 78 52 34v44Z"/><path fill="#c79a5c" d="m11 75 38-35v7L19 75Z"/>
    <path fill="#6f8b45" d="m20 75 29-27v5L26 75Z"/><path fill="#b7665b" d="m27 75 22-21v6L33 75Z"/><path fill="#c79a5c" d="m34 75 15-14v14Z"/><circle cx="43" cy="57" r="3" fill="#5f7c66"/><circle cx="38" cy="69" r="2" fill="#5f7c66"/>${text('12.11.', 24, 48, 9, '#b22a22', 'transform="rotate(-42 24 48)"')}`,
  energy: `<rect x="17" y="17" width="26" height="62" rx="4" fill="#16262b"/><path fill="#aeb8ba" d="M19 17h22l-3-5H22Z"/><path fill="#79f26a" d="m33 25-12 24h8l-4 21 15-28h-9l6-17Z"/><path d="M20 22v52" stroke="#ffffff45" stroke-width="2.500"/>`,
  coffee: `<path fill="#e9e0cf" d="M14 30h32l-5 49H19Z"/><rect x="11" y="23" width="38" height="8" rx="3" fill="#3b2a20"/><path fill="#7a4a2a" d="M15.500 42h29l-2 19h-25Z"/>${text('KAFI', 30, 55.5, 10, '#f3e4c4')}<path fill="none" stroke="#f2efe6" stroke-opacity=".5" stroke-width="2" d="M24 18c-3-4 3-6 0-10M34 18c-3-4 3-6 0-10"/>`,
  sugar: `<rect x="12" y="36" width="36" height="43" rx="3" fill="#2d5fa3"/><path fill="#f4f6f4" d="M12 47h36v17H12Z"/>${text('TRAUBEN', 30, 54.5, 7.2, '#1f4278')}${text('ZUCKER', 30, 62, 7.2, '#1f4278')}<g fill="#fff" stroke="#c9d3da"><rect x="17" y="27" width="11" height="11" rx="1"/><rect x="31" y="29" width="11" height="11" rx="1"/></g>`,
  nuts: `${crimp(11, 18, 40, '#e9c34c')}<path fill="#c83a1d" d="M11 22h40l-2 28 2 26H11l2-26Z"/>${crimp(11, 76, 40, '#e9c34c')}<path fill="#ffce4d" d="M18 55c8 6 18 5 25-7-1 14-17 22-25 7Z"/><path stroke="#3d7a35" stroke-width="3" d="m42 49 4-6"/>${text('CHILI', 31, 40, 11, '#fff2cf')}`,
  mint: `<rect x="13" y="43" width="34" height="36" rx="5" fill="#bfe9dd"/><rect x="13" y="43" width="34" height="9" rx="4" fill="#3f9c86"/><path fill="#3f9c86" d="M30 76c-11-6-11-15 0-21 11 6 11 15 0 21Z"/><path stroke="#bfe9dd" d="M30 57v17"/>`,
  surprise: `<path fill="#4b3a5d" d="M11 34h38v45H11Z"/><path fill="#604c76" d="M8 28h44v10H8Z"/><path fill="#241a2e" d="M15 37h30l-4 4H19Z"/><circle cx="25" cy="39" r="1.700" fill="#f4e26b"/><circle cx="34" cy="39" r="1.700" fill="#f4e26b"/>${text('?', 30, 70, 27, '#e7d9ff')}`,
}
export const packet = (id) => `<svg class="packet" viewBox="0 0 60 80" aria-hidden="true">${art[id]}</svg>`
