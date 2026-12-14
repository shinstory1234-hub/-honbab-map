import { enterMap, warmMap, makeMapHandoff } from './enter-map.js?v=5';
import initialLeaders from './leaders.js';

const bands = {
  6: ['6억', '6억 이하'], 10: ['10억', '6~10억'], 15: ['15억', '10~15억'],
  20: ['20억', '15~20억'], 25: ['25억', '20~25억'], 30: ['30억', '25~30억'],
  35: ['30억 이상', '30억 이상'],
};
const el = id => document.getElementById(id);
const atlas = el('atlas');
const scene = el('scene');
const comparisonBoundaries = el('comparison-boundaries');
const districtBoundary = el('district-boundary');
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
let initialDistricts = {};
let districts;
let loadingDistricts = false;
let welcomeActive = true, entering = false, initialized = false;
// Keep the previous ranking and unpositioned pins out of the first visible frame.
atlas.style.visibility = 'hidden';
for (const button of buttons) button.disabled = true;

function project(lat, lng) {
  return {
    x: (lng - west) / (east - west) * imageWidth,
    y: (mercatorNorth - mercator(lat)) / (mercatorNorth - mercatorSouth) * imageHeight,
  };
}

function isPyeongchon(item) {
  return item.cap === 6 && item.name.startsWith('평촌') && item.area.startsWith('안양 동안구');
}

function districtName(item) {
  return item.area.trim().split(/\s+/).slice(0, -1).join(' ');
}

const overview = project(37.50, 126.965);
const svgNS = 'http://www.w3.org/2000/svg';
const pins = buttons.map(budget => {
  const cap = Number(budget.dataset.cap);
  const button = document.createElement('button');
  const label = document.createElement('span');
  const amount = document.createElement('span');
  const area = document.createElement('strong');
  const connector = document.createElementNS(svgNS, 'svg');
  const leaderLine = document.createElementNS(svgNS, 'path');
  button.type = 'button';
  button.className = 'pin';
  button.dataset.cap = cap;
  label.className = 'pin-label';
  amount.className = 'pin-amount';
  amount.textContent = budget.textContent;
  connector.setAttribute('class', 'pin-leader');
  connector.setAttribute('aria-hidden', 'true');
  connector.append(leaderLine);
  label.append(amount, area);
  button.append(label, connector);
  button.addEventListener('click', () => selectBudget(cap));
  el('pins').append(button);
  return { cap, button, label, area, leaderLine, budget };
});
const clamp = (value, min, max) => Math.max(min, Math.min(value, max));

function place(element, x, y) {
  element.style.left = Math.round(x) + 'px';
  element.style.top = Math.round(y) + 'px';
}

const labelDirections = [[0,-1], [-1,0], [1,0], [0,1], [-1,-1], [1,-1], [-1,1], [1,1]];
const labelGaps = [10, 19, 31, 46, 62, 82];

function overlap(a, b, margin = 0) {
  const width = Math.min(a.x + a.width + margin, b.x + b.width) - Math.max(a.x - margin, b.x);
  const height = Math.min(a.y + a.height + margin, b.y + b.height) - Math.max(a.y - margin, b.y);
  return Math.max(width, 0) * Math.max(height, 0);
}

function connectorRoute(x, y, box, obstacles) {
  const endX = clamp(x, box.x, box.x + box.width) - x;
  const endY = clamp(y, box.y, box.y + box.height) - y;
  const horizontal = { x: x + Math.min(0, endX), y: y - 1, width: Math.abs(endX), height: 2 };
  const vertical = { x: x - 1, y: y + Math.min(0, endY), width: 2, height: Math.abs(endY) };
  const options = [
    { path: 'M0 0H' + endX + 'V' + endY, segments: [horizontal, { ...vertical, x: vertical.x + endX }] },
    { path: 'M0 0V' + endY + 'H' + endX, segments: [vertical, { ...horizontal, y: horizontal.y + endY }] },
  ];
  for (const option of options) {
    option.segments = option.segments.filter(segment => segment.width > 0 && segment.height > 0);
    option.collisions = option.segments.reduce((total, segment) =>
      total + obstacles.reduce((sum, obstacle) => sum + overlap(segment, obstacle), 0), 0);
  }
  return options[0].collisions <= options[1].collisions ? options[0] : options[1];
}

