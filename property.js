'use strict';
(() => {
  const $ = id => document.getElementById(id);
  const params = new URLSearchParams(location.search);
  const isReal = params.has('id'); // A real ID always takes priority, including invalid IDs.
  const rawId = params.get(isReal ? 'id' : 'demo');
  const validId = typeof rawId === 'string' && /^[1-9]\d*$/.test(rawId) && Number.isSafeInteger(Number(rawId)) && Number(rawId) <= Number.MAX_SAFE_INTEGER - 1000000;
  const id = Number(rawId);
  const favoriteId = isReal ? id + 1000000 : id;
  const fields = ['id','mode','category','title','city','district','station','price','area','spec','tags','image','badge'];
  let photos = [], photoIndex = 0, activeHome = null, favorites = [], noticeTimer;
  const text = (node, value) => { node.textContent = value == null || value === '' ? '未提供' : String(value); };
  const format = value => Number.isFinite(value) ? value.toLocaleString('zh-TW') : '未提供';
  const media = (value, kind) => {
    if (typeof value !== 'string') return '';
    const uuid = '(?:[a-f0-9]{32}|[a-f0-9]{8}-[a-f0-9]{4}-[a-f0-9]{4}-[a-f0-9]{4}-[a-f0-9]{12})';
    const extension = kind === 'video' ? '(?:mp4|webm)' : '(?:jpg|jpeg|png|webp)';
    if (new RegExp('^/media/' + uuid + '\\.' + extension + '$','i').test(value)) return value;
    return !isReal && kind === 'image' && /^(?:\.\/|\/)assets\/room-\d+\.jpg$/.test(value) ? value : '';
  };
  function readFavorites() {
    try { const stored = JSON.parse(localStorage.getItem('homely-favorites') || '[]'); favorites = Array.isArray(stored) ? stored.filter(Number.isSafeInteger) : []; } catch (_) { favorites = []; }
  }
  function toast(message) {
    text($('property-toast'), message); $('property-toast').classList.add('is-visible');
    clearTimeout(noticeTimer); noticeTimer = setTimeout(() => $('property-toast').classList.remove('is-visible'), 3200);
  }
  function syncFavorite() {
    const saved = favorites.includes(favoriteId);
    $('favorite').setAttribute('aria-pressed', String(saved));
    text($('favorite'), saved ? '♥ 已收藏' : '♡ 收藏房源');
  }
  function state(title, message, retry = false) {
    $('property').hidden = true; $('load-state').hidden = false;
    $('load-state').setAttribute('aria-busy', String(!retry && title === '正在讀取房源…'));
    text($('state-title'), title); text($('state-message'), message); $('retry').hidden = !retry;
  }
  function showPhoto(index) {
    photoIndex = photos.length ? (index + photos.length) % photos.length : 0;
    const image = $('main-photo');
    image.hidden = !photos.length; $('photo-empty').hidden = !!photos.length;
    text($('photo-empty'), '刊登者尚未提供可顯示的照片');
    if (photos.length) {
      image.src = photos[photoIndex];
      image.alt = isReal ? `${activeHome.title}・第 ${photoIndex + 1} 張房源照片` : `空間風格示意照片・非實際房源・第 ${photoIndex + 1} 張`;
    } else image.removeAttribute('src');
    text($('photo-count'), photos.length ? `${photoIndex + 1} / ${photos.length}` : '0 / 0');
    $('previous-photo').disabled = $('next-photo').disabled = photos.length < 2;
    [...$('thumbnails').children].forEach((button, i) => button.setAttribute('aria-pressed', String(i === photoIndex)));
  }
  function render(home) {
    activeHome = home;
    const sale = home.mode === 'sale', modeLabel = sale ? '買房' : '租屋', back = `./?mode=${home.mode}`;
    document.title = `${home.title}｜好居所 HOMELY`;
    text($('property-title'), home.title);
    text($('property-location'), [home.city,home.district,home.station].filter(Boolean).join(' · ') || '尚未提供位置');
    text($('listing-label'), isReal ? `正式刊登 · ${home.category || '房源'}` : `DEMO · 展示${modeLabel}`);
    text($('property-reference'), `${isReal ? '房源編號' : 'DEMO'} ${id}`);
    text($('browse-link'), sale ? '精選買房' : '精選租屋');
    ['browse-link','more-link','bottom-back'].forEach(key => { $(key).href = back; });
    text($('more-link'), `探索更多${modeLabel} →`);
    document.querySelectorAll('.property-header .nav').forEach(link => { link.classList.toggle('active', link.getAttribute('href') === back); });
    $('demo-notice').hidden = isReal;
    text($('price-label'), sale ? '房屋總價' : '每月租金');
    text($('price'), format(home.price)); text($('price-unit'), sale ? '萬元（總價）' : '元／月');
    const area = Number.isFinite(home.area) ? `${format(home.area)} 坪` : '未提供';
    $('quick-specs').replaceChildren();
    for (const [label,value] of [['空間類型',home.category],['坪數',area],['格局',home.spec]]) {
      const row = document.createElement('div'), name = document.createElement('span'), detail = document.createElement('strong');
      text(name,label); text(detail,value); row.append(name,detail); $('quick-specs').append(row);
    }
    $('facts').replaceChildren();
    for (const [label,value] of [['用途類型',home.category],['所在縣市',home.city],['行政區域',home.district],['車站／生活圈',home.station],['空間坪數',area],['格局資訊',home.spec]]) {
      const row = document.createElement('div'), term = document.createElement('dt'), detail = document.createElement('dd');
      text(term,label); text(detail,value); row.append(term,detail); $('facts').append(row);
    }
    $('tags').replaceChildren();
    (Array.isArray(home.tags) ? home.tags : []).filter(tag => typeof tag === 'string').forEach(tag => { const span = document.createElement('span'); text(span,tag); $('tags').append(span); });
    text($('description'), isReal ? (home.description || '刊登者尚未填寫詳細說明。') : '此為網站展示用的空間資料，供體驗房源瀏覽與收藏功能。照片為風格示意，並非實際刊登物件，價格、位置與格局不構成交易資訊。');
    if (!isReal) text($('listing-disclaimer'), '此為展示資料，並非可交易物件。目前未提供預約、聯絡仲介或看屋服務。');
    photos = [...new Set((Array.isArray(home.photos) ? home.photos : []).map(url => media(url,'image')).filter(Boolean))];
    $('thumbnails').replaceChildren();
    photos.forEach((url, index) => {
      const button = document.createElement('button'), image = document.createElement('img');
      button.type = 'button'; button.setAttribute('aria-label', `查看第 ${index + 1} 張照片`);
      image.src = url; image.alt = ''; image.loading = 'lazy';
      button.append(image); button.addEventListener('click', () => showPhoto(index)); $('thumbnails').append(button);
    });
    showPhoto(0);
    text($('photo-caption'), isReal ? '照片由刊登者提供，實際屋況請以現場確認為準。' : 'DEMO ／ 空間風格示意照片，非實際房源。');
    const video = media(home.video,'video');
    $('video-section').hidden = !video;
    if (video) $('property-video').src = video;
    else $('property-video').removeAttribute('src');
    window.HomelyBooking.init(home,isReal); window.HomelyMortgage.init(home); syncFavorite(); $('load-state').hidden = true; $('load-state').setAttribute('aria-busy','false'); $('property').hidden = false;
  }
  async function load() {
    state('正在讀取房源…','請稍候，為你載入空間資訊。');
    if (!validId) { state('找不到這間房源','房源連結不完整或編號無效，請返回列表重新選擇。'); return; }
    if (!isReal) {
      const row = (window.HOMELY_DEMO_ROWS || []).find(item => item[0] === id);
      if (!row) { state('找不到展示房源','此展示編號不存在，請返回列表重新選擇。'); return; }
      const home = Object.fromEntries(fields.map((key,index) => [key,row[index]]));
      home.photos = [`./assets/room-${home.image}.jpg`]; render(home); return;
    }
    const controller = new AbortController(), timeout = setTimeout(() => controller.abort(),15000);
    try {
      throw new Error('GitHub demo has no live listings'); const response = await fetch(`/api/listings/${id}`, {cache:'no-store',signal:controller.signal});
      if (response.status === 404 || response.status === 410) { state('找不到這間房源','此房源可能已下架或尚未公開。你可以重新讀取，或返回列表尋找其他空間。',true); return; }
      if (!response.ok) throw new Error('request');
      const data = await response.json(), home = data.listing;
      if (!home || home.id !== id || !['rent','sale'].includes(home.mode) || typeof home.title !== 'string' || !Number.isFinite(home.price) || !Number.isFinite(home.area) || home.published === false) throw new Error('invalid');
      render(home);
    } catch (_) { state('暫時無法讀取房源','網路或服務暫時無法使用，請稍後重試。本頁不會以展示資料替代此房源。',true); }
    finally { clearTimeout(timeout); }
  }
  $('retry').addEventListener('click',load);
  $('previous-photo').addEventListener('click',() => showPhoto(photoIndex - 1));
  $('next-photo').addEventListener('click',() => showPhoto(photoIndex + 1));
  $('main-photo').addEventListener('error',() => { $('main-photo').hidden = true; $('photo-empty').hidden = false; text($('photo-empty'),'此照片暫時無法載入，請切換照片或稍後重新整理。'); });
  $('property-video').addEventListener('error',() => { $('video-error').hidden = false; });
  $('favorite').addEventListener('click',() => {
    const exists = favorites.includes(favoriteId);
    favorites = exists ? favorites.filter(item => item !== favoriteId) : [...favorites,favoriteId];
    try { localStorage.setItem('homely-favorites', JSON.stringify(favorites)); toast(exists ? '已取消收藏' : '已收藏這個空間'); }
    catch (_) { toast('瀏覽器未允許儲存，收藏僅在本次瀏覽有效。'); }
    syncFavorite();
  });
  window.addEventListener('storage',event => { if (event.key === 'homely-favorites' || event.key === null) { readFavorites(); syncFavorite(); } });
  $('share').addEventListener('click',async () => {
    const url = new URL('/property.html',location.href); url.searchParams.set(isReal ? 'id' : 'demo',String(id));
    if (window.isSecureContext && navigator.clipboard) {
      try { await navigator.clipboard.writeText(url.href); toast('已複製房源連結'); return; } catch (_) { /* Fall through to visible, selectable URL. */ }
    }
    $('share-fallback').hidden = false; $('share-url').value = url.href; $('share-url').focus(); $('share-url').select();
    let copied = false;
    try { copied = document.execCommand('copy'); } catch (_) { /* Manual selection remains available. */ }
    toast(copied ? '已複製房源連結' : '請長按或使用 Ctrl／⌘ + C 複製連結');
  });
  $('share-close').addEventListener('click',() => { $('share-fallback').hidden = true; $('share').focus(); });
  readFavorites(); load();
})();
