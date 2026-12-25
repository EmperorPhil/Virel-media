// Your files, listed by section
const MEDIA = {
  events:      ["media/event-1.mp4", "media/event-2.mp4", "media/event-3.mp4", "media/event-4.mp4", "media/event-5.mp4"],
  weddings:    ["media/wedding-1.jpg", "media/wedding-2.jpg", "media/wedding-3.jpg", "media/wedding-4.jpg"],
  photography: ["media/photo-1.jpg", "media/photo-2.jpg", "media/photo-3.jpg", "media/photo-4.jpg", "media/photo-5.jpg"],
  short:       ["media/short-1.mp4", "media/short-2.mp4", "media/short-3.mp4", "media/short-4.mp4", "media/short-5.mp4"],
  design:      ["media/design-1.jpg", "media/design-2.jpg", "media/design-3.jpg", "media/design-4.jpg", "media/design-5.jpg"]
};
const NAMES = {events:"Events",weddings:"Wedding",photography:"Photography",short:"Short form",design:"Design"};
const $ = s => document.querySelector(s), $$ = s => [...document.querySelectorAll(s)];
const view = $('#view'), stage = $('#view div');
function media(src, full) {
  const video = /\.(mp4|webm|mov)$/i.test(src), el = document.createElement(video ? 'video' : 'img');
  el.src = src;
  if (video) { el.controls = full; el.autoplay = full; el.muted = !full; el.playsInline = true; el.preload = full ? 'auto' : 'none'; el.poster = src.replace(/\.\w+$/, '-poster.jpg'); }
  else el.alt = '';
  return el;
}
for (const [group, files] of Object.entries(MEDIA)) files.forEach((src, i) => {
  const tile = document.createElement('button'), label = `${NAMES[group]} ${i + 1}`;
  tile.className = 'tile'; tile.dataset.group = group; tile.setAttribute('aria-label', label);
  if (src) {
    const m = media(src, false); tile.append(m);
    // Show wide videos in full instead of cropping them
    const shape = new Image();
    shape.onload = () => { if (shape.width > shape.height) tile.classList.add('wide'); };
    shape.src = m.tagName === 'VIDEO' ? m.poster : src;
    if (m.tagName === 'VIDEO') {
      m.loop = true; tile.classList.add('video');
      const play = () => m.play().catch(() => {}), stop = () => { m.pause(); m.currentTime = 0; };
      tile.addEventListener('pointerenter', e => e.pointerType === 'mouse' && play());
      tile.addEventListener('pointerleave', stop);
      tile.addEventListener('focus', play); tile.addEventListener('blur', stop);
    }
    tile.onclick = () => { $$('.tile video').forEach(v => v.pause());
      const big = media(src, true); stage.replaceChildren(big); view.showModal();
      if (big.play) big.play().catch(() => {}); }; }
  else tile.textContent = label;
  $(group === 'design' ? '#designs' : '#work').append(tile);
});
$('#close').onclick = () => view.close();
view.onclose = () => stage.replaceChildren();
function filter(f) {
  $$('[data-f]').forEach(b => b.setAttribute('aria-pressed', b.dataset.f === f));
  $$('#work .tile').forEach(t => t.hidden = f !== 'all' && t.dataset.group !== f);
}
$$('[data-f]').forEach(b => b.onclick = () => filter(b.dataset.f));
$$('[data-go]').forEach(a => a.addEventListener('click', () => a.dataset.go !== 'design' && filter(a.dataset.go)));
const menu = $('#menu'), nav = $('#nav');
menu.onclick = () => menu.setAttribute('aria-expanded', nav.classList.toggle('open'));
nav.onclick = () => { nav.classList.remove('open'); menu.setAttribute('aria-expanded', false); };
const spy = new IntersectionObserver(es => es.forEach(e => e.isIntersecting &&
  $$('#nav a:not(.btn)').forEach(a => a.classList.toggle('on', a.hash === '#' + e.target.id))), {rootMargin: '-45% 0px -50%'});
$$('section').forEach(s => spy.observe(s));
$('#form').onsubmit = async e => {
  e.preventDefault();
  const form = e.target, d = new FormData(form), btn = form.querySelector('button'), status = $('#status');
  const service = d.get('s'), subject = service + ' enquiry';
  btn.disabled = true; status.textContent = 'Sending…';
  try {
    const res = await fetch('https://formsubmit.co/ajax/simply.virel@gmail.com', {
      method: 'POST',
      headers: {'Content-Type': 'application/json', Accept: 'application/json'},
      body: JSON.stringify({name: d.get('n'), email: d.get('e'), service, message: d.get('m'), _subject: subject, _template: 'table'})
    });
    const out = await res.json();
    if (!res.ok || String(out.success) !== 'true') throw new Error(out.message);
    form.reset(); status.textContent = 'Thank you. Your message has been sent.';
  } catch {
    status.innerHTML = 'The message could not be sent from here. ';
    const link = document.createElement('a');
    link.href = 'mailto:simply.virel@gmail.com?subject=' + encodeURIComponent(subject) + '&body=' + encodeURIComponent(`${d.get('m')}\n\n${d.get('n')}\n${d.get('e')}`);
    link.textContent = 'Send it with your email app instead.'; link.style.textDecoration = 'underline';
    status.append(link);
  }
  btn.disabled = false;
};

