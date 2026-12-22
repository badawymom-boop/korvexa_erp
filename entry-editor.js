/* entry-editor.js v4 — تعديل/حذف/إضافة سطور + زر عائم احتياطي */
(function(){
'use strict';
function G(i){return document.getElementById(i);}
function arr(){return (typeof db!=='undefined'&&(db.journal||db.entries))||[];}

function findEntry(){
  var h=(location.hash||'').replace('#doc=','');
  if(!h) return null;
  var p=h.split(':');
  var id=p[p.length-1];
  var kind=(p.length>=3)?p[1]:p[0];
  var a=arr();
  var e=a.find(function(x){return x.id===id||String(x.ref||'')===id;});
  if(e) return e;
  if(kind==='ast'&&db.assets){
    var ast=(db.assets||[]).find(function(x){return x.id===id||x.code===id;});
    if(ast){
      e=a.find(function(x){return x.src==='ast'&&(x.ref===ast.code||x.ref===ast.id);})
       ||a.find(function(x){return x.ref===ast.code;})
       ||a.find(function(x){return (x.memo||'').indexOf(ast.name)!==-1;});
      if(e) return e;
      return {id:ast.id,ref:ast.code,src:'ast',date:ast.date,memo:ast.name,desc:ast.name,
        lines:[{code:ast.assetAccount||'1201',debit:Number(ast.cost||0),credit:0,memo:'شراء أصل ثابت'},
               {code:ast.creditAccount||'1101',debit:0,credit:Number(ast.cost||0),memo:'دفع نقدي'}],
        _fallback:true,_asset:ast};
    }
  }
  if(kind==='vch'){
    var v=(db.vouchers||db.stockVouchers||[]).find(function(x){return x.id===id||String(x.no||'')===id;});
    if(v){var r=v.code||v.no||v.id;
      e=a.find(function(x){return x.ref===r||(x.memo||'').indexOf(String(r))!==-1;});
      if(e) return e;}
  }
  if(kind==='inv'){
    var iv=(db.invoices||[]).find(function(x){return x.id===id||String(x.no||'')===id;});
    if(iv){var r2=String(iv.no||iv.id);
      e=a.find(function(x){return x.ref===r2||(x.memo||'').indexOf(r2)!==-1;});
      if(e) return e;}
  }
  return a.find(function(x){return (x.id||'').indexOf(id)!==-1||(x.ref||'').indexOf(id)!==-1;})||null;
}

function bar(){
  var e=findEntry(), old=G('eeBar');
  if(e){
    if(old)old.remove();
    if(typeof session!=='undefined'&&session&&session.role!=='admin')return;
    var bs=document.querySelectorAll('button'),an=null;
    for(var i=0;i<bs.length;i++){
      var t=(bs[i].textContent||'').trim();
      if(t.indexOf('طباعة')!==-1||t.indexOf('PDF')!==-1||t.indexOf('Excel')!==-1||t.indexOf('فتح في تاب')!==-1){an=bs[i].parentElement;break;}
    }
    if(an){
      var w=document.createElement('div');
      w.id='eeBar';w.style.cssText='display:inline-flex;gap:8px;margin-inline-end:10px;vertical-align:middle;';
      var b1=document.createElement('button');b1.className='btn sm';b1.textContent='✏️ تعديل القيد';
      var b2=document.createElement('button');b2.className='btn sm';b2.textContent='➕ إضافة سطر';
      var b3=document.createElement('button');b3.className='btn sm';b3.textContent='🗑️ حذف';b3.style.color='#ef4444';
      b1.onclick=function(){ed(e.id,false,e);};b2.onclick=function(){ed(e.id,true,e);};b3.onclick=function(){del(e);};
      w.appendChild(b1);w.appendChild(b2);w.appendChild(b3);
      an.insertBefore(w,an.firstChild);
      console.log('[EE] ✅ bar injected (fallback:',!!e._fallback,')');
      return;
    }
  }
  /* 🔥 احتياطي: زر عائم في أي شاشة #doc=jr: */
  if((location.hash||'').indexOf('#doc=jr:')===-1){var f=G('eeFloat');if(f)f.remove();return;}
  if(G('eeFloat'))return;
  if(typeof session!=='undefined'&&session&&session.role!=='admin')return;
  var fb=document.createElement('button');
  fb.id='eeFloat';
  fb.textContent='✏️ تعديل قيد هذا المستند';
  fb.style.cssText='position:fixed;bottom:24px;left:24px;z-index:99998;padding:12px 18px;background:#2563eb;color:#fff;border:none;border-radius:30px;font-weight:bold;cursor:pointer;box-shadow:0 8px 24px rgba(37,99,235,.4);';
  fb.onclick=function(){pickEntry();};
  document.body.appendChild(fb);
  console.log('[EE] ⚠️ no auto-match → float button shown');
}

function pickEntry(){
  var a=arr();
  var old=G('eePick');if(old)old.remove();
  var w=document.createElement('div');
  w.id='eePick';
  w.style.cssText='position:fixed;inset:0;background:rgba(15,23,42,.75);z-index:99999;display:flex;align-items:flex-start;justify-content:center;padding:20px;overflow-y:auto;';
  var rows=a.map(function(x){
    return '<div class="pkr" data-id="'+x.id+'" style="padding:12px;border:1px solid #e2e8f0;border-radius:10px;margin-bottom:8px;cursor:pointer;background:#f8fafc;">'+
      '<b>'+ (x.ref||x.id) +'</b> — '+ (x.memo||x.desc||'') +' <span style="color:#64748b;font-size:.75rem;">['+ (x.src||'') +' | '+ (x.date||'') +']</span></div>';
  }).join('');
  w.innerHTML='<div style="background:#fff;width:100%;max-width:640px;border-radius:16px;padding:22px;margin:auto;">'+
    '<h3 style="margin:0 0 12px;color:#2563eb;">اختر القيد المراد تعديله</h3>'+
    '<div style="max-height:400px;overflow-y:auto;">'+(rows||'<p>لا توجد قيود.</p>')+'</div>'+
    '<button id="pkCl" style="margin-top:10px;width:100%;padding:10px;border:1px solid #cbd5e1;background:none;border-radius:10px;cursor:pointer;">إغلاق</button></div>';
  document.body.appendChild(w);
  w.querySelectorAll('.pkr').forEach(function(d){d.onclick=function(){w.remove();ed(d.dataset.id,false);};});
  G('pkCl').onclick=function(){w.remove();};
}

function ed(id,add,entryObj){
  var en=entryObj||arr().find(function(x){return x.id===id;});
  if(!en)return;
  var old=G('eeModal');if(old)old.remove();
  var ac=(db.accounts||[]).filter(function(x){return !x.isGroup&&!x.group;});
  function op(c){return ac.map(function(x){return '<option value="'+x.code+'"'+(String(x.code)===String(c)?' selected':'')+'>'+x.code+' — '+x.name+'</option>';}).join('');}
  function rw(l){l=l||{};var s='width:100%;padding:6px;border:1px solid #cbd5e1;border-radius:6px;font-size:.82rem;';
    return '<tr class="eel"><td><select class="ec" style="'+s+'">'+op(l.code)+'</select></td>'+
    '<td><input type="number" class="edv" value="'+(l.debit||'')+'" step="0.01" style="'+s+'"></td>'+
    '<td><input type="number" class="ecr" value="'+(l.credit||'')+'" step="0.01" style="'+s+'"></td>'+
    '<td><input class="em" value="'+(l.memo||'')+'" placeholder="بيان" style="'+s+'"></td>'+
    '<td><button type="button" class="erm" style="color:#ef4444;background:none;border:none;font-weight:bold;cursor:pointer;">✖</button></td></tr>';}
  var w=document.createElement('div');
  w.id='eeModal';
  w.style.cssText='position:fixed;inset:0;background:rgba(15,23,42,.75);z-index:99999;display:flex;align-items:flex-start;justify-content:center;padding:20px;overflow-y:auto;';
  w.innerHTML='<div style="background:#fff;color:#111;width:100%;max-width:680px;border-radius:16px;padding:22px;margin:auto;">'+
  '<h3 style="margin:0 0 14px;color:#2563eb;">✏️ تعديل القيد</h3>'+
  '<div style="display:grid;grid-template-columns:1fr 1fr;gap:10px;margin-bottom:10px;">'+
  '<label>التاريخ<input type="date" id="eDt" value="'+(en.date||'')+'" style="width:100%;padding:8px;border:1px solid #cbd5e1;border-radius:8px;"></label>'+
  '<label>المرجع<input id="eRf" value="'+(en.ref||'')+'" style="width:100%;padding:8px;border:1px solid #cbd5e1;border-radius:8px;"></label></div>'+
  '<label style="display:block;margin-bottom:12px;">البيان العام<input id="eMm" value="'+(en.memo||en.desc||'')+'" style="width:100%;padding:8px;border:1px solid #cbd5e1;border-radius:8px;"></label>'+
  '<table style="width:100%;border-collapse:collapse;font-size:.85rem;"><thead><tr><th>الحساب</th><th>مدين</th><th>دائن</th><th>البيان</th><th></th></tr></thead>'+
  '<tbody id="eBd">'+(en.lines||[]).map(rw).join('')+'</tbody></table>'+
  '<button id="eAd" style="margin-top:10px;padding:8px 14px;cursor:pointer;">➕ إضافة سطر</button>'+
  '<div id="eBl" style="margin-top:12px;padding:10px;border-radius:8px;text-align:center;font-weight:bold;"></div>'+
  '<button id="eSv" style="width:100%;margin-top:10px;padding:12px;background:#2563eb;color:#fff;border:none;border-radius:10px;font-weight:bold;cursor:pointer;">💾 حفظ</button>'+
  '<button id="eCl" style="width:100%;margin-top:8px;padding:10px;background:none;border:1px solid #cbd5e1;border-radius:10px;cursor:pointer;">إغلاق</button></div>';
  document.body.appendChild(w);
  function calc(){
    var d=0,c=0;
    w.querySelectorAll('.edv').forEach(function(i){d+=Number(i.value||0);});
    w.querySelectorAll('.ecr').forEach(function(i){c+=Number(i.value||0);});
    var ok=Math.abs(d-c)<0.005,el=G('eBl');
    el.style.background=ok?'#f0fdf4':'#fef2f2';el.style.color=ok?'#15803d':'#dc2626';
    el.innerHTML=ok?('✅ متوازن: '+d.toFixed(2)+' = '+c.toFixed(2)):('⚠️ غير متوازن — الفرق: '+(d-c).toFixed(2));
    G('eSv').disabled=!ok;
  }
  w.addEventListener('input',calc);w.addEventListener('change',calc);
  G('eBd').addEventListener('click',function(ev){
    if(ev.target.classList.contains('erm')){
      if(w.querySelectorAll('.eel').length<=2){alert('القيد يحتاج سطرين على الأقل');return;}
      ev.target.closest('tr').remove();calc();
    }
  });
  G('eAd').onclick=function(){G('eBd').insertAdjacentHTML('beforeend',rw());calc();};
  G('eCl').onclick=function(){w.remove();};
  calc();if(add)G('eAd').click();
  G('eSv').onclick=function(){
    var ls=[];
    w.querySelectorAll('.eel').forEach(function(r){
      var cd=r.querySelector('.ec').value,dv=Number(r.querySelector('.edv').value||0),cr=Number(r.querySelector('.ecr').value||0),mm=r.querySelector('.em').value.trim();
      if(cd&&(dv>0||cr>0))ls.push({code:cd,debit:dv,credit:cr,memo:mm});
    });
    if(ls.length<2){alert('القيد يحتاج سطرين على الأقل');return;}
    var td=0,tc=0;ls.forEach(function(l){td+=l.debit;tc+=l.credit;});
    if(Math.abs(td-tc)>0.005){alert('القيد غير متوازن');return;}
    if(en._fallback&&en._asset){
      var ast=en._asset;
      ast.name=G('eMm').value.trim()||ast.name;
      ast.date=G('eDt').value||ast.date;
      ast.cost=td;
      ast.assetAccount=ls[0].code;
      ast.creditAccount=(ls[1]&&ls[1].code)||'1101';
      if(typeof save==='function')save();
      if(typeof renderAll==='function')renderAll();
      w.remove();if(typeof toast==='function')toast('✅ تم تعديل الأصل');
      return;
    }
    en.date=G('eDt').value||en.date;en.ref=G('eRf').value.trim()||en.ref;
    en.memo=G('eMm').value.trim();en.desc=en.memo;en.lines=ls;
    if(typeof save==='function')save();
    if(typeof renderAll==='function')renderAll();
    w.remove();if(typeof toast==='function')toast('✅ تم حفظ القيد');
  };
}

function del(en){
  if(en._fallback){
    if(!confirm('⚠️ حذف هذا الأصل نهائياً؟'))return;
    var idx=(db.assets||[]).findIndex(function(x){return x.id===en._asset.id;});
    if(idx!==-1)db.assets.splice(idx,1);
    if(typeof save==='function')save();
    if(typeof renderAll==='function')renderAll();
    if(typeof toast==='function')toast('🗑️ تم حذف الأصل');
    if(typeof go==='function')go('journal');
    return;
  }
  var a=arr(),e=a.find(function(x){return x.id===en.id;});
  if(!e)return;
  var lk={ast:'أصل ثابت 🏭',inv:'فاتورة بيع 🧾',pur:'فاتورة شراء 🚚',vch:'إذن مخزني 📦'}[e.src];
  if(!confirm(lk?('⚠️ هذا القيد مُرحّل آلياً من ('+lk+'). حذفه لن يحذف المستند الأصلي.\nمتابعة؟'):('⚠️ حذف هذا القيد نهائياً؟')))return;
  a.splice(a.indexOf(e),1);
  if(typeof save==='function')save();
  if(typeof renderAll==='function')renderAll();
  if(typeof toast==='function')toast('🗑️ تم حذف القيد');
  if(typeof go==='function')go('journal');
}

setInterval(bar,800);
window.addEventListener('hashchange',function(){setTimeout(bar,400);});
console.log('[EE] ✅ entry-editor v4 loaded');
})();
