const root = document.documentElement;
const menu = document.querySelector('.menu-toggle');
const navigation = document.querySelector('#hauptnavigation');
const header = document.querySelector('.site-header');
const menuBackground = document.querySelectorAll('main, .site-footer, .skip');
const smallScreen = matchMedia('(max-width: 700px)');
const movement = matchMedia('(prefers-reduced-motion: no-preference)');
const finePointer = matchMedia('(hover: hover) and (pointer: fine) and (prefers-reduced-motion: no-preference)');
const canPinStory = matchMedia('(min-width: 701px) and (min-height: 620px) and (prefers-reduced-motion: no-preference), (min-width: 360px) and (min-height: 740px) and (prefers-reduced-motion: no-preference)');

function setMenu(open) {
  menu.setAttribute('aria-expanded', String(open));
  navigation.classList.toggle('is-open', open);
  root.classList.toggle('menu-open', open);
  navigation.inert = smallScreen.matches && !open;
  for (const element of menuBackground) element.inert = open;
}

root.classList.add('has-menu');
setMenu(false);
smallScreen.addEventListener('change', () => setMenu(false));
menu.addEventListener('click', () => setMenu(menu.getAttribute('aria-expanded') === 'false'));
navigation.addEventListener('click', (event) => {
  if (event.target.closest('a')) setMenu(false);
});
document.addEventListener('keydown', (event) => {
  if (event.key === 'Escape' && menu.getAttribute('aria-expanded') === 'true') {
    setMenu(false);
    menu.focus();
  }
});

const hero = document.querySelector('.hero');
const headerStory = document.querySelector('.story');
const storyFrame = document.querySelector('.story-frame');
const approach = document.querySelector('.approach');
const approachTitle = approach.querySelector('h2');
const leverSection = document.querySelector('.levers');
const tabList = document.querySelector('#lever-tabs');
const tabs = [...tabList.querySelectorAll('a')];
const panels = tabs.map((tab) => document.getElementById(tab.hash.slice(1)));
const washes = [...document.querySelectorAll('.lever-washes span')];

const storyLandmarks = [0, .39, .60, .87];
const clamp = (number, min = 0, max = 1) => Math.min(max, Math.max(min, number));
const ramp = (number, start, end) => clamp((number - start) / (end - start));
const eased = (number, start, end) => {
  const value = ramp(number, start, end);
  return value * value * (3 - 2 * value);
};
const setVariable = (element, name, value) => element.style.setProperty(name, value);

const fullApproachTitle = approachTitle.textContent;
approachTitle.setAttribute('aria-label', fullApproachTitle);
const words = fullApproachTitle.trim().split(/\s+/).map((word, index) => {
  const item = document.createElement('span');
  item.className = 'motion-word';
  item.setAttribute('aria-hidden', 'true');
  item.textContent = word;
  if (index === 0) approachTitle.replaceChildren();
  else approachTitle.append(' ');
  approachTitle.append(item);
  return item;
});

let selectedPanel = -1;
let storyPinned = false;

function selectPanel(index) {
  if (selectedPanel === index) return;
  const restoreFocus = panels.some((panel, current) => current !== index && panel.contains(document.activeElement));
  selectedPanel = index;
  tabs.forEach((tab, current) => {
    const active = current === index;
    tab.tabIndex = active ? 0 : -1;
    tab.setAttribute('aria-selected', String(active));
    panels[current].hidden = !storyPinned && !active;
    panels[current].inert = !active;
    panels[current].tabIndex = active ? 0 : -1;
  });
  if (restoreFocus && !leverSection.inert) tabs[index].focus({ preventScroll: true });
}

function storyBounds() {
  return {
    start: window.scrollY + headerStory.getBoundingClientRect().top,
    travel: Math.max(1, headerStory.offsetHeight - storyFrame.offsetHeight),
  };
}

function jumpToStory(position, behavior = 'instant') {
  const { start, travel } = storyBounds();
  window.scrollTo({ top: start + travel * position, behavior });
}

function choosePanel(index, behavior) {
  if (storyPinned) jumpToStory(storyLandmarks[index + 1], behavior);
  else selectPanel(index);
}