// Scroll story: pick the scene from how far the visitor has scrolled
const story = $('#home'), stageEl = $('#home .stage');
function setScene() {
  const run = story.offsetHeight - stageEl.offsetHeight;
  const p = run > 0 ? Math.min(Math.max(-story.getBoundingClientRect().top / run, 0), 1) : 0;
  story.dataset.scene = Math.min(2, Math.floor(p * 3));
}
story.dataset.scene = '';
requestAnimationFrame(() => requestAnimationFrame(setScene));
addEventListener('scroll', setScene, {passive: true});
addEventListener('resize', setScene);

// Living background: light particles, plus a ring and camera that travel with the scroll
const calm = matchMedia('(prefers-reduced-motion: reduce)').matches;
const sky = $('#sky'), g = sky.getContext('2d'), orb = $('#orb'), cam = $('#cam'), bar = $('#bar');
// x and y are screen offsets (% of width and height), s is size, o is opacity
const POSE = {
  home0: {cx: 20, cy: 0, s: 1, o: 1, rx: 20, ry: -4, rs: 1},
  home1: {cx: 25, cy: 4, s: 1.2, o: 1, rx: 42, ry: 0, rs: 1.4},
  home2: {cx: 18, cy: 10, s: 1.4, o: 1, rx: 30, ry: -22, rs: .85},
  services: {cx: -36, cy: 8, s: .9, o: .28, rx: 34, ry: -18, rs: 1.1},
  portfolio: {cx: 36, cy: -5, s: 1.1, o: .22, rx: -36, ry: 12, rs: 1.3},
  'graphic-design': {cx: -32, cy: 0, s: 1.25, o: .22, rx: 32, ry: 18, rs: .9},
  contact: {cx: 0, cy: 0, s: 1.6, o: .2, rx: 0, ry: 0, rs: 1.5}
};
let W, H, mx = 0, my = 0, now = {...POSE.home0};
const dots = Array.from({length: innerWidth < 700 ? 35 : 80}, () => ({x: Math.random(), y: Math.random(), z: .2 + Math.random()}));
function size() { W = sky.width = innerWidth; H = sky.height = innerHeight; }
size(); addEventListener('resize', () => { size(); if (calm) frame(0); });
addEventListener('pointermove', e => { mx = e.clientX / W - .5; my = e.clientY / H - .5; });
function pose() {
  let key = 'home' + (story.dataset.scene || 0);
  $$('section:not(#home)').forEach(s => { if (s.getBoundingClientRect().top < H * .55) key = s.id; });
  return POSE[key];
}
function frame(t) {
  const want = pose(), narrow = W < 700;
  for (const k in now) now[k] += (want[k] - now[k]) * (calm ? 1 : .045);
  const x = narrow ? .3 : 1, o = narrow ? now.o * .7 : now.o;
  cam.style.transform = `translate(-50%,-50%) translate(${now.cx * x + mx * 2}vw, ${now.cy + my * 2}vh) scale(${now.s})`;
  cam.style.opacity = o;
  orb.style.transform = `translate(-50%,-50%) translate(${now.rx * x - mx * 3}vw, ${now.ry - my * 3}vh) scale(${now.rs})`;
  g.clearRect(0, 0, W, H);
  for (const d of dots) {
    const px = ((d.x * W + mx * 60 * d.z) % W + W) % W;
    const py = (((d.y * H - scrollY * d.z * .25 - t * .012 * d.z) % H) + H) % H;
    g.fillStyle = `rgba(140,185,255,${d.z * .45})`;
    g.beginPath(); g.arc(px, py, d.z * 2.2, 0, 7); g.fill();
  }
  bar.style.transform = `scaleX(${scrollY / Math.max(1, document.body.scrollHeight - H)})`;
  if (!calm) requestAnimationFrame(frame);
}
requestAnimationFrame(frame);
if (calm) addEventListener('scroll', () => frame(0), {passive: true});

// Headings and cards rise into place, and cards tilt towards the pointer
if (!calm) {
  const show = new IntersectionObserver(es => es.forEach(e => {
    if (e.isIntersecting) { e.target.classList.add('in'); show.unobserve(e.target); }
  }), {threshold: .15});
  $$('section:not(#home) h2, section:not(#home) > p, .card, .tile, #form, .contact > img').forEach((el, i) => {
    el.classList.add('rise'); el.style.setProperty('--d', (i % 5) * 90 + 'ms'); show.observe(el);
  });
  $$('.card, .tile').forEach(el => {
    el.addEventListener('pointermove', e => {
      if (e.pointerType !== 'mouse') return;
      const r = el.getBoundingClientRect(), x = (e.clientX - r.left) / r.width - .5, y = (e.clientY - r.top) / r.height - .5;
      el.style.transform = `perspective(700px) rotateY(${x * 12}deg) rotateX(${-y * 12}deg) translateY(-4px)`;
    });
    el.addEventListener('pointerleave', () => el.style.transform = '');
  });
}

// Tapping the dark area around the media also closes the viewer
stage.addEventListener('click', e => e.target === stage && view.close());
