import { mountLoom } from './loom.js';
import { icon, esc, sources } from '/ui-kit.js';
import { types } from '/resource-search.mjs';

const $ = id => document.getElementById(id);
const scenes = ['流金织影', '镜海涟漪', '赤焰星尘'];
const reduced = matchMedia('(prefers-reduced-motion: reduce)');
let scene = 0, paused = reduced.matches, loom;
const hero = $('top');

export function updateScene() {
  const hide = $('home').hidden || $('previewDialog').open;
  if (!hide && !loom) loom = mountLoom($('silk'), scene, paused, false);
  loom?.update(scene, paused, hide);
  hero.classList.toggle('still', paused);
  const play = $('pauseScene');
  play.innerHTML = icon(paused ? 'Play' : 'Pause');
  play.title = paused ? '播放动效' : '暂停动效';
  play.setAttribute('aria-label', play.title);
}

function step(delta) {
  scene = (scene + delta + scenes.length) % scenes.length;
  hero.dataset.scene = scene;
  hero.style.setProperty('--offset', scene * 100 + '%');
  $('sceneName').textContent = scenes[scene];
  $('sceneNumber').textContent = '0' + (scene + 1);
  if (!reduced.matches) $('sceneName').animate(
    [{ opacity: 0, transform: 'translateY(7px)' }, { opacity: 1, transform: 'none' }],
    { duration: 480, easing: 'cubic-bezier(.22,1,.36,1)' }
  );
  updateScene();
}

function menu(open) {
  $('mast').classList.toggle('open', open);
  $('menu').setAttribute('aria-label', open ? '关闭菜单' : '打开菜单');
  $('menu').setAttribute('aria-expanded', String(open));
  $('menu').innerHTML = icon(open ? 'X' : 'Menu');
}

export function setupHome() {
  document.querySelectorAll('[data-icon]').forEach(el => { el.outerHTML = icon(el.dataset.icon) });
  const heading = hero.querySelector('h1');
  const letters = heading.innerText.trim().split(/\n+/);
  heading.setAttribute('aria-label', letters.join(''));
  heading.innerHTML = letters.map((row, j) => Array.from(row, (c,i) =>
    '<span aria-hidden="true" style="--delay:' + (.06+j*.22+i*.061) + 's">' + esc(c) + '</span>'
  ).join('')).join('<br>');
  $('prevScene').onclick = () => step(-1);
  $('nextScene').onclick = () => step(1);
  $('pauseScene').onclick = () => { paused = !paused; updateScene() };
  reduced.addEventListener('change', () => { paused = reduced.matches; updateScene() });
  $('menu').onclick = () => menu(!$('mast').classList.contains('open'));
  const closeMenu = e => {
    if ($('mast').classList.contains('open') && !e.target.closest('#menu,#navigation')) menu(false);
  };
  document.addEventListener('pointerdown', closeMenu);
  document.addEventListener('focusin', closeMenu);
  $('navigation').addEventListener('click', () => menu(false));
  document.addEventListener('keydown', e => {
    if (e.key === 'Escape' && $('mast').classList.contains('open')) {
      menu(false);
      $('menu').focus();
    }
    if ($('home').hidden || $('previewDialog').open || e.ctrlKey || e.altKey || e.metaKey ||
      e.target.closest('header,form') || hero.getBoundingClientRect().bottom < innerHeight * .45) return;
    if (e.key === 'ArrowRight') step(1);
    if (e.key === 'ArrowLeft') step(-1);
  });
  let start;
  hero.addEventListener('touchstart', e => {
    start = !e.target.closest('form,button,a') && e.touches.length === 1 ? e.touches[0] : null;
  }, { passive: true });
  hero.addEventListener('touchend', e => {
    if (!start) return;
    const dx = e.changedTouches[0].clientX - start.clientX;
    const dy = e.changedTouches[0].clientY - start.clientY;
    if (Math.abs(dx)>54 && Math.abs(dx)>Math.abs(dy)*1.7) step(dx<0 ? 1 : -1);
    start = null;
  }, { passive: true });
  const sections = ['gallery','explore','guide'].map(id => [$(id),$('navigation').querySelector('a[href="#'+id+'"]')]);
  const scroll = () => {
    $('mast').classList.toggle('solid', scrollY > 26);
    const active = $('home').hidden ? null : sections.findLast(([section])=>
      section.getBoundingClientRect().top < innerHeight * .42);
    for (const pair of sections) {
      if (pair === active) pair[1].setAttribute('aria-current','location');
      else pair[1].removeAttribute('aria-current');
    }
    const intro = hero.querySelector('.intro');
    const t = reduced.matches || intro.contains(document.activeElement) ? 0 :
      Math.min(1, scrollY / Math.max(1,hero.offsetHeight * .76));
    intro.style.opacity = 1 - t;
    intro.style.transform = 'translateY(' + t * 78 + 'px)';
  };
  addEventListener('scroll', scroll, {passive:true});
  reduced.addEventListener('change',scroll);
  scroll();
  for (const key of ['byType','bySource']) {
    $(key).onclick = () => {
      for (const tab of ['byType','bySource']) {
        $(tab).setAttribute('aria-pressed', String(tab === key));
        $(tab+'List').hidden = tab !== key;
      }
    };
  }
}

export function fillGallery(catalog, preview, label) {
  $('libraryCount').textContent = catalog.length + ' 个案例';
  const examples = ['rb-glare-hover','ac-spotlight','mp-tilt'];
  $('collection').innerHTML = examples.map(id => catalog.find(x=>x.id===id)).filter(Boolean).map(item =>
    '<article class="piece">'+preview(item)+
    '<button type="button" class="caption" data-expand="'+esc(item.id)+'"><span><strong>'+esc(item.name)+
    '</strong><small>'+esc(item.source)+'　/　'+label(item)+'</small></span>'+
    '<span class="round">'+icon('ArrowUpRight')+'</span></button></article>'
  ).join('');
  const entry = (name, count, query = name) => count ?
    '<button type="button" data-query="浏览全部 '+esc(query)+'">'+esc(name)+'<small>'+
    count+'</small>'+icon('ArrowUpRight')+'</button>' : '';
  $('byTypeList').innerHTML = Object.entries(types).map(([id,[name]]) =>
    entry(name, catalog.filter(x=>x.types.includes(id)).length, id === 'other' ? '其他类型' : name)
  ).join('');
  $('bySourceList').innerHTML = sources.map(([id,name]) =>
    entry(name, catalog.filter(x=>x.sourceId === id).length)
  ).join('');
}
