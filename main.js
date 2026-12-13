// Fahrzeugwelt Deschner – Signatur: Kilometerzähler (rollende Ziffern) + Lichtspuren im Hero + Mittelstreifen als Scroll-Fortschritt
const still = matchMedia('(prefers-reduced-motion: reduce)').matches;
gsap.registerPlugin(ScrollTrigger, SplitText);

// ---------- Kilometerzähler ----------
function baueOdo(el) {
  const n = +el.dataset.odo;
  el.innerHTML = Array.from({ length: n }, () =>
    '<span class="z"><span>' + '0123456789'.split('').map(d => `<i>${d}</i>`).join('') + '</span></span>').join('');
  el.setAttribute('aria-hidden', 'true');
}
function setzeOdo(el, wert) {
  const ziffern = String(Math.max(0, Math.round(wert))).padStart(+el.dataset.odo, '0').slice(-el.dataset.odo);
  el.querySelectorAll('.z>span').forEach((s, i) => { s.style.transform = `translateY(-${ziffern[i]}em)`; });
}
document.querySelectorAll('.odo').forEach(baueOdo);
// Zahl auch für Screenreader lesbar machen
document.querySelectorAll('.odo[data-ziel]').forEach(el => el.insertAdjacentHTML('afterend', `<span class="sr" style="position:absolute;width:1px;height:1px;overflow:hidden;clip:rect(0 0 0 0)">${el.dataset.ziel}</span>`));

// ---------- Intro (einmal pro Besuch) ----------
const intro = document.querySelector('.intro');
const introOdo = intro.querySelector('.odo');
function heroRein() {
  if (still) return;
  const split = new SplitText('.hero__titel .zeile', { type: 'chars', mask: 'chars' });
  gsap.from(split.chars, { yPercent: 110, duration: 1.1, ease: 'expo.out', stagger: .025 });
  gsap.from('.hero__oben, .hero__unten', { opacity: 0, y: 20, duration: 1, delay: .5, stagger: .1 });
}
if (still || sessionStorage.getItem('fw-intro')) {
  document.documentElement.classList.add('ohne-intro');
  heroRein();
} else {
  sessionStorage.setItem('fw-intro', '1');
  requestAnimationFrame(() => setzeOdo(introOdo, 49835));
  gsap.timeline({ delay: 1.3 })
    .to(intro, { yPercent: -100, duration: 1, ease: 'expo.inOut' })
    .add(heroRein, '-=.5')
    .set(intro, { display: 'none' });
}

// ---------- Weiches Scrollen ----------
let lenis = null;
if (!still) {
  lenis = new Lenis({ lerp: .09 });
  lenis.on('scroll', e => { ScrollTrigger.update(); (window.fahrt ||= { p: 0, vel: 0 }).vel = lenis.velocity || 0; });
  gsap.ticker.add(t => lenis.raf(t * 1000));
  gsap.ticker.lagSmoothing(0);
  document.querySelectorAll('a[href^="#"]').forEach(a => a.addEventListener('click', e => {
    const ziel = document.querySelector(a.getAttribute('href'));
    if (ziel) { e.preventDefault(); lenis.scrollTo(ziel, { offset: 0 }); }
  }));
}

// ---------- Tacho oben rechts + Mittelstreifen ----------
const tacho = document.getElementById('tacho');
const wurzel = document.documentElement;
let geplant = false;
function tachoStellen() {
  geplant = false;
  setzeOdo(tacho, scrollY / 38);   // grob: 38 px ≈ 1 m
  wurzel.style.setProperty('--fahrt', scrollY * .7 + 'px');
}
addEventListener('scroll', () => { if (!geplant) { geplant = true; requestAnimationFrame(tachoStellen); } }, { passive: true });
tachoStellen();

// ---------- Hero: festhalten, Gas geben, Titel fliegt vorbei, Blitz in die Seite ----------
window.fahrt = window.fahrt || { p: 0, vel: 0 };
// Seine echten Autos aus dem Bestand-Bereich holen (das Bestand-Skript hält sie aktuell): die ersten vier fahrtauglichen
const galerie = document.querySelector('.galerie');
[...document.querySelectorAll('.bestand .star, .bestand .wagen')]
  .filter(a => !/nicht fahrtauglich/i.test(a.textContent)).slice(0, 4)
  .forEach((a, i) => {
    const img = a.querySelector('img'), fig = document.createElement('figure'), bild = new Image(), text = document.createElement('figcaption'), klein = document.createElement('small');
    fig.className = 'bild'; bild.src = img.getAttribute('src'); bild.alt = ''; bild.decoding = 'async'; if (i) bild.loading = 'eager';
    klein.textContent = 'Jetzt auf dem Hof';
    text.append(klein, img.alt.replace(/ vor dem Hof.*$/, '') + ' · ' + a.querySelector('.star__preis, .wagen__fuss b').textContent.replace(/\s+/g, ' ').trim());
    fig.append(bild, text); galerie.append(fig);
  });
