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
const selection = el('selection');
const headline = el('headline');
const controls = document.querySelector('.controls');
const buttons = [...document.querySelectorAll('.budgets button')];
const leaders = new Map(Object.entries(initialLeaders).map(([cap, item]) => [Number(cap), item]));
const mobile = matchMedia('(max-width: 760px)');
const west = 126.40, east = 127.57, south = 36.98, north = 37.98;
const imageWidth = 1320, imageHeight = 1420;
const mercator = lat => Math.asinh(Math.tan(lat * Math.PI / 180));
const mercatorNorth = mercator(north), mercatorSouth = mercator(south);
let currentCap = null;

function project(lat, lng) {
  return {
    x: (lng - west) / (east - west) * imageWidth,
    y: (mercatorNorth - mercator(lat)) / (mercatorNorth - mercatorSouth) * imageHeight,
  };
}

function isPyeongchon(item) {
  return item.cap === 6 && item.name.startsWith('평촌') && item.area.startsWith('안양 동안구');
}

const overview = project(37.50, 126.965);
const labels = cities.map(([name, lat, lng, featured]) => {
  const label = document.createElement('span');
  label.className = featured ? 'place feature' : 'place';
  label.textContent = name;
  el('places').append(label);
  return { label, ...project(lat, lng) };
});
const pins = buttons.map(budget => {
  const cap = Number(budget.dataset.cap);
  const button = document.createElement('button');
  const label = document.createElement('span');
  button.type = 'button';
  button.className = 'pin';
  button.dataset.cap = cap;
  button.append(label);
  button.addEventListener('click', () => selectBudget(cap));
  el('pins').append(button);
  return { cap, button, label, budget };
});
const clamp = (value, min, max) => Math.max(min, Math.min(value, max));

function place(element, x, y) {
  element.style.left = Math.round(x) + 'px';
  element.style.top = Math.round(y) + 'px';
}

function renderMap() {
  const width = atlas.clientWidth, height = atlas.clientHeight;
  if (!width || !height) return;
  const points = pins.flatMap(pin => {
    const item = leaders.get(pin.cap);
    const mapped = item && Number.isFinite(item.lat) && Number.isFinite(item.lng);
    pin.button.hidden = !mapped;
    return mapped ? [{ ...pin, item, ...project(item.lat, item.lng) }] : [];
  });
  const active = points.find(point => point.cap === currentCap);
  const xs = points.map(point => point.x), ys = points.map(point => point.y);
  const minX = points.length ? Math.min(...xs) : overview.x;
  const maxX = points.length ? Math.max(...xs) : overview.x;
  const minY = points.length ? Math.min(...ys) : overview.y;
  const maxY = points.length ? Math.max(...ys) : overview.y;
  const focus = active || { x: (minX + maxX) / 2, y: (minY + maxY) / 2 };
  const mapTop = atlas.getBoundingClientRect().top;
  const xStart = mobile.matches ? 40 : width * .46;
  const xEnd = width - 40;
  const yStart = mobile.matches ? headline.parentElement.getBoundingClientRect().bottom - mapTop + 46 : height * .33;
  const yEnd = mobile.matches ? controls.getBoundingClientRect().top - mapTop - 16 : height * .77;
  const cover = Math.max(width / imageWidth, height / imageHeight);
  const fit = Math.min((xEnd - xStart) / Math.max(1, maxX - minX), (yEnd - yStart) / Math.max(1, maxY - minY));
  const scale = Math.max(cover, Math.min(fit, cover * (active ? 1.46 : 1.04)));
  function pan(size, imageSize, low, high, start, end, center) {
    const backdrop = size - imageSize * scale;
    const lower = Math.max(backdrop, start - low * scale);
    const upper = Math.min(0, end - high * scale);
    return lower <= upper ? clamp(center, lower, upper) : clamp(center, backdrop, 0);
  }
  const left = pan(width, imageWidth, minX, maxX, xStart, xEnd, (xStart + xEnd) / 2 - focus.x * scale);
  const top = pan(height, imageHeight, minY, maxY, yStart, yEnd, (yStart + yEnd) / 2 - focus.y * scale);
  scene.style.width = imageWidth + 'px';
  scene.style.height = imageHeight + 'px';
  scene.style.transform = 'translate(' + left + 'px,' + top + 'px) scale(' + scale + ')';
  for (const point of points) {
    const { button, cap, item, label, x, y } = point;
    const selected = point === active;
    place(button, left + x * scale, top + y * scale);
    button.setAttribute('aria-pressed', String(selected));
    button.setAttribute('aria-label', bands[cap][1] + ' 1위 ' + item.name + ' · ' + item.area);
    label.textContent = selected ? (isPyeongchon(item) ? '평촌' : item.area.trim().split(/\s+/).at(-1)) : (cap === 35 ? '30억+' : bands[cap][0]);
  }
  for (const point of labels) {
    const x = left + point.x * scale, y = top + point.y * scale;
    place(point.label, x, y);
    const near = points.some(pin => Math.abs(point.x - pin.x) * scale < 66 && Math.abs(point.y - pin.y) * scale < 43);
    const underText = mobile.matches ? y < height * .32 || y > height * .72 : x < width * .34;
    point.label.style.opacity = near || underText ? 0 : 1;
  }
}

function renderSelection() {
  const item = leaders.get(currentCap);
  if (!item) return;
  const [budget, band] = bands[currentCap];
  headline.firstElementChild.textContent = budget + '이면';
  headline.lastElementChild.textContent = isPyeongchon(item) ? '평촌' : item.area;
  headline.lastElementChild.classList.toggle('address', !isPyeongchon(item));
  el('description').hidden = true;
  el('rank').textContent = band + ' 1위';
  el('property-name').textContent = item.name;
  el('property-location').textContent = item.area + ' · ' + item.py + '평';
  el('property-price').textContent = (item.price / 10_000).toLocaleString('ko-KR', { maximumFractionDigits: 2 }) + '억';
  el('as-of').textContent = item.asOf ? '추정 시세 · ' + item.asOf.slice(5).replace('-', '.') + ' 기준' : '추정 시세';
  el('go-map').href = '/?cap=' + currentCap + '#' + encodeURIComponent(item.key);
  for (const pin of pins) pin.budget.setAttribute('aria-pressed', String(pin.cap === currentCap));
  selection.hidden = false;
  renderMap();
}

async function refreshLeaders() {
  try {
    const response = await fetch('/api/apt-first?lead=all');
    if (!response.ok) throw Error('rank unavailable');
    const data = await response.json();
    for (const leader of data.leaders) {
      if (leader && leaders.has(leader.cap) && leader.key && Number.isFinite(leader.price)) leaders.set(leader.cap, leader);
    }
    if (currentCap === null) renderMap();
    else renderSelection();
  } catch {
    // The saved rankings can still be used when the live feed is unavailable.
  }
}

function selectBudget(cap) {
  currentCap = cap;
  renderSelection();
}

for (const { cap, budget } of pins) budget.addEventListener('click', () => selectBudget(cap));
for (const link of document.querySelectorAll('[data-enter]')) link.addEventListener('click', () => {
  document.cookie = 'aptmap_welcome_seen=1; Max-Age=31536000; Path=/; SameSite=Lax';
});
new ResizeObserver(renderMap).observe(atlas);
renderMap();
requestAnimationFrame(() => { atlas.dataset.ready = 'true'; });
window.addEventListener('load', () => setTimeout(refreshLeaders, 100), { once: true });
