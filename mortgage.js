'use strict';
(function(root){
 function calculate({price,down,years,grace,rate}){
  if(![price,down,years,grace,rate].every(Number.isFinite)||price<=0||price>1e8||down<0||down>100||!Number.isInteger(years)||years<1||years>50||!Number.isInteger(grace)||grace<0||grace>=years||rate<0||rate>30)throw new Error('請確認總價大於 0、自備款 0–100%、年限 1–50 年、寬限期小於年限，利率 0–30%。');
  const total=price*10000,deposit=total*down/100,principal=total-deposit,monthly=rate/1200,months=(years-grace)*12;
  const payment=monthly===0?principal/months:principal*monthly/(-Math.expm1(-months*Math.log1p(monthly)));
  return {total,deposit,principal,months,payment,firstPrincipal:principal/months+principal*monthly,interestOnly:principal*monthly};
 }
 if(typeof module!=='undefined'&&module.exports){module.exports={calculate};return;}
 const money=n=>Math.round(n).toLocaleString('zh-TW');
 function init(home){
  const box=document.getElementById('mortgage');if(!box)return;
  box.hidden=home.mode!=='sale';if(box.hidden)return;
  const form=document.getElementById('mortgage-form');
  form.elements.price.value=home.price;form.elements.down.value=20;form.elements.years.value=30;form.elements.grace.value=0;form.elements.rate.value=2;
  function update(){
   const out=document.getElementById('mortgage-results'),error=document.getElementById('mortgage-error');
   try{
    const v={};for(const key of ['price','down','years','grace','rate']){const value=form.elements[key].value;v[key]=value.trim()===''?NaN:Number(value);}
    const c=calculate(v);error.textContent='';out.hidden=false;
    document.getElementById('mortgage-assumptions').textContent=`物件總價 ${v.price.toLocaleString('zh-TW')} 萬元 · 自備款 ${(c.deposit/10000).toLocaleString('zh-TW',{maximumFractionDigits:4})} 萬元（${v.down}%）· ${v.years} 年（含寬限期 ${v.grace} 年）· 固定年利率 ${v.rate}%`;
    document.getElementById('mortgage-payment').textContent=money(c.payment);
    document.getElementById('mortgage-principal').textContent=money(c.firstPrincipal);
    document.getElementById('mortgage-grace').hidden=v.grace===0||c.principal===0;
    document.getElementById('mortgage-interest').textContent=money(c.interestOnly);
    document.getElementById('mortgage-period').textContent=c.principal===0?'自備款 100%，無需貸款。':v.grace>0?`寬限期內僅繳息；下方為寬限期後 ${c.months} 個月的攤還金額。`:'本息平均攤還每月固定；本金平均攤還的月付金逐月遞減。';
   }catch(e){out.hidden=true;error.textContent=e.message;document.getElementById('mortgage-assumptions').textContent='請調整試算條件。';}
  }
  form.addEventListener('input',update);form.addEventListener('submit',e=>{e.preventDefault();update();});update();
 }
 root.HomelyMortgage={calculate,init};
})(typeof window==='undefined'?globalThis:window);
