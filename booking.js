'use strict';
window.HomelyBooking = (() => {
  const $=id=>document.getElementById(id);let home=null,real=false,token='',busy=false,done=false,pending=null;
  const form=()=>$('booking-form');
  function message(text){$('booking-message').textContent=text;}
  async function getToken(){const c=new AbortController(),timer=setTimeout(()=>c.abort(),12000);try{const r=await fetch(`/api/bookings/token?listing_id=${home.id}`,{cache:'no-store',signal:c.signal});const d=await r.json();if(!r.ok)throw new Error(d.error||'無法啟用預約');return d.token;}finally{clearTimeout(timer);}}
  function init(h,isReal){home=h;real=isReal;token='';done=false;pending=null;form().reset();$('booking-fields').disabled=!real;$('booking-submit').disabled=!real;$('booking-submit').textContent='送出預約需求';message(real?'送出後將由管理員聯繫確認日期與時間，並非立即預約成功。':'此為示範房源，僅展示表單，不接受真實預約。');}
  document.addEventListener('DOMContentLoaded',()=>{
    form().addEventListener('submit',async e=>{
      e.preventDefault();if(!real||!home||busy||done)return;
      if(!pending&&!form().reportValidity())return;
      busy=true;$('booking-submit').disabled=true;$('booking-fields').disabled=true;$('booking-submit').textContent='正在送出…';message('正在送出預約需求，請勿重複提交。');
      let attempted=false;
      try{
        if(!token)token=await getToken();
        if(!pending){const f=form().elements;pending={listing_id:home.id,token,name:f.name.value.trim(),phone:f.phone.value.trim(),slot:f.slot.value,consent:f.consent.checked,website:f.website.value};}
        const c=new AbortController(),timer=setTimeout(()=>c.abort(),15000);let r,d;
        try{attempted=true;r=await fetch('/api/bookings',{method:'POST',headers:{'Content-Type':'application/json'},body:JSON.stringify(pending),signal:c.signal});d=await r.json();}finally{clearTimeout(timer);}
        if(!r.ok){if(r.status<500){pending=null;if(r.status===403)token='';}throw new Error(d.error||'暫時無法送出');}
        done=true;message(`${d.message} 受理編號：${d.receipt}`);$('booking-submit').textContent='已收到預約需求';form().reset();
      }catch(err){
        if(attempted&&pending){message('送出結果尚未確認。請按「重新確認送出結果」，系統會核對同一筆需求，不會重複建立。');$('booking-submit').textContent='重新確認送出結果';}
        else{message(err.name==='AbortError'?'連線逾時，請稍後再試。':err.message||'網路連線失敗，請稍後再試。');$('booking-submit').textContent='重新送出預約';}
      }finally{busy=false;$('booking-submit').disabled=done;$('booking-fields').disabled=done||!!pending;}
    });
  });return {init};
})();