tabList.setAttribute('role', 'tablist');
tabs.forEach((tab, index) => {
  const panel = panels[index];
  tab.setAttribute('role', 'tab');
  tab.setAttribute('aria-controls', panel.id);
  panel.setAttribute('role', 'tabpanel');
  panel.setAttribute('aria-labelledby', tab.id);
  tab.addEventListener('click', (event) => {
    event.preventDefault();
    choosePanel(index, movement.matches ? 'smooth' : 'instant');
  });
  tab.addEventListener('keydown', (event) => {
    const nextIndex = {
      ArrowLeft: (index + tabs.length - 1) % tabs.length,
      ArrowUp: (index + tabs.length - 1) % tabs.length,
      ArrowRight: (index + 1) % tabs.length,
      ArrowDown: (index + 1) % tabs.length,
      Home: 0,
      End: tabs.length - 1,
    }[event.key];
    if (nextIndex === undefined) return;
    event.preventDefault();
    selectPanel(nextIndex);
    choosePanel(nextIndex);
    tabs[nextIndex].focus({ preventScroll: true });
  });
});
root.classList.add('has-tabs');

let scrollFrame = 0;
let lastHeroFrame = -1;
let displayedScroll;
let lastScrollTime = 0;
let lastStoryFrame;
function requestScrollRender() {
  if (!scrollFrame) scrollFrame = requestAnimationFrame(renderScroll);
}

function renderScroll(now) {
  scrollFrame = 0;
  const { start, travel } = storyBounds();
  const target = window.scrollY;
  const dt = Math.max(1, Math.min(64, now - lastScrollTime));
  lastScrollTime = now;
  // Keep native scrolling. Ease only the illustrated layers, including on reversal.
  if (displayedScroll === undefined || !movement.matches || Math.abs(target - displayedScroll) > innerHeight * .64) {
    displayedScroll = target;
  } else {
    displayedScroll += (target - displayedScroll) * (1 - Math.exp(-dt / 39));
    if (Math.abs(target - displayedScroll) <= .25) displayedScroll = target;
  }
  if (displayedScroll !== target) requestScrollRender();
  const heroPosition = clamp(displayedScroll / hero.offsetHeight);
  const progress = clamp((displayedScroll - start) / travel);
  const inStory = storyPinned && window.scrollY >= start - 1 && window.scrollY <= start + travel + 1;
  header.classList.toggle('hero-active', window.scrollY < hero.offsetHeight - header.offsetHeight);
  header.classList.toggle('is-solid', window.scrollY > 45 && !inStory);

  if (movement.matches && heroPosition !== lastHeroFrame) {
    lastHeroFrame = heroPosition;
    setVariable(hero, '--hero-lift', (-27 * heroPosition).toFixed(2) + 'px');
    setVariable(hero, '--hero-scale', (1.055 + .075 * heroPosition).toFixed(4));
  }
  if (!storyPinned || lastStoryFrame?.progress === progress && lastStoryFrame.width === window.innerWidth) return;
  lastStoryFrame = { progress, width: window.innerWidth };
  const slide = eased(progress, .16, .33);
  const showingLevers = slide >= .55;
  approach.inert = showingLevers;
  leverSection.inert = !showingLevers;
  setVariable(storyFrame, '--approach-y', (-100 * slide).toFixed(2) + '%');
  setVariable(storyFrame, '--levers-y', (100 * (1 - slide)).toFixed(2) + '%');
  setVariable(storyFrame, '--approach-drift', (9 * slide).toFixed(2) + '%');
  setVariable(storyFrame, '--lever-controls', eased(progress, .29, .39).toFixed(3));

  words.forEach((word, index) => {
    const from = .005 + index * .018;
    setVariable(word, '--word-reveal', (.24 + .76 * eased(progress, from, from + .043)).toFixed(3));
  });

  const moveToSecond = eased(progress, .40, .56);
  const moveToThird = eased(progress, .64, .80);
  const sequence = moveToSecond + moveToThird;
  const stride = panels[0].offsetWidth + 20;
  panels.forEach((panel, index) => {
    setVariable(panel, '--card-x', (Math.max(0, index - sequence) * stride).toFixed(2) + 'px');
    setVariable(panel, '--card-scale', (1 - clamp(sequence - index) * .10).toFixed(3));
  });
  setVariable(washes[0], '--wash-alpha', '1');
  setVariable(washes[1], '--wash-alpha', moveToSecond.toFixed(3));
  setVariable(washes[2], '--wash-alpha', moveToThird.toFixed(3));
  washes.forEach((wash, index) => {
    setVariable(wash, '--wash-x', ((index - sequence) * 18).toFixed(2) + 'px');
    setVariable(wash, '--wash-y', (-24 * progress).toFixed(2) + 'px');
    setVariable(wash, '--wash-scale', (1.04 + .10 * progress).toFixed(3));
  });
  selectPanel(Math.round(sequence));
}

