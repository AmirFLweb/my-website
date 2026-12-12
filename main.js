/* AmirFL — main interactions (no dependencies) */
(() => {
  const pages = [
    ['index.html', 'خانه'],
    ['about.html', 'درباره من'],
    ['anime.html', 'انیمه'],
    ['skills.html', 'مهارت‌ها'],
    ['projects.html', 'پروژه‌ها'],
    ['contact.html', 'ارتباط'],
  ];
  const here = location.pathname.split('/').pop() || 'index.html';
  const body = document.body;
  const reduce = matchMedia('(prefers-reduced-motion: reduce)').matches;
  body.dataset.page = here.replace('.html', '');
  if (here !== 'index.html') body.classList.add('inner');

  /* ---- background layers ---- */
  const layers = `
    <div class="fallback-bg"></div>
    <canvas id="sea"></canvas>
    <div class="shade"></div>
    <div class="vignette"></div>
    <div class="grain"></div>
    <div class="wipe" id="wipe"></div>`;
  body.insertAdjacentHTML('afterbegin', layers);

  /* ---- nav + footer ---- */
  const nav = document.createElement('header');
  nav.className = 'nav';
  nav.innerHTML = `
    <a class="logo" href="index.html">AmirFL.</a>
    <button class="burger" aria-label="منو">☰</button>
    <nav><ul>${pages
      .map(([h, t]) => `<li><a href="${h}" class="${h === here ? 'active' : ''}"><span>${t}</span></a></li>`)
      .join('')}</ul></nav>`;
  body.prepend(nav);
  nav.querySelector('.burger').addEventListener('click', () => nav.classList.toggle('open'));

  if (!document.querySelector('.footer')) {
    body.insertAdjacentHTML(
      'beforeend',
      `<footer class="footer">ساخته‌شده با انرژی و خلاقیت | © <b>AmirFL</b> — ${new Date().getFullYear()}</footer>`
    );
  }

  /* ---- split title into animated words ---- */
  document.querySelectorAll('[data-split]').forEach((el) => {
    el.innerHTML = el.textContent
      .trim()
      .split(/\s+/)
      .map((w, i) => `<span class="w" style="--i:${i}">${w}</span>`)
      .join(' ');
  });

  /* ---- loader ---- */
  const loader = document.getElementById('loader');
  let first = true;
  try { first = !sessionStorage.getItem('amirfl-seen'); } catch (e) {}
  const dur = here === 'index.html' && first && !reduce ? 2400 : 650;
  if (loader) {
    const bar = loader.querySelector('.loader-bar i');
    requestAnimationFrame(() => {
      bar.style.transition = `width ${dur}ms cubic-bezier(.4,0,.2,1)`;
      bar.style.width = '100%';
    });
  }
  /* ---- cinematic ship-crash intro (home only) ---- */
  const crash = here === 'index.html' && !reduce;
  let revealed = false;
  const hit = (id) => {
    const el = document.getElementById(id);
    if (!el) return;
    el.classList.remove('hit');
    void el.offsetWidth;
    el.classList.add('hit');
  };
  const reveal = () => {
    if (revealed) return;
    revealed = true;
    const sp = document.getElementById('speed');
    sp && sp.classList.remove('on');
    body.classList.remove('crashing');
    body.classList.add('ready');
    window.dispatchEvent(new Event('amir:go'));
  };
  if (crash) {
    body.classList.add('crashing');
    body.insertAdjacentHTML(
      'beforeend',
      '<div class="speed" id="speed"></div><div class="flash" id="flash"></div><div class="shock" id="shock"></div><div class="boom" id="boom">DOOON!!</div><button class="skip" id="skip">رد کردن ⏭</button>'
    );
    window.addEventListener('amir:crash-fly', () => document.getElementById('speed').classList.add('on'));
    window.addEventListener('amir:crash-hit', () => {
      hit('flash'); hit('shock'); hit('boom');
      reveal();
    });
    document.getElementById('skip').addEventListener('click', () => {
      window.dispatchEvent(new Event('amir:crash-skip'));
      reveal();
    });
  }
  setTimeout(() => {
    loader && loader.classList.add('done');
    window.dispatchEvent(new Event('amir:ready'));
    if (crash) setTimeout(reveal, 9000); /* safety net if the 3D scene can't load */
    else { body.classList.add('ready'); window.dispatchEvent(new Event('amir:go')); }
    try { sessionStorage.setItem('amirfl-seen', '1'); } catch (e) {}
  }, dur);

  /* ---- reveal / counters / skill bars ---- */
  const countUp = (el) => {
    const target = +el.dataset.count;
    const suffix = el.dataset.suffix || '';
    const t0 = performance.now();
    const tick = (t) => {
      const p = Math.min((t - t0) / 1800, 1);
      const e = 1 - Math.pow(1 - p, 4);
      el.textContent = Math.round(target * e).toLocaleString('en-US') + suffix;
      if (p < 1) requestAnimationFrame(tick);
    };
    requestAnimationFrame(tick);
  };
  const io = new IntersectionObserver(
    (entries) => {
      entries.forEach((en) => {
        if (!en.isIntersecting) return;
        const el = en.target;
        el.classList.add('in');
        el.querySelectorAll('[data-count]').forEach(countUp);
        if (el.matches('[data-count]')) countUp(el);
        el.querySelectorAll('.fill').forEach((f) => (f.style.width = f.dataset.level + '%'));
        io.unobserve(el);
      });
    },
    { threshold: 0.18 }
  );
  document.querySelectorAll('.reveal').forEach((el, i) => {
    el.style.setProperty('--d', i % 4);
    io.observe(el);
  });

  /* ---- 3D tilt cards ---- */
  if (matchMedia('(hover:hover)').matches && !reduce) {
    document.querySelectorAll('[data-tilt]').forEach((el) => {
      el.addEventListener('pointermove', (e) => {
        const r = el.getBoundingClientRect();
        const x = (e.clientX - r.left) / r.width - 0.5;
        const y = (e.clientY - r.top) / r.height - 0.5;
        el.style.transform = `perspective(900px) rotateY(${x * 18}deg) rotateX(${-y * 18}deg) translateZ(14px)`;
        el.style.setProperty('--mx', (x + 0.5) * 100 + '%');
        el.style.setProperty('--my', (y + 0.5) * 100 + '%');
      });
      el.addEventListener('pointerleave', () => (el.style.transform = ''));
    });
  }

  /* ---- impact burst on click ---- */
  document.addEventListener('pointerdown', (e) => {
    if (reduce) return;
    const b = document.createElement('div');
    b.className = 'burst';
    b.style.left = e.clientX + 'px';
    b.style.top = e.clientY + 'px';
    body.appendChild(b);
    setTimeout(() => b.remove(), 600);
    window.dispatchEvent(new Event('amir:impact'));
  });

  /* ---- page transition wipe ---- */
  const wipe = document.getElementById('wipe');
  document.addEventListener('click', (e) => {
    const a = e.target.closest('a[href]');
    if (!a || a.target === '_blank' || e.metaKey || e.ctrlKey || e.shiftKey) return;
    const url = new URL(a.href, location.href);
    if (url.origin !== location.origin || url.pathname === location.pathname || a.getAttribute('href').startsWith('#')) return;
    e.preventDefault();
    wipe.classList.add('go');
    setTimeout(() => (location.href = url.href), reduce ? 0 : 560);
  });
  window.addEventListener('pageshow', (e) => {
    if (e.persisted) wipe.classList.remove('go');
  });

  /* ================= V2 extras ================= */

  /* reveal variants */
  document.querySelectorAll('.grid > .reveal').forEach((el) => el.classList.add('zoom'));
  document.querySelectorAll('.about-grid > .reveal').forEach((el, i) => el.classList.add(i === 0 ? 'right' : 'left'));

  /* scroll progress bar */
  const prog = document.createElement('div');
  prog.className = 'progress';
  body.appendChild(prog);
  addEventListener('scroll', () => {
    const max = document.documentElement.scrollHeight - innerHeight;
    prog.style.width = (max > 0 ? (scrollY / max) * 100 : 0) + '%';
  }, { passive: true });

  if (!reduce) {
    /* cursor glow */
    if (matchMedia('(hover:hover)').matches) {
      const glow = document.createElement('div');
      glow.className = 'cursor-glow';
      body.appendChild(glow);
      addEventListener('pointermove', (e) => {
        glow.style.transform = `translate(${e.clientX - 230}px,${e.clientY - 230}px)`;
      });
    }
    /* shooting stars */
    const spawnComet = () => {
      if (!document.hidden) {
        const c = document.createElement('div');
        c.className = 'comet';
        c.style.top = Math.random() * 45 + 'vh';
        body.appendChild(c);
        setTimeout(() => c.remove(), 1600);
      }
      setTimeout(spawnComet, 2200 + Math.random() * 4000);
    };
    setTimeout(spawnComet, 2500);
  }

  /* typewriter subtitle */
  document.querySelectorAll('.subtitle').forEach((el) => {
    const text = el.textContent.trim();
    el.innerHTML = '<span class="tw"></span><i class="caret"></i>';
    const tw = el.querySelector('.tw');
    const run = () => {
      let i = 0;
      const id = setInterval(() => {
        tw.textContent = text.slice(0, ++i);
        if (i >= text.length) clearInterval(id);
      }, 90);
    };
    if (reduce) { tw.textContent = text; return; }
    window.addEventListener('amir:go', () => setTimeout(run, 1400), { once: true });
  });

  /* gallery + lightbox */
  const shots = document.querySelectorAll('.shot');
  if (shots.length) {
    const lb = document.createElement('div');
    lb.className = 'lightbox';
    lb.innerHTML = '<img alt="">';
    body.appendChild(lb);
    shots.forEach((s) => {
      const img = s.querySelector('img');
      img.addEventListener('error', () => s.classList.add('noimg'));
      s.addEventListener('click', () => {
        if (s.classList.contains('noimg')) return;
        lb.querySelector('img').src = img.src;
        lb.classList.add('on');
      });
    });
    lb.addEventListener('click', () => lb.classList.remove('on'));
  }
})();
