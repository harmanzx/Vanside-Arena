// Banner carousel: render slides from `games` and enable navigation + autoplay
function initBanner() {
  const banner = document.getElementById('gameBanner'); if (!banner) return;
  const pageMap = {
    'Valorant': 'valorant.html',
    'Free Fire': 'freefire.html',
    'CS2': 'cs2.html',
    'BGMI': 'bgmi.html',
    'Apex': 'apex.html'
  };

  const track = document.createElement('div'); track.className = 'carousel-track';
  banner.appendChild(track);

  games.forEach(g => {
    const slide = document.createElement('article'); slide.className = 'carousel-slide';
    const art = document.createElement('div');
    art.className = 'slide-art';

    art.style.backgroundImage = `url('images/${g.image}')`;
    art.style.backgroundSize = 'cover';
    art.style.backgroundPosition = 'center';
    art.style.backgroundRepeat = 'no-repeat';
    const body = document.createElement('div'); body.className = 'slide-body';
    body.innerHTML = `<div class="eyebrow">${g.type}</div><h3>${g.name}</h3><p class="muted">${g.desc}</p><div class="slide-cta"><a class="btn btn-primary" href="${pageMap[g.name] || '#'}">Open</a></div>`;
    slide.appendChild(art); slide.appendChild(body);
    track.appendChild(slide);
  });

  let index = 0; const slides = track.children;
  function show(i) {
    index = (i + slides.length) % slides.length;
    const offset = -index * slides[0].getBoundingClientRect().width;
    track.style.transform = `translateX(${offset}px)`;
  }

  const prevBtn = document.querySelector('.banner-carousel .carousel-btn.prev');
  const nextBtn = document.querySelector('.banner-carousel .carousel-btn.next');
  prevBtn?.addEventListener('click', () => { show(index - 1); resetAuto(); });
  nextBtn?.addEventListener('click', () => { show(index + 1); resetAuto(); });

  // autoplay
  let timer = setInterval(() => show(index + 1), 4500);
  function resetAuto() { clearInterval(timer); timer = setInterval(() => show(index + 1), 4500); }

  // initial layout after images load
  window.addEventListener('resize', () => show(index));
  setTimeout(() => show(0), 50);
}