function placePinLabels(points, frame, activeCap) {
  const anchors = points.map(point => ({ cap: point.cap, x: point.x - 8, y: point.y - 8, width: 16, height: 16 }));
  const placed = [];
  const previousLines = [];
  const ordered = [...points].sort((a, b) => Number(b.cap === activeCap) - Number(a.cap === activeCap) || a.y - b.y);

  for (const point of ordered) {
    const { x, y, label, leaderLine } = point;
    const { width, height } = label.getBoundingClientRect();
    const obstacles = [...placed, ...previousLines, ...anchors.filter(anchor => anchor.cap !== point.cap)];
    let box;
    let route;
    let best = Infinity;
    for (const gap of labelGaps) {
      for (const [index, [dx, dy]] of labelDirections.entries()) {
        const rect = {
          x: Math.round(clamp(x + dx * (width / 2 + gap) - width / 2, frame.left, frame.right - width)),
          y: Math.round(clamp(y + dy * (height / 2 + gap) - height / 2, frame.top, frame.bottom - height)),
          width, height,
        };
        const labelOverlap = placed.reduce((sum, other) => sum + overlap(rect, other, 5), 0);
        const pinOverlap = anchors.reduce((sum, anchor) => sum + overlap(rect, anchor, 2), 0);
        const lineOverlap = previousLines.reduce((sum, line) => sum + overlap(rect, line, 2), 0);
        const candidate = connectorRoute(x, y, rect, obstacles);
        const distance = Math.hypot(rect.x + width / 2 - x, rect.y + height / 2 - y);
        const score = 70 * labelOverlap + 90 * pinOverlap + 65 * lineOverlap +
          32 * candidate.collisions + distance + index * 2 + (candidate.segments.length > 1 ? 12 : 0);
        if (score < best) {
          best = score;
          box = rect;
          route = candidate;
        }
      }
    }
    placed.push(box);
    previousLines.push(...route.segments);
    place(label, box.x - x, box.y - y);
    leaderLine.setAttribute('d', route.path);
  }
}

function renderMap() {
  if (!welcomeActive || !initialized) return;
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
  const panelTop = mobile.matches ? controls.getBoundingClientRect().top - mapTop : null;
  const yEnd = panelTop === null ? height * .77 : panelTop - 16;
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
  if (panelTop !== null) atlas.style.setProperty('--panel-start', panelTop + 'px');
  const displayed = points.map(point => {
    const { button, cap, item, area, x, y } = point;
    const selected = point === active;
    const screenX = Math.round(left + x * scale);
    const screenY = Math.round(top + y * scale);
    place(button, screenX, screenY);
    button.setAttribute('aria-pressed', String(selected));
    button.setAttribute('aria-label', bands[cap][1] + ' 1위 ' + item.name + ' · ' + item.area);
    area.textContent = isPyeongchon(item) ? '평촌' : item.area.trim().split(/\s+/).at(-1);
    return { ...point, x: screenX, y: screenY };
  });
  placePinLabels(displayed, {
    left: mobile.matches ? 15 : Math.max(20, xStart - 50),
    right: width - (mobile.matches ? 15 : 24),
    top: mobile.matches ? yStart - 33 : height * .18,
    bottom: mobile.matches ? yEnd : height * .88,
  }, currentCap);
  const paths = districts || initialDistricts;
  districtBoundary.setAttribute('d', active ? paths[districtName(active.item)] || '' : '');
  const mappedAreas = new Set(points.map(point => districtName(point.item)));
  comparisonBoundaries.setAttribute('d', active ? '' : [...mappedAreas].map(area => paths[area] || '').join(''));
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
  if (!welcomeActive || !initialized) return;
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
    // The budget CTA opens the entire price band; only the property card selects a leader.
    browse.href = budgetUrl;
    if (!initialDistricts[districtName(item)]) loadDistricts();
  } else {
    headlineBudget.textContent = initialHeadline[0];
    headlineArea.textContent = initialHeadline[1];
    headlineArea.classList.remove('address');
  }
  for (const pin of pins) pin.budget.setAttribute('aria-pressed', String(pin.cap === currentCap));
  renderMap();
}

