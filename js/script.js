const reduce = matchMedia('(prefers-reduced-motion: reduce)').matches;
const clamp = (x, a = 0, b = 1) => Math.min(b, Math.max(a, x));

const bgVideo = document.getElementById('bgVideo');
const heroIntro = document.getElementById('heroIntro');
if (bgVideo) bgVideo.play().catch(() => {});
// ---------- Loading icon ----------
const preloader = document.getElementById('preloader');
let ready = reduce, heroStart = 0;

if (reduce) {
    if (preloader) preloader.classList.add('done');
    document.body.classList.remove('loading');
} else {
    const finishPre = () => {
        if (ready) return;
        if (preloader) preloader.classList.add('done');
        document.body.classList.remove('loading');
        ready = true;
        heroStart = performance.now() * 0.001;
        if (bgVideo) bgVideo.play().catch(() => {});
    };
    if (document.readyState === 'complete') setTimeout(finishPre, 650);
    else {
        addEventListener('load', () => setTimeout(finishPre, 550), { once: true });
        setTimeout(finishPre, 1400);
    }
}

// ---------- Works: hover preview, click to zoom in ----------
document.querySelectorAll('.work video').forEach(v => {
    const card = v.closest('.work');
    card.addEventListener('mouseenter', () => v.play().catch(() => {}));
    card.addEventListener('mouseleave', () => { v.pause(); v.currentTime = 0.5; });
});
const modal = document.getElementById('modal'), body = document.getElementById('modalBody'), title = document.getElementById('modalTitle');
function openWork(card) {
    title.textContent = card.dataset.title;
    body.innerHTML = '';
    let el;
    if (card.dataset.type === 'video') { el = document.createElement('video'); el.controls = true; el.autoplay = true; el.loop = true; el.playsInline = true; }
    else { el = document.createElement('img'); el.alt = card.dataset.title; }
    el.src = card.dataset.src;
    body.appendChild(el);
    const note = card.querySelector('.note, .caption span');
    if (note) { const p = document.createElement('p'); p.textContent = note.textContent; body.appendChild(p); }
    const tags = card.querySelector('.work-tags');
    if (tags) { const t = tags.cloneNode(true); t.className = 'modal-tags'; body.appendChild(t); }
    modal.classList.add('open');
}
function closeWork() {
    modal.classList.remove('open');
    const v = body.querySelector('video');
    if (v) { v.pause(); v.removeAttribute('src'); v.load(); }
}
document.querySelectorAll('.work,.ex-btn[data-src]').forEach(w => w.addEventListener('click', e => {
    e.stopPropagation();
    openWork(w);
}));
document.querySelectorAll('.mini-toggle').forEach(btn => btn.addEventListener('click', e => {
    e.stopPropagation();
    const box = document.getElementById(btn.dataset.demo);
    if (box) box.classList.toggle('alt');
}));
document.getElementById('modalClose').addEventListener('click', closeWork);
modal.addEventListener('click', e => { if (e.target === modal) closeWork(); });
addEventListener('keydown', e => { if (e.key === 'Escape') closeWork(); });

// ---------- Typing as you scroll ----------
// Every heading and paragraph is split into words. Scrolling decides how many words should be typed,
// and the words appear one at a time, at a steady typing speed, until they catch up.
const SELECTOR = 'h1,h2,h3,h4,p,.timeline strong,.tl-meta,.info strong,.tour-points strong';
const items = [...document.querySelectorAll(SELECTOR)]
    .filter(el => !el.closest('.gh-side,.btn,.ex-btn,.svc-tags,form,.socials') && !el.querySelector('h1,h2,h3,h4,p'))
    .map(el => ({ el, words: wrapWords(el), shown: 0, count: 0, prevCount: 0, top: 0, h: 0, hero: !!el.closest('#home'), light: !!el.closest('.scene.light'), t0: 0, heading: el.matches('h1,h2,h3,h4') }))
    .filter(it => it.words.length);

function wrapWords(el) {
    const words = [];
    (function walk(node) {
        [...node.childNodes].forEach(n => {
            if (n.nodeType === 3) {
                const frag = document.createDocumentFragment();
                n.textContent.split(/(\s+)/).forEach(part => {
                    if (!part) return;
                    if (/^\s+$/.test(part)) { frag.append(part); return; }
                    const s = document.createElement('span'); s.className = 'w'; s.textContent = part; frag.append(s); words.push(s);
                });
                n.replaceWith(frag);
            } else if (n.nodeType === 1 && !['I', 'SVG', 'BR'].includes(n.tagName)) walk(n);
        });
    })(el);
    return words;
}

// The first screen types itself cleanly top-to-bottom
let clock = 0.15;
items.filter(it => it.hero).forEach(it => { it.t0 = clock; clock += Math.min(0.45, it.words.length / 22 + 0.1); });

// ---------- Focus passages: stay in the middle, CapCut-style right->center & left->center transitions ----------
const focusBoxes = [...document.querySelectorAll('.focus')].map((el, idx) => {
    const card = el.querySelector('.focus-card');
    const paras = [...card.querySelectorAll('.text')];
    const mine = items.filter(it => card.contains(it.el));
    let off = 0; mine.forEach(it => { it.off = off; off += it.words.length; });
    const F = { el, card, paras, W: off, f: 0, enter: 0, idx };
    mine.forEach(it => it.focus = F);
    return F;
});
function pageTop(el) { let y = 0; for (let e = el; e; e = e.offsetParent) y += e.offsetTop; return y; }
function measure() {
    [...items, ...blocks].forEach(it => {
        const targetEl = it.focus ? it.focus.el : (it.el.matches('.gh-side') && it.el.parentElement ? it.el.parentElement : it.el);
        it.top = pageTop(targetEl);
        it.h = it.el.offsetHeight;
    });
    let rowTop = -9999, col = 0;
    blocks.slice().sort((a, b) => a.top - b.top).forEach(b => {
        if (b.el.matches('.gh-side')) { b.stagger = 0; return; }
        if (Math.abs(b.top - rowTop) < 28) col++;
        else { rowTop = b.top; col = 0; }
        b.stagger = Math.min(col, 4) * 0.08;
    });
}
addEventListener('load', measure);
addEventListener('resize', measure);
if (document.fonts) document.fonts.ready.then(measure);
if ('ResizeObserver' in window) new ResizeObserver(measure).observe(document.body);

function setCount(it, c) {
    if (c === it.count) return;
    const lo = Math.min(c, it.count), hi = Math.max(c, it.count);
    for (let i = lo; i < hi; i++) it.words[i].classList.toggle('on', i < c);
    it.count = c;
}