function synchronizeMotion() {
  const lastSelection = Math.max(0, selectedPanel);
  lastHeroFrame = -1;
  lastStoryFrame = undefined;
  displayedScroll = undefined;
  storyPinned = canPinStory.matches;
  root.classList.toggle('has-movement', movement.matches);
  root.classList.toggle('has-story-motion', storyPinned);
  if (!movement.matches) {
    hero.style.removeProperty('--hero-lift');
    hero.style.removeProperty('--hero-scale');
  }
  approach.inert = false;
  leverSection.inert = false;
  selectedPanel = -1;
  selectPanel(lastSelection);
  requestScrollRender();
}

const linkedPanel = panels.findIndex((panel) => '#' + panel.id === location.hash);
selectPanel(Math.max(0, linkedPanel));
synchronizeMotion();
movement.addEventListener('change', synchronizeMotion);
canPinStory.addEventListener('change', synchronizeMotion);
window.addEventListener('scroll', requestScrollRender, { passive: true });
window.addEventListener('resize', requestScrollRender, { passive: true });

let navigationSerial = 0;

function navigateStory(hash, behavior, focus = false) {
  const step = panels.findIndex((item) => '#' + item.id === hash);
  if (hash !== '#ansatz' && hash !== '#leistungen' && step < 0) return false;
  const serial = ++navigationSerial;
  const destination = hash === '#ansatz' ? approachTitle : panels[Math.max(0, step)];
  if (!storyPinned) {
    if (step >= 0 || hash === '#leistungen') selectPanel(Math.max(0, step));
    if (focus && (step >= 0 || hash === '#leistungen')) {
      destination.focus({ preventScroll: true });
      destination.scrollIntoView({ block: 'center', behavior });
      return true;
    }
    return false;
  }
  const landmark = hash === '#ansatz' ? .147 : storyLandmarks[Math.max(0, step) + 1];
  jumpToStory(landmark, behavior);
  if (focus) {
    const { start, travel } = storyBounds();
    const end = start + travel * landmark;
    const deadline = performance.now() + 2000;
    function focusOnArrival(now) {
      if (serial !== navigationSerial || now > deadline) return;
      if (Math.abs(window.scrollY - end) < 2 && !destination.closest('[inert]')) {
        destination.focus({ preventScroll: true });
      } else {
        requestAnimationFrame(focusOnArrival);
      }
    }
    requestAnimationFrame(focusOnArrival);
  }
  return true;
}

function openSupport(hash) {
  const target = document.getElementById(hash.slice(1));
  const section = target?.closest('details.support-item');
  if (section) section.open = true;
}

document.addEventListener('click', (event) => {
  const link = event.target.closest('a[href^="#"]');
  if (!link || link.closest('#lever-tabs') || event.defaultPrevented ||
      event.button !== 0 || event.metaKey || event.ctrlKey || event.shiftKey || event.altKey) return;
  openSupport(link.hash);
  if (!navigateStory(link.hash, movement.matches && event.detail ? 'smooth' : 'instant', true)) return;
  event.preventDefault();
  if (location.hash !== link.hash) history.pushState(null, '', link.hash);
});
function restoreFragment() {
  if (!location.hash) return;
  openSupport(location.hash);
  navigateStory(location.hash, 'instant');
}
window.addEventListener('hashchange', restoreFragment);
window.addEventListener('pageshow', () => {
  restoreFragment();
  requestScrollRender();
});