const bilder = gsap.utils.toArray('.galerie .bild');
if (!still) {
  const tl = gsap.timeline({ scrollTrigger: { trigger: '.hero', start: 'top top', end: '+=280%', pin: true, anticipatePin: 1, scrub: .5,
    onUpdate: s => { window.fahrt.p = s.progress; } } });
  tl.to('.hero__oben, .hero .knopf, .hero .rund', { opacity: 0, y: -20, duration: .15 }, 0)
    .to('.hero__titel', { scale: 5.5, xPercent: -18, opacity: 0, duration: .45, ease: 'power2.in' }, 0)
    .fromTo('.hero__zwei', { opacity: 0, scale: .6 }, { opacity: 1, scale: 1, duration: .25, ease: 'power2.out' }, .4)
    .to('.hero__zwei', { opacity: 0, scale: 2.2, duration: .2, ease: 'power2.in' }, .72)
    .to('.blitz', { opacity: 1, duration: .08 }, .92);
  // Kamerafahrt: jedes Auto zoomt langsam heran, dann blendet das nächste über
  bilder.forEach((b, i) => {
    const t0 = i / bilder.length, d = 1 / bilder.length;
    tl.fromTo(b.querySelector('img'), { scale: 1.2, xPercent: -2 }, { scale: 1.02, xPercent: 2, duration: d + .05, ease: 'none' }, t0);
    if (!i) return;
    tl.fromTo(b, { opacity: 0 }, { opacity: 1, duration: .05, ease: 'none' }, t0 - .03)
      .to(bilder[i - 1].querySelector('figcaption'), { opacity: 0, duration: .02 }, t0 - .04)   // Bildunterschriften nie übereinander
      .fromTo(b.querySelector('figcaption'), { opacity: 0, y: 10 }, { opacity: 1, y: 0, duration: .03 }, t0 + .01);
  });
} else bilder.forEach(b => b.querySelector('img').style.transform = 'none');
// Tacho: Gas = Scrollfortschritt im Hero + Scrolltempo
const hudZahl = document.querySelector('.hud__zahl'), hudBogen = document.querySelector('.hud__bogen');
let kmh = 30, gezeigt = -1;
gsap.ticker.add(() => {
  kmh += (30 + window.fahrt.p * 170 + Math.min(Math.abs(+window.fahrt.vel || 0) * 2.5, 60) - kmh) * .08;
  const k = Math.round(kmh); if (k === gezeigt) return; gezeigt = k;
  hudZahl.textContent = k; hudBogen.style.strokeDashoffset = 157.08 * (1 - Math.min(k / 240, 1));
});

// ---------- Scroll-Szenen ----------
const mm = gsap.matchMedia();
mm.add('(min-width: 861px) and (prefers-reduced-motion: no-preference)', () => {
  const spur = document.querySelector('.leistungen__spur');
  gsap.to(spur, {
    x: () => -(spur.scrollWidth - innerWidth),
    ease: 'none',
    scrollTrigger: { trigger: '.leistungen', pin: true, scrub: .6, end: () => '+=' + (spur.scrollWidth - innerWidth), invalidateOnRefresh: true }
  });
});

if (!still) {
  // Band läuft, beim Scrollen schneller
  const band = gsap.timeline({ repeat: -1 })
    .to('.band:not(.band--zwei) .band__inhalt', { xPercent: -50, duration: 26, ease: 'none' }, 0)
    .fromTo('.band--zwei .band__inhalt', { xPercent: -50 }, { xPercent: 0, duration: 26, ease: 'none' }, 0);
  ScrollTrigger.create({ onUpdate: s => { gsap.to(band, { timeScale: 1 + Math.min(Math.abs(s.getVelocity()) / 400, 6), duration: .2, overwrite: true }); gsap.to(band, { timeScale: 1, duration: 1.2, delay: .2 }); } });

  gsap.utils.toArray('h2').forEach(h => {
    const split = new SplitText(h, { type: 'lines', mask: 'lines' });
    gsap.from(split.lines, { yPercent: 105, duration: 1, ease: 'expo.out', stagger: .08, scrollTrigger: { trigger: h, start: 'top 85%' } });
  });
  gsap.utils.toArray('.ablauf li, .kontakt__raster>div, .portal').forEach(el =>
    gsap.from(el, { y: 40, opacity: 0, duration: .9, ease: 'power3.out', scrollTrigger: { trigger: el, start: 'top 88%' } }));
}