// ---------- Everything that is not text builds smoothly like architectural construction ----------
const ease = u => 1 - Math.pow(1 - u, 3);
const BLOCKS = '.gh-side,.stats>div,.card,.info>div,.contact-meta>div,.work,.tour-nav,.work-filter,.form,.actions,.socials,.scroll-cue';
const blockEls = [...document.querySelectorAll(BLOCKS)];
let heroBlocks = 0;
const blocks = blockEls.filter(el => !blockEls.some(o => o !== el && o.contains(el)))      // outermost pieces only
    .map((el, idx) => ({ el, idx, p: 0, shown: -1, top: 0, h: 0, stagger: 0, hero: !!el.closest('#home'), light: !!el.closest('.scene.light'), stat: el.matches('.stats>div'), t0: 0, built: false, lock: 0, canMove: !el.matches('.scroll-cue') }));
let statIdx = 0;
blocks.filter(b => b.hero).forEach(b => {
    b.t0 = b.stat ? 0.24 + 0.16 * statIdx++ : 0.2 + 0.12 * heroBlocks++;
});
items.forEach(it => {
    if (!it.focus && !it.hero) it.block = blocks.find(b => b.el.contains(it.el)) || null;
});
const BUILD_START = 0.14, BUILD_END = 0.94;
function paintBlock(b) {
    if (b.p === b.shown) return;
    b.shown = b.p;
    const el = b.el;
    if (b.p >= 0.998) {
        if (!b.built && !reduce) { b.built = true; b.lock = 1; }
        el.style.clipPath = '';
        el.style.opacity = '';
        if (b.canMove) { el.style.translate = ''; el.style.scale = ''; }
        el.style.removeProperty('--fill');
        el.classList.remove('blk');
        return;
    }
    if (b.p < 0.85) b.built = false;
    const u = ease(clamp((b.p - BUILD_START) / (BUILD_END - BUILD_START)));
    const fill = ease(clamp((b.p - 0.3) / 0.7));
    const cutTop = ((1 - u) * 100).toFixed(2) + '%';
    el.classList.add('blk');
    el.style.clipPath = `inset(${cutTop} 0 0 0 round 14px)`;
    el.style.opacity = ease(clamp(b.p / 0.32)).toFixed(3);
    if (b.canMove) {
        el.style.translate = `0 ${((1 - u) * 18).toFixed(1)}px`;
        el.style.scale = (0.95 + 0.05 * u).toFixed(4);
    }
    el.style.setProperty('--fill', fill.toFixed(3));
}
if (!reduce) {
    blocks.forEach(b => paintBlock(b));
    const stopObs = new IntersectionObserver((entries, ob) => entries.forEach(e => {
        if (!e.isIntersecting) return;
        e.target.classList.remove('wait');
        ob.unobserve(e.target);
    }), { threshold: 0.08 });
    document.querySelectorAll('.tour-stop').forEach(s => { s.classList.add('wait'); stopObs.observe(s); });
}
measure();

// ---------- Smooth construction assembly + winding background road & bus ----------
const roadStory = document.getElementById('roadStory');
const roadCv = document.getElementById('roadBg'), roadCtx = roadCv ? roadCv.getContext('2d') : null;
const fx = document.getElementById('fx'), fxc = fx.getContext('2d');
let dpr = 1;
const resizeFx = () => {
    dpr = Math.min(window.devicePixelRatio || 1, 2);
    if (fx) {
        fx.width = Math.floor(innerWidth * dpr);
        fx.height = Math.floor(innerHeight * dpr);
        fxc.setTransform(dpr, 0, 0, dpr, 0, 0);
    }
    if (roadCv && roadCtx) {
        const rw = roadCv.clientWidth || innerWidth;
        roadCv.width = Math.floor(rw * dpr);
        roadCv.height = Math.floor(innerHeight * dpr);
        roadCtx.setTransform(dpr, 0, 0, dpr, 0, 0);
    }
};
resizeFx(); addEventListener('resize', resizeFx);
const spark = [];
const journeyScene = document.getElementById('journey');

const ROAD_YEARS = [
    { u: 1 / 12, year: '2010', tag: 'Elementary' },
    { u: 3 / 12, year: '2018', tag: 'Junior High' },
    { u: 5 / 12, year: '2020', tag: 'Senior High' },
    { u: 7 / 12, year: '2024', tag: 'OJT Intern' },
    { u: 9 / 12, year: '2025', tag: 'Freelance' },
    { u: 11 / 12, year: '2026+', tag: '3rd Yr IT' }
];
let busScroll = 0;

function rr(ctx, x, y, w, h, r) {
    if (ctx.roundRect) { ctx.beginPath(); ctx.roundRect(x, y, w, h, r); return; }
    ctx.beginPath();
    ctx.moveTo(x + r, y);
    ctx.arcTo(x + w, y, x + w, y + h, r);
    ctx.arcTo(x + w, y + h, x, y + h, r);
    ctx.arcTo(x, y + h, x, y, r);
    ctx.arcTo(x, y, x + w, y, r);
    ctx.closePath();
}

function roadX(u, w) {
    const amp = w < 760 ? w * 0.24 : w * 0.19;
    return w * 0.5 + Math.sin((u * 6 - 1) * Math.PI) * amp;
}

