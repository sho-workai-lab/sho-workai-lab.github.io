const $=id=>document.getElementById(id),labels=['危険','注意','要更新','正常'],colors=[['#bc2e42','#ffeaed'],['#975300','#fff2d5'],['#536780','#eaf0f6'],['#087658','#dcf7ed']],icons=['M12 3 1.8 21h20.4Z M12 9v5m0 3v.1','M12 3a9 9 0 1 1 0 18 9 9 0 1 1 0-18 M12 8v5m0 3v.1','M20 9a8.4 8.4 0 1 0 .3 5M20 4v5h-5 M12 8v5l3 2','M12 3a9 9 0 1 1 0 18 9 9 0 1 1 0-18M8 12l3 3 5-6']
const css=i=>'--ink:'+colors[i][0]+';--bg:'+colors[i][1],tag=i=>'<span class="tag" style="'+css(i)+'">'+labels[i]+'</span>'
const owners=['田中','鈴木','山田','佐藤','高橋','伊藤'],steps=['仕様確定','設計','部品調達','組立','検査','出荷'],states=['未対応','対応中','対応完了'],sizes=['小型','中型','大型']
let saved={};try{saved=JSON.parse(localStorage.getItem('noki005v1'))||{}}catch{}
function persist(){try{localStorage.setItem('noki005v1',JSON.stringify(saved));return '保存しました'}catch{return 'この画面を開いている間のみ保存されます'}}
let limits=saved.rules||[3,5,10],filter=-1,current=null,scroll=0
function date(n){let d=new Date(2027,0,8),k=Math.sign(n);while(n){d.setDate(d.getDate()+k);if(d.getDay()%6&&!(d.getMonth()==0&&d.getDate()==11)&&!(d.getMonth()==1&&[11,23].includes(d.getDate())))n-=k}return (d.getMonth()+1)+'/'+d.getDate()}
const data=Array.from({length:55},(_,i)=>{
let size=i%3,stage=i<5?1+i%2:i<16?1:1+i%4,remain=i<5?-1-i%3:i<13?1+i%3:4+i%4,progress=i<16?35+i%4*10:i%4===0?55:75+i%5*5
if(i>=16&&progress<70)remain=11+i%4
let due=remain+([9,16,27][size])+(i%7),id='SK-'+(27001+i),name=['搬送装置','外観検査機','自動供給機','整列装置','仕分け装置','画像検査機','包装ライン','組立装置'][i%8]+' '+String.fromCharCode(65+i%8)+(101+Math.floor(i/8))
return {i,size,stage,remain,progress,due,id,name,owner:owners[i%6],updated:i>=13&&i<16?10-i:i===3?-3:-1,task:saved[id]||{status:i<16?(i%3===1?1:0):-1,who:owners[i%6],log:[]}}
})
function classify(a){
let {remain,stage,progress,size,updated}=a
// 営業日単位の相対日付。朝9時の判定では当日17時の締切はまだ数えない。
const missed=Math.max(0,-updated-1)
const stale=missed>=2 ? '進捗情報が'+missed+'営業日更新されていません。担当者に確認してください。' : ''
if(remain<0)return [0,(stage===2?'発注予定日':'設計完了予定日')+'を'+(-remain)+'営業日超過。'+(stage===2?'主要部品が未発注です。':'現在の設計進捗は'+progress+'％です。')+stale]
if(stale)return [2,stale]
if(stage===1&&remain<=limits[size]&&progress<70)return [1,'設計完了予定日まで残り'+remain+'営業日。進捗が基準の70％を下回っています。']
return [3,'現在、警告の対象となる項目はありません。']
}
function render(reset=true){
data.forEach(a=>[a.risk,a.reason]=classify(a))
$('cards').innerHTML=labels.map((l,i)=>'<button aria-pressed="'+(filter===i)+'" style="'+css(i)+'" onclick="toggle('+i+')"><span class="icon"><svg viewBox="0 0 24 24"><path d="'+icons[i]+'"/></svg></span><span><span class="caption">'+l+'</span><strong>'+data.filter(a=>a.risk===i).length+'</strong><span class="muted"> 件</span></span></button>').join('')
let q=$('q').value.trim().normalize('NFKC').toLowerCase(),list=data.filter(a=>(filter===-1||a.risk===filter)&&(a.name+a.id).toLowerCase().includes(q)).sort((a,b)=>a.risk-b.risk||a.due-b.due||a.task.status-b.task.status||a.i-b.i)
$('heading').textContent=(labels[filter]||'全案件')+'（'+list.length+'件）'
$('reset').hidden=filter===-1&&!q
if(reset){current=list[0];$('rows').scrollTop=0}
$('rows').innerHTML=list.map(a=>'<button class="row '+(current===a?'active':'')+'" onclick="openRow('+a.i+')"><span><b>'+a.name+'</b><small>'+a.id+'</small></span><span class="due">'+date(a.due)+'</span><span>'+steps[a.stage]+' '+a.progress+'%<progress max="100" value="'+a.progress+'"></progress></span>'+tag(a.risk)+'<span>'+(states[a.task.status]||'―')+'</span></button>').join('')||'<p class="empty">該当する案件はありません</p>'
detail()}
function toggle(i){filter=filter===i?-1:i;render()}
function openRow(i){current=data[i];scroll=window.scrollY;document.body.classList.add('open');render(false);if(matchMedia('(max-width:1120px)').matches)window.scrollTo(0,0)}
function detail(){
let a=current,d=$('detail')
if(!a){d.innerHTML='<p class="empty">案件が選択されていません</p>';return}
let t=a.task,options=(arr,val)=>arr.map((v,i)=>'<option '+(val===v?'selected':'')+'>'+v+'</option>').join('')
let dates=steps.map((_,j)=>j===5?a.due:j<=a.stage?a.remain-(a.stage-j)*4:a.remain+Math.floor((a.due-a.remain)*(j-a.stage)/(5-a.stage)))
d.innerHTML='<button class="link" id="back">一覧に戻る</button><div class="flex"><span class="muted">'+a.id+'　'+sizes[a.size]+'装置</span><div class="push">'+tag(a.risk)+'</div></div><h2>'+a.name+'</h2><div>顧客納期　<b>2027/'+date(a.due)+'</b></div><small>担当 '+a.owner+'　｜　最終更新 '+date(a.updated)+' 17:00</small><div class="reason" style="'+css(a.risk)+'"><b>判定理由</b><br>'+a.reason+'</div><h3>工程別の進捗</h3><div class="step muted"><span>工程</span><span>予定日</span><span>進捗率</span></div>'+steps.map((s,j)=>{let p=j<a.stage?100:j===a.stage?a.progress:0;return '<div class="step"><span>'+(j===a.stage?'<b>'+s+'</b>':s)+'</span><span>'+date(dates[j])+(j===2?' 発注':'')+'</span><span>'+p+'%<progress max="100" value="'+p+'"></progress></span></div>'}).join('')+'<h3>対応管理</h3><div class="flex"><label>対応状況<select id="status">'+options(['―',...states],states[t.status]||'―')+'</select></label><label>対応担当者<select id="who">'+options(owners,t.who)+'</select></label></div><textarea id="note" aria-label="対応コメント" placeholder="対応内容を入力" rows="2"></textarea><div class="flex"><small role="status" id="msg"></small><button class="save push" id="save">保存</button></div><div id="history"></div>'
$('back').onclick=()=>{document.body.classList.remove('open');window.scrollTo(0,scroll)}
for(let item of t.log){let el=document.createElement('div');el.className='history';el.textContent=item;$('history').append(el)}
$('save').onclick=()=>{t.status=$('status').selectedIndex-1;t.who=$('who').value;t.log.unshift(new Date().toLocaleString('ja-JP')+'　'+t.who+'　'+$('status').value+'\n'+$('note').value.trim());saved[a.id]=t;let message=persist();render(false);$('msg').textContent=message}
}
$('q').oninput=()=>render();$('reset').onclick=()=>{filter=-1;$('q').value='';render()}
function setInputs(vals){$('inputs').innerHTML=sizes.map((s,i)=>'<label>'+s+'装置 <input required type="number" min="1" max="30" value="'+vals[i]+'">営業日前</label>').join('')}
$('gear').onclick=()=>{setInputs(limits);$('settings').showModal()}
$('defaults').onclick=()=>setInputs([3,5,10])
$('rules').onsubmit=e=>{e.preventDefault();saved.rules=limits=[...document.querySelectorAll('#inputs input')].map(x=>+x.value);persist();$('settings').close();if(document.body.classList.contains('open')&&matchMedia('(max-width:1120px)').matches)render(false);else render()}
render()