// Zähler rollen auf ihren Wert, sobald sichtbar
document.querySelectorAll('.odo[data-ziel]').forEach(el => {
  if (still) return setzeOdo(el, el.dataset.ziel);
  ScrollTrigger.create({ trigger: el, start: 'top 85%', once: true, onEnter: () => setzeOdo(el, el.dataset.ziel) });
});

// ---------- Tempo-Verzerrung: Überschriften und Karten neigen sich beim schnellen Scrollen ----------
if (!still) {
  // nur Überschriften, und nur wenn sich der Wert merklich ändert (spart Layout-Arbeit)
  const neiger = gsap.utils.toArray('h2').map(el => gsap.quickTo(el, 'skewY', { duration: .5, ease: 'power3.out' }));
  let zuletzt = 0;
  gsap.ticker.add(() => { const v = gsap.utils.clamp(-6, 6, -(window.fahrt.vel || 0) * .15); if (Math.abs(v - zuletzt) > .05) { zuletzt = v; neiger.forEach(q => q(v)); } });
  gsap.to('.riesenzeile', { xPercent: -35, ease: 'none', scrollTrigger: { trigger: '.bestand', start: 'top bottom', end: 'bottom top', scrub: true } });
}

// ---------- Bestand: Empfehlung fährt rein, Lichtkante, Preis zählt hoch ----------
if (!still) {
  const st = { trigger: '.star', start: 'top 75%' };
  gsap.timeline({ scrollTrigger: st })
    .fromTo('.star__bild', { clipPath: 'inset(0 100% 0 0)' }, { clipPath: 'inset(0 0% 0 0)', duration: 1.2, ease: 'expo.inOut' })
    .fromTo('.star__bild img', { scale: 1.35 }, { scale: 1.04, duration: 1.6, ease: 'expo.out' }, 0)
    .to('.star__licht', { xPercent: 240, duration: 1.1, ease: 'power2.inOut' }, .7)
    .from('.star__info > *', { y: 30, opacity: 0, stagger: .07, duration: .8, ease: 'power3.out' }, .3);
  document.querySelectorAll('.zaehler').forEach(z => {
    const ziel = +z.dataset.wert, o = { v: 0 };
    gsap.to(o, { v: ziel, duration: 1.6, ease: 'power3.out', scrollTrigger: st, onUpdate: () => z.textContent = Math.round(o.v).toLocaleString('de-DE') });
  });
  gsap.from('.wagen', { y: 60, opacity: 0, duration: .9, ease: 'power3.out', stagger: .08, scrollTrigger: { trigger: '.hof', start: 'top 85%' } });
}

// ---------- Karten kippen zur Maus ----------
if (!still && matchMedia('(hover: hover)').matches) {
  document.querySelectorAll('.karte:not(.karte--titel), .wagen').forEach(k => {
    k.addEventListener('pointermove', e => {
      const r = k.getBoundingClientRect();
      gsap.to(k, { rotateY: ((e.clientX - r.left) / r.width - .5) * 14, rotateX: -((e.clientY - r.top) / r.height - .5) * 12, duration: .4 });
    });
    k.addEventListener('pointerleave', () => gsap.to(k, { rotateX: 0, rotateY: 0, duration: .8, ease: 'elastic.out(1,.5)' }));
  });
}

// ---------- Cursor + magnetische Knöpfe ----------
if (!still && matchMedia('(hover: hover)').matches) {
  const cur = document.querySelector('.cursor');
  const x = gsap.quickTo(cur, 'x', { duration: .25 }), y = gsap.quickTo(cur, 'y', { duration: .25 });
  addEventListener('pointermove', e => { cur.classList.add('an'); x(e.clientX); y(e.clientY); });
  document.querySelectorAll('a').forEach(a => {
    a.addEventListener('pointerenter', () => cur.classList.add('gross'));
    a.addEventListener('pointerleave', () => cur.classList.remove('gross'));
  });
  document.querySelectorAll('.magnet').forEach(m => {
    m.addEventListener('pointermove', e => {
      const r = m.getBoundingClientRect();
      gsap.to(m, { x: (e.clientX - r.left - r.width / 2) * .25, y: (e.clientY - r.top - r.height / 2) * .35, duration: .4 });
    });
    m.addEventListener('pointerleave', () => gsap.to(m, { x: 0, y: 0, duration: .6, ease: 'elastic.out(1,.4)' }));
  });
}