function drawRoadBus(vh) {
    if (!roadCtx || !roadStory) return;
    const sr = roadStory.getBoundingClientRect();
    const w = roadCv.clientWidth || sr.width || innerWidth;
    if (sr.bottom <= -40 || sr.top >= vh + 40) {
        roadCtx.clearRect(0, 0, w, vh);
        return;
    }

    const startY = 16;
    const endY = Math.max(startY + 200, sr.height - 16);
    const spanY = Math.max(1, endY - startY);
    const targetFrac = clamp((vh * 0.52 - (sr.top + startY)) / spanY);
    busScroll = reduce ? targetFrac : busScroll + (targetFrac - busScroll) * 0.14;

    roadCtx.clearRect(0, 0, w, vh);

    const cvTop = roadCv.getBoundingClientRect().top;
    const isLight = !!(journeyScene && journeyScene.classList.contains('light'));
    const localMin = Math.max(startY, -sr.top - 60);
    const localMax = Math.min(endY, -sr.top + vh + 60);
    if (localMax <= localMin) return;

    const pts = [];
    const stepPx = 12;
    for (let ly = localMin; ly <= localMax; ly += stepPx) {
        const u = clamp((ly - startY) / spanY);
        pts.push({ x: roadX(u, w), y: sr.top + ly - cvTop, u });
    }
    const uEnd = clamp((localMax - startY) / spanY);
    pts.push({ x: roadX(uEnd, w), y: sr.top + localMax - cvTop, u: uEnd });
    if (pts.length < 2) return;

    const tracePath = (list) => {
        roadCtx.beginPath();
        roadCtx.moveTo(list[0].x, list[0].y);
        for (let i = 1; i < list.length; i++) roadCtx.lineTo(list[i].x, list[i].y);
    };

    roadCtx.save();
    roadCtx.lineCap = 'round';
    roadCtx.lineJoin = 'round';

    // 1. Soft roadbed halo & outer curbs
    tracePath(pts);
    roadCtx.strokeStyle = isLight ? 'rgba(79, 91, 213, 0.1)' : 'rgba(140, 155, 255, 0.12)';
    roadCtx.lineWidth = w < 640 ? 40 : 54;
    roadCtx.stroke();

    tracePath(pts);
    roadCtx.strokeStyle = isLight ? 'rgba(100, 116, 139, 0.35)' : 'rgba(140, 155, 255, 0.28)';
    roadCtx.lineWidth = w < 640 ? 30 : 40;
    roadCtx.stroke();

    // 2. Asphalt road surface (dark asphalt on white background so the road pops cleanly)
    tracePath(pts);
    roadCtx.strokeStyle = isLight ? 'rgba(20, 26, 38, 0.88)' : 'rgba(20, 24, 33, 0.84)';
    roadCtx.lineWidth = w < 640 ? 26 : 36;
    roadCtx.stroke();

    // 3. Illuminated traveled road stripe behind the bus
    const traveledPts = pts.filter(p => p.u <= busScroll + 0.008);
    if (traveledPts.length >= 2) {
        tracePath(traveledPts);
        roadCtx.strokeStyle = isLight ? 'rgba(79, 91, 213, 0.34)' : 'rgba(140, 155, 255, 0.18)';
        roadCtx.lineWidth = w < 640 ? 18 : 24;
        roadCtx.stroke();
    }

    // 4. Center dashed road lane markings
    tracePath(pts);
    roadCtx.setLineDash([14, 14]);
    roadCtx.strokeStyle = isLight ? 'rgba(251, 191, 36, 0.85)' : 'rgba(251, 191, 36, 0.55)';
    roadCtx.lineWidth = 2;
    roadCtx.stroke();
    roadCtx.setLineDash([]);

    // 5. Year milestone signs along the road
    ROAD_YEARS.forEach(m => {
        const my = sr.top + startY + m.u * spanY - cvTop;
        if (my < -50 || my > vh + 50) return;
        const mx = roadX(m.u, w);
        const passed = busScroll >= m.u - 0.03;
        const active = Math.abs(busScroll - m.u) < 0.07;

        // Roadside stop marker dot
        roadCtx.beginPath();
        roadCtx.arc(mx, my, active ? 6 : 4.5, 0, Math.PI * 2);
        roadCtx.fillStyle = passed ? (isLight ? '#4f5bd5' : '#8c9bff') : (isLight ? '#94a3b8' : '#3a4254');
        roadCtx.fill();
        if (active) {
            roadCtx.beginPath();
            roadCtx.arc(mx, my, 11, 0, Math.PI * 2);
            roadCtx.strokeStyle = isLight ? 'rgba(79, 91, 213, 0.45)' : 'rgba(140, 155, 255, 0.5)';
            roadCtx.lineWidth = 1.5;
            roadCtx.stroke();
        }

        // Year pill on the outer curve side (opposite the sentence card)
        const dirSide = mx < w * 0.5 ? -1 : 1;
        const labelText = `${m.year} · ${m.tag}`;
        roadCtx.font = '600 11px Inter, system-ui, sans-serif';
        const tw = roadCtx.measureText(labelText).width;
        const pw = tw + 18, ph = 24;
        const px = mx + dirSide * 26 + (dirSide < 0 ? -pw : 0);
        const py = my - ph / 2;
        if (w < 760) return;

        // Signpost arm
        roadCtx.beginPath();
        roadCtx.moveTo(mx + dirSide * 6, my);
        roadCtx.lineTo(mx + dirSide * 26, my);
        roadCtx.strokeStyle = passed ? 'rgba(140, 155, 255, 0.55)' : 'rgba(143, 151, 168, 0.28)';
        roadCtx.lineWidth = 1.2;
        roadCtx.stroke();

        // Signpost pill
        rr(roadCtx, px, py, pw, ph, 12);
        roadCtx.fillStyle = isLight ? 'rgba(242, 236, 223, 0.92)' : 'rgba(22, 26, 33, 0.86)';
        roadCtx.fill();
        roadCtx.strokeStyle = active ? (isLight ? '#434ec4' : '#8c9bff') : (passed ? 'rgba(67, 78, 196, 0.42)' : 'rgba(143, 151, 168, 0.28)');
        roadCtx.lineWidth = active ? 1.5 : 1;
        roadCtx.stroke();

        roadCtx.fillStyle = active ? (isLight ? '#434ec4' : '#ffffff') : (passed ? (isLight ? '#221e18' : '#dcdfe8') : (isLight ? '#5e564a' : '#8f97a8'));
        roadCtx.textBaseline = 'middle';
        roadCtx.fillText(labelText, px + 9, my + 0.5);
    });

    // 6. Animated bus riding along the road
    const bx = roadX(busScroll, w);
    const by = sr.top + startY + busScroll * spanY - cvTop;
    const du = 0.004;
    const uNext = clamp(busScroll + du), uPrev = clamp(busScroll - du);
    const dx = roadX(uNext, w) - roadX(uPrev, w);
    const dy = (uNext - uPrev) * spanY;
    const ang = Math.atan2(dy, dx);

    roadCtx.translate(bx, by);
    roadCtx.rotate(ang);

    // Headlight beam cones
    const beam = roadCtx.createLinearGradient(16, 0, 72, 0);
    beam.addColorStop(0, 'rgba(253, 224, 71, 0.36)');
    beam.addColorStop(1, 'rgba(253, 224, 71, 0)');
    roadCtx.fillStyle = beam;
    roadCtx.beginPath();
    roadCtx.moveTo(16, -6); roadCtx.lineTo(72, -18); roadCtx.lineTo(72, 18); roadCtx.lineTo(16, 6);
    roadCtx.closePath();
    roadCtx.fill();

    // Bus shadow
    roadCtx.fillStyle = 'rgba(0, 0, 0, 0.45)';
    rr(roadCtx, -20, -9, 40, 22, 6);
    roadCtx.fill();

    // Bus chassis
    roadCtx.fillStyle = isLight ? '#4f5bd5' : '#8c9bff';
    rr(roadCtx, -21, -10, 42, 20, 6);
    roadCtx.fill();

    // Roof highlight
    roadCtx.fillStyle = isLight ? '#6366f1' : '#b4beff';
    rr(roadCtx, -16, -7, 26, 14, 3);
    roadCtx.fill();

    // Windshield & rear window
    roadCtx.fillStyle = '#0f172a';
    rr(roadCtx, 12, -8, 6, 16, 2);
    roadCtx.fill();
    rr(roadCtx, -19, -7, 3, 14, 1);
    roadCtx.fill();

    // Roof vents
    roadCtx.fillStyle = isLight ? '#eef2ff' : '#1e2433';
    roadCtx.fillRect(-9, -4, 6, 8);
    roadCtx.fillRect(1, -4, 6, 8);

    // Headlights & taillights
    roadCtx.fillStyle = '#fef08a';
    roadCtx.fillRect(20, -8, 2, 4);
    roadCtx.fillRect(20, 4, 2, 4);
    roadCtx.fillStyle = '#ef4444';
    roadCtx.fillRect(-22, -8, 2, 4);
    roadCtx.fillRect(-22, 4, 2, 4);

    roadCtx.restore();
}

