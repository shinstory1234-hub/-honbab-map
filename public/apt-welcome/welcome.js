import initialLeaders from './leaders.js';

const bands = {
  6: ['6억', '6억 이하'], 10: ['10억', '6~10억'], 15: ['15억', '10~15억'],
  20: ['20억', '15~20억'], 25: ['25억', '20~25억'], 30: ['30억', '25~30억'],
  35: ['30억 이상', '30억 이상'],
};
const places = [
  ['고양', 37.658, 126.832], ['서울', 37.568, 126.982], ['하남', 37.539, 127.214],
  ['광명', 37.479, 126.862], ['부천', 37.502, 126.766], ['성남', 37.42, 127.142],
  ['안양', 37.395, 126.949], ['수원', 37.284, 127.025], ['남양주', 37.634, 127.22],
];
const el = id => document.getElementById(id);
const atlas = el('atlas');
const scene = el('scene');
const marker = el('marker');
const buttons = [...document.querySelectorAll('[data-cap]')];
const cache = new Map(Object.entries(initialLeaders).map(([cap, item]) => [Number(cap), item]));
let currentCap = 6;
let selectionMade = false;
let refresh;
const west = 126.66, east = 127.38, south = 37.16, north = 37.79;
const mercator = lat => Math.asinh(Math.tan(lat * Math.PI / 180));
const mercatorNorth = mercator(north), mercatorSouth = mercator(south);

function position(lat, lng) {
  return [(lng - west) / (east - west), (mercatorNorth - mercator(lat)) / (mercatorNorth - mercatorSouth)];
}

function region(item) {
  if (item.name.startsWith('평촌') && item.area.startsWith('안양 동안구')) return '평촌';
  const parts = item.area.trim().split(/\s+/);
  return parts.length >= 3 ? parts.slice(0, -1).join(' ') : parts[0];
}

function placeMarker(element, [x, y]) {
  element.style.left = x * 100 + '%';
  element.style.top = y * 100 + '%';
}

const labels = places.map(([name, lat, lng]) => {
  const label = document.createElement('span');
  const point = position(lat, lng);
  label.className = 'place';
  label.textContent = name;
  placeMarker(label, point);
  el('places').append(label);
  return { label, point };
});

function renderMap(item) {
  const { clientWidth: width, clientHeight: height } = atlas;
  if (!width || !height) return;
  const hasPoint = Number.isFinite(item.lat) && Number.isFinite(item.lng);
  const [x, y] = hasPoint ? position(item.lat, item.lng) : [.5, .5];
  const onMap = hasPoint && x > 0 && x < 1 && y > 0 && y < 1;
  const factor = Math.max(width / 980, height / 1080) * 1.22;
  const mapWidth = 980 * factor;
  const mapHeight = 1080 * factor;
  const clip = (value, min) => Math.max(min, Math.min(0, value));
  const left = clip(width * .51 - x * mapWidth, width - mapWidth);
  const top = clip(height * .54 - y * mapHeight, height - mapHeight);
  scene.style.width = mapWidth + 'px';
  scene.style.height = mapHeight + 'px';
  scene.style.transform = 'translate(' + Math.round(left) + 'px,' + Math.round(top) + 'px)';
  marker.hidden = !onMap;
  if (onMap) {
    placeMarker(marker, [x, y]);
    el('map-place').textContent = region(item);
  }
  for (const { label, point } of labels) {
    label.hidden = onMap && Math.abs(point[0] - x) * mapWidth < 65 && Math.abs(point[1] - y) * mapHeight < 60;
  }
  atlas.setAttribute('aria-label', onMap ? '수도권 지형 · ' + item.area + ' 추천 단지 위치' : '수도권 지형');
}

function render() {
  const item = cache.get(currentCap);
  if (!item) return;
  const [budget, band] = bands[currentCap];
  if (selectionMade) {
    el('headline').firstElementChild.textContent = budget + '이면';
    el('headline').lastElementChild.textContent = region(item);
    el('description').textContent = band + ' 가격대에서 아파트맵이 고른 1위예요.';
  }
  el('rank').textContent = band + ' 1위';
  el('as-of').textContent = item.asOf ? item.asOf.slice(5).replace('-', '.') + ' 기준' : '';
  el('property-name').textContent = item.name;
  el('property-location').textContent = item.area + ' · ' + item.py + '평';
  el('property-price').textContent = (item.price / 10_000).toLocaleString('ko-KR', { maximumFractionDigits: 2 }) + '억';
  el('go-map').href = '/?cap=' + currentCap + '#' + encodeURIComponent(item.key);
  for (const button of buttons) button.setAttribute('aria-pressed', String(Number(button.dataset.cap) === currentCap));
  renderMap(item);
}

const fetched = new Set();
async function refreshLeader(cap) {
  if (fetched.has(cap)) return;
  fetched.add(cap);
  try {
    const response = await fetch('/api/apt-first?lead=1&cap=' + cap);
    if (!response.ok) throw Error('rank unavailable');
    const { leader } = await response.json();
    if (!leader || leader.cap !== cap || !leader.key || !Number.isFinite(leader.price)) throw Error('invalid rank');
    cache.set(cap, leader);
    if (currentCap === cap) render();
  } catch {
    fetched.delete(cap);
  }
}

for (const button of buttons) button.addEventListener('click', () => {
  currentCap = Number(button.dataset.cap);
  selectionMade = true;
  render();
  clearTimeout(refresh);
  refresh = setTimeout(() => refreshLeader(currentCap), 240);
});
for (const link of document.querySelectorAll('[data-enter]')) link.addEventListener('click', () => {
  document.cookie = 'aptmap_welcome_seen=1; Max-Age=31536000; Path=/; SameSite=Lax';
});
new ResizeObserver(() => { const item = cache.get(currentCap); if (item) renderMap(item); }).observe(atlas);
render();
refreshLeader(currentCap);
