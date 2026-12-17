export function installCharacterWaves(hero) {
  const canvas = document.createElement('canvas');
  canvas.className = 'character-waves';
  canvas.setAttribute('aria-hidden', 'true');
  hero.querySelector('.hero-visual').append(canvas);
  const context = canvas.getContext('2d');
  const reduced = matchMedia('(prefers-reduced-motion: reduce)');
  const alphabet = '0123456789abcdefghijklmnopqrstuvwxyz~≈+·';
  const marks = [];
  const waves = [];
  let pointer = null;
  let frame = 0;
  let lastDraw = 0;
  let width, height, step, line;

  function resize() {
    width = hero.clientWidth;
    height = hero.clientHeight;
    const scale = Math.min(devicePixelRatio, 2);
    canvas.width = width * scale;
    canvas.height = height * scale;
    context.setTransform(scale, 0, 0, scale, 0, 0);
    step = width < 760 ? 7 : 8;
    line = width < 760 ? 13 : 15;
    context.font = '600 ' + (line - 3) + 'px Consolas, monospace';
    context.textBaseline = 'middle';
    marks.length = 0;
    for (let y = line / 2; y < height; y += line) {
      for (let x = 0; x < width; x += step) {
        marks.push({x, y, strength: .28 + Math.random() * .6, seed: Math.floor(Math.random() * 1000)});
      }
    }
    lastDraw = 0;
    requestDraw();
  }

  function requestDraw() {
    if (!frame && !reduced.matches && !document.hidden) frame = requestAnimationFrame(draw);
  }
  function draw(now) {
    frame = 0;
    if (now - lastDraw < 32) return requestDraw();
    lastDraw = now;
    context.clearRect(0, 0, width, height);
    if (reduced.matches) return;
    while (waves.length && now - waves[0].time > 1550) waves.shift();
    const radius = Math.min(205, width * .29);
    context.save();

    for (const mark of marks) {
      const {x, y, seed} = mark;
      let glow = 0;
      if (pointer) {
        const distance = ((x - pointer.x) ** 2 + (y - pointer.y) ** 2) / (radius * radius);
        glow = Math.max(0, 1 - distance) ** 2;
      }
      let surge = 0;
      for (const wave of waves) {
        const age = (now - wave.time) / 1550;
        const offset = Math.sqrt((x - wave.x) ** 2 + (y - wave.y) ** 2) - wave.travel * age;
        const band = Math.max(0, 1 - Math.abs(offset) / (offset > 0 ? 48 : 145));
        surge = Math.max(surge, band * (1 - age * age));
      }
      const light = Math.max(glow * .8, surge);
      if (light < .018) continue;
      context.fillStyle = surge > .22 || seed % 5 === 0 ? '#be6734' : '#513a28';
      context.globalAlpha = light * mark.strength;
      const change = Math.floor((now + seed) / (110 + seed % 180));
      context.fillText(alphabet[(seed + change * 7) % alphabet.length], x, y);
    }
    context.restore();
    if (waves.length) requestDraw();
  }
  function position(event) {
    const box = hero.getBoundingClientRect();
    return {x: event.clientX - box.left, y: event.clientY - box.top};
  }
  hero.addEventListener('pointermove', event => {
    if (event.pointerType === 'touch' || reduced.matches) return;
    pointer = position(event);
    requestDraw();
  });
  function clearPointer() {
    pointer = null;
    requestDraw();
  }
  hero.addEventListener('pointerleave', clearPointer);
  hero.addEventListener('pointercancel', clearPointer);
  hero.addEventListener('click', event => {
    if (reduced.matches || event.target.closest('button,a:not(.doorway)')) return;
    const {x, y} = position(event);
    const travel = Math.hypot(Math.max(x, width - x), Math.max(y, height - y));
    waves.push({x, y, travel, time: performance.now()});
    if (waves.length > 3) waves.shift();
    requestDraw();
  });
  function reset() {
    waves.length = 0;
    pointer = null;
    context.clearRect(0, 0, width, height);
  }
  reduced.addEventListener('change', reset);
  document.addEventListener('visibilitychange', reset);
  new IntersectionObserver(([entry]) => { if (!entry.isIntersecting) reset(); }).observe(hero);
  const observer = new ResizeObserver(resize);
  observer.observe(hero);
  observer.observe(hero.querySelector('h1'));
  hero.querySelector('#language-toggle').addEventListener('click', () => requestAnimationFrame(resize));
  resize();
}
