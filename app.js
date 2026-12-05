/* ============================================================
   VABUC — PRIVATE OFFICE
   wheel-up → the edit splits, collides, merges, goes fullscreen
   ============================================================ */

(() => {
  'use strict';

  const $ = (id) => document.getElementById(id);

  const body = document.body;
  const scene = $('scene');
  const portraitImg = $('portraitImg');
  const portraitInner = $('portraitInner');
  const openBtn = $('openBtn');
  const editLayer = $('editLayer');
  const editUnit = $('editUnit');
  const halfL = $('halfL');
  const halfR = $('halfR');
  const editVideo = $('editVideo');
  const audio = $('editAudio');
  const soundBtn = $('soundBtn');
  const soundBtn2 = $('soundBtn2');
  const soundLabel = $('soundLabel');
  const finale = $('finale');
  const flash = $('flash');
  const impact = $('impact');
  const shock = $('shock');
  const seam = $('editSeam');
  const glow = $('editGlow');
  const replayBtn = $('replayBtn');
  const cursorGlow = $('cursorGlow');

  const reduced = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
  const finePointer = window.matchMedia('(hover: hover) and (pointer: fine)').matches;

  const SEQUENCE_MS = reduced ? 1100 : 4400;
  const IMPACT_AT = 0.47;

  let state = 'idle'; // idle | launching | final
  let wantSound = true;
  let soundOn = false;
  let timers = [];
  let unitAnim = null;
  let halfAnims = [];
  let wheelAccum = 0;
  let wheelReset = 0;
  let touchStartY = null;

  /* ---------------- helpers ---------------- */

  const later = (fn, ms) => {
    const id = window.setTimeout(fn, ms);
    timers.push(id);
    return id;
  };

  const clearTimers = () => {
    timers.forEach((id) => window.clearTimeout(id));
    timers = [];
  };

  /* ---------------- sound ---------------- */

  function renderSound() {
    const pressed = soundOn;
    soundBtn.setAttribute('aria-pressed', String(pressed));

    if (pressed) {
      soundLabel.textContent = 'звук вкл';
    } else if (state === 'idle') {
      soundLabel.textContent = wantSound ? 'звук авто' : 'звук выкл';
    } else {
      soundLabel.textContent = 'включить звук';
    }

    if (soundBtn2) {
      soundBtn2.textContent = pressed ? 'выключить звук' : 'включить звук';
    }
  }

  function audioTargetTime() {
    const duration = Number.isFinite(audio.duration) && audio.duration > 0 ? audio.duration : 4.7;
    return (editVideo.currentTime || 0) % duration;
  }

  function tryAudio() {
    if (!wantSound || state === 'idle') {
      renderSound();
      return Promise.resolve(false);
    }

    try {
      audio.muted = false;
      audio.volume = 0.92;
      audio.currentTime = audioTargetTime();
    } catch (err) {
      /* metadata may not be ready yet */
    }

    const attempt = audio.play();

    if (!attempt || typeof attempt.then !== 'function') {
      soundOn = true;
      renderSound();
      return Promise.resolve(true);
    }

    return attempt
      .then(() => {
        soundOn = true;
        renderSound();
        return true;
      })
      .catch(() => {
        soundOn = false;
        renderSound();
        return false;
      });
  }

  function toggleSound() {
    if (soundOn) {
      wantSound = false;
      soundOn = false;
      audio.pause();
      renderSound();
      return;
    }

    wantSound = true;

    if (state === 'idle') {
      renderSound();
    } else {
      tryAudio();
    }
  }

  /* ---------------- edit video ---------------- */

  function primeVideo() {
    editVideo.muted = true;
    editVideo.playsInline = true;
    try { editVideo.load(); } catch (err) {}
  }

  function startEditPlayback() {
    editUnit.classList.add('is-merged');
    try { editVideo.currentTime = 0; } catch (err) {}

    const p = editVideo.play();
    if (p && typeof p.catch === 'function') p.catch(() => {});

    tryAudio();
  }

  function stopEditPlayback() {
    try {
      editVideo.pause();
      editVideo.currentTime = 0;
    } catch (err) {}
    editUnit.classList.remove('is-merged');
  }

  /* ---------------- geometry ---------------- */

  function measure() {
    const vw = window.innerWidth;
    const vh = window.innerHeight;
    const rect = portraitImg.getBoundingClientRect();

    const shoulderX = rect.left + rect.width * 0.5;
    const shoulderY = rect.top + rect.height * 0.745;

    const mobile = vw <= 820;
    const startWidth = Math.min(vw * (mobile ? 0.62 : 0.32), mobile ? 280 : 460);
    const startScale = startWidth / vw;
    const coverScale = Math.max(1, vh / (vw * (1080 / 1912)));

    return {
      vw,
      vh,
      dx: shoulderX - vw / 2,
      dy: shoulderY - vh / 2,
      startScale,
      coverScale,
      mobile
    };
  }

  /* ---------------- impact ---------------- */

  function impactFx() {
    if (state === 'idle') return;

    // freeze-frame halves become the living edit exactly at the collision
    startEditPlayback();

    body.classList.add('is-consuming');
    scene.classList.add('shake');
    later(() => scene.classList.remove('shake'), 560);

    flash.animate(
      [
        { opacity: 0 },
        { opacity: 0.95, offset: 0.1 },
        { opacity: 0.4, offset: 0.35 },
        { opacity: 0 }
      ],
      { duration: 700, easing: 'ease-out', fill: 'none' }
    );

    impact.animate(
      [
        { transform: 'scale(0)', opacity: 0 },
        { transform: 'scale(1)', opacity: 0.9, offset: 0.06 },
        { transform: 'scale(74)', opacity: 0 }
      ],
      { duration: 950, easing: 'cubic-bezier(.1,.7,.2,1)', fill: 'none' }
    );

    shock.animate(
      [
        { transform: 'scale(.12)', opacity: 0 },
        { transform: 'scale(.55)', opacity: 0.9, offset: 0.18 },
        { transform: 'scale(1.45)', opacity: 0 }
      ],
      { duration: 1250, easing: 'cubic-bezier(.16,.8,.2,1)', fill: 'none' }
    );

    seam.animate(
      [
        { transform: 'translateX(-50%) scaleY(0)', opacity: 0 },
        { transform: 'translateX(-50%) scaleY(1)', opacity: 1, offset: 0.08 },
        { transform: 'translateX(-50%) scaleY(1)', opacity: 0.9, offset: 0.38 },
        { transform: 'translateX(-50%) scaleY(1)', opacity: 0 }
      ],
      { duration: 1150, easing: 'ease-out', fill: 'none' }
    );

    glow.animate(
      [
        { transform: 'translate(-50%,-50%) scale(.2)', opacity: 0 },
        { transform: 'translate(-50%,-50%) scale(1.15)', opacity: 0.9, offset: 0.2 },
        { transform: 'translate(-50%,-50%) scale(2.6)', opacity: 0 }
      ],
      { duration: 1000, easing: 'cubic-bezier(.16,.8,.2,1)', fill: 'none' }
    );
  }

  /* ---------------- sequence ---------------- */

  function runSequence() {
    const m = measure();

    const unitKeyframes = [
      {
        offset: 0,
        transform: `translate(-50%,-50%) translate(${m.dx}px, ${m.dy}px) scale(${m.startScale * 0.32})`,
        opacity: 0,
        filter: 'blur(12px) brightness(.45)',
        easing: 'cubic-bezier(.16,.84,.3,1)'
      },
      {
        offset: 0.1,
        transform: `translate(-50%,-50%) translate(${m.dx * 0.7}px, ${m.dy * 0.58}px) scale(${m.startScale * 0.92})`,
        opacity: 1,
        filter: 'blur(1.5px) brightness(.9)',
        easing: 'cubic-bezier(.4,0,.2,1)'
      },
      {
        offset: 0.17,
        transform: `translate(-50%,-50%) translate(${m.dx * 0.34}px, ${m.dy * 0.22}px) scale(${m.startScale})`,
        opacity: 1,
        filter: 'blur(0px) brightness(1)',
        easing: 'cubic-bezier(.55,0,.9,.35)'
      },
      {
        offset: 0.3,
        transform: `translate(-50%,-50%) translate(0px, 0px) scale(${m.startScale * 1.15})`,
        opacity: 1,
        filter: 'blur(0px) brightness(1)',
        easing: 'cubic-bezier(.2,.9,.25,1)'
      },
      {
        offset: IMPACT_AT,
        transform: `translate(-50%,-50%) translate(0px, 0px) scale(${m.startScale * 1.26})`,
        opacity: 1,
        filter: 'blur(0px) brightness(1)',
        easing: 'cubic-bezier(.4,0,.2,1)'
      },
      {
        offset: 0.53,
        transform: `translate(-50%,-50%) translate(0px, ${Math.round(m.vh * -0.008)}px) scale(${m.startScale * 1.3})`,
        opacity: 1,
        filter: 'blur(0px) brightness(1.03)',
        easing: 'cubic-bezier(.5,0,.2,1)'
      },
      {
        offset: 1,
        transform: `translate(-50%,-50%) translate(0px, 0px) scale(${m.coverScale * 1.015})`,
        opacity: 1,
        filter: 'blur(0px) brightness(1)'
      }
    ];

    const spread = m.mobile ? 56 : 48;

    const halfKeyframes = (dir) => [
      {
        offset: 0,
        transform: 'translateX(0%) translateY(0%) rotate(0deg) scale(1)',
        easing: 'cubic-bezier(.4,0,.6,.2)'
      },
      {
        offset: 0.1,
        transform: `translateX(${dir * 1.2}%) translateY(0%) rotate(0deg) scale(1)`,
        easing: 'cubic-bezier(.4,0,.6,.2)'
      },
      {
        offset: 0.3,
        transform: `translateX(${dir * spread}%) translateY(-16%) rotate(${dir * 5.2}deg) scale(.95)`,
        easing: 'cubic-bezier(.55,0,.85,.35)'
      },
      {
        offset: IMPACT_AT,
        transform: 'translateX(0%) translateY(0%) rotate(0deg) scale(1)',
        easing: 'cubic-bezier(.2,.8,.3,1)'
      },
      {
        offset: 0.515,
        transform: `translateX(${dir * -1.8}%) translateY(0%) rotate(${dir * -0.4}deg) scale(1.004)`,
        easing: 'cubic-bezier(.4,0,.2,1)'
      },
      {
        offset: 0.58,
        transform: 'translateX(0%) translateY(0%) rotate(0deg) scale(1)'
      },
      {
        offset: 1,
        transform: 'translateX(0%) translateY(0%) rotate(0deg) scale(1)'
      }
    ];

    const opts = {
      duration: SEQUENCE_MS,
      easing: 'linear',
      fill: 'forwards'
    };

    unitAnim = editUnit.animate(unitKeyframes, opts);
    halfAnims = [halfL.animate(halfKeyframes(-1), opts), halfR.animate(halfKeyframes(1), opts)];

    later(impactFx, SEQUENCE_MS * IMPACT_AT);

    unitAnim.finished
      .then(() => {
        if (state === 'launching') showFinale();
      })
      .catch(() => {});

    later(() => {
      if (state === 'launching') showFinale();
    }, SEQUENCE_MS + 140);
  }

  function start() {
    if (state !== 'idle') return;

    clearTimers();
    state = 'launching';

    body.classList.add('is-launching');
    editLayer.classList.add('is-on');
    editLayer.setAttribute('aria-hidden', 'false');
    editUnit.classList.remove('is-merged');

    if (reduced) {
      const m = measure();
      editUnit.style.transform = `translate(-50%,-50%) scale(${m.coverScale * 1.015})`;
      startEditPlayback();
      later(() => {
        if (state === 'launching') {
          body.classList.add('is-consuming');
          showFinale();
        }
      }, 650);
      return;
    }

    window.requestAnimationFrame(() => {
      window.requestAnimationFrame(runSequence);
    });
  }

  function showFinale() {
    if (state === 'final') return;
    state = 'final';

    body.classList.add('is-final');
    finale.hidden = false;
    finale.setAttribute('aria-hidden', 'false');

    window.requestAnimationFrame(() => {
      window.requestAnimationFrame(() => finale.classList.add('is-on'));
    });

    renderSound();
  }

  function resetExperience() {
    if (state === 'idle') return;

    clearTimers();
    state = 'idle';

    if (unitAnim) {
      try { unitAnim.cancel(); } catch (err) {}
      unitAnim = null;
    }
    halfAnims.forEach((a) => {
      try { a.cancel(); } catch (err) {}
    });
    halfAnims = [];

    editUnit.style.transform = '';
    editUnit.style.opacity = '';

    body.classList.remove('is-launching', 'is-consuming', 'is-final');
    scene.classList.remove('shake');
    editLayer.classList.remove('is-on');
    editLayer.setAttribute('aria-hidden', 'true');

    finale.classList.remove('is-on');
    finale.setAttribute('aria-hidden', 'true');
    later(() => { finale.hidden = true; }, 1150);

    stopEditPlayback();

    audio.pause();
    try { audio.currentTime = 0; } catch (err) {}
    soundOn = false;
    wantSound = true;
    renderSound();
  }

  /* ---------------- input ---------------- */

  function onWheel(e) {
    if (state !== 'idle') {
      if (e.cancelable) e.preventDefault();
      return;
    }

    const factor = e.deltaMode === 1 ? 16 : e.deltaMode === 2 ? window.innerHeight : 1;
    const delta = e.deltaY * factor;

    if (delta < 0) {
      if (e.cancelable) e.preventDefault();
      wheelAccum += -delta;
      window.clearTimeout(wheelReset);
      wheelReset = window.setTimeout(() => { wheelAccum = 0; }, 300);
      if (wheelAccum > 52) start();
    } else if (delta > 0) {
      if (e.cancelable) e.preventDefault();
      wheelAccum = 0;
    }
  }

  function onKeydown(e) {
    if (state === 'idle' && (e.key === 'ArrowUp' || e.key === 'PageUp')) {
      e.preventDefault();
      start();
      return;
    }

    if (state === 'final' && (e.key === 'r' || e.key === 'R' || e.key === 'Backspace')) {
      e.preventDefault();
      resetExperience();
    }
  }

  function onTouchStart(e) {
    if (state !== 'idle' || e.touches.length !== 1) {
      touchStartY = null;
      return;
    }
    touchStartY = e.touches[0].clientY;
  }

  function onTouchMove(e) {
    if (state !== 'idle') {
      if (e.cancelable) e.preventDefault();
      return;
    }

    if (touchStartY == null || e.touches.length !== 1) return;

    const up = touchStartY - e.touches[0].clientY;
    if (up > 10 && e.cancelable) e.preventDefault();

    if (up > 56) {
      touchStartY = null;
      start();
    }
  }

  /* ---------------- pointer / atmosphere ---------------- */

  function initCursorGlow() {
    if (!cursorGlow || !finePointer || reduced) return;

    let tx = 0, ty = 0, x = 0, y = 0, raf = 0, shown = false;

    const tick = () => {
      x += (tx - x) * 0.13;
      y += (ty - y) * 0.13;
      cursorGlow.style.transform = `translate3d(${x.toFixed(1)}px, ${y.toFixed(1)}px, 0)`;
      if (Math.abs(tx - x) > 0.4 || Math.abs(ty - y) > 0.4) {
        raf = window.requestAnimationFrame(tick);
      } else {
        raf = 0;
      }
    };

    window.addEventListener('pointermove', (e) => {
      if (e.pointerType !== 'mouse') return;
      tx = e.clientX;
      ty = e.clientY;
      if (!shown) {
        shown = true;
        cursorGlow.style.opacity = '1';
      }
      if (!raf) raf = window.requestAnimationFrame(tick);
    }, { passive: true });

    document.addEventListener('pointerleave', () => {
      shown = false;
      cursorGlow.style.opacity = '0';
    });
  }

  function initParallax() {
    if (!finePointer || reduced || !portraitInner) return;

    let raf = 0;
    let nx = 0, ny = 0;

    const apply = () => {
      raf = 0;
      portraitInner.style.setProperty('--ry', (nx * 3.2).toFixed(2) + 'deg');
      portraitInner.style.setProperty('--rx', (ny * -2.6).toFixed(2) + 'deg');
      portraitImg.style.setProperty('--px', (nx * -5).toFixed(1) + 'px');
      portraitImg.style.setProperty('--py', (ny * -5).toFixed(1) + 'px');
    };

    window.addEventListener('pointermove', (e) => {
      if (e.pointerType !== 'mouse' || state !== 'idle') return;
      nx = e.clientX / window.innerWidth - 0.5;
      ny = e.clientY / window.innerHeight - 0.5;
      if (!raf) raf = window.requestAnimationFrame(apply);
    }, { passive: true });
  }

  function initMotes() {
    const wrap = $('motes');
    if (!wrap || reduced) return;

    const count = window.innerWidth < 700 ? 9 : 16;

    for (let i = 0; i < count; i++) {
      const mote = document.createElement('i');
      mote.className = 'mote';
      const size = (1 + Math.random() * 1.5).toFixed(2);
      const duration = 18 + Math.random() * 26;
      mote.style.left = (Math.random() * 100).toFixed(2) + '%';
      mote.style.width = size + 'px';
      mote.style.height = size + 'px';
      mote.style.setProperty('--mx', (Math.random() * 90 - 45).toFixed(0) + 'px');
      mote.style.setProperty('--mo', (0.12 + Math.random() * 0.32).toFixed(2));
      mote.style.animationDuration = duration.toFixed(1) + 's';
      mote.style.animationDelay = (-Math.random() * duration).toFixed(1) + 's';
      wrap.appendChild(mote);
    }
  }

  /* ---------------- init ---------------- */

  primeVideo();
  renderSound();
  initMotes();
  initCursorGlow();
  initParallax();

  window.addEventListener('wheel', onWheel, { passive: false });
  window.addEventListener('keydown', onKeydown);
  window.addEventListener('touchstart', onTouchStart, { passive: true });
  window.addEventListener('touchmove', onTouchMove, { passive: false });

  openBtn.addEventListener('click', start);
  replayBtn.addEventListener('click', resetExperience);
  soundBtn.addEventListener('click', toggleSound);
  soundBtn2.addEventListener('click', toggleSound);

  document.querySelector('.brand').addEventListener('click', (e) => e.preventDefault());

  // a blocked autoplay can be unlocked by the first tap anywhere
  document.addEventListener('pointerdown', (e) => {
    if (state === 'idle' || soundOn || !wantSound) return;
    if (e.target.closest('#soundBtn, #soundBtn2')) return;
    tryAudio();
  }, true);

  // keep the soundtrack glued to the picture
  editVideo.addEventListener('timeupdate', () => {
    if (soundOn && Math.abs(audio.currentTime - editVideo.currentTime) > 0.35) {
      try { audio.currentTime = editVideo.currentTime; } catch (err) {}
    }
  });

  window.addEventListener('resize', () => {
    if (state !== 'idle') return;
    // nothing to recalc until launch; geometry is measured live
  });
})();