// Reserve the real headline dimensions while temporary glyphs resolve into the approved text.
function prepareHeadline() {
  if (!movement.matches || window.scrollY > 20 || location.hash) return;
  const title = hero.querySelector('h1');
  const lines = [...title.children];
  title.setAttribute('aria-label', lines.map((line) => line.textContent).join(' '));
  const alphabet = 'aceimnorstuvz';
  const glyphs = [];
  const typed = lines.map((line) => {
    const content = line.textContent;
    const measure = document.createElement('span');
    const ink = document.createElement('span');
    measure.className = 'type-measure';
    ink.className = 'type-ink';
    measure.textContent = content;
    for (const token of content.split(/(\s+)/)) {
      if (!token.trim()) { ink.append(token); continue; }
      const word = document.createElement('span');
      word.className = 'decode-word';
      for (const letter of token) {
        const cell = document.createElement('span');
        cell.className = 'decode-cell';
        cell.dataset.letter = letter;
        const face = document.createElement('span');
        face.className = 'decode-face';
        cell.append(face);
        word.append(cell);
        glyphs.push({ face, letter });
      }
      ink.append(word);
    }
    line.className = 'type-line';
    line.setAttribute('aria-hidden', 'true');
    line.replaceChildren(measure, ink);
    return { ink, content };
  });
  let started;
  let lastTick = -1;
  function advance(now) {
    started ??= now;
    const elapsed = Math.max(0, now - started - 105);
    const resolved = Math.floor(elapsed / 28);
    const finish = !movement.matches || window.scrollY > 35 || resolved >= glyphs.length;
    if (finish) {
      for (const line of typed) line.ink.textContent = line.content;
      if (movement.matches) {
        const last = typed.at(-1).ink;
        last.classList.add('type-caret');
        window.setTimeout(() => last.classList.remove('type-caret'), 1500);
      }
      return;
    }
    const tick = Math.floor(elapsed / 55);
    if (tick !== lastTick) {
      lastTick = tick;
      glyphs.forEach(({ face, letter }, index) => {
        const appeared = elapsed > 0 && index < elapsed / 7;
        let visible = '';
        if (index < resolved) visible = letter;
        else if (appeared) {
          const glyph = alphabet[(index * 7 + tick * 3) % alphabet.length];
          visible = letter === letter.toUpperCase() ? glyph.toUpperCase() : glyph;
        }
        if (face.textContent !== visible) face.textContent = visible;
      });
    }
    requestAnimationFrame(advance);
  }
  requestAnimationFrame(advance);
}
prepareHeadline();

// Each crossing of the sampled height field becomes a segment of a contour line.
// Cache the geometry on resize, then bend the existing lines around the moving lens.
function buildContourLines(width, height) {
  const pitch = Math.max(11, Math.min(width, height) / 43);
  const columns = Math.ceil(width / pitch) + 4;
  const rows = Math.ceil(height / pitch) + 4;
  const heights = new Float32Array(columns * rows);
  for (let row = 0; row < rows; row += 1) {
    for (let col = 0; col < columns; col += 1) {
      const x = ((col - 1) * pitch - width * .60) / height;
      const y = (row - 1) * pitch / height;
      const ridge = .40 * Math.exp(-((x - .21) ** 2 / .075 + (y - .41) ** 2 / .045));
      const valley = .37 * Math.exp(-((x + .23) ** 2 / .055 + (y - .76) ** 2 / .048));
      heights[row * columns + col] = .53 * x - .41 * y + ridge - valley
        + .074 * Math.sin(y * 7.5 + x * 5) + .038 * Math.cos(x * 10 - y * 6);
    }
  }
  const segments = [];
  const spacing = .041;
  for (let row = 0; row < rows - 1; row += 1) {
    for (let col = 0; col < columns - 1; col += 1) {
      const index = row * columns + col;
      const z = [heights[index], heights[index + 1], heights[index + columns + 1], heights[index + columns]];
      const floor = Math.min(...z);
      const ceiling = Math.max(...z);
      const corners = [[col, row], [col + 1, row], [col + 1, row + 1], [col, row + 1]];
      for (let level = Math.ceil(floor / spacing) * spacing; level < ceiling; level += spacing) {
        for (let edge = 0; edge < 4; edge += 1) {
          const next = (edge + 1) % 4;
          if ((z[edge] < level) === (z[next] < level)) continue;
          const along = (level - z[edge]) / (z[next] - z[edge]);
          const x = corners[edge][0] + (corners[next][0] - corners[edge][0]) * along;
          const y = corners[edge][1] + (corners[next][1] - corners[edge][1]) * along;
          segments.push((x - 1) * pitch, (y - 1) * pitch);
        }
      }
    }
  }
  return new Float32Array(segments);
}

