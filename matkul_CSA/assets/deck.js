/* ═══════════════════════════════════════════════════════════════
   Cyber Security in Aviation — mesin slide bersama
   Setiap halaman pertemuan cukup berisi <div id="slideshow"> dengan
   .slide, lalu (opsional) mendefinisikan data komponen interaktif:
     window.QUIZ       = [{ q, o:[...], a:<indeks benar>, why }]
     window.STEPPERS   = { key: [{ ico, name, c, title, html }] }
     window.SORTERS    = { key: { bins:[{k,label,c}], items:[{t,k,why}] } }
     window.DRILLS     = { key: { steps:[{ inject, q, opts:[{t, ok, fb}] }], end(score,max) } }
     window.CHECKS     = { key: { items:[{t, sub, c}], levels:[[minPct,'teks'],...] } }
     window.onSlide    = function(slideEl, index) {}   // efek khusus per halaman
   Markup penampung: [data-quiz], [data-stepper=key], [data-sorter=key],
   [data-drill=key], [data-check=key].
   ═══════════════════════════════════════════════════════════════ */
(function () {
  'use strict';
  const $ = (s, r = document) => r.querySelector(s);
  const $$ = (s, r = document) => Array.from(r.querySelectorAll(s));
  const reduceMotion = window.matchMedia('(prefers-reduced-motion: reduce)').matches;

  /* ═══ Navbar (dibuat otomatis) ═══ */
  document.body.insertAdjacentHTML('beforeend',
    '<div id="navbar">' +
    '<a class="nav-home" href="index.html" title="Kembali ke beranda matakuliah">⌂ Beranda MK</a>' +
    '<button class="nav-btn" id="btn-prev" aria-label="Slide sebelumnya">◀ Prev</button>' +
    '<span id="slide-title-bar"></span>' +
    '<div id="progress-bar"><div id="progress-fill"></div></div>' +
    '<span id="slide-counter"></span>' +
    '<button class="nav-btn" id="btn-next" aria-label="Slide berikutnya">Next ▶</button></div>');

  const slides = $$('.slide');
  let current = 0;

  function runSlideFx(slide) {
    $$('[data-count]', slide).forEach(el => {
      const target = parseFloat(el.dataset.count), dec = parseInt(el.dataset.dec || '0', 10);
      const fmt = v => v.toLocaleString('id-ID', { minimumFractionDigits: dec, maximumFractionDigits: dec }) + (el.dataset.suffix || '');
      if (reduceMotion) { el.textContent = fmt(target); return; }
      const t0 = performance.now(), dur = 1500;
      (function tick(t) {
        const p = Math.min(1, (t - t0) / dur), e = 1 - Math.pow(1 - p, 3);
        el.textContent = fmt(target * e);
        if (p < 1) requestAnimationFrame(tick);
      })(t0);
    });
    if (typeof window.onSlide === 'function') window.onSlide(slide, slides.indexOf(slide));
  }

  function goTo(idx) {
    slides[current].classList.remove('active');
    current = Math.max(0, Math.min(idx, slides.length - 1));
    const s = slides[current];
    s.classList.add('active');
    s.scrollTop = 0;
    runSlideFx(s);
    history.replaceState(null, '', '#slide-' + (current + 1));
    updateNav();
  }
  function updateNav() {
    const total = slides.length;
    $('#btn-prev').disabled = current === 0;
    $('#btn-next').disabled = current === total - 1;
    $('#slide-counter').textContent = (current + 1) + ' / ' + total;
    $('#progress-fill').style.width = ((current + 1) / total * 100) + '%';
    $('#slide-title-bar').textContent = slides[current].dataset.title || '';
  }
  $('#btn-prev').addEventListener('click', () => goTo(current - 1));
  $('#btn-next').addEventListener('click', () => goTo(current + 1));
  document.addEventListener('keydown', e => {
    const t = e.target;
    if (t.closest && t.closest('input, textarea, select, [contenteditable]')) return;
    if (t.closest && t.closest('button') && (e.key === ' ' || e.key === 'Enter')) return;
    if (e.key === 'ArrowRight' || e.key === 'PageDown') goTo(current + 1);
    else if (e.key === 'ArrowLeft' || e.key === 'PageUp') goTo(current - 1);
    else if (e.key === 'Home') goTo(0);
    else if (e.key === 'End') goTo(slides.length - 1);
  });
  window.goToSlide = n => goTo(n - 1);

  /* ═══ Stepper ═══ */
  const STEPPERS = window.STEPPERS || {};
  $$('[data-stepper]').forEach(box => {
    const data = STEPPERS[box.dataset.stepper]; if (!data) return;
    box.classList.add('stepper');
    box.style.setProperty('--n', data.length);
    box.innerHTML = '<div class="st-row">' + data.map((s, i) =>
      `<button class="st-btn" data-i="${i}" style="--c:${s.c || '#cfd8e6'}" aria-pressed="false"><div class="st-dot">${s.ico}</div>` +
      `<div class="st-n">${s.n || 'TAHAP ' + (i + 1)}</div><div class="st-name">${s.name}</div></button>`).join('') +
      '</div><div class="st-out"></div>';
    const render = i => {
      $$('.st-btn', box).forEach((b, k) => { b.classList.toggle('on', k === i); b.setAttribute('aria-pressed', k === i); });
      const s = data[i];
      $('.st-out', box).innerHTML = `<div class="st-detail" style="--c:${s.c || 'var(--sky)'}"><h4>${s.ico} ${s.title || s.name}</h4>${s.html}</div>`;
    };
    box.addEventListener('click', e => { const b = e.target.closest('.st-btn'); if (b) render(+b.dataset.i); });
    render(0);
  });

  /* ═══ Sorter ═══ */
  const SORTERS = window.SORTERS || {};
  $$('[data-sorter]').forEach(box => {
    const cfg = SORTERS[box.dataset.sorter]; if (!cfg) return;
    box.classList.add('sorter');
    let sel = null;
    const build = () => {
      const order = cfg.items.map((_, i) => i).sort(() => Math.random() - .5);
      box.innerHTML =
        `<div class="so-pool">${order.map(i => `<button class="so-item" data-i="${i}">${cfg.items[i].t}<span class="so-why">${cfg.items[i].why || ''}</span></button>`).join('')}</div>` +
        `<div class="so-bins" style="--n:${cfg.bins.length}">${cfg.bins.map(b => `<div class="so-bin" data-k="${b.k}" style="--c:${b.c}" role="button" tabindex="0"><h5>${b.label}</h5></div>`).join('')}</div>` +
        `<div class="so-bar"><button class="so-btn" data-act="check">✔ Periksa</button><button class="so-btn alt" data-act="reset">↺ Ulangi</button><span class="so-msg">Klik sebuah kartu, lalu klik kotak kategori tujuannya.</span></div>`;
      sel = null;
    };
    const msg = t => { $('.so-msg', box).innerHTML = t; };
    box.addEventListener('click', e => {
      const it = e.target.closest('.so-item'), bin = e.target.closest('.so-bin'), act = e.target.closest('[data-act]');
      if (act) {
        if (act.dataset.act === 'reset') { build(); return; }
        const placed = $$('.so-bin .so-item', box);
        let ok = 0;
        placed.forEach(p => {
          const good = cfg.items[+p.dataset.i].k === p.closest('.so-bin').dataset.k;
          p.classList.toggle('ok', good); p.classList.toggle('ko', !good); if (good) ok++;
        });
        const left = $$('.so-pool .so-item', box).length;
        msg(`<b>${ok} / ${cfg.items.length}</b> benar` + (left ? ` · ${left} kartu belum ditempatkan` : '') +
          (ok === cfg.items.length ? ' 🎉 Sempurna!' : ' · Kartu merah menampilkan alasannya.'));
        return;
      }
      if (it && !bin) {
        $$('.so-item', box).forEach(x => x.classList.remove('sel'));
        sel = sel === it ? null : it; if (sel) sel.classList.add('sel');
        $$('.so-bin', box).forEach(b => b.classList.toggle('armed', !!sel));
        return;
      }
      if (bin) {
        if (it && it.parentElement === bin && !sel) { $('.so-pool', box).appendChild(it); it.classList.remove('ok', 'ko'); return; }
        if (!sel) return;
        sel.classList.remove('sel', 'ok', 'ko'); bin.appendChild(sel); sel = null;
        $$('.so-bin', box).forEach(b => b.classList.remove('armed'));
      }
    });
    box.addEventListener('keydown', e => { if ((e.key === 'Enter' || e.key === ' ') && e.target.classList.contains('so-bin')) { e.preventDefault(); e.target.click(); } });
    build();
  });

  /* ═══ Drill (skenario bertahap) ═══ */
  const DRILLS = window.DRILLS || {};
  $$('[data-drill]').forEach(box => {
    const cfg = DRILLS[box.dataset.drill]; if (!cfg) return;
    box.classList.add('drill');
    let i = 0, score = 0, done = false;
    const max = cfg.steps.length;
    const render = () => {
      if (i >= max) {
        box.innerHTML = `<div class="dr-head"><span class="dr-step">Selesai</span><span class="dr-score">Skor ${score} / ${max}</span></div>` +
          `<div class="dr-inject">${cfg.end ? cfg.end(score, max) : 'Latihan selesai.'}</div>` +
          `<div class="dr-nav"><button class="so-btn alt" data-act="restart">↺ Ulangi latihan</button></div>`;
        return;
      }
      const s = cfg.steps[i]; done = false;
      box.innerHTML = `<div class="dr-head"><span class="dr-step">${s.label || 'Langkah ' + (i + 1) + ' dari ' + max}</span><span class="dr-score">Skor ${score} / ${max}</span></div>` +
        `<div class="dr-inject">${s.inject}</div><div class="dr-q">${s.q}</div>` +
        `<div class="dr-opts">${s.opts.map((o, k) => `<button class="dr-opt" data-k="${k}">${String.fromCharCode(65 + k)}. ${o.t}</button>`).join('')}</div>` +
        `<div class="dr-fb"></div><div class="dr-nav"><button class="so-btn" data-act="next" style="display:none">Lanjut ▶</button></div>`;
    };
    box.addEventListener('click', e => {
      const o = e.target.closest('.dr-opt'), act = e.target.closest('[data-act]');
      if (act && act.dataset.act === 'restart') { i = 0; score = 0; render(); return; }
      if (act && act.dataset.act === 'next') { i++; render(); return; }
      if (!o || done) return;
      done = true;
      const s = cfg.steps[i], pick = s.opts[+o.dataset.k];
      $$('.dr-opt', box).forEach((b, k) => { b.disabled = true; if (s.opts[k].ok) b.classList.add('good'); });
      if (!pick.ok) o.classList.add('bad'); else score++;
      const fb = $('.dr-fb', box);
      fb.className = 'dr-fb show ' + (pick.ok ? 'ok' : 'ko');
      fb.innerHTML = (pick.ok ? '✅ ' : '⚠️ ') + pick.fb;
      $('.dr-score', box).textContent = `Skor ${score} / ${max}`;
      $('[data-act=next]', box).style.display = '';
      $('[data-act=next]', box).textContent = i + 1 < max ? 'Lanjut ▶' : 'Lihat hasil ▶';
    });
    render();
  });

  /* ═══ Checklist berskor (disimpan di localStorage) ═══ */
  const CHECKS = window.CHECKS || {};
  $$('[data-check]').forEach(box => {
    const key = box.dataset.check, cfg = CHECKS[key]; if (!cfg) return;
    const store = 'csa-check-' + location.pathname.split('/').pop() + '-' + key;
    let saved = [];
    try { saved = JSON.parse(localStorage.getItem(store) || '[]'); } catch (e) { saved = []; }
    box.innerHTML = `<div class="chk">${cfg.items.map((it, i) =>
      `<label style="--c:${it.c || '#d6dfeb'}"><input type="checkbox" data-i="${i}" ${saved.includes(i) ? 'checked' : ''}><span>${it.t}${it.sub ? `<small>${it.sub}</small>` : ''}</span></label>`).join('')}</div>` +
      `<div class="chk-score"><span class="chk-lbl"></span><div class="trk"><i></i></div><b>0%</b></div>`;
    const upd = () => {
      const on = $$('input', box).filter(c => c.checked).map(c => +c.dataset.i);
      try { localStorage.setItem(store, JSON.stringify(on)); } catch (e) { /* abaikan */ }
      const pct = Math.round(on.length / cfg.items.length * 100);
      $('.chk-score i', box).style.width = pct + '%';
      $('.chk-score b', box).textContent = pct + '%';
      const lv = (cfg.levels || []).filter(l => pct >= l[0]).pop();
      $('.chk-lbl', box).textContent = lv ? lv[1] : '';
    };
    box.addEventListener('change', upd);
    upd();
  });

  /* ═══ Kuis ═══ */
  const QUIZ = window.QUIZ || [];
  const qBox = $('[data-quiz]');
  if (qBox && QUIZ.length) {
    qBox.classList.add('quiz');
    let answers = [];
    const total = QUIZ.length;
    const verdict = s => {
      const r = s / total;
      return r === 1 ? 'Sempurna! Semua benar 🎉' : r >= .8 ? 'Bagus! Hampir sempurna 👍' : r >= .6 ? 'Cukup baik, tinjau lagi poin yang salah 💪' : r >= .4 ? 'Masih perlu review, baca ulang slide terkait 📖' : 'Pelajari lagi materi pertemuan ini 🔁';
    };
    const render = () => {
      qBox.innerHTML = QUIZ.map((q, n) =>
        `<div class="q-block" data-n="${n}" style="${n ? 'display:none;margin-top:20px' : ''}">` +
        `<div class="q-num">Soal ${n + 1} dari ${total}</div><div class="q-text">${q.q}</div>` +
        `<div class="q-options">${q.o.map((o, k) => `<button class="q-option" data-k="${k}">${String.fromCharCode(65 + k)}. ${o}</button>`).join('')}</div>` +
        `<div class="q-feedback" style="display:none"></div></div>`).join('') +
        '<div class="quiz-score" style="display:none"><h3></h3><p></p></div>' +
        '<div class="quiz-nav"><button class="quiz-btn" data-act="reset">🔄 Ulangi Kuis</button></div>';
      answers = [];
    };
    qBox.addEventListener('click', e => {
      if (e.target.closest('[data-act=reset]')) { render(); return; }
      const opt = e.target.closest('.q-option'); if (!opt) return;
      const blk = opt.closest('.q-block'), n = +blk.dataset.n, q = QUIZ[n];
      if (answers[n] !== undefined) return;
      answers[n] = +opt.dataset.k;
      $$('.q-option', blk).forEach((b, k) => { b.disabled = true; if (k === q.a) b.classList.add('correct'); else if (k === answers[n]) b.classList.add('wrong'); });
      const ok = answers[n] === q.a, fb = $('.q-feedback', blk);
      fb.style.display = 'block';
      fb.className = 'q-feedback ' + (ok ? 'ok' : 'ko');
      fb.innerHTML = (ok ? '✅ Benar! ' : '❌ Kurang tepat. Jawaban: <b>' + String.fromCharCode(65 + q.a) + '</b>. ') + (q.why || '');
      setTimeout(() => {
        const next = $(`.q-block[data-n="${n + 1}"]`, qBox);
        if (next) { next.style.display = 'block'; next.scrollIntoView({ behavior: 'smooth', block: 'nearest' }); }
        else {
          const score = QUIZ.reduce((s, qq, k) => s + (answers[k] === qq.a ? 1 : 0), 0);
          const sc = $('.quiz-score', qBox); sc.style.display = 'block';
          $('h3', sc).textContent = score + ' / ' + total + ' benar';
          $('p', sc).textContent = verdict(score);
          sc.scrollIntoView({ behavior: 'smooth', block: 'nearest' });
        }
      }, 1100);
    });
    render();
  }

  /* ═══ Mulai ═══ */
  const m = location.hash.match(/^#slide-(\d+)$/);
  if (m) goTo(parseInt(m[1], 10) - 1); else { runSlideFx(slides[0]); updateNav(); }
})();