function addSpark(x, y, vx, vy, size, c, life = 0.7, gravity = 0.08) {
    if (spark.length > 240) spark.shift();
    spark.push({ x, y, vx, vy, life, maxLife: life, size, c, g: gravity });
}

function weldBurst(x, y, n, warm = true) {
    const palette = warm ? ['#fff7d6', '#fbbf24', '#f59e0b', '#fb923c'] : ['#e0e7ff', '#8c9bff', '#fbbf24', '#ffffff'];
    for (let i = 0; i < n; i++) {
        const a = -Math.PI * (0.2 + Math.random() * 0.6) + (Math.random() - 0.5) * 0.9;
        const sp = 0.7 + Math.random() * 2.4;
        addSpark(x, y, Math.cos(a) * sp, Math.sin(a) * sp - 0.4, 1.6 + Math.random() * 2, palette[i % palette.length], 0.5 + Math.random() * 0.35, 0.08);
    }
}

function drawSparks() {
    for (let i = spark.length - 1; i >= 0; i--) {
        const p = spark[i];
        p.x += p.vx; p.y += p.vy; p.vy += p.g || 0.03; p.life -= 0.025;
        if (p.life <= 0) { spark.splice(i, 1); continue; }
        const a = clamp(p.life / (p.maxLife || 1));
        fxc.globalAlpha = a;
        fxc.fillStyle = p.c;
        if (p.confetti) {
            const r = p.size * a;
            fxc.beginPath();
            fxc.moveTo(p.x, p.y - r); fxc.quadraticCurveTo(p.x, p.y, p.x + r, p.y);
            fxc.quadraticCurveTo(p.x, p.y, p.x, p.y + r); fxc.quadraticCurveTo(p.x, p.y, p.x - r, p.y);
            fxc.quadraticCurveTo(p.x, p.y, p.x, p.y - r); fxc.fill();
        } else {
            fxc.beginPath();
            fxc.moveTo(p.x, p.y);
            fxc.lineTo(p.x - p.vx * 1.9, p.y - p.vy * 1.9);
            fxc.strokeStyle = p.c;
            fxc.lineWidth = Math.max(1, p.size * 0.6 * a);
            fxc.stroke();
            fxc.beginPath();
            fxc.arc(p.x, p.y, p.size * 0.4 * a, 0, 6.283);
            fxc.fill();
        }
    }
    fxc.globalAlpha = 1;
}