function installContourField(section) {
  const canvas = section.querySelector('.contour-field');
  const ctx = canvas.getContext('2d');
  if (!ctx) return;
  let width = 0;
  let height = 0;
  let segments;
  let ink;
  let visible = false;
  let frame = 0;
  let previous = 0;
  let clock = 0;
  let lastPaint = 0;
  let x = .5, y = .5, targetX = .5, targetY = .5;
  let layerX = .5, layerY = .5;
  let strength = 0, targetStrength = 0;
  const isHero = section === hero;

  function queue() {
    if (visible && movement.matches && !document.hidden && !frame) frame = requestAnimationFrame(paint);
  }
  function resize(widthNow, heightNow) {
    width = widthNow; height = heightNow;
    const density = Math.min(devicePixelRatio || 1, 1.5);
    canvas.width = Math.round(width * density);
    canvas.height = Math.round(height * density);
    ctx.setTransform(density, 0, 0, density, 0, 0);
    segments = buildContourLines(width, height);
    ink = ctx.createLinearGradient(0, 0, width, height * .25);
    ink.addColorStop(0, 'rgba(101,76,59,.046)');
    ink.addColorStop(.44, 'rgba(101,76,59,.065)');
    ink.addColorStop(1, 'rgba(93,62,44,.127)');
  }
  function paint(now) {
    frame = 0;
    if (!visible || !movement.matches || document.hidden) { previous = 0; return; }
    const dt = Math.min(50, previous ? now - previous : 16.67);
    previous = now;
    const response = 1 - Math.exp(-dt / 177);
    x += (targetX - x) * response;
    y += (targetY - y) * response;
    const layerResponse = 1 - Math.exp(-dt / 540);
    layerX += (targetX - layerX) * layerResponse;
    layerY += (targetY - layerY) * layerResponse;
    strength += (targetStrength - strength) * (1 - Math.exp(-dt / 140));
    const paused = root.classList.contains('motion-paused');
    if (!paused) clock += dt * .00025;
    const cw = canvas.clientWidth, ch = canvas.clientHeight;
    if (cw < 2 || ch < 2) return;
    if (cw !== width || ch !== height) resize(cw, ch);
    const px = x * width, py = y * height;
    setVariable(section, '--pointer-x', (100 * x).toFixed(2) + '%');
    setVariable(section, '--lens-x', px.toFixed(2) + 'px');
    setVariable(section, '--lens-y', py.toFixed(2) + 'px');
    setVariable(section, '--drift-x', ((layerX - .5) * 122 + Math.sin(clock * .21) * 7).toFixed(2) + 'px');
    setVariable(section, '--drift-y', ((layerY - .5) * 81 + Math.sin(clock * .29) * 6).toFixed(2) + 'px');
    if (now - lastPaint >= 30 || strength > .02) {
      const radius = Math.min(width, height) * .23;
      const radiusSquared = radius * radius;
      const driftX = Math.sin(clock * .52) * 3.8;
      const driftY = Math.cos(clock * .42) * 2.8;
      ctx.clearRect(0, 0, width, height);
      ctx.beginPath();
      for (let i = 0; i < segments.length; i += 2) {
        let sx = segments[i] + driftX;
        let sy = segments[i + 1] + driftY;
        if (strength > .002) {
          const dx = sx - px, dy = sy - py;
          const distance = (dx * dx + dy * dy) / radiusSquared;
          if (distance < 5) {
            const bend = Math.exp(-distance * 1.55) * .33 * strength;
            sx += (dx - dy * .25) * bend;
            sy += (dy + dx * .25) * bend;
          }
        }
        if (i % 4 === 0) ctx.moveTo(sx, sy);
        else ctx.lineTo(sx, sy);
      }
      ctx.strokeStyle = ink;
      ctx.lineWidth = .85;
      ctx.lineCap = 'round';
      ctx.stroke();
      lastPaint = now;
      section.classList.add('field-ready');
    }
    const settling = Math.abs(x - targetX) + Math.abs(y - targetY) + Math.abs(strength - targetStrength) + Math.abs(layerX - targetX) + Math.abs(layerY - targetY) > .002;
    if (!paused || settling) queue();
  }
  function clearPointer() {
    targetX = .5; targetY = .5; targetStrength = 0;
    section.classList.remove('has-pointer');
    queue();
  }
  section.addEventListener('pointermove', (event) => {
    if (!finePointer.matches || event.pointerType !== 'mouse') return;
    const rect = canvas.getBoundingClientRect();
    if (!rect.width || !rect.height) return;
    targetX = clamp((event.clientX - rect.left) / rect.width);
    targetY = clamp((event.clientY - rect.top) / rect.height);
    targetStrength = 1;
    section.classList.add('has-pointer');
    queue();
  }, { passive: true });
  section.addEventListener('pointerleave', clearPointer);
  finePointer.addEventListener('change', clearPointer);
  movement.addEventListener('change', () => {
    if (!movement.matches) {
      section.classList.remove('field-ready', 'has-pointer');
      section.style.removeProperty('--drift-x');
      section.style.removeProperty('--drift-y');
    }
    queue();
  });
  document.addEventListener('visibilitychange', queue);
  document.querySelector('.ribbon-toggle').addEventListener('click', queue);
  new ResizeObserver(queue).observe(section);
  new IntersectionObserver(([entry]) => {
    visible = entry.isIntersecting;
    if (!visible) { previous = 0; clearPointer(); }
    queue();
  }).observe(section);
}
installContourField(hero);
installContourField(leverSection);

