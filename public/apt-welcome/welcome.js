import initialLeaders from './leaders.js';

const bands = {
  6: ['6억', '6억 이하'], 10: ['10억', '6~10억'], 15: ['15억', '10~15억'],
  20: ['20억', '15~20억'], 25: ['25억', '20~25억'], 30: ['30억', '25~30억'],
  35: ['30억 이상', '30억 이상'],
};
const cities = [
  ['인천', 37.457, 126.661], ['고양', 37.662, 126.814],
  ['서울', 37.565, 126.988], ['평촌', 37.387, 126.962, true],
  ['성남', 37.426, 127.129], ['수원', 37.282, 127.021],
  ['하남', 37.548, 127.215],
];
const el = id => document.getElementById(id);
const atlas = el('atlas');
const scene = el('scene');
const marker = el('marker');
const cards = el('selection');
const buttons = [...document.querySelectorAll('[data-cap]')];
const leaders = new Map(Object.entries(initialLeaders).map(([cap, item]) => [Number(cap), item]));
const fetched = new Set();
const mobile = matchMedia('(max-width: 760px)');
const west = 126.40, east = 127.57, south = 36.98, north = 37.98;
const imageWidth = 1320, imageHeight = 1420;
const mercator = lat => Math.asinh(Math.tan(lat * Math.PI / 180));
const mercatorNorth = mercator(north), mercatorSouth = mercator(south);
let currentCap = null;
let refreshTimer;

function project(lat, lng) {
  return {
    x: (lng - west) / (east - west) * imageWidth,
    y: (mercatorNorth - mercator(lat)) / (mercatorNorth - mercatorSouth) * imageHeight,
  };
}

function region(item) {
  if (item.name.startsWith('평촌') && item.area.startsWith('안양 동안구')) return '평촌';
  const parts = item.area.trim().split(/\s+/);
  return parts.length >= 3 ? parts.slice(0, -1).join(' ') : parts[0];
}

const overview = project(37.50, 126.965);
const labels = cities.map(([name, lat, lng, featured]) => {
  const label = document.createElement('span');
  label.className = featured ? 'place feature' : 'place';
  label.textContent = name;
  el('places').append(label);
  return { label, ...project(lat, lng) };
});

function place(element, x, y) {
  element.style.left = Math.round(x) + 'px';
  element.style.top = Math.round(y) + 'px';
}

function renderMap() {
  const width = atlas.clientWidth, height = atlas.clientHeight;
  if (!width || !height) return;
  const item = leaders.get(currentCap);
  const active = item && Number.isFinite(item.lat) && Number.isFinite(item.lng);
  const focus = active ? project(item.lat, item.lng) : overview;
  const scale = Math.max(width / imageWidth, height / imageHeight) * (active ? 1.48 : 1.04);
  const limit = (value, min) => Math.max(min, Math.min(0, value));
  const left = limit(width * (mobile.matches ? .52 : .68) - focus.x * scale, width - imageWidth * scale);
  const top = limit(height * (active ? .50 : .54) - focus.y * scale, height - imageHeight * scale);
  scene.style.width = imageWidth + 'px';
  scene.style.height = imageHeight + 'px';
  scene.style.transform = 'translate(' + left + 'px,' + top + 'px) scale(' + scale + ')';
  marker.hidden = !active;
  if (active) {
    place(marker, left + focus.x * scale, top + focus.y * scale);
    el('map-place').textContent = region(item) === '평촌' ? '평촌' : item.area.split(' ').at(-1);
  }
  for (const point of labels) {
    const x = left + point.x * scale, y = top + point.y * scale;
    place(point.label, x, y);
    const near = active && Math.abs(point.x - focus.x) * scale < 76 && Math.abs(point.y - focus.y) * scale < 71;
    const underText = mobile.matches ? y < height * .32 || y > height * .72 : x < width * .34;
    point.label.style.opacity = near || underText ? 0 : 1;
  }
  atlas.setAttribute('aria-label', active ? '수도권 위성지도 · ' + item.area + ' 추천 단지 위치' : '수도권 위성지도');
}

function renderSelection() {
  const item = leaders.get(currentCap);
  if (!item) return;
  const [budget, band] = bands[currentCap];
  el('headline').firstElementChild.textContent = budget + '이면';
  el('headline').lastElementChild.textContent = region(item);
  el('description').hidden = true;
  el('rank').textContent = band + ' 1위';
  el('property-name').textContent = item.name;
  el('property-location').textContent = item.area + ' · ' + item.py + '평';
  el('property-price').textContent = (item.price / 10_000).toLocaleString('ko-KR', { maximumFractionDigits: 2 }) + '억';
  el('as-of').textContent = item.asOf ? '추정 시세 · ' + item.asOf.slice(5).replace('-', '.') + ' 기준' : '추정 시세';
  el('go-map').href = '/?cap=' + currentCap + '#' + encodeURIComponent(item.key);
  for (const button of buttons) button.setAttribute('aria-pressed', String(Number(button.dataset.cap) === currentCap));
  cards.hidden = false;
  renderMap();
}

async function refreshLeader(cap) {
  if (fetched.has(cap)) return;
  fetched.add(cap);
  try {
    const response = await fetch('/api/apt-first?lead=1&cap=' + cap);
    if (!response.ok) throw Error('rank unavailable');
    const { leader } = await response.json();
    if (!leader || leader.cap !== cap || !leader.key || !Number.isFinite(leader.price)) throw Error('invalid rank');
    leaders.set(cap, leader);
    if (currentCap === cap) renderSelection();
  } catch {
    fetched.delete(cap);
  }
}

for (const button of buttons) button.addEventListener('click', () => {
  const cap = Number(button.dataset.cap);
  currentCap = cap;
  renderSelection();
  clearTimeout(refreshTimer);
  refreshTimer = setTimeout(() => refreshLeader(cap), 240);
});
for (const link of document.querySelectorAll('[data-enter]')) link.addEventListener('click', () => {
  document.cookie = 'aptmap_welcome_seen=1; Max-Age=31536000; Path=/; SameSite=Lax';
});
new ResizeObserver(renderMap).observe(atlas);
renderMap();
requestAnimationFrame(() => { atlas.dataset.ready = 'true'; });