function drawConstruction(time, vh) {
    fxc.clearRect(0, 0, innerWidth, innerHeight);
    if (reduce) { drawSparks(); return; }

    blocks.forEach(b => {
        if (!b.h || b.p <= 0.01 || (b.p >= 1 && b.lock <= 0.01)) return;
        const r = b.el.getBoundingClientRect();
        if (r.bottom < -40 || r.top > vh + 40 || r.width < 6 || r.height < 6) { b.lock = 0; return; }

        const frameCol = b.light ? 'rgba(79, 91, 213, 0.34)' : 'rgba(140, 155, 255, 0.34)';
        const steelCol = b.light ? 'rgba(60, 72, 95, 0.22)' : 'rgba(190, 204, 230, 0.17)';
        const cableCol = b.light ? 'rgba(79, 91, 213, 0.44)' : 'rgba(140, 155, 255, 0.44)';

        if (b.p < 0.998) {
            const frameP = ease(clamp(b.p / 0.34));
            const u = ease(clamp((b.p - BUILD_START) / (BUILD_END - BUILD_START)));
            const buildY = r.bottom - r.height * u;
            const alpha = clamp(Math.min(b.p * 4.5, (1 - b.p) * 5.5, 1));

            fxc.save();
            fxc.globalAlpha = alpha;

            // 1. Blueprint dashed perimeter & corner crosshairs
            fxc.strokeStyle = frameCol;
            fxc.lineWidth = 1;
            fxc.setLineDash([5, 5]);
            fxc.strokeRect(r.left, r.top, r.width, r.height);
            fxc.setLineDash([]);

            const tick = 8;
            fxc.beginPath();
            [[r.left, r.top, -1, -1], [r.right, r.top, 1, -1], [r.left, r.bottom, -1, 1], [r.right, r.bottom, 1, 1]].forEach(([cx, cy, dx, dy]) => {
                fxc.moveTo(cx, cy); fxc.lineTo(cx + dx * tick, cy);
                fxc.moveTo(cx, cy); fxc.lineTo(cx, cy + dy * tick);
            });
            fxc.stroke();

            // 2. Scaffolding masts & truss cross-bracing in the unbuilt upper zone
            const gantryY = r.top - 10 * frameP;
            if (buildY > r.top + 4) {
                fxc.strokeStyle = steelCol;
                fxc.lineWidth = 1;
                fxc.beginPath();
                const mastTop = r.bottom - (r.bottom - gantryY) * frameP;
                fxc.moveTo(r.left - 5, r.bottom); fxc.lineTo(r.left - 5, mastTop);
                fxc.moveTo(r.right + 5, r.bottom); fxc.lineTo(r.right + 5, mastTop);
                if (frameP > 0.55) {
                    fxc.moveTo(r.left - 7, gantryY); fxc.lineTo(r.right + 7, gantryY);
                }
                fxc.stroke();

                fxc.save();
                fxc.beginPath();
                fxc.rect(r.left, r.top, r.width, Math.max(0, buildY - r.top));
                fxc.clip();
                const cols = Math.max(2, Math.min(6, Math.round(r.width / 84)));
                const colW = r.width / cols;
                const bayH = Math.max(38, Math.min(56, r.height / 3));
                const scaffTop = r.bottom - r.height * frameP;
                fxc.beginPath();
                for (let c = 1; c < cols; c++) {
                    const x = r.left + c * colW;
                    fxc.moveTo(x, r.bottom); fxc.lineTo(x, scaffTop);
                }
                for (let y = r.bottom; y > scaffTop; y -= bayH) {
                    const yTop = Math.max(scaffTop, y - bayH);
                    fxc.moveTo(r.left, yTop); fxc.lineTo(r.right, yTop);
                    for (let c = 0; c < cols; c++) {
                        const x0 = r.left + c * colW, x1 = x0 + colW;
                        fxc.moveTo(x0, y); fxc.lineTo(x1, yTop);
                        fxc.moveTo(x1, y); fxc.lineTo(x0, yTop);
                    }
                }
                fxc.stroke();
                fxc.restore();
            }

            // 3. Hoist cables & smooth rising laser/weld beam
            if (u > 0.01 && u < 0.99) {
                const insetX = Math.min(22, r.width * 0.14);
                fxc.strokeStyle = cableCol;
                fxc.lineWidth = 1;
                fxc.beginPath();
                fxc.moveTo(r.left + insetX, gantryY); fxc.lineTo(r.left + insetX, buildY);
                fxc.moveTo(r.right - insetX, gantryY); fxc.lineTo(r.right - insetX, buildY);
                fxc.stroke();

                const grad = fxc.createLinearGradient(r.left, buildY, r.right, buildY);
                grad.addColorStop(0, 'rgba(245, 158, 11, 0.12)');
                grad.addColorStop(0.5, 'rgba(251, 191, 36, 0.92)');
                grad.addColorStop(1, 'rgba(245, 158, 11, 0.12)');
                fxc.strokeStyle = grad;
                fxc.lineWidth = 2;
                fxc.beginPath();
                fxc.moveTo(r.left, buildY);
                fxc.lineTo(r.right, buildY);
                fxc.stroke();

                const weldX = r.left + r.width * (0.5 + 0.44 * Math.sin(time * 7 + b.idx * 1.8));
                fxc.fillStyle = '#fff7d6';
                fxc.beginPath();
                fxc.arc(weldX, buildY, 2.2, 0, 6.283);
                fxc.fill();
                if (Math.random() < 0.4) weldBurst(weldX, buildY, 1, true);
            }
            fxc.restore();
        }

        // 4. Lock-in corner rivets when construction finishes
        if (b.lock > 0.01) {
            if (b.lock > 0.95) {
                weldBurst(r.left, r.top, 3, true);
                weldBurst(r.right, r.top, 3, true);
            }
            fxc.save();
            fxc.globalAlpha = b.lock * 0.85;
            fxc.strokeStyle = '#fbbf24';
            fxc.lineWidth = 2;
            const arm = 11;
            fxc.beginPath();
            [[r.left, r.top, 1, 1], [r.right, r.top, -1, 1], [r.left, r.bottom, 1, -1], [r.right, r.bottom, -1, -1]].forEach(([cx, cy, dx, dy]) => {
                fxc.moveTo(cx, cy + dy * arm); fxc.lineTo(cx, cy); fxc.lineTo(cx + dx * arm, cy);
            });
            fxc.stroke();
            fxc.restore();
            b.lock *= 0.88;
        }
    });

    // Subtle word-placement sparks & architectural baseline guide
    items.forEach(it => {
        if (it.count > it.prevCount && it.count > 0) {
            const w = it.words[it.count - 1], wr = w.getBoundingClientRect();
            if (wr.bottom > 0 && wr.top < vh) {
                weldBurst(wr.right, wr.top + wr.height * 0.7, it.heading ? 2 : 1, it.heading);
            }
        }
        it.prevCount = it.count;

        if (it.count > 0 && it.count < it.words.length) {
            const w = it.words[it.count - 1], wr = w.getBoundingClientRect();
            if (wr.bottom > 0 && wr.top < vh) {
                fxc.save();
                fxc.strokeStyle = it.light ? 'rgba(79, 91, 213, 0.34)' : 'rgba(140, 155, 255, 0.34)';
                fxc.lineWidth = 1;
                fxc.beginPath();
                fxc.moveTo(wr.left, wr.bottom + 2);
                fxc.lineTo(wr.right + 10, wr.bottom + 2);
                fxc.stroke();
                fxc.fillStyle = it.heading ? '#fbbf24' : (it.light ? '#4f5bd5' : '#8c9bff');
                fxc.beginPath();
                fxc.arc(wr.right + 2, wr.top + wr.height * 0.65, 1.8, 0, 6.283);
                fxc.fill();
                fxc.restore();
            }
        }
    });

    drawSparks();
}

// ---------- Moving stickers: parallax drift + click pop sparks ----------
const stickers = [...document.querySelectorAll('.sticker')].map(el => ({
    el, spd: parseFloat(el.dataset.spd || 0.05)
}));
stickers.forEach(st => st.el.addEventListener('click', () => {
    st.el.classList.add('pop');
    setTimeout(() => st.el.classList.remove('pop'), 220);
    if (reduce) return;
    const r = st.el.getBoundingClientRect();
    const cx = r.left + r.width / 2, cy = r.top + r.height / 2;
    for (let i = 0; i < 14; i++) {
        const a = (Math.PI * 2 * i) / 14 + Math.random() * 0.3, sp = 1.5 + Math.random() * 3.5;
        spark.push({ x: cx, y: cy, vx: Math.cos(a) * sp, vy: Math.sin(a) * sp, life: 0.9, maxLife: 0.9, size: 3 + Math.random() * 3, c: ['#8c9bff', '#fbbf24', '#ffffff'][i % 3], g: 0.04 });
    }
}));

// ---------- Work category filter ----------
const workGrid = document.getElementById('workGrid');
document.querySelectorAll('.wf-btn').forEach(btn => btn.addEventListener('click', () => {
    document.querySelectorAll('.wf-btn').forEach(b => b.classList.toggle('active', b === btn));
    const cat = btn.dataset.wf;
    const cards = [...workGrid.querySelectorAll('.work')];
    let firstVisible = true;
    cards.forEach(c => {
        const show = cat === 'all' || c.dataset.cat === cat;
        c.style.display = show ? '' : 'none';
        c.classList.toggle('featured', show && firstVisible);
        if (show) firstVisible = false;
    });
    measure();
}));