const ribbon = document.querySelector('.proof-ribbon');
const ribbonControl = ribbon.querySelector('.ribbon-toggle');
const labelGroup = ribbon.querySelector('.ribbon-inner');
const labelRepeat = labelGroup.cloneNode(true);
labelRepeat.setAttribute('aria-hidden', 'true');
labelRepeat.dataset.repeat = '';
labelGroup.after(labelRepeat);

function updateRibbonControl() {
  ribbonControl.hidden = !movement.matches;
}
updateRibbonControl();
movement.addEventListener('change', updateRibbonControl);
ribbonControl.addEventListener('click', () => {
  const pause = root.classList.toggle('motion-paused');
  ribbonControl.setAttribute('aria-pressed', String(pause));
  ribbonControl.setAttribute('aria-label', pause ? 'Automatische Animationen fortsetzen' : 'Automatische Animationen pausieren');
  ribbonControl.firstElementChild.textContent = pause ? '▶' : 'Ⅱ';
});

const animatedSections = new IntersectionObserver((entries) => {
  for (const entry of entries) entry.target.classList.toggle('is-in-view', entry.isIntersecting);
}, { rootMargin: '80px' });
animatedSections.observe(hero);
animatedSections.observe(ribbon);
animatedSections.observe(document.querySelector('.contact'));
for (const link of document.querySelectorAll('[data-open]')) {
  const dialog = document.getElementById(link.dataset.open);
  link.setAttribute('aria-haspopup', 'dialog');
  link.setAttribute('aria-controls', dialog.id);
  link.addEventListener('click', (event) => {
    event.preventDefault();
    dialog.showModal();
  });
}

const caseArchive = document.querySelector('#case-archive');
const archiveTrigger = document.querySelector('.archive-trigger');
archiveTrigger.hidden = false;
archiveTrigger.addEventListener('click', () => caseArchive.showModal());

for (const form of document.querySelectorAll('.contact-form')) {
  const status = form.querySelector('.form-status');
  form.addEventListener('submit', (event) => {
    event.preventDefault();
    status.hidden = false;
  });
  form.addEventListener('input', () => {
    status.hidden = true;
  });
  form.querySelector('button[type="submit"]').disabled = false;
}
