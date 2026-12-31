import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import path from 'node:path';

const root = process.cwd();
const read = (rel) => fs.readFileSync(path.join(root, rel), 'utf8');

test('GitHub Pages config uses relative base path and main-only workflow', () => {
  const viteConfig = read('vite.config.js');
  assert.match(viteConfig, /base:\s*['"]\.\/['"]/);

  const workflow = read('.github/workflows/deploy.yml');
  assert.match(workflow, /branches:\s*\[main\]/);
  assert.doesNotMatch(workflow, /master/);
});

test('Page 1 (ArtPlayfield): mobile dock fits screen without horizontal clipping', () => {
  const jsx = read('src/components/ArtPlayfield.jsx');
  const css = read('src/index.css');

  // Must group style + dial + count in a row separate from toys
  assert.match(jsx, /className="dock-row"/);
  assert.match(jsx, /className="glass-cluster toys-cluster"/);

  // All 8 toys available
  ['🧶', '🎾', '🦋', '🐟', '🦴', '🫧', '🌸', '💗'].forEach((toy) => {
    assert.ok(jsx.includes(toy), `Expected toy ${toy} in ArtPlayfield`);
  });

  // Phone-friendly defaults
  assert.match(jsx, /window\.innerWidth < 640 \? 0\.82 : 1\.25/);
  assert.match(jsx, /window\.innerWidth < 640 \? 2 : 4/);

  // Mobile media query uses column layout with visible overflow (no offscreen scrolling needed)
  assert.match(css, /@media \(max-width: 700px\)[\s\S]*\.floating-tool-dock\s*\{[\s\S]*flex-direction:\s*column;/);
  assert.match(css, /@media \(max-width: 700px\)[\s\S]*\.floating-tool-dock\s*\{[\s\S]*overflow:\s*visible;/);
});

test('Page 2 (ReelsGallery): vertical swipe scrolling and zoom work cleanly on phones', () => {
  const jsx = read('src/components/ReelsGallery.jsx');
  const css = read('src/index.css');

  assert.match(jsx, /ZoomIn/);
  assert.match(jsx, /ZoomOut/);
  assert.match(jsx, /onClick=\{handleTap\}/);

  // Vertical snap scrolling must allow touch pan-y and prevent image from hijacking swipes
  assert.match(css, /\.reels-feed\s*\{[\s\S]*scroll-snap-type:\s*y mandatory;/);
  assert.match(css, /\.reels-feed\s*\{[\s\S]*touch-action:\s*pan-y;/);
  assert.match(css, /\.reels-feed\s*\{[\s\S]*overscroll-behavior-y:\s*contain;/);
  assert.match(css, /\.reel-media-wrap\s*\{[\s\S]*touch-action:\s*pan-y pinch-zoom;/);
  assert.match(css, /\.reel-img\s*\{[\s\S]*pointer-events:\s*none;/);
});

test('Page 3 (PhotoMosaic): peek toggle has no double-trigger and releases touch cleanly', () => {
  const jsx = read('src/components/PhotoMosaic.jsx');

  // Must support all 4 particle shapes + ghost underlay
  ['dot', 'tile', 'heart', 'diamond'].forEach((shape) => {
    assert.ok(jsx.includes(`id: '${shape}'`), `Expected mosaic shape ${shape}`);
  });
  assert.match(jsx, /ghostRef\.current/);

  // Peek button must use single onClick toggle, NOT conflicting onPointerDown + onClick
  const peekBtnMatch = jsx.match(/<button[\s\S]*?aria-label="Peek photo"[\s\S]*?>/);
  assert.ok(peekBtnMatch, 'Peek photo button must exist');
  assert.doesNotMatch(peekBtnMatch[0], /onPointerDown=/);
  assert.doesNotMatch(peekBtnMatch[0], /onPointerUp=/);
  assert.match(peekBtnMatch[0], /onClick=\{\(\) => setPeekPhoto/);

  // Must clean up pointer active state on pointerup/pointercancel
  assert.match(jsx, /pointercancel/);
  assert.match(jsx, /pointerup/);
  assert.match(jsx, /pointerRef\.current\.active = false/);

  // Mobile safe height
  assert.match(jsx, /const maxH = isMobile \? Math\.max\(220, H - 230\)/);
});

test('Mobile tap highlight blue flash is disabled globally', () => {
  const css = read('src/index.css');
  assert.match(css, /-webkit-tap-highlight-color:\s*transparent;/);
  assert.match(css, /user-select:\s*none;/);
});

test('Stats service uses active CORS-enabled counter API (not deprecated v1 CounterAPI)', () => {
  const stats = read('src/services/statsService.js');
  assert.doesNotMatch(stats, /api\.counterapi\.dev\/v1/);
  assert.match(stats, /countapi\.mileshilliard\.com\/api\/v1/);
});

test('DreamyPostcard supports Send-a-Hug share links and keeps all existing modes', () => {
  const app = read('src/App.jsx');
  const card = read('src/components/DreamyPostcard.jsx');
  assert.match(app, /useState\('postcard'\)/);
  ['DreamyPostcard', 'CozyRoom', 'ArtPlayfield', 'ReelsGallery', 'PhotoMosaic'].forEach((comp) => {
    assert.ok(app.includes(comp), `Expected ${comp} in App.jsx`);
  });
  assert.match(card, /url\.searchParams\.set\('hug'/);
  assert.match(card, /downloadPetPostcard/);
});

test('CozyRoom includes snacks, visitors, weather toggle, decor, and care check-ins', () => {
  const room = read('src/components/CozyRoom.jsx');
  assert.match(room, /SNACKS/);
  assert.match(room, /VISITORS/);
  assert.match(room, /DECOR_ITEMS/);
  assert.match(room, /CARE_CHECKS/);
  assert.match(room, /toggleWeather/);
});

test('Sound mixer popover provides purr, rain, and chimes controls', () => {
  const app = read('src/App.jsx');
  assert.match(app, /mini-mixer-popover/);
  assert.match(app, /updateChannel\('purr'/);
  assert.match(app, /updateChannel\('rain'/);
  assert.match(app, /updateChannel\('chimes'/);
});

test('Production build output uses bundled relative assets (never raw /src/main.jsx)', () => {
  const distIndex = read('dist/index.html');
  assert.doesNotMatch(distIndex, /\/src\/main\.jsx/);
  assert.match(distIndex, /\.\/assets\//);
});
