import initialLeaders from './leaders.js';

const bands = {
  6: ['6억', '6억 이하'], 10: ['10억', '6~10억'], 15: ['15억', '10~15억'],
  20: ['20억', '15~20억'], 25: ['25억', '20~25억'], 30: ['30억', '25~30억'],
  35: ['30억 이상', '30억 이상'],
};
const el = id => document.getElementById(id);
const atlas = el('atlas');
const scene = el('scene');
const districtBoundary = el('district-boundary');
const riverName = el('river-name');
const selection = el('selection');
const headline = el('headline');
const [headlineBudget, headlineArea] = headline.children;
const initialHeadline = [headlineBudget.textContent, headlineArea.textContent];
const description = el('description');
const reset = el('reset-map');
const browse = el('browse-budget');
const controls = document.querySelector('.controls');
const buttons = [...document.querySelectorAll('.budgets button')];
const leaders = new Map(Object.entries(initialLeaders).map(([cap, item]) => [Number(cap), item]));
const mobile = matchMedia('(max-width: 760px)');
const reduceMotion = matchMedia('(prefers-reduced-motion: reduce)');
const west = 126.40, east = 127.57, south = 36.98, north = 37.98;
const imageWidth = 1320, imageHeight = 1420;
const mercator = lat => Math.asinh(Math.tan(lat * Math.PI / 180));
const mercatorNorth = mercator(north), mercatorSouth = mercator(south);
const initialCap = Number(new URLSearchParams(location.search).get('budget'));
let currentCap = leaders.has(initialCap) ? initialCap : null;
let riverAnchors = [];
let districts;
let loadingDistricts = false;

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
  const pinPositions = [];
  for (const point of points) {
    const { button, cap, item, label, x, y } = point;
    const selected = point === active;
    const screenX = left + x * scale;
    const screenY = top + y * scale;
    place(button, screenX, screenY);
    pinPositions.push([screenX, screenY]);
    button.setAttribute('aria-pressed', String(selected));
    button.setAttribute('aria-label', bands[cap][1] + ' 1위 ' + item.name + ' · ' + item.area);
    label.textContent = selected ? (isPyeongchon(item) ? '평촌' : item.area.trim().split(/\s+/).at(-1)) : (cap === 35 ? '30억+' : bands[cap][0]);
  }
  const area = active?.item.area.trim().split(/\s+/).slice(0, -1).join(' ');
  districtBoundary.setAttribute('d', districts?.[area] ?? '');
  const riverAnchor = riverAnchors
    .map(([x, y]) => [left + x * scale, top + y * scale])
    .find(([x, y]) => x > xStart && x < xEnd && y > yStart && y < yEnd &&
      pinPositions.every(([pinX, pinY]) => Math.abs(pinX - x) > 43 || Math.abs(pinY - y) > 41));
  riverName.hidden = !riverAnchor;
  if (riverAnchor) place(riverName, ...riverAnchor);
}

async function loadDistricts() {
  if (districts || loadingDistricts) return;
  loadingDistricts = true;
  try {
    const response = await fetch('/apt-welcome/districts.json');
    if (!response.ok) return;
    districts = (await response.json()).paths;
    renderMap();
  } catch {
    // The pins and satellite view remain usable without the optional outlines.
  } finally {
    loadingDistricts = false;
  }
}

function renderSelection() {
  const item = leaders.get(currentCap);
  const isSelected = Boolean(item);
  description.hidden = isSelected;
  selection.hidden = reset.hidden = browse.hidden = !isSelected;
  if (item) {
    const [budget, band] = bands[currentCap];
    const shortArea = isPyeongchon(item);
    const budgetUrl = '/?cap=' + currentCap;
    headlineBudget.textContent = budget + '이면';
    headlineArea.textContent = shortArea ? '평촌' : item.area;
    headlineArea.classList.toggle('address', !shortArea);
    el('rank').textContent = band + ' 1위';
    el('property-name').textContent = item.name;
    el('property-location').textContent = item.area + ' · ' + item.py + '평';
    el('property-price').textContent = (item.price / 10_000).toLocaleString('ko-KR', { maximumFractionDigits: 2 }) + '억';
    el('as-of').textContent = item.asOf ? '추정 시세 · ' + item.asOf.slice(5).replace('-', '.') + ' 기준' : '추정 시세';
    el('go-map').href = budgetUrl + '#' + encodeURIComponent(item.key);
    browse.href = budgetUrl;
    loadDistricts();
  } else {
    headlineBudget.textContent = initialHeadline[0];
    headlineArea.textContent = initialHeadline[1];
    headlineArea.classList.remove('address');
  }
  for (const pin of pins) pin.budget.setAttribute('aria-pressed', String(pin.cap === currentCap));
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
  if (currentCap === cap) return;
  currentCap = cap;
  const url = new URL(location.href);
  url.searchParams.set('welcome', '1');
  if (cap === null) url.searchParams.delete('budget');
  else url.searchParams.set('budget', String(cap));
  history.replaceState(history.state, '', url);
  renderSelection();
  if (reduceMotion.matches) return;
  const frames = [{ opacity: .6, transform: 'translateY(5px)' }, { opacity: 1, transform: 'translateY(0)' }];
  const timing = { duration: 260, easing: 'ease-out' };
  headline.animate(frames, timing);
  if (cap !== null) selection.animate(frames, timing);
}

for (const { cap, budget } of pins) budget.addEventListener('click', () => selectBudget(cap));
reset.addEventListener('click', () => {
  const activeBudget = pins.find(pin => pin.cap === currentCap)?.budget;
  selectBudget(null);
  activeBudget?.focus({ preventScroll: true });
});
for (const link of document.querySelectorAll('[data-enter]')) link.addEventListener('click', () => {
  document.cookie = 'aptmap_welcome_seen=1; Max-Age=31536000; Path=/; SameSite=Lax';
});
new ResizeObserver(renderMap).observe(atlas);
renderSelection();
requestAnimationFrame(() => { atlas.dataset.ready = 'true'; });
fetch('/apt-welcome/river.json')
  .then(response => response.ok ? response.json() : null)
  .then(data => {
    if (!data) return;
    riverAnchors = data.anchors;
    el('river-line').setAttribute('d', data.path);
    renderMap();
  })
  .catch(() => {});
window.addEventListener('load', () => setTimeout(refreshLeaders, 100), { once: true });
