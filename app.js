(function () {
  'use strict';

  var prefersReducedMotion = window.matchMedia('(prefers-reduced-motion: reduce)').matches;

  function $(id) {
    return document.getElementById(id);
  }

  function showToast(msg) {
    var toast = $('toast');
    if (!toast) return;
    toast.textContent = msg;
    toast.classList.remove('is-hidden');
    window.clearTimeout(showToast._timer);
    showToast._timer = window.setTimeout(function () {
      toast.classList.add('is-hidden');
    }, 3200);
  }

  // -----------------------------
  // 0. Web Audio Retro Cartoon FX & Fullscreen Particle Canvas
  // -----------------------------
  var soundEnabled = true;
  var soundBtn = $('sound-toggle-btn');
  var soundIcon = $('sound-icon');
  var audioCtx = null;

  function getAudio() {
    if (!soundEnabled) return null;
    if (!audioCtx && (window.AudioContext || window.webkitAudioContext)) {
      var Ctx = window.AudioContext || window.webkitAudioContext;
      audioCtx = new Ctx();
    }
    if (audioCtx && audioCtx.state === 'suspended') {
      audioCtx.resume().catch(function () {});
    }
    return audioCtx;
  }

  function playTone(freq, type, duration, gainVal, slideTo) {
    var ctx = getAudio();
    if (!ctx) return;
    try {
      var osc = ctx.createOscillator();
      var gain = ctx.createGain();
      osc.type = type || 'triangle';
      osc.frequency.setValueAtTime(freq, ctx.currentTime);
      if (slideTo) {
        osc.frequency.exponentialRampToValueAtTime(slideTo, ctx.currentTime + duration);
      }
      gain.gain.setValueAtTime(gainVal || 0.08, ctx.currentTime);
      gain.gain.exponentialRampToValueAtTime(0.001, ctx.currentTime + duration);
      osc.connect(gain);
      gain.connect(ctx.destination);
      osc.start();
      osc.stop(ctx.currentTime + duration);
    } catch (e) {
      // Ignore audio restrictions
    }
  }

  function playClink(kg) {
    var base = kg >= 20 ? 320 : 460;
    playTone(base, 'triangle', 0.12, 0.1, base * 1.45);
    window.setTimeout(function () {
      playTone(base * 1.6, 'sine', 0.09, 0.06);
    }, 40);
  }

  function playStrain() {
    playTone(115, 'sawtooth', 0.25, 0.04, 165);
  }

  function playPopeyeFanfare() {
    var notes = [392, 523.25, 659.25, 783.99];
    notes.forEach(function (n, idx) {
      window.setTimeout(function () {
        playTone(n, 'triangle', 0.18, 0.11, n * 1.04);
      }, idx * 70);
    });
  }

  if (soundBtn) {
    soundBtn.addEventListener('click', function () {
      soundEnabled = !soundEnabled;
      soundBtn.setAttribute('aria-pressed', soundEnabled ? 'true' : 'false');
      if (soundIcon) soundIcon.textContent = soundEnabled ? '🔊' : '🔇';
      showToast(soundEnabled ? 'Cartoon sound FX ON' : 'Sound FX muted');
    });
  }

  // Fullscreen Spark & Confetti FX Canvas
  var fxCanvas = $('max-fx-canvas');
  var fxCtx = fxCanvas ? fxCanvas.getContext('2d') : null;
  var particles = [];
  var fxActive = false;

  function resizeFx() {
    if (!fxCanvas || !fxCtx) return;
    var dpr = Math.min(window.devicePixelRatio || 1, 2);
    fxCanvas.width = window.innerWidth * dpr;
    fxCanvas.height = window.innerHeight * dpr;
    fxCtx.setTransform(dpr, 0, 0, dpr, 0, 0);
  }

  if (fxCanvas && !prefersReducedMotion) {
    resizeFx();
    window.addEventListener('resize', resizeFx, { passive: true });
  }

  function tickFx() {
    if (!fxCtx) {
      fxActive = false;
      return;
    }
    fxCtx.clearRect(0, 0, window.innerWidth, window.innerHeight);
    for (var i = particles.length - 1; i >= 0; i--) {
      var p = particles[i];
      p.vx *= 0.96;
      p.vy = p.vy * 0.96 + p.g;
      p.x += p.vx;
      p.y += p.vy;
      p.rot += p.vrot;
      p.alpha -= p.decay;
      if (p.alpha <= 0.02) {
        particles.splice(i, 1);
        continue;
      }
      fxCtx.save();
      fxCtx.globalAlpha = p.alpha;
      fxCtx.translate(p.x, p.y);
      fxCtx.rotate(p.rot);
      fxCtx.fillStyle = p.color;
      if (p.shape === 'star') {
        fxCtx.fillRect(-p.size, -p.size * 0.35, p.size * 2, p.size * 0.7);
        fxCtx.fillRect(-p.size * 0.35, -p.size, p.size * 0.7, p.size * 2);
      } else {
        fxCtx.fillRect(-p.size / 2, -p.size / 2, p.size, p.size * 1.4);
      }
      fxCtx.restore();
    }
    if (particles.length) {
      window.requestAnimationFrame(tickFx);
    } else {
      fxActive = false;
    }
  }

  function burstConfetti(x, y, count, palette) {
    if (prefersReducedMotion || !fxCtx) return;
    var colors = palette || ['#f29e4c', '#4ade80', '#38bdf8', '#e04f33', '#ffffff'];
    var n = count || 24;
    for (var i = 0; i < n; i++) {
      var ang = Math.random() * Math.PI * 2;
      var spd = 3 + Math.random() * 9;
      particles.push({
        x: x,
        y: y,
        vx: Math.cos(ang) * spd,
        vy: Math.sin(ang) * spd - 2.5,
        g: 0.22,
        size: 4 + Math.random() * 5,
        rot: Math.random() * Math.PI,
        vrot: (Math.random() - 0.5) * 0.25,
        alpha: 1,
        decay: 0.018 + Math.random() * 0.015,
        shape: Math.random() < 0.4 ? 'star' : 'rect',
        color: colors[Math.floor(Math.random() * colors.length)]
      });
    }
    if (!fxActive) {
      fxActive = true;
      window.requestAnimationFrame(tickFx);
    }
  }

  function burstAtEl(el, count, palette) {
    if (!el) return;
    var r = el.getBoundingClientRect();
    burstConfetti(r.left + r.width / 2, r.top + r.height / 2, count, palette);
  }

  // -----------------------------
  // 1. Scroll Progress, Custom Designer Cursor & Hero Parallax
  // -----------------------------
  var scrollBar = $('scroll-progress');
  if (scrollBar) {
    window.addEventListener(
      'scroll',
      function () {
        var doc = document.documentElement;
        var max = doc.scrollHeight - window.innerHeight;
        var ratio = max > 0 ? Math.min(1, Math.max(0, window.scrollY / max)) : 0;
        scrollBar.style.transform = 'scaleX(' + ratio.toFixed(4) + ')';
      },
      { passive: true }
    );
  }

  var designerCursor = $('designer-cursor');
  var cursorLabel = $('designer-cursor-label');
  if (designerCursor && !prefersReducedMotion && window.matchMedia('(pointer: fine)').matches) {
    var cx = -100;
    var cy = -100;
    var tx = -100;
    var ty = -100;
    window.addEventListener(
      'pointermove',
      function (e) {
        tx = e.clientX;
        ty = e.clientY;
        var hit = e.target.closest('button, a, .dish-card, .gallery-card, .bento-card');
        if (hit) {
          designerCursor.classList.add('is-active');
          var lbl = hit.getAttribute('data-cursor') || (hit.classList.contains('dish-card') || hit.classList.contains('gallery-card') ? 'VIEW' : '');
          if (cursorLabel) cursorLabel.textContent = lbl;
        } else {
          designerCursor.classList.remove('is-active');
          if (cursorLabel) cursorLabel.textContent = '';
        }
      },
      { passive: true }
    );
    function tickCursor() {
      cx += (tx - cx) * 0.22;
      cy += (ty - cy) * 0.22;
      designerCursor.style.transform = 'translate3d(' + cx.toFixed(1) + 'px, ' + cy.toFixed(1) + 'px, 0) translate(-50%, -50%)';
      window.requestAnimationFrame(tickCursor);
    }
    window.requestAnimationFrame(tickCursor);
  }

  var heroSection = $('home');
  var heroFloatCard = document.querySelector('.hero__float-card');
  var heroSeal = document.querySelector('.hero__seal');
  if (heroSection && !prefersReducedMotion) {
    heroSection.addEventListener(
      'pointermove',
      function (e) {
        var r = heroSection.getBoundingClientRect();
        var nx = (e.clientX - r.left) / r.width - 0.5;
        var ny = (e.clientY - r.top) / r.height - 0.5;
        if (heroFloatCard) {
          heroFloatCard.style.transform = 'rotate(' + (6 - nx * 4).toFixed(1) + 'deg) translate(' + (nx * 14).toFixed(1) + 'px, ' + (ny * 12).toFixed(1) + 'px)';
        }
        if (heroSeal) {
          heroSeal.style.transform = 'rotate(' + (-12 + nx * 8).toFixed(1) + 'deg) translate(' + (-nx * 10).toFixed(1) + 'px, ' + (-ny * 10).toFixed(1) + 'px)';
        }
      },
      { passive: true }
    );
  }

  // Mobile Nav & Active Section Underline
  // -----------------------------
  var menuToggle = $('menu-toggle');
  var mobileDrawer = $('mobile-drawer');
  if (menuToggle && mobileDrawer) {
    menuToggle.addEventListener('click', function () {
      var open = mobileDrawer.classList.toggle('is-open');
      menuToggle.setAttribute('aria-expanded', open ? 'true' : 'false');
    });
    mobileDrawer.querySelectorAll('a').forEach(function (a) {
      a.addEventListener('click', function () {
        mobileDrawer.classList.remove('is-open');
        menuToggle.setAttribute('aria-expanded', 'false');
      });
    });
  }

  var navLinks = document.querySelectorAll('.nav__link[data-section]');
  var trackedSections = ['home', 'iron-lab', 'programs', 'classes', 'space', 'visit']
    .map(function (id) {
      return $(id);
    })
    .filter(Boolean);

  if ('IntersectionObserver' in window && trackedSections.length) {
    var navObserver = new IntersectionObserver(
      function (entries) {
        entries.forEach(function (entry) {
          if (!entry.isIntersecting) return;
          navLinks.forEach(function (link) {
            link.classList.toggle('is-active', link.getAttribute('data-section') === entry.target.id);
          });
        });
      },
      { rootMargin: '-25% 0px -60% 0px', threshold: 0 }
    );
    trackedSections.forEach(function (sec) {
      navObserver.observe(sec);
    });
  }

  // -----------------------------
  // 2. Scroll Reveal (.reveal -> .visible) + Staggered Grid Timing
  // -----------------------------
  document.querySelectorAll('.dish-card, .bento-card').forEach(function (el, idx) {
    el.style.transitionDelay = (idx % 4) * 55 + 'ms';
  });
  var revealEls = document.querySelectorAll('.reveal');
  if ('IntersectionObserver' in window && revealEls.length) {
    var revObserver = new IntersectionObserver(
      function (entries) {
        entries.forEach(function (entry) {
          if (entry.isIntersecting) {
            entry.target.classList.add('visible');
            revObserver.unobserve(entry.target);
          }
        });
      },
      { threshold: 0.1 }
    );
    revealEls.forEach(function (el) {
      revObserver.observe(el);
    });
  } else {
    revealEls.forEach(function (el) {
      el.classList.add('visible');
    });
  }

  // -----------------------------
  // 3. POPEYE BARBELL PUMP SIMULATOR (#iron-lab)
  // -----------------------------
  var platePairs = []; // e.g. [25, 20, 10] -> per side
  var MAX_PAIRS = 7;
  var totalTonnage = 0;
  var isStruggling = false;
  var isLockedOut = false;
  var spinachBoosted = false;

  var plateMeta = {
    5: { h: 42, w: 7, fill: '#ffffff', stroke: '#0e1525' },
    10: { h: 54, w: 9, fill: '#d8e6ec', stroke: '#0e1525' },
    15: { h: 66, w: 10, fill: '#ffd166', stroke: '#0e1525' },
    20: { h: 78, w: 11, fill: '#3b82f6', stroke: '#0e1525' },
    25: { h: 90, w: 13, fill: '#e04f33', stroke: '#0e1525' }
  };

  var pumpStage = $('pump-stage');
  var popeyeSvg = $('popeye-svg');
  var statusPill = $('stage-status-pill');
  var platesPill = $('stage-plates-pill');
  var comicCallout = $('comic-callout');
  var barWeightKgEl = $('bar-weight-kg');
  var barWeightLbEl = $('bar-weight-lb');
  var pumpRankBadge = $('pump-rank-badge');
  var effortPctEl = $('effort-pct');
  var effortFillEl = $('effort-fill');
  var pumpPctEl = $('pump-pct');
  var pumpFillEl = $('pump-fill');
  var tonnageValEl = $('tonnage-val');

  var barbellGroup = $('barbell-group');
  var barbellShaft = $('barbell-shaft');
  var barbellOutline = $('barbell-shaft-outline');
  var platesLeftEl = $('plates-left');
  var platesRightEl = $('plates-right');
  var collarL = $('collar-l');
  var collarR = $('collar-r');

  var baseArms = $('base-arms');
  var popeyeMuscles = $('popeye-muscles');
  var torsoAbs = $('torso-abs');
  var powerAura = $('power-aura');
  var eyesNormal = $('eyes-normal');
  var eyesStruggle = $('eyes-struggle');
  var mouthSmile = $('mouth-smile');
  var mouthGrit = $('mouth-grit');
  var headSkin = $('head-skin');
  var browL = $('brow-l');
  var browR = $('brow-r');
  var lifterRig = $('lifter-rig');

  function getTotalKg() {
    var sumPlates = platePairs.reduce(function (acc, kg) {
      return acc + kg * 2;
    }, 0);
    return 20 + sumPlates;
  }

  function renderPlatesAndBend(totalKg, strugglingPhase, lockedPhase, animateNewest) {
    if (!platesLeftEl || !platesRightEl || !barbellShaft) return;
    platesLeftEl.innerHTML = '';
    platesRightEl.innerHTML = '';

    // Compute bend amount at bar ends based on weight
    var extraKg = totalKg - 20;
    var bend = strugglingPhase ? Math.min(26, extraKg * 0.11) : Math.min(18, extraKg * 0.065);
    if (lockedPhase) bend = Math.min(12, extraKg * 0.04);

    var midY = 124;
    var endY = midY + bend;
    var pathD = 'M52,' + endY.toFixed(1) + ' Q240,' + (midY - bend * 0.35).toFixed(1) + ' 428,' + endY.toFixed(1);
    barbellShaft.setAttribute('d', pathD);
    if (barbellOutline) barbellOutline.setAttribute('d', pathD);

    // Position barbell height (drops slightly under strain, lifts high overhead on lockout!)
    if (barbellGroup) {
      var barY = lockedPhase ? -52 : strugglingPhase ? 26 : Math.min(18, extraKg * 0.07);
      barbellGroup.style.setProperty('--bar-y', barY + 'px');
      barbellGroup.style.transform = 'translateY(' + barY + 'px)';
      if (animateNewest && !prefersReducedMotion) {
        barbellGroup.classList.remove('bar-recoil');
        void barbellGroup.offsetWidth;
        barbellGroup.classList.add('bar-recoil');
      }
    }

    var xLeft = 104;
    var xRight = 376;
    platePairs.forEach(function (kg, i) {
      var m = plateMeta[kg] || plateMeta[10];
      var dropY = bend * (0.28 + i * 0.09);
      var cy = midY + dropY;
      var isNewest = animateNewest && i === platePairs.length - 1;

      var rectL = document.createElementNS('http://www.w3.org/2000/svg', 'rect');
      rectL.setAttribute('x', xLeft - m.w);
      rectL.setAttribute('y', cy - m.h / 2);
      rectL.setAttribute('width', m.w);
      rectL.setAttribute('height', m.h);
      rectL.setAttribute('rx', '3');
      rectL.setAttribute('fill', m.fill);
      rectL.setAttribute('stroke', m.stroke);
      rectL.setAttribute('stroke-width', '2.5');
      if (isNewest) rectL.setAttribute('class', 'plate-drop-anim');
      platesLeftEl.appendChild(rectL);

      var rectR = document.createElementNS('http://www.w3.org/2000/svg', 'rect');
      rectR.setAttribute('x', xRight);
      rectR.setAttribute('y', cy - m.h / 2);
      rectR.setAttribute('width', m.w);
      rectR.setAttribute('height', m.h);
      rectR.setAttribute('rx', '3');
      rectR.setAttribute('fill', m.fill);
      rectR.setAttribute('stroke', m.stroke);
      rectR.setAttribute('stroke-width', '2.5');
      if (isNewest) rectR.setAttribute('class', 'plate-drop-anim');
      platesRightEl.appendChild(rectR);

      xLeft -= m.w + 2;
      xRight += m.w + 2;
    });

    if (collarL) collarL.setAttribute('y', midY + bend * 0.2 - 10);
    if (collarR) collarR.setAttribute('y', midY + bend * 0.2 - 10);
  }

  function updateCartoonState(animateNewest) {
    var totalKg = getTotalKg();
    var totalLb = Math.round(totalKg * 2.20462);
    var extraRatio = Math.min(1, (totalKg - 20) / 220);

    if (barWeightKgEl) barWeightKgEl.textContent = totalKg + ' KG';
    if (barWeightLbEl) {
      barWeightLbEl.textContent =
        totalLb + ' LB · ' + (platePairs.length ? platePairs.length + ' PLATE PAIRS LOADED' : 'EMPTY OLYMPIC BAR');
    }
    if (platesPill) {
      platesPill.textContent = platePairs.length + ' PLATES PER SIDE';
    }

    // Visual classes on stage & svg
    if (pumpStage) {
      pumpStage.classList.toggle('is-shaking', isStruggling);
      pumpStage.classList.toggle('is-pumped', isLockedOut || spinachBoosted);
    }
    if (popeyeSvg) {
      popeyeSvg.classList.toggle('state-loading', !isLockedOut && totalKg >= 60 && totalKg < 130);
      popeyeSvg.classList.toggle('state-struggle', isStruggling || (!isLockedOut && totalKg >= 130));
      popeyeSvg.classList.toggle('state-lockout', isLockedOut);
    }

    // Effort & Muscle Pump meters
    var effortPct = isLockedOut ? 100 : Math.min(98, Math.round(12 + extraRatio * 86));
    var pumpPct = isLockedOut
      ? Math.min(100, Math.round(62 + extraRatio * 38 + (spinachBoosted ? 25 : 0)))
      : Math.round(extraRatio * 28);

    if (effortPctEl) effortPctEl.textContent = effortPct + '%';
    if (effortFillEl) effortFillEl.style.width = effortPct + '%';
    if (pumpPctEl) pumpPctEl.textContent = pumpPct + '%';
    if (pumpFillEl) pumpFillEl.style.width = pumpPct + '%';

    // Facial expressions + Muscle growth visibility
    var strained = isStruggling || (!isLockedOut && totalKg >= 120);
    if (eyesNormal) eyesNormal.setAttribute('opacity', strained ? '0' : '1');
    if (eyesStruggle) eyesStruggle.setAttribute('opacity', strained ? '1' : '0');
    if (mouthSmile) mouthSmile.setAttribute('opacity', strained ? '0' : '1');
    if (mouthGrit) mouthGrit.setAttribute('opacity', strained ? '1' : '0');

    if (browL) {
      browL.setAttribute('d', strained ? 'M220,111 L236,118' : 'M221,114 Q229,111 236,115');
    }
    if (browR) {
      browR.setAttribute('d', strained ? 'M260,111 L244,118' : 'M244,115 Q251,111 259,114');
    }
    if (headSkin) {
      headSkin.setAttribute('fill', strained ? 'url(#pumpSkinGrad)' : 'url(#skinGrad)');
    }

    // Muscle pop! Gradually swell forearms during heavy loading, then explode into full Popeye pump on lockout!
    var showFullMuscles = isLockedOut || spinachBoosted || totalKg >= 200;
    var partialPump = !showFullMuscles && totalKg >= 80;
    if (baseArms) baseArms.setAttribute('opacity', showFullMuscles ? '0' : partialPump ? '0.45' : '1');
    if (popeyeMuscles) {
      var muscleScale = showFullMuscles
        ? (1.0 + extraRatio * 0.24 + (spinachBoosted ? 0.14 : 0)).toFixed(2)
        : (0.48 + extraRatio * 0.36).toFixed(2);
      popeyeMuscles.style.setProperty('--pump-scale', muscleScale);
      popeyeMuscles.setAttribute('opacity', showFullMuscles ? '1' : partialPump ? '0.78' : '0');
      popeyeMuscles.style.transform = 'scale(' + muscleScale + ')';
    }
    if (torsoAbs) torsoAbs.setAttribute('opacity', showFullMuscles ? '1' : '0');
    if (powerAura) powerAura.setAttribute('opacity', isLockedOut || spinachBoosted ? '1' : '0');

    if (lifterRig) {
      if (isStruggling) {
        lifterRig.style.transform = 'translateY(14px) scaleY(0.95)';
      } else if (isLockedOut) {
        lifterRig.style.transform = 'translateY(-4px) scale(1.03)';
      } else {
        lifterRig.style.transform = '';
      }
    }

    // Rank badge & Comic Callout
    var rank = 'NOODLE ARMS';
    var callout = 'ADD WEIGHT!';
    var pillText = 'READY TO LIFT';

    if (spinachBoosted) {
      rank = 'POPEYE GOD 💪';
      callout = 'SPINACH POWER!! 🥬';
      pillText = 'SPINACH OVERDRIVE';
    } else if (isStruggling) {
      rank = 'HOLD ON!!';
      callout = 'HHNNNNGH!!';
      pillText = 'MAX STRAIN!';
    } else if (isLockedOut) {
      rank = totalKg >= 200 ? 'TITAN FOREARMS' : totalKg >= 120 ? 'SAILOR PUMP' : 'WARMED UP';
      callout = totalKg >= 160 ? 'BAM! FULL PUMP!' : 'EASY LOCKOUT!';
      pillText = 'PR LOCKED IN!';
    } else if (totalKg >= 140) {
      rank = 'HEAVY STEEL';
      callout = 'PRESS LIFT & PUMP!';
      pillText = 'HEAVY LOAD';
    } else if (totalKg >= 60) {
      rank = 'GETTING HEAVY';
      callout = 'KEEP STACKING!';
      pillText = 'LOADING BAR';
    }

    if (pumpRankBadge) pumpRankBadge.textContent = rank;
    if (comicCallout) {
      comicCallout.textContent = callout;
      comicCallout.classList.toggle('is-pop', isLockedOut || spinachBoosted);
    }
    if (statusPill) {
      statusPill.textContent = pillText;
      statusPill.className = spinachBoosted
        ? 'hud-pill hud-pill--spinach'
        : 'hud-pill hud-pill--gold';
    }

    renderPlatesAndBend(totalKg, isStruggling, isLockedOut, animateNewest);
  }

  function triggerLiftSequence(withSpinach) {
    if (isStruggling) return;
    var totalKg = getTotalKg();
    isLockedOut = false;
    spinachBoosted = !!withSpinach;
    isStruggling = true;
    updateCartoonState(false);
    playStrain();

    if (withSpinach && popeyeSvg && !prefersReducedMotion) {
      popeyeSvg.classList.remove('spinach-flying');
      void popeyeSvg.offsetWidth;
      popeyeSvg.classList.add('spinach-flying');
    }

    var strainMs = prefersReducedMotion ? 80 : totalKg >= 100 || withSpinach ? 850 : 420;
    window.setTimeout(function () {
      isStruggling = false;
      isLockedOut = true;
      totalTonnage += totalKg;
      if (tonnageValEl) tonnageValEl.textContent = totalTonnage.toLocaleString();
      updateCartoonState(false);
      if (popeyeSvg && !prefersReducedMotion) {
        popeyeSvg.classList.remove('dust-active');
        void popeyeSvg.offsetWidth;
        popeyeSvg.classList.add('dust-active');
      }
      playPopeyeFanfare();
      burstAtEl(
        popeyeSvg,
        withSpinach ? 58 : 38,
        withSpinach ? ['#4ade80', '#2ea44f', '#f29e4c', '#ffffff'] : null
      );
      showToast(
        (withSpinach ? '🥬 SPINACH BOOST! ' : '💪 PUMP UNLOCKED! ') +
          'Locked out ' +
          totalKg +
          ' KG overhead!'
      );
    }, strainMs);
  }

  function addPlatePair(kg, fxX, fxY) {
    if (platePairs.length >= MAX_PAIRS) {
      showToast('Bar sleeves full! Hit Lift & Pump! ⚡');
      return false;
    }
    platePairs.push(kg);
    isLockedOut = false;
    spinachBoosted = false;
    updateCartoonState(true);
    playClink(kg);
    if (typeof fxX === 'number' && typeof fxY === 'number') {
      burstConfetti(fxX, fxY, 18);
    }
    return true;
  }

  // Click + Pointer Drag-and-Drop onto #pump-stage
  var dragGhost = $('drag-plate-ghost');
  var dragGhostKg = $('drag-plate-kg');
  var dropHintText = $('barbell-drop-hint-text');
  var dragState = null;
  var suppressNextPlateClick = false;

  function isPointOverStage(x, y) {
    if (!pumpStage) return false;
    var r = pumpStage.getBoundingClientRect();
    return x >= r.left && x <= r.right && y >= r.top && y <= r.bottom;
  }

  function cleanupPlateDrag() {
    if (dragState && dragState.btn) {
      dragState.btn.classList.remove('is-dragging');
    }
    if (dragGhost) dragGhost.classList.add('is-hidden');
    if (pumpStage) {
      pumpStage.classList.remove('is-drop-ready', 'is-drop-hover');
    }
    dragState = null;
  }

  document.querySelectorAll('[data-add-plate]').forEach(function (btn) {
    btn.addEventListener('pointerdown', function (e) {
      if (e.button !== undefined && e.button !== 0) return;
      var kg = parseInt(btn.getAttribute('data-add-plate'), 10) || 10;
      dragState = {
        btn: btn,
        kg: kg,
        startX: e.clientX,
        startY: e.clientY,
        active: false
      };
    });

    btn.addEventListener('click', function () {
      if (suppressNextPlateClick) {
        suppressNextPlateClick = false;
        return;
      }
      var kg = parseInt(btn.getAttribute('data-add-plate'), 10) || 10;
      if (addPlatePair(kg)) {
        burstAtEl(btn, 14);
      }
    });
  });

  window.addEventListener('pointermove', function (e) {
    if (!dragState) return;
    var dist = Math.hypot(e.clientX - dragState.startX, e.clientY - dragState.startY);
    if (!dragState.active && dist >= 8) {
      dragState.active = true;
      dragState.btn.classList.add('is-dragging');
      if (dragGhost) {
        var meta = plateMeta[dragState.kg] || plateMeta[10];
        dragGhost.style.background = meta.fill;
        if (dragGhostKg) dragGhostKg.textContent = dragState.kg;
        dragGhost.classList.remove('is-hidden');
      }
      if (pumpStage) pumpStage.classList.add('is-drop-ready');
      if (dropHintText) {
        dropHintText.textContent = 'DROP +' + dragState.kg + ' KG ON BARBELL';
      }
    }
    if (!dragState.active) return;

    if (dragGhost) {
      var tilt = Math.max(-18, Math.min(18, (e.movementX || 0) * 0.9));
      dragGhost.style.transform =
        'translate3d(' + e.clientX + 'px, ' + e.clientY + 'px, 0) translate(-50%, -50%) rotate(' + tilt.toFixed(1) + 'deg)';
    }

    if (pumpStage) {
      var over = isPointOverStage(e.clientX, e.clientY);
      pumpStage.classList.toggle('is-drop-hover', over);
      if (dropHintText) {
        dropHintText.textContent = over
          ? 'RELEASE TO LOAD +' + dragState.kg + ' KG PAIR!'
          : 'DROP +' + dragState.kg + ' KG ON BARBELL';
      }
    }
  }, { passive: true });

  window.addEventListener('pointerup', function (e) {
    if (!dragState) return;
    var wasActive = dragState.active;
    var kg = dragState.kg;
    cleanupPlateDrag();

    if (wasActive) {
      suppressNextPlateClick = true;
      window.setTimeout(function () {
        suppressNextPlateClick = false;
      }, 80);

      if (isPointOverStage(e.clientX, e.clientY)) {
        if (addPlatePair(kg, e.clientX, e.clientY)) {
          showToast('Dropped +' + kg + ' KG pair onto barbell!');
        }
      }
    }
  });

  window.addEventListener('pointercancel', cleanupPlateDrag);

  var liftItBtn = $('lift-it-btn');
  if (liftItBtn) {
    liftItBtn.addEventListener('click', function () {
      if (platePairs.length === 0) {
        // Add a starter 20kg pair automatically if empty so user gets instant delight!
        platePairs.push(20, 25);
      }
      triggerLiftSequence(false);
    });
  }

  var spinachBtn = $('spinach-btn');
  if (spinachBtn) {
    spinachBtn.addEventListener('click', function () {
      while (platePairs.length < 4) {
        platePairs.push(25);
      }
      triggerLiftSequence(true);
    });
  }

  var flexBtn = $('flex-btn');
  if (flexBtn) {
    flexBtn.addEventListener('click', function () {
      if (!isLockedOut && !spinachBoosted) {
        isLockedOut = true;
      }
      updateCartoonState();
      if (popeyeSvg) {
        popeyeSvg.classList.remove('state-flex');
        void popeyeSvg.offsetWidth;
        popeyeSvg.classList.add('state-flex');
      }
      playPopeyeFanfare();
      burstAtEl(popeyeSvg, 28, ['#f29e4c', '#38bdf8', '#4ade80']);
    });
  }

  var undoPlateBtn = $('undo-plate-btn');
  if (undoPlateBtn) {
    undoPlateBtn.addEventListener('click', function () {
      if (!platePairs.length) return;
      platePairs.pop();
      isLockedOut = false;
      spinachBoosted = false;
      updateCartoonState();
      playClink(10);
    });
  }

  var resetBarBtn = $('reset-bar-btn');
  if (resetBarBtn) {
    resetBarBtn.addEventListener('click', function () {
      platePairs = [];
      isStruggling = false;
      isLockedOut = false;
      spinachBoosted = false;
      updateCartoonState();
    });
  }

  updateCartoonState();

  // -----------------------------
  // 4. Class Discipline Filter, Search & Holographic Tilt
  // -----------------------------
  var activeCategory = 'all';
  var searchQuery = '';
  var filterPills = document.querySelectorAll('.filter-pill');
  var classCards = document.querySelectorAll('.dish-card');
  var menuSearch = $('menu-search');
  var menuEmpty = $('menu-empty');

  if (!prefersReducedMotion) {
    classCards.forEach(function (card) {
      card.addEventListener('mousemove', function (e) {
        var rect = card.getBoundingClientRect();
        var px = ((e.clientX - rect.left) / rect.width) * 100;
        var py = ((e.clientY - rect.top) / rect.height) * 100;
        card.style.setProperty('--mx', px.toFixed(1) + '%');
        card.style.setProperty('--my', py.toFixed(1) + '%');
        var x = (e.clientX - rect.left) / rect.width - 0.5;
        var y = (e.clientY - rect.top) / rect.height - 0.5;
        card.style.transform =
          'perspective(800px) rotateX(' + (-y * 5).toFixed(2) + 'deg) rotateY(' + (x * 5).toFixed(2) + 'deg) translateY(-4px)';
      });
      card.addEventListener('mouseleave', function () {
        card.style.transform = '';
      });
    });
  }

  function applyClassFilter() {
    var visibleCount = 0;
    classCards.forEach(function (card) {
      var cat = card.getAttribute('data-category');
      var text = (card.textContent || '').toLowerCase();
      var matchCat = activeCategory === 'all' || cat === activeCategory;
      var matchSearch = !searchQuery || text.indexOf(searchQuery) !== -1;
      var show = matchCat && matchSearch;
      card.classList.toggle('is-hidden', !show);
      if (show) visibleCount += 1;
    });
    if (menuEmpty) {
      menuEmpty.hidden = visibleCount > 0;
    }
  }

  function setCategory(cat) {
    activeCategory = cat;
    filterPills.forEach(function (pill) {
      var active = pill.getAttribute('data-filter') === cat;
      pill.classList.toggle('is-active', active);
      pill.setAttribute('aria-pressed', active ? 'true' : 'false');
    });
    applyClassFilter();
  }

  filterPills.forEach(function (pill) {
    pill.addEventListener('click', function () {
      setCategory(pill.getAttribute('data-filter'));
    });
  });

  if (menuSearch) {
    menuSearch.addEventListener('input', function () {
      searchQuery = menuSearch.value.trim().toLowerCase();
      applyClassFilter();
    });
  }

  var resetMenuBtn = $('menu-reset-btn');
  if (resetMenuBtn) {
    resetMenuBtn.addEventListener('click', function () {
      if (menuSearch) menuSearch.value = '';
      searchQuery = '';
      setCategory('all');
    });
  }

  document.querySelectorAll('[data-jump-category]').forEach(function (tile) {
    tile.addEventListener('click', function () {
      var cat = tile.getAttribute('data-jump-category');
      setCategory(cat);
      var classesEl = $('classes');
      if (classesEl) classesEl.scrollIntoView({ behavior: 'smooth' });
    });
  });

  // -----------------------------
  // 5. Bookings Storage & Modals
  // -----------------------------
  var STORAGE_KEY = 'verdant-iron-bookings';

  function loadBookings() {
    try {
      return JSON.parse(window.localStorage.getItem(STORAGE_KEY) || '[]');
    } catch (e) {
      return [];
    }
  }

  function saveBooking(item) {
    var list = loadBookings();
    list.unshift(item);
    try {
      window.localStorage.setItem(STORAGE_KEY, JSON.stringify(list.slice(0, 12)));
    } catch (e) {
      // Ignore storage failures
    }
    updateBookingsBadge();
  }

  function updateBookingsBadge() {
    var countEl = $('requests-count');
    if (!countEl) return;
    var n = loadBookings().length;
    countEl.textContent = n > 0 ? ' (' + n + ')' : '';
  }
  updateBookingsBadge();

  function renderBookingsDialog() {
    var listEl = $('requests-list');
    if (!listEl) return;
    var items = loadBookings();
    listEl.innerHTML = '';
    if (!items.length) {
      listEl.innerHTML =
        '<p style="color: var(--muted); margin: 8px 0;">No trial sessions or coaching requests saved yet. Use the quick booking bar or program cards to reserve your slot.</p>';
      return;
    }
    items.forEach(function (req, idx) {
      var row = document.createElement('div');
      row.className = 'request-item';
      row.innerHTML =
        '<div>' +
        '<div style="font-size:10px;font-weight:800;letter-spacing:0.14em;text-transform:uppercase;color:var(--bronze);">' +
        req.type +
        '</div>' +
        '<div style="font-weight:700;margin:2px 0;">' +
        req.summary +
        '</div>' +
        '<div style="font-size:12.5px;color:var(--muted);">' +
        req.meta +
        '</div>' +
        '</div>' +
        '<button type="button" data-del-req="' +
        idx +
        '" class="chip-link">Remove</button>';
      listEl.appendChild(row);
    });
    listEl.querySelectorAll('[data-del-req]').forEach(function (btn) {
      btn.addEventListener('click', function () {
        var idx = parseInt(btn.getAttribute('data-del-req'), 10);
        var next = loadBookings();
        next.splice(idx, 1);
        try {
          window.localStorage.setItem(STORAGE_KEY, JSON.stringify(next));
        } catch (e) {
          // Ignore
        }
        updateBookingsBadge();
        renderBookingsDialog();
      });
    });
  }

  var quickForm = $('quick-booking-form');
  var qbDate = $('qb-date');
  var qbTime = $('qb-time');
  var qbTrack = $('qb-track');
  if (qbDate && !qbDate.value) {
    qbDate.value = new Date().toISOString().split('T')[0];
  }

  if (quickForm) {
    quickForm.addEventListener('submit', function (e) {
      e.preventDefault();
      var d = qbDate ? qbDate.value : '';
      var t = qbTime ? qbTime.value : '6:00 PM';
      var tr = qbTrack ? qbTrack.value : 'Iron Bay (Strength)';
      saveBooking({
        type: 'TRIAL SESSION',
        summary: tr + ' · ' + d + ' at ' + t,
        meta: 'Reserved via Quick Booking Bar · Rack & locker held'
      });
      burstAtEl(quickForm, 28);
      showToast('Session reserved: ' + tr + ' at ' + t + '.');
    });
  }

  var reserveDialog = $('reserve-dialog');
  var reserveForm = $('reserve-form');
  document.querySelectorAll('[data-open-reserve]').forEach(function (btn) {
    btn.addEventListener('click', function () {
      if (!reserveDialog) return;
      if ($('res-date') && qbDate) $('res-date').value = qbDate.value;
      if ($('res-time') && qbTime) $('res-time').value = qbTime.value;
      if ($('res-track') && qbTrack) $('res-track').value = qbTrack.value;
      reserveDialog.showModal();
    });
  });

  if (reserveForm && reserveDialog) {
    reserveForm.addEventListener('submit', function (e) {
      e.preventDefault();
      var name = $('res-name').value.trim();
      var phone = $('res-phone').value.trim();
      var date = $('res-date').value;
      var time = $('res-time').value;
      var track = $('res-track').value;
      var note = $('res-note').value.trim();
      saveBooking({
        type: 'CLUB TRIAL PASS',
        summary: track + ' · ' + date + ' at ' + time,
        meta: name + ' (' + phone + ')' + (note ? ' · ' + note : '')
      });
      reserveDialog.close();
      reserveForm.reset();
      burstConfetti(window.innerWidth / 2, window.innerHeight / 2, 34);
      showToast('Trial pass confirmed for ' + name + '!');
    });
  }

  var eventDialog = $('event-dialog');
  var eventForm = $('event-form');
  document.querySelectorAll('[data-open-event]').forEach(function (btn) {
    btn.addEventListener('click', function () {
      if (!eventDialog) return;
      var prog = btn.getAttribute('data-open-event');
      if (prog && $('ev-program')) {
        $('ev-program').value = prog;
      }
      eventDialog.showModal();
    });
  });

  if (eventForm && eventDialog) {
    eventForm.addEventListener('submit', function (e) {
      e.preventDefault();
      var prog = $('ev-program').value;
      var sessions = $('ev-sessions').value;
      var date = $('ev-date').value;
      var name = $('ev-name').value.trim();
      var phone = $('ev-phone').value.trim();
      var note = $('ev-note').value.trim();
      saveBooking({
        type: 'COACHING REQUEST',
        summary: prog + ' · ' + sessions + 'x/wk (from ' + date + ')',
        meta: name + ' (' + phone + ')' + (note ? ' · ' + note : '')
      });
      eventDialog.close();
      eventForm.reset();
      burstConfetti(window.innerWidth / 2, window.innerHeight / 2, 30);
      showToast('Coaching request saved for ' + prog + '.');
    });
  }

  var dishDialog = $('dish-dialog');
  classCards.forEach(function (card) {
    card.addEventListener('click', function () {
      if (!dishDialog) return;
      var img = card.querySelector('img');
      var tag = card.querySelector('.dish-card__tag');
      var title = card.querySelector('.dish-card__title');
      var desc = card.querySelector('.dish-card__desc');
      if ($('dish-modal-img') && img) {
        $('dish-modal-img').src = img.src;
        $('dish-modal-img').alt = img.alt;
      }
      if ($('dish-modal-tag') && tag) $('dish-modal-tag').textContent = tag.textContent;
      if ($('dish-modal-title') && title) $('dish-modal-title').textContent = title.textContent;
      if ($('dish-modal-desc') && desc) $('dish-modal-desc').textContent = desc.textContent;
      dishDialog.showModal();
    });
  });

  var dishAskBtn = $('dish-modal-ask');
  if (dishAskBtn && dishDialog && reserveDialog) {
    dishAskBtn.addEventListener('click', function () {
      var className = $('dish-modal-title') ? $('dish-modal-title').textContent : '';
      dishDialog.close();
      if ($('res-note')) $('res-note').value = 'Joining class: ' + className;
      reserveDialog.showModal();
    });
  }

  var galleryDialog = $('gallery-dialog');
  document.querySelectorAll('.gallery-card').forEach(function (card) {
    card.addEventListener('click', function () {
      if (!galleryDialog) return;
      var img = card.querySelector('img');
      var label = card.getAttribute('data-title') || 'Our Space';
      var caption = card.getAttribute('data-caption') || '';
      if ($('gallery-modal-title')) $('gallery-modal-title').textContent = label;
      if ($('gallery-modal-caption')) $('gallery-modal-caption').textContent = caption;
      if ($('gallery-modal-img') && img) {
        $('gallery-modal-img').src = img.src;
        $('gallery-modal-img').alt = img.alt;
      }
      galleryDialog.showModal();
    });
  });

  var requestsDialog = $('requests-dialog');
  var openRequestsBtn = $('open-requests-btn');
  if (openRequestsBtn && requestsDialog) {
    openRequestsBtn.addEventListener('click', function () {
      renderBookingsDialog();
      requestsDialog.showModal();
    });
  }

  document.querySelectorAll('dialog.modal').forEach(function (dlg) {
    var closeBtn = dlg.querySelector('.modal__close');
    if (closeBtn) {
      closeBtn.addEventListener('click', function () {
        dlg.close();
      });
    }
    dlg.addEventListener('click', function (e) {
      if (e.target === dlg) dlg.close();
    });
  });

  var backTop = $('back-to-top');
  if (backTop) {
    backTop.addEventListener('click', function (e) {
      e.preventDefault();
      window.scrollTo({ top: 0, behavior: 'smooth' });
    });
  }
})();
