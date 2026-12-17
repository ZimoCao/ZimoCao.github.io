const find=selector=>document.querySelector(selector);
const english=()=>document.documentElement.lang==='en';
const experience=find('.masthead-links a[href="#education"]');

// The highlights follow the two areas in the original ProCap photograph.
const figure = find('.research-figure');
const image = figure.querySelector('img');
const layer = image.cloneNode();
layer.alt = '';
layer.className = 'study-layer';
figure.append(layer);
let chosen = '';
const areas = [
  { key: 'projection', zh: '投影中的冲浪者', en: 'Projected surfer' },
  { key: 'scene', zh: '桌上的花瓶', en: 'Physical vase' },
];
function highlight(key) {
  figure.dataset.area = key;
  for (const area of areas) {
    area.button.setAttribute('aria-pressed', String(chosen === area.key));
  }
}
for (const area of areas) {
  const button = document.createElement('button');
  area.button = button;
  button.type = 'button';
  button.className = 'point ' + area.key;
  button.innerHTML = '<span></span>';
  button.addEventListener('pointerenter', event => {
    if (event.pointerType === 'mouse') highlight(area.key);
  });
  button.addEventListener('pointerleave', () => highlight(chosen));
  button.addEventListener('focus', () => highlight(area.key));
  button.addEventListener('blur', () => highlight(chosen));
  button.addEventListener('click', () => {
    chosen = chosen === area.key ? '' : area.key;
    highlight(chosen);
  });
  figure.append(button);
}
highlight('');
figure.addEventListener('click', event => {
  if (!event.target.closest('button')) {
    chosen = '';
    highlight('');
  }
});
figure.addEventListener('keydown', event => {
  if (event.key === 'Escape') {
    chosen = '';
    highlight('');
  }
});

// Reuse the existing player and its playback position.
const stages = document.querySelectorAll('.moomit-media, .caobalong-stage');
for (const stage of stages) {
  const expand = document.createElement('button');
  expand.type = 'button';
  expand.className = 'enlarge-demo';
  expand.innerHTML = '<span></span> ↗';
  function openPlayer() {
    const video = stage.querySelector('video');
    if (video) video.dispatchEvent(new MouseEvent('dblclick'));
  }
  expand.addEventListener('click', openPlayer);
  stage.addEventListener('click', event => {
    if (event.target.matches('video')) openPlayer();
  });
  stage.append(expand);
}

const viewer = document.createElement('dialog');
viewer.className = 'print-view';
viewer.innerHTML = '<img alt=""><div><button type="button" class="prev">←</button><span aria-live="polite"></span><button type="button" class="next">→</button><button type="button" class="close-photo">×</button></div>';
document.body.append(viewer);
const fullPhoto = viewer.querySelector('img');
let activeAlbum;
function showPhoto(step) {
  const dots = [...activeAlbum.querySelectorAll('.photo-dot')];
  const current = dots.findIndex(dot => dot.getAttribute('aria-pressed') === 'true');
  if (step && dots.length) dots[(current + step + dots.length) % dots.length].click();
  const photo = activeAlbum.querySelector('img.is-active');
  fullPhoto.src = photo.src;
  fullPhoto.alt = photo.alt;
  viewer.querySelector('span').textContent = photo.alt;
  viewer.querySelector('.prev').hidden = viewer.querySelector('.next').hidden = dots.length < 2;
}
for (const album of document.querySelectorAll('.campus-media')) {
  const track = album.querySelector('.photo-track');
  if(!track?.querySelector('img'))continue;
  track.setAttribute('role', 'button');
  track.tabIndex = 0;
  function openPhoto() {
    activeAlbum = album;
    showPhoto(0);
    viewer.showModal();
  }
  track.addEventListener('click', openPhoto);
  track.addEventListener('keydown', event => {
    if (event.key === 'Enter' || event.key === ' ') {
      event.preventDefault();
      openPhoto();
    }
  });
}
viewer.querySelector('.prev').onclick = () => showPhoto(-1);
viewer.querySelector('.next').onclick = () => showPhoto(1);
viewer.querySelector('.close-photo').onclick = () => viewer.close();
viewer.onclick = event => { if (event.target === viewer) viewer.close(); };
viewer.onkeydown = event => {
  if (event.key === 'ArrowLeft') showPhoto(-1);
  if (event.key === 'ArrowRight') showPhoto(1);
};
function localize() {
  const en = english();
  experience.textContent = en ? 'Experience' : '经历';
  for (const area of areas) {
    const text = en ? area.en : area.zh;
    area.button.setAttribute('aria-label', text);
    area.button.querySelector('span').textContent = text;
  }
  for (const stage of stages) {
    stage.querySelector('.enlarge-demo span').textContent = en ? 'Enlarge' : '放大观看';
  }
  viewer.querySelector('.prev').ariaLabel = en ? 'Previous photo' : '上一张照片';
  viewer.querySelector('.next').ariaLabel = en ? 'Next photo' : '下一张照片';
  viewer.querySelector('.close-photo').ariaLabel = en ? 'Close' : '关闭';
}
localize();
find('#language-toggle').addEventListener('click', () => requestAnimationFrame(localize));