async function fetchInitialJSON(url, timeout = 10000) {
  const controller = new AbortController();
  const timer = setTimeout(() => controller.abort(), timeout);
  try {
    const response = await fetch(url, { signal: controller.signal });
    if (!response.ok) throw Error('initial data unavailable');
    return await response.json();
  } finally {
    clearTimeout(timer);
  }
}

async function loadInitialLeaders() {
  try {
    const data = await fetchInitialJSON('/api/apt-first?lead=all');
    const snapshot = new Map(leaders);
    for (const leader of data.leaders) {
      if (leader && snapshot.has(leader.cap) && leader.key && leader.name && leader.area &&
          Number.isFinite(leader.price) && Number.isFinite(leader.lat) && Number.isFinite(leader.lng)) {
        snapshot.set(leader.cap, leader);
      }
    }
    for (const [cap, leader] of snapshot) leaders.set(cap, leader);
  } catch {
    // If the live feed is unavailable, show the saved snapshot once, without a late swap.
  }
}

function selectBudget(cap) {
  if (!welcomeActive || entering || !initialized) return;
  if (currentCap === cap) return;
  currentCap = cap;
  if (cap !== null) warmMap(cap).catch(() => {});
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
const mapObserver = new ResizeObserver(renderMap);
mapObserver.observe(atlas);
for (const link of document.querySelectorAll('[data-enter]')) link.addEventListener('click', async event => {
  if (event.button !== 0 || event.metaKey || event.ctrlKey || event.shiftKey || event.altKey) return;
  event.preventDefault();
  if (entering) return;
  entering = true;
  const href = link.href;
  document.body.dataset.entering = '1';
  try {
    const pin = link.id === 'browse-budget' || link.id === 'go-map' ? pins.find(p => p.cap === currentCap)?.button : null;
    const handoff = null; // Do not clone the overview SVG on the critical click path.
    await enterMap(href, () => { welcomeActive = false; mapObserver.disconnect(); }, handoff);
  } catch {
    document.cookie = 'aptmap_welcome_seen=1; Max-Age=31536000; Path=/; SameSite=Lax';
    location.replace(href);
  }
});
async function loadOverview() {
  try {
    const data = await fetchInitialJSON('/apt-welcome/overview-map.json');
    if (!data || !welcomeActive) return;
    initialDistricts = data.districts;
    el('map-land').setAttribute('d', data.land);
    el('map-seoul').setAttribute('d', data.seoul);
    el('municipal-boundaries').setAttribute('d', data.municipalities);
    el('river-line').setAttribute('d', data.river);
  } catch {
    // Optional geography must not prevent the ranking from being displayed.
  }
}

async function initializeWelcome() {
  // Start network requests together. Never render the saved leaders and then replace them.
  await Promise.all([loadInitialLeaders(), loadOverview(), document.fonts.ready.catch(() => {})]);
  if (!welcomeActive) return;
  initialized = true;
  renderSelection();
  // The existing CSS disables camera/pin transitions until data-ready is set.
  // Flush the completed layout while hidden, then reveal it before enabling transitions.
  atlas.getBoundingClientRect();
  atlas.style.visibility = '';
  for (const button of buttons) button.disabled = false;
  requestAnimationFrame(() => {
    if (!welcomeActive) return;
    atlas.dataset.ready = 'true';
    if (currentCap !== null) warmMap(currentCap).catch(() => {});
    else if ('requestIdleCallback' in window) requestIdleCallback(() => warmMap().catch(() => {}), { timeout: 1800 });
  });
}
initializeWelcome();