// ---------- Live GitHub contributions & repositories (@Jiwannn) ----------
(function loadGitHub() {
    const user = 'Jiwannn';
    const summaryEl = document.getElementById('ghSummary');
    const reposEl = document.getElementById('ghRepos');
    const actEl = document.getElementById('ghActivity');
    const chartImg = document.querySelector('#ghChartWrap img');
    if (chartImg) chartImg.addEventListener('error', () => {
        const wrap = document.getElementById('ghChartWrap');
        if (wrap) wrap.style.display = 'none';
    });
    if (!reposEl || !actEl) return;

    const esc = s => String(s || '').replace(/[&<>"']/g, ch => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[ch]));
    const ago = iso => {
        const t = new Date(iso).getTime();
        if (!Number.isFinite(t)) return '';
        const sec = Math.max(0, Math.floor((Date.now() - t) / 1000));
        if (sec < 60) return 'just now';
        const min = Math.floor(sec / 60);
        if (min < 60) return min + 'm ago';
        const hr = Math.floor(min / 60);
        if (hr < 24) return hr + 'h ago';
        const d = Math.floor(hr / 24);
        if (d < 30) return d + 'd ago';
        const mo = Math.floor(d / 30);
        return mo < 12 ? mo + 'mo ago' : Math.floor(d / 365) + 'y ago';
    };
    const stamp = iso => {
        const d = new Date(iso);
        return Number.isFinite(d.getTime()) ? d.toLocaleString() : '';
    };

    Promise.all([
        fetch(`https://api.github.com/users/${user}`).then(r => r.ok ? r.json() : null).catch(() => null),
        fetch(`https://api.github.com/users/${user}/repos?sort=pushed&per_page=5`).then(r => r.ok ? r.json() : null).catch(() => null),
        fetch(`https://api.github.com/users/${user}/events/public?per_page=15`).then(r => r.ok ? r.json() : null).catch(() => null)
    ]).then(([profile, repos, events]) => {
        if (profile && summaryEl) {
            summaryEl.textContent = `${profile.public_repos ?? 0} repos · ${profile.followers ?? 0} followers`;
        }
        if (Array.isArray(repos) && repos.length) {
            reposEl.innerHTML = repos.slice(0, 3).map(r => {
                const when = r.pushed_at || r.updated_at;
                return `<a class="gh-item" href="${esc(r.html_url)}" target="_blank" rel="noopener" title="${esc(stamp(when))}">
                    <div><strong>${esc(r.name)}</strong><small>${esc(r.description || 'Pushed ' + ago(when))}</small></div>
                    <span class="gh-pill">${esc(r.language || 'Code')}${r.stargazers_count ? ' · ★' + r.stargazers_count : ''}</span>
                </a>`;
            }).join('');
        } else {
            reposEl.innerHTML = `<a class="gh-item" href="https://github.com/${user}?tab=repositories" target="_blank" rel="noopener"><div><strong>Browse @${user} repos</strong><small>Inspect source on GitHub</small></div><span class="gh-pill">GitHub</span></a>`;
        }

        if (Array.isArray(events) && events.length) {
            const itemsHtml = events.slice(0, 3).map(ev => {
                const repo = ev.repo ? ev.repo.name.replace(`${user}/`, '') : 'repository';
                let label = ev.type.replace(/Event$/, '');
                if (ev.type === 'PushEvent') {
                    const n = (ev.payload && ev.payload.size) || (ev.payload && ev.payload.commits && ev.payload.commits.length) || 1;
                    label = `Pushed ${n} commit${n > 1 ? 's' : ''}`;
                } else if (ev.type === 'CreateEvent') {
                    label = `Created ${(ev.payload && ev.payload.ref_type) || 'repo'}`;
                } else if (ev.type === 'WatchEvent') {
                    label = 'Starred repo';
                }
                return `<div class="gh-item" title="${esc(stamp(ev.created_at))}"><div><strong>${esc(label)}</strong><small>${esc(repo)}</small></div><span class="gh-pill">${ago(ev.created_at)}</span></div>`;
            }).join('');
            actEl.innerHTML = itemsHtml;
        } else {
            actEl.innerHTML = `<a class="gh-item" href="https://github.com/${user}" target="_blank" rel="noopener"><div><strong>Contribution timeline</strong><small>View activity on @${user}</small></div><span class="gh-pill">Open</span></a>`;
        }
        measure();
    });
})();

// ---------- One loop ----------
const bar = document.getElementById('progress');
let lastT = 0;
(function frame(t = 0) {
    requestAnimationFrame(frame);
    const time = t * 0.001, dt = clamp((t - lastT) * 0.001, 0, 0.05), vh = innerHeight, sy = scrollY; lastT = t;
    const maxScroll = Math.max(1, document.documentElement.scrollHeight - vh);
    const atBottom = clamp((sy - (maxScroll - vh * 0.75)) / Math.max(1, vh * 0.6));

    // Parallax drift on moving stickers
    if (!reduce) {
        stickers.forEach(st => {
            const r = st.el.getBoundingClientRect();
            if (r.bottom > -120 && r.top < vh + 120) {
                st.el.style.setProperty('--sy', ((r.top - vh * 0.5) * st.spd).toFixed(1) + 'px');
            }
        });
    }

    // Smooth zoom-in entrance for the Home introduction, then gentle zoom-out on scroll
    if (heroIntro) {
        if (reduce) {
            heroIntro.style.transform = '';
            heroIntro.style.opacity = '';
        } else if (!ready) {
            heroIntro.style.transform = 'scale(0.9)';
            heroIntro.style.opacity = '0';
        } else {
            const pIn = ease(clamp((time - heroStart) / 0.85));
            const pOut = clamp(sy / Math.max(1, vh * 0.65));
            const eOut = pOut * pOut;
            const sc = (0.9 + 0.1 * pIn) * (1 - 0.07 * eOut);
            heroIntro.style.transform = `translate3d(0,${(-24 * eOut).toFixed(1)}px,0) scale(${sc.toFixed(3)})`;
            heroIntro.style.opacity = (pIn * (1 - 0.92 * eOut)).toFixed(3);
        }
    }

    focusBoxes.forEach(F => {            // Smooth fade-in + zoom-in, then fade-out on zooming text
        const r = F.el.getBoundingClientRect();
        F.enter = clamp((vh * 0.88 - r.top) / Math.max(1, vh * 0.72));
        F.f = clamp(-r.top / Math.max(1, r.height - vh));
        if (reduce) {
            F.card.style.transform = '';
            F.card.style.opacity = '';
            F.paras.forEach(p => { p.style.transform = ''; p.style.opacity = ''; });
            return;
        }
        const fadeIn = ease(F.enter);
        const zoomIn = ease(clamp(F.f / 0.28));
        const fadeOut = ease(clamp((F.f - 0.72) / 0.28));
        const big = innerWidth < 700 ? 1 : Math.min(1.18, Math.max(1, (innerWidth - 64) / 740));
        const sc = (0.92 + (big - 0.92) * (0.4 * fadeIn + 0.6 * zoomIn)) * (1 - 0.08 * fadeOut);
        F.card.style.transform = `scale(${sc.toFixed(3)})`;
        F.card.style.opacity = (fadeIn * (1 - fadeOut)).toFixed(3);

        // Paragraphs fade in smoothly one after another
        const nP = Math.max(1, F.paras.length);
        F.paras.forEach((p, k) => {
            const pStart = k === 0 ? 0 : (k / nP) * 0.24;
            const pFade = ease(clamp((F.enter * 0.45 + F.f * 1.4 - pStart) / 0.28));
            p.style.transform = '';
            p.style.opacity = pFade.toFixed(3);
        });
    });
    items.forEach(it => {
        if (!it.focus && !it.h) return;
        const n = it.words.length, rel = it.top - sy;
        if (reduce) { it.shown = n; setCount(it, n); return; }
        let target;
        if (it.focus) {
            if (it.focus.f >= 0.44) { it.shown = n; setCount(it, n); return; }
            const tp = clamp(Math.max(it.focus.enter - 0.5, 0) / 0.5 * 0.25 + it.focus.f / 0.43 * 0.75);
            target = clamp(tp * it.focus.W - it.off, 0, n);
        } else if (it.block) {
            if (it.block.p >= 0.96) { it.shown = n; setCount(it, n); return; }
            target = clamp((it.block.p - 0.16) / 0.68) * n;
        } else {
            if (rel < -it.h - 100 || (sy >= maxScroll - 4 && rel < vh)) { it.shown = n; setCount(it, n); return; }
            if (rel > vh + 200) { it.shown = 0; setCount(it, 0); return; }
            const span = clamp(n * 7 + 50, 70, vh * 0.3);
            target = clamp((vh * 0.94 - rel) / span) * n;
            if (rel < vh * 0.96) target = Math.max(target, atBottom * n);
            if (it.hero) target = ready ? Math.max(target, clamp((time - heroStart - it.t0) * 18, 0, n)) : 0;
        }
        const diff = target - it.shown;
        const speed = it.focus
            ? (diff > 0 ? clamp(diff * 18, 18, 320) : clamp(diff * 18, -320, -18))
            : (diff > 0 ? clamp(diff * 12, 10, 120) : clamp(diff * 14, -140, -20));
        it.shown = diff > 0 ? Math.min(target, it.shown + speed * dt) : Math.max(target, it.shown + speed * dt);
        setCount(it, Math.floor(it.shown + 0.0001));
    });
    blocks.forEach(b => {
        if (!b.h) return;
        const rel = b.top - sy;
        if (reduce || rel < -b.h - 200 || (sy >= maxScroll - 4 && rel < vh)) { b.built = true; b.p = 1; paintBlock(b); return; }
        if (rel > vh + 300) { b.p = 0; paintBlock(b); return; }
        const span = clamp(b.h * 0.35 + 110, 140, vh * 0.38);
        let target = clamp((vh * 0.96 - rel) / span - b.stagger * 0.75);
        if (rel < vh * 0.96) target = Math.max(target, atBottom);
        if (b.hero) target = ready ? Math.max(target, clamp((time - heroStart - b.t0) / 0.85)) : 0;
        const d = target - b.p;
        b.p = Math.abs(d) < 0.002 ? target : b.p + d * (1 - Math.exp(-dt * 7.5));
        paintBlock(b);
    });
    drawRoadBus(vh);
    drawConstruction(time, vh);
    bar.style.transform = `scaleX(${clamp(sy / maxScroll).toFixed(4)})`;
})();

// ---------- Contact form: the message is emailed to your Gmail ----------
const MAIL_TO = 'jarnelalngog9@gmail.com';
const form = document.getElementById('contactForm'), status = document.getElementById('formStatus');
function showFallback(reason) {          // if automatic sending fails, the visitor can still send the same message in one click
    const v = n => form.elements[n].value.trim();
    const subject = encodeURIComponent('Portfolio message from ' + v('name'));
    const body = encodeURIComponent(v('message') + '\n\nFrom: ' + v('name') + ' (' + v('email') + ')');
    status.className = 'form-status bad';
    status.innerHTML = 'Sorry, it could not be sent automatically. Your message is still here, so you can send it from your email instead:' +
        '<span class="fallback"><a class="btn" target="_blank" rel="noopener" href="https://mail.google.com/mail/?view=cm&fs=1&to=' + MAIL_TO + '&su=' + subject + '&body=' + body + '"><i class="fab fa-google"></i> Open in Gmail</a>' +
        '<a class="btn" href="mailto:' + MAIL_TO + '?subject=' + subject + '&body=' + body + '"><i class="fas fa-envelope"></i> Open email app</a></span>' +
        '<small class="reason">Why: ' + reason.replace(/</g, '&lt;') + '</small>';
}
// Two sending services are tried in turn: Formspree first, then FormSubmit (to MAIL_TO).
// Each one only gets the fields it understands, so the email you receive stays clean.
function messageFor(service) {
    const fd = new FormData(), v = n => form.elements[n].value.trim();
    fd.append('name', v('name')); fd.append('email', v('email')); fd.append('message', v('message'));
    fd.append('_subject', 'New message from your portfolio · ' + v('name'));
    if (service === 'formspree') { fd.append('_replyto', v('email')); fd.append('_gotcha', form.elements._gotcha.value); }
    else { fd.append('_template', 'table'); fd.append('_captcha', 'false'); fd.append('_honey', form.elements._gotcha.value); }
    return fd;
}
async function post(url, name, service) {
    const ctrl = new AbortController(), timer = setTimeout(() => ctrl.abort(), 15000);
    try {
        const res = await fetch(url, { method: 'POST', headers: { Accept: 'application/json' }, body: messageFor(service), signal: ctrl.signal });
        let data = {}; try { data = await res.json(); } catch (_) {}
        const ok = res.ok && data.success !== 'false' && data.success !== false && data.ok !== false;
        return { ok, why: ok ? '' : name + ': ' + (data.message || (data.errors && data.errors[0] && data.errors[0].message) || data.error || 'HTTP ' + res.status) };
    } catch (err) {
        return { ok: false, why: name + ': ' + (err.name === 'AbortError' ? 'took too long' : 'could not connect') };
    } finally { clearTimeout(timer); }
}
form.addEventListener('submit', async e => {
    e.preventDefault();
    const btn = form.querySelector('button[type="submit"]'), label = btn.innerHTML;
    btn.disabled = true; btn.textContent = 'Sending…'; status.textContent = ''; status.className = 'form-status';
    const tries = [];
    let r = await post('https://formspree.io/f/xldnooer', 'Formspree', 'formspree');
    if (!r.ok) { tries.push(r.why); r = await post('https://formsubmit.co/ajax/' + MAIL_TO, 'FormSubmit', 'formsubmit'); }
    if (r.ok) { form.reset(); status.textContent = 'Thank you! Your message was sent.'; status.className = 'form-status ok'; confetti(); }
    else { tries.push(r.why); console.warn('Form was not sent. ' + tries.join(' | ')); showFallback(tries.join(' · ')); }
    btn.disabled = false; btn.innerHTML = label;
});

// ---------- Extra life: glow, tilt, magnetic buttons, counters, parallax, confetti ----------
if (!reduce && matchMedia('(hover:hover)').matches) {
    const root = document.documentElement.style;
    addEventListener('pointermove', e => {                                   // background drifts against the mouse
        root.setProperty('--mx', (e.clientX / innerWidth - 0.5).toFixed(3));
        root.setProperty('--my', (e.clientY / innerHeight - 0.5).toFixed(3));
    });
    // spotlight that follows the mouse + a gentle 3D tilt on cards and projects
    document.querySelectorAll('.card,.gh-card,.info>div,.stats.stats-side>div,.work').forEach(el => {
        const tilt = el.matches('.card,.work,.stats.stats-side>div'), lift = el.matches('.work') ? -5 : -4;
        el.addEventListener('pointermove', e => {
            const r = el.getBoundingClientRect(), x = e.clientX - r.left, y = e.clientY - r.top;
            el.style.setProperty('--sx', x + 'px'); el.style.setProperty('--sy', y + 'px');
            if (tilt) el.style.transform = `perspective(900px) translateY(${lift}px) rotateX(${(-(y / r.height - 0.5) * 6).toFixed(2)}deg) rotateY(${((x / r.width - 0.5) * 6).toFixed(2)}deg)`;
        });
        el.addEventListener('pointerleave', () => { if (tilt) el.style.transform = ''; });
    });
    // buttons and icons lean towards the mouse
    document.querySelectorAll('.btn,.socials a').forEach(el => {
        el.addEventListener('pointermove', e => {
            const r = el.getBoundingClientRect();
            el.style.transform = `translate(${((e.clientX - r.left - r.width / 2) * 0.22).toFixed(1)}px,${((e.clientY - r.top - r.height / 2) * 0.3).toFixed(1)}px)`;
        });
        el.addEventListener('pointerleave', () => el.style.transform = '');
    });
    // big outlined words drift as you scroll
    const words = [...document.querySelectorAll('.scene[data-word]')];
    (function drift() {
        requestAnimationFrame(drift);
        words.forEach(s => {
            const r = s.getBoundingClientRect();
            if (r.bottom > 0 && r.top < innerHeight) s.style.setProperty('--py', (-r.top * 0.18).toFixed(1) + 'px');
        });
    })();
}
// numbers count up cleanly once the preloader clears and each stat card appears
document.querySelectorAll('.stats b').forEach((b, idx) => {
    const end = parseInt(b.textContent, 10), suffix = b.textContent.replace(/^\d+/, '');
    if (!end || reduce) return;
    const from = end > 1000 ? end - 30 : 0;
    let started = false;
    const startCount = () => {
        if (started) return;
        if (!ready) { setTimeout(startCount, 80); return; }
        started = true;
        setTimeout(() => {
            const t0 = performance.now();
            const tick = now => { const f = clamp((now - t0) / 1100); b.textContent = Math.round(from + (end - from) * (1 - Math.pow(1 - f, 3))) + suffix; if (f < 1) requestAnimationFrame(tick); };
            requestAnimationFrame(tick);
        }, 200 + idx * 140);
    };
    new IntersectionObserver((es, ob) => es.forEach(e => {
        if (!e.isIntersecting) return;
        ob.disconnect();
        startCount();
    }), { threshold: 0.4 }).observe(b);
});
// confetti when a message is sent
function confetti() {
    if (reduce) return;
    const r = form.getBoundingClientRect(), x = r.left + r.width / 2, y = Math.min(innerHeight * 0.7, r.top + r.height * 0.6);
    for (let i = 0; i < 90; i++) {
        const a = -Math.PI / 2 + (Math.random() - 0.5) * 2.4, sp = 3 + Math.random() * 8;
        if (spark.length > 260) spark.shift();
        spark.push({ x, y, vx: Math.cos(a) * sp, vy: Math.sin(a) * sp, life: 1.6, maxLife: 1.6, size: 4 + Math.random() * 6, c: ['#8c9bff', '#f2c46d', '#5fd3b3', '#ff8fa3', '#ffffff'][i % 5], g: 0.03, confetti: true });
    }
}

// ---------- Copy email quick action ----------
document.querySelectorAll('.copy-email').forEach(btn => btn.addEventListener('click', () => {
    const val = btn.dataset.copy;
    if (!val || !navigator.clipboard) return;
    navigator.clipboard.writeText(val).then(() => {
        const orig = btn.innerHTML;
        btn.classList.add('copied');
        btn.innerHTML = '<i class="fas fa-check"></i> Copied';
        setTimeout(() => { btn.classList.remove('copied'); btn.innerHTML = orig; }, 1800);
    }).catch(() => {});
}));

// ---------- Smooth scrolling for mouse wheel, trackpad, keyboard and anchor links ----------
if (!reduce) {
    const doc = document.documentElement;
    doc.style.scrollBehavior = 'auto';
    let target = scrollY, current = scrollY, running = false, prev = 0, lastStepAt = 0;
    const maxY = () => Math.max(0, doc.scrollHeight - innerHeight);
    function step(now) {
        if (!running) return;
        const dt = Math.min(0.05, (now - prev) / 1000 || 0.016); prev = now;
        current += (target - current) * (1 - Math.exp(-dt * 9.5));
        if (Math.abs(target - current) < 0.4) current = target;
        lastStepAt = now;
        scrollTo(0, current);
        if (current !== target) requestAnimationFrame(step); else running = false;
    }
    function go(y) {
        target = clamp(y, 0, maxY());
        if (!running) { running = true; current = scrollY; prev = performance.now(); requestAnimationFrame(step); }
    }
    addEventListener('wheel', e => {
        if (!ready || e.ctrlKey || e.defaultPrevented || document.querySelector('.modal.open')) return;
        for (let el = e.target; el && el !== document.body; el = el.parentElement) {
            if (/(auto|scroll)/.test(getComputedStyle(el).overflowY) && el.scrollHeight > el.clientHeight + 1) return;
        }
        e.preventDefault();
        go((running ? target : scrollY) + e.deltaY * (e.deltaMode === 1 ? 32 : e.deltaMode === 2 ? innerHeight : 1));
    }, { passive: false });
    const stopGlide = () => { running = false; target = current = scrollY; };
    addEventListener('mousedown', e => { if (e.clientX >= innerWidth - 20) stopGlide(); }, { passive: true });
    addEventListener('touchstart', stopGlide, { passive: true });
    addEventListener('keydown', e => {
        if (['ArrowUp', 'ArrowDown', 'PageUp', 'PageDown', 'Home', 'End', ' '].includes(e.key)) stopGlide();
    }, { passive: true });
    addEventListener('scroll', () => {
        if (running && performance.now() - lastStepAt > 90) stopGlide();
    }, { passive: true });
    document.querySelectorAll('a[href^="#"]').forEach(a => a.addEventListener('click', e => {
        const el = a.getAttribute('href').length > 1 && document.querySelector(a.getAttribute('href'));
        if (el) { e.preventDefault(); go(Math.max(0, pageTop(el) - 24)); }
    }));
}
