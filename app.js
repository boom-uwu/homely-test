'use strict';
const rows=window.HOMELY_DEMO_ROWS;
let homes=rows.map(r=>{const [id,mode,category,title,city,district,station,price,area,spec,tags,image,badge]=r;return{id,mode,category,title,city,district,station,price,area,spec,tags,image,badge}});
const $=s=>document.querySelector(s), $$=s=>[...document.querySelectorAll(s)];
const categories=['全部空間','整層住家','獨立套房','分租雅房','店面','辦公空間'];
let mode='rent',category='全部空間',savedOnly=false,favorites=[];
try{favorites=JSON.parse(localStorage.getItem('homely-favorites')||'[]');if(!Array.isArray(favorites))favorites=[]}catch(e){}
const fmt=n=>n.toLocaleString('zh-TW');
function toast(text){$('#toast').textContent=text;$('#toast').classList.add('show');clearTimeout(window.toastTimer);window.toastTimer=setTimeout(()=>$('#toast').classList.remove('show'),2200)}
function setMode(next){mode=next;$('#min').value='';$('#max').value='';$('#range').max=mode==='rent'?100000:6000;$('#range').step=mode==='rent'?1000:100;$('#range').value=$('#range').max;$('#range-label').textContent=mode==='rent'?'100,000+':'6,000+';$('#price-unit').textContent=mode==='rent'?'元／月':'萬元（總價）';$$('[data-mode]').forEach(b=>b.classList.toggle('active',b.dataset.mode===mode));$('#crumb').textContent=mode==='rent'?'精選租屋':'精選買賣';const ranges=mode==='rent'?[[0,15000,'1.5萬以下'],[15000,30000,'1.5–3萬'],[30000,50000,'3–5萬']]:[[0,1000,'1,000萬以下'],[1000,2500,'1,000–2,500萬'],[2500,6000,'2,500萬以上']];$('#presets').innerHTML=ranges.map(([min,max,label])=>`<button data-min="${min}" data-max="${max}">${label}</button>`).join('');render()}
function syncBudget(){
 const cap=mode==='rent'?100000:6000;
 const low=Math.min(cap,Math.max(0,Number($('#min').value)||0));
 const high=$('#max').value===''?cap:Math.min(cap,Math.max(0,Number($('#max').value)||0));
 for(const id of ['#range-min','#range']){$(id).max=cap;$(id).step=mode==='rent'?1000:100}
 $('#range-min').value=low;$('#range').value=high;
 $('.budget-slider').style.setProperty('--low',`${low/cap*100}%`);
 $('.budget-slider').style.setProperty('--high',`${Math.max(low,high)/cap*100}%`);
 $('#range-min').style.zIndex=low>=cap?'4':'2';
 $('#range-min').setAttribute('aria-valuetext',`${fmt(low)}${mode==='rent'?'元／月':'萬元'}`);
 $('#range').setAttribute('aria-valuetext',$('#max').value===''?'不限':`${fmt(high)}${mode==='rent'?'元／月':'萬元'}`);
}
function normalizePlace(value){return String(value||'').trim().replaceAll('臺','台')}
function syncDistrict(){
 const city=$('#city').value,select=$('#district');
 select.replaceChildren();const all=document.createElement('option');all.value='';all.textContent=city?'全部行政區':'請先選擇縣市';select.append(all);
 const names=(window.HOMELY_CITY_DISTRICTS||{})[normalizePlace(city)]||[];
 for(const name of names){const option=document.createElement('option');option.value=name;option.textContent=name;select.append(option)}
 select.disabled=!city||!names.length;
}
function render(){
syncBudget();
$('#categories').innerHTML=categories.map(c=>`<button class="category ${category===c?'active':''}" data-category="${c}">${c==='店面'?'店面・可開店':c}<span>${homes.filter(h=>h.mode===mode&&(c==='全部空間'||h.category===c)).length}</span></button>`).join('');
let min=$('#min').value===''?0:Number($('#min').value),max=$('#max').value===''?Infinity:Number($('#max').value);const invalid=min<0||max<0||min>max;$('#price-error').textContent=invalid?'請確認最低價不高於最高價，且價格不可為負數。':'';
let text=$('#search').value.trim().toLowerCase(),city=$('#city').value,district=$('#district').value,features=$$('.feature:checked').map(e=>e.value);
let result=homes.filter(h=>h.mode===mode&&(category==='全部空間'||h.category===category)&&(!city||normalizePlace(h.city)===normalizePlace(city))&&(!district||normalizePlace(h.district)===normalizePlace(district))&&(!text||[h.title,h.city,h.district,h.station,h.category,...h.tags].join(' ').toLowerCase().includes(text))&&h.price>=min&&h.price<=max&&features.every(f=>h.tags.includes(f))&&(!savedOnly||favorites.includes(h.id))&&!invalid);
if($('#sort').value==='asc')result.sort((a,b)=>a.price-b.price);if($('#sort').value==='desc')result.sort((a,b)=>b.price-a.price);if($('#sort').value==='area')result.sort((a,b)=>b.area-a.area);
$('#count').textContent=`${result.length} 間房源`;$('#result-title').firstChild.textContent=savedOnly?'收藏的好空間 ':'找到你的理想空間 ';$('#save-count').textContent=favorites.length;$('#saved').classList.toggle('active',savedOnly);$('#active-label').textContent=`${category}${category==='店面'?'・可開店':''} · ${mode==='rent'?'租屋':'買賣'}${savedOnly?' · 我的收藏':''}`;
$('#grid').innerHTML=result.length?result.map(h=>`<article class="card" data-id="${h.id}" data-price="${h.price}"><a class="photo" href="${propertyURL(h)}" aria-label="查看${h.title}"><img src="${h.photo||`./assets/room-${h.image}.jpg`}" alt="${h.realId?h.title:`${h.category}風格示意照片，非實際房源`}" ${h.id>3?'loading="lazy"':''}><span class="badge">${h.badge}</span></a><button class="heart ${favorites.includes(h.id)?'on':''}" data-favorite="${h.id}" aria-label="${favorites.includes(h.id)?'取消收藏':'收藏'}${h.title}" aria-pressed="${favorites.includes(h.id)}">${favorites.includes(h.id)?'♥':'♡'}</button><div class="card-body"><div class="location">${h.city} ${h.district} · ${h.station}</div><a class="card-title" href="${propertyURL(h)}">${h.title}</a><p class="specs">${h.spec} <span>｜</span> ${h.area} 坪</p><div class="tags">${h.tags.map(t=>`<span class="tag">${t}</span>`).join('')}</div><div class="card-bottom"><span class="card-id">${h.realId?`NO. ${h.realId}`:`DEMO ${String(h.id).padStart(3,'0')}`}</span><span class="price">${fmt(h.price)}<small>${h.mode==='rent'?'元／月':'萬元'}</small></span></div></div></article>`).join(''):`<div class="empty"><h3>${invalid?'價格區間需要調整':'暫時沒有符合的房源'}</h3><p>試著放寬價格、切換分類，或清除篩選條件。</p><button class="primary" id="empty-reset">重設篩選</button></div>`;
}
function reset(){category='全部空間';savedOnly=false;$('#search').value='';$('#city').value='';syncDistrict();$('#sort').value='featured';$$('.feature').forEach(e=>e.checked=false);setMode(mode)}
function propertyURL(h){return `./property.html?${h.realId?'id='+h.realId:'demo='+h.id}`}
function detail(id){const h=homes.find(h=>h.id===id);if(h)location.href=propertyURL(h)}
function escapeText(value){return String(value??'').replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]))}
function safeMedia(url){return typeof url==='string'&&/^\/media\/[a-zA-Z0-9_-]+\.(?:jpg|jpeg|png|webp|mp4|webm)$/.test(url)?url:''}
async function loadPublished(){
 const requested=new URLSearchParams(location.search).get('listing');
 try{const response=await fetch('/api/listings',{cache:'no-store'});if(!response.ok)throw new Error('load');const data=await response.json();
 if(!Array.isArray(data.listings))throw new Error('format');
 const live=data.listings.filter(h=>Number.isSafeInteger(h.id)&&h.id>0&&['rent','sale'].includes(h.mode)&&Number.isFinite(h.price)&&Number.isFinite(h.area)&&Array.isArray(h.photos)&&h.photos.some(safeMedia)).map(h=>({...h,id:h.id+1000000,realId:h.id,title:escapeText(h.title),category:escapeText(h.category),city:escapeText(h.city),district:escapeText(h.district),station:escapeText(h.station),spec:escapeText(h.spec),description:escapeText(h.description),tags:(Array.isArray(h.tags)?h.tags:[]).map(escapeText),photos:h.photos.map(safeMedia).filter(Boolean),photo:h.photos.map(safeMedia).find(Boolean),video:safeMedia(h.video),badge:'正式刊登'}));
 if(live.length){homes=live;$('.result-meta .demo').textContent='網站刊登房源';$('footer>span').textContent='房源資訊由刊登者提供，實際條件請以雙方確認為準。';render()}
 if(requested){const found=live.find(h=>String(h.realId)===requested);if(found){setMode(found.mode);detail(found.id)}else{toast('這間房源目前未刊登或已下架。')}}
 }catch(error){$('.result-meta .demo').textContent='房源讀取失敗・目前顯示示範資料';if(requested)toast('無法讀取這間房源，請稍後重試。')}
}

document.addEventListener('click',e=>{const b=e.target.closest('button');if(!b)return;if(b.dataset.mode)setMode(b.dataset.mode);if(b.dataset.category){category=b.dataset.category;render()}if(b.dataset.min!==undefined){$('#min').value=b.dataset.min;$('#max').value=b.dataset.max;$('#range').value=b.dataset.max;render()}if(b.dataset.favorite){const id=Number(b.dataset.favorite),exists=favorites.includes(id);favorites=exists?favorites.filter(x=>x!==id):[...favorites,id];try{localStorage.setItem('homely-favorites',JSON.stringify(favorites))}catch(e){toast('瀏覽器未允許儲存，收藏僅在本次瀏覽有效')}render()}if(b.dataset.detail)detail(Number(b.dataset.detail));if(['reset','empty-reset'].includes(b.id))reset()});
$('#saved').onclick=()=>{savedOnly=!savedOnly;render()};$('#range-min').oninput=()=>{const v=Math.min(Number($('#range-min').value),Number($('#range').value));$('#min').value=v;render()};$('#range').oninput=()=>{const v=Math.max(Number($('#range').value),Number($('#range-min').value));$('#max').value=v===Number($('#range').max)?'':v;render()};['#search','#min','#max'].forEach(s=>$(s).addEventListener('input',render));$('#city').addEventListener('change',()=>{syncDistrict();render()});['#district','#sort'].forEach(s=>$(s).addEventListener('change',render));$$('.feature').forEach(e=>e.addEventListener('change',render));$('#search-button').onclick=render;syncDistrict();setMode(new URLSearchParams(location.search).get('mode')==='sale'?'sale':'rent');/* GitHub demo: production API is intentionally disconnected. */
