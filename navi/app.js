'use strict'
const $=id=>document.getElementById(id),app=$('app')
const icons=['M4 7h16a2 2 0 0 1 2 2v10a2 2 0 0 1-2 2H4a2 2 0 0 1-2-2V9a2 2 0 0 1 2-2ZM9 7V4h6v3M7 7v14M17 7v14','M3 6h18v15H3zM7 3v6M17 3v6M3 11h18M9 16l2 2 4-4','M5 3h14v19l-3-2-4 2-4-2-3 2zM9 7l3 4 3-4M12 11v6M9 12h6M9 15h6','M22 12a10 10 0 1 1-20 0 10 10 0 1 1 20 0M12 6v6l4 2','M2 7l10-5 10 5v11l-10 5-10-5zM2 7l10 5 10-5M12 12v11M7 4.5l10 5v4','M2 6a2 2 0 0 1 2-2h6l2 3h8a2 2 0 0 1 2 2v10a2 2 0 0 1-2 2H4a2 2 0 0 1-2-2zM2 11h20','M9 5l7 7-7 7','M15 5l-7 7 7 7','M21 21l-5-5M18 10.5a7.5 7.5 0 1 1-15 0 7.5 7.5 0 1 1 15 0','M12 3v12m-5-5 5 5 5-5M3 15v5h18v-5','M22 12a10 10 0 1 1-20 0 10 10 0 1 1 20 0M9 9a3 3 0 1 1 4 3c-1 .5-1 1-1 2M12 17h.01']
const ico=(n,w=21)=>`<svg aria-hidden="true" width="${w}" height="${w}" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round"><path d="${icons[n]}"/></svg>`
const menu=[['出張に行く','出張申請・仮払い・出張報告','旅費 海外 交通費 宿泊 出張届 しゅっちょう'],['休みを取る','有給休暇・半日休暇・欠勤','有休 休暇 休む 風邪 体調不良 有給 やすみ'],['経費を精算する','交通費・出張費・立替払い','領収書 電車 タクシー 旅費 立て替え けいひ'],['勤怠を修正する','打刻忘れ・出退勤時刻の訂正','タイムカード 出勤 退勤 打刻漏れ きんたい'],['備品を注文する','購入・一時的な貸し出し','借りる 貸出 文房具 パソコン びひん'],['申請書を探す','様式一覧・ダウンロード','書類 Excel エクセル フォーマット 用紙 しんせい']]
const docs={trip:'出張申請書',advance:'仮払申請書',expense:'経費精算書',report:'出張報告書',supply:'備品購入申請書',loan:'備品貸出申請書'}
const fields=[
 [['出張先はどこですか？',[]],['宿泊しますか？',['はい','いいえ']],['交通費と宿泊費の合計はいくらですか？',null]],
 [['どのようなお休みですか？',['有給休暇（1日）','有給休暇（半日）','急な欠勤・体調不良']]],
 [['何を精算しますか？',['出張にかかった費用','近距離の交通費','備品などの立替払い']],['領収書はありますか？',['はい','いいえ']]],
 [['何を修正しますか？',['出勤の打刻忘れ','退勤の打刻忘れ','打刻時刻の誤り']]],
 [['備品をどのように使いますか？',['購入して使う','一時的に借りる']]]]
const esc=s=>String(s).replace(/[&<>"]/g,v=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;'}[v]))
const norm=x=>x.normalize('NFKC').toLowerCase().replace(/\s/g,'')
const show=h=>{app.innerHTML=h;app.focus({preventScroll:true});window.scrollTo(0,0)}
function explain(att){
 const d=document.createElement('dialog')
 d.innerHTML=(att?'<h2>勤怠システム（見本）</h2><p>実際の社内システムへの接続はありません。導入時にここから会社指定の勤怠画面へ移動します。</p>':'<h2>総務への相談方法</h2><p>総務課の窓口または内線（見本 101）へ、手続き名と分からなかった点をお伝えください。</p><p class="sub">受付例　平日 9時〜17時</p>')+'<button class="primary wide">閉じる</button>'
 document.body.append(d);d.querySelector('button').onclick=()=>d.close();d.onclose=()=>d.remove();d.showModal()
}
const E=esc,clone=structuredClone,uid=()=>crypto.randomUUID(),today=()=>new Date().toLocaleDateString('ja-JP')
const categories={process:'手続き管理',place:'出張先管理',file:'申請書管理',faq:'よくある質問',stats:'ダッシュボード'}
const db={process:[],place:[],file:[],faq:[]},votes=[],queries=new Map(),logs=new Map()
let tab='process',editing=null,draft=null,dirty=false,mode='employee',filterText='',stateFilter='',session,previous=''
const entry=(v)=>({id:v.id,live:v,draft:null,updated:today(),hidden:false})
const seed=(k,v)=>db[k].push(entry(v))
const active=k=>db[k].filter(r=>r.live&&!r.hidden).map(r=>r.live)
const get=(k,id)=>active(k).find(x=>x.id===id)
const opt=(v,t,current)=>`<option value="${E(v)}" ${String(v)===String(current)?'selected':''}>${E(t)}</option>`
const item=(id,name,when,to,steps,file='',policy='',badge='必須')=>({id,name,when,to,steps,file,policy,badge,rules:[]})
const rule=(q,op,val)=>({q,op,val:String(val)})
const trip=item('trip','出張申請','出発の3営業日前まで','部長','出張申請書をダウンロードする\n出張先・目的・日程・予定金額を記入する\n提出先にメールで送り、承認を受ける','trip','国内は距離または宿泊の条件に従い、海外は部長承認が必要です。')
trip.rules=[rule('dist','以上',50),rule('q1','一致',0),rule('region','一致','海外')]
const advance=item('advance','仮払い申請','出発の3営業日前まで','部長 → 経理','予定費用と仮払希望額を記入する\n出張申請書と一緒に提出する','advance','希望者のみ申請してください。','任意')
advance.rules=[rule('q2','以上',30000)]
const exp=item('expense','経費精算','帰着後5営業日以内','部長 → 経理','領収書や利用明細を用意する\n利用日・目的・金額を記入する。仮払いがあれば受取額も記入する\n証明書類と精算書を提出する','expense','実際の支払額を記入してください。','出張後')
const localExp={...exp,id:'local',when:'利用月の最終営業日',badge:'立替時'}
const report=item('report','出張報告書','帰着後5営業日以内','部長','報告書をダウンロードする\n目的・成果・次の対応を記入する\n提出先へメールで報告する','report','出張後に成果を報告してください。','出張後')
const leave=item('leave','休暇・欠勤の申請','休暇取得前','直属の上司','「休暇・欠勤申請」を選ぶ\n対象日と休暇の種類を選ぶ\n承認を依頼する','attendance','急な欠勤時は上司に速やかに連絡します。')
const time=item('time','勤怠の修正','月末の勤怠締めまで','直属の上司','「打刻修正」を選ぶ\n対象日・正しい時刻・修正理由を入力する\n承認を依頼する','attendance','打刻の誤りは当月中に申請します。')
const supply=item('supply','備品購入申請','発注前','直属の上司','在庫を確認し、見積書を用意する\n申請書を記入する\n上司の承認後、総務へ提出する','supply')
const loan=item('loan','備品貸出申請','使用日の前営業日まで','総務課','貸出日と返却日を確認する\n申請書を記入する\n総務課へメールで提出する','loan')
supply.rules=[rule('q0','一致',0)];loan.rules=[rule('q0','一致',1)]
const travelExp=clone(exp),travelReport=clone(report)
travelExp.rules=[rule('q0','一致',0)];travelReport.rules=[rule('q0','一致',0)]
const normal=clone(localExp);normal.rules=[rule('q0','不一致',0)]
const sets=[[trip,advance,exp,report,localExp],[leave],[travelExp,normal,travelReport],[time],[supply,loan]]
fields.forEach((qs,i)=>seed('process',{id:'p'+i,name:menu[i][0],desc:menu[i][1],tags:menu[i][2],icon:i,kind:i,qs:qs.map(([name,choices],j)=>({id:'q'+j,name,type:!choices?'number':i===0&&!j?'place':'choice',choices:choices||[],unit:choices?'':'円'})),items:sets[i]}))
;[22,120,50].forEach((distance,i)=>seed('place',{id:'d'+i,name:['東京本社','大阪工場','名古屋支社'][i],distance}))
Object.entries(docs).forEach(([id,name])=>seed('file',{id,name,url:id+'.xlsx',filename:id+'.xlsx'}))
;[['出張申請が必要なのはどんなとき？','出張先・宿泊・予定額を選ぶと、出張申請や仮払いの対象か分かります。',0],['領収書をなくしたら？','領収書の質問で「いいえ」を選び、証明書類の確認手順をご覧ください。',2],['有休は半日でも取れますか？','はい。「有給休暇（半日）」を選択してください。',1],['申請書の保管場所が分かりません','申請書一覧からダウンロードできます。',5]].forEach(([name,answer,i])=>seed('faq',{id:'f'+i,name,answer,target:'p'+i}))
const finder={id:'p5',name:menu[5][0],desc:'様式一覧・ダウンロード',tags:menu[5][2],icon:5}
function employee(){mode='employee';app.className='';$('manage').textContent='管理者';$('help').hidden=false;home()}
const row=p=>`<button class="row" data-start="${p.id}"><span class="icon i${p.icon}">${ico(p.icon,26)}</span><span>${E(p.name)}<small>${E(p.desc)}</small></span><span class="arr">${ico(6)}</span></button>`
const doc=f=>f?.url?`<a class="doc" href="${E(f.url)}" download="${E(f.name)}_見本.${E(f.filename.split('.').pop())}">${ico(5)}<span>${E(f.name)}<small>${E(f.filename)}・ダウンロード</small></span><span class="arr">${ico(9)}</span></a>`:'<p class="sub">申請書は現在準備中です。総務にお問い合わせください。</p>'
const faqRow=f=>`<details><summary>${E(f.name)}</summary><div class="inside"><p class="lines">${E(f.answer)}</p>${f.target==='p5'?row(finder):get('process',f.target)?row(get('process',f.target)):''}</div></details>`
function faq(){show('<button class="back" data-home>‹ ホーム</button><h1>よくある質問</h1>'+active('faq').map(faqRow).join('')+'<button class="link" data-contact>総務への相談方法を見る</button>')}
function home(only=false){
 show((only?'<button class="back" data-home>‹ ホーム</button><h1>申請書を探す</h1>':'<div class="hero"><div><h1>社内手続きナビ</h1><p>今日は何をしたいですか？</p></div><img src="scene.svg" alt=""></div>')+`<label class="search">${ico(8)}<input id="search" type="search" maxlength="60" aria-label="キーワードで検索" placeholder="${only?'申請書名で検索':'検索（例：有休、交通費）'}"></label><div id="results"></div><button class="link" data-contact>お困りのときは総務へ　›</button>`)
 function refresh(){
 const q=norm($('search').value),match=s=>norm(s).includes(q)
 const list=only?'':[...active('process'),finder].filter(p=>match([p.name,p.desc,p.tags].join(' '))).map(row).join('')
 const forms=only||q?active('file').filter(f=>match(f.name+(f.id==='advance'?'仮払い':f.id==='expense'?'交通費 領収書 立替':''))).map(doc).join(''):''
 const faqs=!only&&q?active('faq').filter(f=>match(f.name)).map(faqRow).join(''):''
 $('results').innerHTML=(list+(forms&&!only?'<h3>申請書</h3>':'')+forms+faqs)||'<div class="zero">該当する手続きが見つかりません。<br><button class="link" data-clear>検索をクリア</button></div>'
 }
 $('search').oninput=refresh;$('search').onchange=e=>{let q=norm(e.target.value);if(q)queries.set(q,(queries.get(q)||0)+1)};refresh()
}
function sources(p){
 return p.qs.flatMap(q=>q.type==='place'?[{id:'dist',name:'片道距離',type:'number',unit:'km'},{id:'region',name:'出張区分',choices:['国内','海外']}]:[q])
}
const source=(p,r)=>sources(p).find(q=>q.id===r.q)
function describe(p,r){
 const q=source(p,r);if(!q)return '質問を選択してください'
 if(q.type==='number')return q.name+' '+Number(r.val).toLocaleString('ja-JP')+q.unit+r.op
 return q.name+' '+(q.id==='region'?r.val:q.choices[r.val]||'未選択')+(r.op==='不一致'?'以外':'')
}
function matches(p,r,a){
 const q=source(p,r),v=a[r.q];if(!q||v==null||v==='')return false
 if(q.type!=='number')return (String(v)===r.val)===(r.op==='一致')
 const x=Number(v),y=Number(r.val)
 return {'以上':x>=y,'以下':x<=y,'未満':x<y,'超':x>y,'等しい':x===y}[r.op]
}
const eligible=(p,t,a)=>!!t&&(!t.rules.length||t.rules.some(r=>matches(p,r,a)))
function renderItem(p,t){
 const rules=t.rules.map(r=>describe(p,r)).join(' または ')
 return `<details><summary>${E(t.name)}<span class="tag ${t.badge==='任意'?'optional':t.badge==='出張後'?'after':''}">${E(t.badge)}</span></summary><div class="inside"><dl><dt>提出期限</dt><dd>${E(t.when)}</dd><dt>提出先</dt><dd>${E(t.to)}</dd></dl><h3>手続きの流れ</h3><ol>${t.steps.split('\n').filter(Boolean).map(s=>'<li>'+E(s)+'</li>').join('')}</ol>${t.file==='attendance'?'<button class="primary" data-att>勤怠システムを開く（見本）</button>':t.file?doc(get('file',t.file)):''}${rules||t.policy?'<details><summary>社内規定を確認する</summary><div class="inside lines">'+E([rules,t.policy].filter(Boolean).join('\n'))+'</div></details>':''}</div></details>`
}
function result(p,a){
 let items=p.items.filter(t=>eligible(p,t,a)),note=''
 const value=q=>q.type==='place'?(a.region==='海外'?'海外':(a.placeName||'国内')+'（片道'+a.dist+'km）'):q.type==='number'?Number(a[q.id]).toLocaleString('ja-JP')+q.unit:q.choices[a[q.id]]
 if(p.kind===0){
 const trip=items.find(t=>t.id==='trip'),adv=items.find(t=>t.id==='advance'),money=Number(a.q2)
 const hit=trip?.rules.find(r=>matches(p,r,a))
 const reason=hit?.q==='dist'?'片道'+hit.val+'km'+hit.op:hit?.q==='region'?a.region:hit?describe(p,hit):trip?'申請条件に該当':'申請条件に該当しません'
 const verdict=(k,v,d)=>'<div class="verdict"><b>'+E(k)+'：'+E(v)+'</b><span>'+E(d)+'</span></div>'
 const label=id=>p.items.find(t=>t.id===id)?.name||''
 const ar=adv?.rules.find(r=>matches(p,r,a))
 note=verdict(label('trip'),trip?(trip.badge==='任意'?'任意':'必要'):'不要',reason)+verdict(label('advance'),!adv?'対象外':trip?adv.badge:'要確認',!adv?'仮払い条件に該当しません':!trip?'総務に確認':ar?.q==='q2'?'予定額が'+Number(ar.val).toLocaleString('ja-JP')+'円'+ar.op:'申請条件に該当')+verdict(label(trip?'expense':'local'),trip||money?'必要':'不要',trip?p.items.find(t=>t.id==='expense').when:money?'立替払いがある場合':'予定費用が0円')
 items=items.filter(t=>trip?t.id!=='local':!['expense','advance','report'].includes(t.id)&&(t.id!=='local'||money>0))
 }
 if(p.kind===1&&a.q0==='2'){note='まずは始業前に上司へ連絡してください。';items=items.map(t=>t.id==='leave'?{...t,when:'連絡後、入力できる時点で'}:t)}
 if(p.kind===2&&a.q1==='1'){note='領収書の代わりに必要な証明書類を総務に確認してください。';items=items.map(t=>['expense','local'].includes(t.id)?{...t,steps:'指定された証明書類を用意する\n'+t.steps.split('\n').slice(1).join('\n')}:t)}
 return `<p class="sub">${E(p.qs.map(value).join(' ／ '))}</p>${note?'<div class="note">'+note+'</div>':''}<h2>${items.length?'手続きのご案内（'+items.length+'件）':'必要な手続きはありません'}</h2>${items.length?'<p class="sub">項目を開くと、期限・提出先・手順を確認できます。</p>':''}${items.map(t=>renderItem(p,t)).join('')}`
}
function start(p,preview=false){
 if(!p)return
 session={p,preview,at:0,a:{},voted:false}
 draw()
}
function draw(){
 const {p,preview,at,a,voted}=session,root=preview?$('screen'):app
 if(!root)return
 const q=p.qs[at],n=p.qs.length
 const wrap=html=>{if(preview)root.innerHTML=html;else show(html)}
 const back=preview?'プレビュー':'ホーム'
 const head=`<div class="top"><button class="back" data-turn="${q?'exit':'edit'}">${ico(7,16)}${q?back:'回答を修正'}</button><button class="link" data-turn="reset">最初から</button></div><h1>${E(p.name)}</h1>`
 if(!q){wrap(head+result(p,a)+(preview?'':'<div class="feedback">'+(voted?'ご回答ありがとうございます。<br><button data-contact>総務への相談方法を見る</button>':'<h3>疑問は解決しましたか？</h3><button data-turn="yes">解決した</button><button data-turn="no">解決しなかった</button><p class="sub">このタブ内だけで集計します。</p>')+'</div><button class="primary wide" data-home>ホームに戻る</button>'));return}
 const options=q.type==='place'?[...active('place').map(d=>[d.id,d.name,d.distance+' km']),['other','その他の国内出張先'],['abroad','海外']]:q.choices.map((v,i)=>[String(i),v])
 wrap(head+`<section class="box"><div class="progress">${n<=9?p.qs.map((_,i)=>'<i class="'+(i<=at?'on':'')+'"></i>').join(''):''}<b>${at+1} / ${n}</b></div><form id="wizard"><h2>${E(q.name)}</h2>
 ${q.type==='place'?'<p class="sub">勤務地からの片道距離（登録済みの経路）</p>':''}
 ${q.type==='number'?`<label class="field">数値を入力（${E(q.unit)}）<input type="number" inputmode="decimal" step="${q.unit==='円'?'1':'any'}" name="amount" min="0" max="999999999" required value="${E(a[q.id]??'')}"></label>`:options.map(([id,label,hint])=>`<label class="choice"><input required type="radio" name="answer" value="${id}" ${a[q.id]===id?'checked':''}>${E(label)}${hint?'<small>'+hint+'</small>':''}</label>`).join('')}
 <div id="extra"></div><div class="buttons"><button type="button" class="back" data-turn="back">‹ 戻る</button><button class="primary" id="next">${at===n-1?'手続きを確認':'次へ'}${ico(6,16)}</button></div></form></section>`)
 function extra(){
 $('extra').innerHTML=q.type==='place'&&a[q.id]==='other'?`<label class="field">出張先（架空の名称）<input type="text" name="custom" required maxlength="48" pattern=".*\\S.*" value="${E(a.custom||'')}"></label><label class="field">実際の移動経路の片道距離（km）<input type="number" name="km" min="0" max="99999" step="any" required value="${E(a.km??'')}"></label>`:''
 }
 const valid=()=>$('next').disabled=!$('wizard').matches(':valid')
 extra();valid()
 $('wizard').oninput=e=>{const t=e.target;if(t.name==='answer'||t.name==='amount')a[q.id]=t.value;else a[t.name]=t.value;if(t.name==='answer')extra();valid()}
 $('wizard').onsubmit=e=>{e.preventDefault()
 if(q.type==='place'){const d=get('place',a[q.id]);a.region=a[q.id]==='abroad'?'海外':'国内';a.dist=a.region==='海外'?null:d?.distance??a.km;a.placeName=d?.name||a.custom}
 session.at++;draw();if(preview)root.scrollTop=0}
}
function interact(e){
 const b=e.target.closest('button');if(!b)return
 const d=b.dataset
 if('home'in d)return home()
 if('clear'in d){$('search').value='';$('search').oninput();return}
 if('contact'in d||'att'in d)return explain('att'in d)
 if(d.start){if(mode==='admin')return start(get('process',d.start),true);if(d.start==='p5')return home(true);return start(get('process',d.start))}
 if(!d.turn)return
 const s=session
 if(['yes','no'].includes(d.turn)){if(!s.preview&&!s.voted)votes.push(d.turn==='yes');s.voted=true}
 if(d.turn==='reset')return start(s.p,s.preview)
 if(d.turn==='exit'||(d.turn==='back'&&!s.at))return s.preview?previewHome():home()
 if(['back','edit'].includes(d.turn))s.at=Math.max(0,s.at-1)
 draw()
}
function confirmBox(title,body,ok,fn){
 const d=document.createElement('dialog');d.innerHTML=`<h2>${E(title)}</h2><p>${E(body)}</p><div class="buttons"><button class="link">キャンセル</button><button class="primary">${E(ok)}</button></div>`;document.body.append(d)
 d.querySelector('button').onclick=()=>d.close();d.querySelector('.primary').onclick=()=>{d.close();fn()};d.onclose=()=>d.remove();d.showModal()
}
function leaveEditor(fn){if(dirty)confirmBox('未保存の変更があります','編集内容を破棄して移動しますか？','破棄して移動',()=>{dirty=false;fn()});else fn()}
$('manage').onclick=()=>leaveEditor(()=>mode==='admin'?employee():admin('process'))
$('home').onclick=()=>leaveEditor(employee)
$('help').onclick=faq
const flash=msg=>{const x=document.createElement('div');x.className='toast';x.role='status';x.textContent=msg;document.body.append(x);setTimeout(()=>x.remove(),2400)}
function admin(k){
 tab=k;filterText=stateFilter='';mode='admin';editing=null;dirty=false;draft=null;session=null
 $('help').hidden=true;$('manage').textContent='社員画面へ';app.className='admin'
 show('<div class="tabs">'+Object.entries(categories).map(([id,name])=>`<button data-tab="${id}" aria-pressed="${id===k}">${name}</button>`).join('')+'</div><div id="work"></div>')
 if(tab==='stats')return dashboard()
 $('work').innerHTML=`<div class="line heading"><h1>${categories[tab]}${tab==='faq'?'':'一覧'}</h1><button class="primary" data-op="new">＋ 新規作成</button></div><p class="sub">このタブ内で体験できます。再読み込みで初期状態に戻ります。</p><div class="toolbar"><label class="search">${ico(8)}<input id="find" type="search" placeholder="名前で検索" aria-label="名前で検索"></label><select id="state" aria-label="公開状態"><option value="">すべての状態</option><option>公開中</option><option>下書き</option><option>非公開</option></select></div><div id="table"></div>`
 $('find').oninput=e=>{filterText=e.target.value;listing()};$('state').onchange=e=>{stateFilter=e.target.value;listing()};listing()
}
const status=r=>r.live?(r.hidden?'非公開':'公開中'):'下書き'
function listing(){
 const list=db[tab].filter(r=>(!stateFilter||status(r)===stateFilter||stateFilter==='下書き'&&r.draft)&&[r.live,r.draft].some(x=>x&&norm(x.name).includes(norm(filterText))))
 $('table').innerHTML=list.map(r=>{
 const v=r.draft||r.live,detail=tab==='process'?v.qs.length+'問':tab==='place'?v.distance+' km':tab==='file'?v.filename:''
 return `<div class="entry" data-id="${r.id}"><button class="entryName" data-op="edit">${E(v.name||'名称未設定')}<small>${E(detail||'')}　更新 ${r.updated}</small></button><div><span class="pill ${status(r)==='公開中'?'green':''}">${status(r)}</span>${r.live&&r.draft?'<span class="pill">下書きあり</span>':''}</div><div class="ops"><button data-op="edit">編集</button><button data-op="copy">複製</button>${r.live?'<button data-op="visibility">'+(r.hidden?'再公開':'非公開')+'</button>':''}<button data-op="delete">削除</button></div></div>`
 }).join('')||'<p class="zero">該当する項目はありません。</p>'
}
const blankQ=()=>({id:uid(),type:'choice',name:'',choices:['はい','いいえ'],unit:''})
const blankItem=()=>item(uid(),'','','','','')
function fresh(){
 const id=uid(),name=''
 if(tab==='process')return {id,name,icon:5,desc:'',tags:'',qs:[blankQ()],items:[blankItem()]}
 if(tab==='place')return {id,name,distance:''}
 if(tab==='faq')return {id,name,answer:'',target:''}
 return {id,name,filename:'',url:''}
}
const button=(op,name,cl='link')=>`<button class="${cl}" data-op="${op}">${name}</button>`
function editor(r,copy=false){
 editing=copy?null:r;draft=r?clone(r.draft||r.live):fresh()
 if(copy){draft.id=uid();draft.name+='（コピー）'}
 dirty=copy;session=null
 $('work').innerHTML=`<div class="line heading">${button('list','‹ 一覧へ')}<span id="saved"></span></div><div class="split"><div><h1>${categories[tab]}の${editing?'編集':'新規作成'}</h1><div id="fields"></div><div class="savebar">${button('save','下書き保存','minor')}${button('publish','公開する','primary')}</div></div><aside><div class="line"><h2>社員画面プレビュー</h2>${button('replay','最初に戻す')}</div><div id="screen"></div><p class="sub">プレビューでの回答は集計に含まれません。</p></aside></div>`
 form();preview();saved();window.scrollTo(0,0)
}
function saved(){$('saved').textContent=dirty?'未保存の変更あり':editing?.draft?'下書き保存済み':editing?status(editing):'新規作成'}
function read(path){return path.split('.').reduce((obj,k)=>obj[k],draft)}
function set(path,v){const keys=path.split('.'),k=keys.pop();(keys.length?read(keys.join('.')):draft)[k]=v}
function field(label,path,type='text',opts=[]){
 const val=read(path),attr='data-path="'+path+'"'
 return '<label class="af">'+label+(type==='select'?'<select '+attr+'>'+opts.map(o=>opt(o[0],o[1],val)).join('')+'</select>':type==='area'?'<textarea rows="3" '+attr+'>'+E(val)+'</textarea>':'<input '+attr+' type="'+type+'" '+(type==='number'?'min="0" step="any"':'maxlength="140"')+' value="'+E(val)+'">')+'</label>'
}
const block=(id,title,body)=>`<details id="${id}" open><summary>${E(title)}</summary><div class="inside">${body}</div></details>`
const fileOpts=()=>[['','添付なし'],['attendance','勤怠システム（見本）'],...active('file').map(f=>[f.id,f.name])]
function form(){
 const root=$('fields'),closed=[...root.querySelectorAll('details:not([open])')].map(x=>x.id)
 let basic=field(tab==='faq'?'質問':tab==='place'?'出張先名':tab==='file'?'申請書名':'手続き名','name'),rest=''
 if(tab==='place')basic+=field('勤務地からの片道距離（km）','distance','number')
 if(tab==='faq')basic+=field('回答','answer','area')+field('案内する手続き','target','select',[['','リンクなし'],...[...active('process'),finder].map(p=>[p.id,p.name])])
 if(tab==='file')basic+='<p class="sub">'+E(draft.filename||'ファイル未選択')+'</p><label class="af">申請書を選択・差し替え<input type="file" id="upload" accept=".xlsx,.docx,.pdf"></label><small>架空の資料のみ。Excel・Word・PDF、10MBまで。外部に送信しません。</small>'
 if(tab==='process'){
 basic+=field('説明文','desc')+field('検索キーワード','tags')+field('アイコン','icon','select',['かばん','カレンダー','領収書','時計','箱','フォルダ'].map((x,i)=>[i,x]))
 rest=processForm()
 }
 root.innerHTML=block('basic','基本情報',basic)+rest
 closed.forEach(id=>{if($(id))$(id).open=false})
}
const select=(k,path,opts)=>field(k,path,'select',opts)
function processForm(){
 const qs=draft.qs.map((q,i)=>{
 const path='qs.'+i+'.',locked=draft.kind!=null&&q.id.startsWith('q')&&q.id.length===2
 return '<div class="unit"><div class="line"><b>質問 '+(i+1)+'</b>'+(locked?'':button('removeQ:'+i,'削除'))+'</div>'+field('質問文',path+'name')+(locked?'<small>'+({place:'出張先管理の一覧を使用',choice:'選択式',number:'数値入力'})[q.type]+'</small>':select('回答形式',path+'type',[['choice','選択式'],['number','数値入力']]))+(q.type==='choice'?q.choices.map((x,j)=>'<div class="inline">'+field('選択肢 '+(j+1),path+'choices.'+j)+(!locked&&q.choices.length>1?button('removeOpt:'+i+':'+j,'削除'):'')+'</div>').join('')+(locked?'':button('option:'+i,'＋ 選択肢を追加')):q.type==='number'?field('単位',path+'unit'):'')+'</div>'
 }).join('')
 const rules=draft.items.map((t,i)=>{
 const path='items.'+i+'.'
 const fixed=draft.kind===0&&['expense','local','report'].includes(t.id)
 return '<div class="unit"><b>'+E(t.name||'案内 '+(i+1))+(t.id==='local'?'（近距離など）':'')+'</b>'+select('表示区分',path+'badge',['必須','任意','出張後','立替時'].map(x=>[x,x]))+(fixed?'<p class="sub">'+(t.id==='local'?'出張申請不要で費用がある場合に表示':'出張申請が必要な場合に表示')+'</p>':(t.id==='advance'?'<small>出張申請が必要な場合に案内します。</small>':'')+(t.rules.length?'':'<p class="sub">条件なし・常に表示</p>')+t.rules.map((r,j)=>{
 const q=source(draft,r),rp=path+'rules.'+j+'.',num=q?.type==='number'
 return '<div class="rule"><div class="line"><strong>'+(j?'または':'次の場合')+'</strong>'+button('removeRule:'+i+':'+j,'削除')+'</div>'+select('判定する項目',rp+'q',sources(draft).map(x=>[x.id,x.name||'質問文を入力']))+'<div class="pair">'+(num?field('基準値（'+E(q.unit)+'）',rp+'val','number'):select('回答',rp+'val',(q?.choices||[]).map((v,k)=>[q.id==='region'?v:k,v])))+select('条件',rp+'op',(num?['以上','以下','未満','超','等しい']:['一致','不一致']).map(o=>[o,o]))+'</div></div>'
 }).join('')+button('rule:'+i,'＋ 条件を追加'))+'</div>'
 }).join('')
 const items=draft.items.map((t,i)=>{
 const path='items.'+i+'.'
 return '<div class="unit"><div class="line"><b>'+E(t.name||'新しい案内')+(t.id==='local'?'（近距離など）':'')+'</b>'+(draft.kind==null||t.id.length>20?button('removeItem:'+i,'削除'):'')+'</div>'+field('手続きの名称',path+'name')+field('提出先',path+'to')+field('提出期限',path+'when')+field('手順（1行に1ステップ）',path+'steps','area')+select('申請書',path+'file',fileOpts())+field('補足規定',path+'policy','area')+'</div>'
 }).join('')
 return block('questions','質問と選択肢',qs+button('question','＋ 質問を追加'))+block('conditions','判定条件','<p class="sub">案内ごとに、いずれかの条件に当てはまると表示します。</p>'+rules)+block('outputs','提出先・申請方法・申請書',items+button('item','＋ 案内を追加'))
}
function previewHome(){session=null;preview()}
function preview(){
 const screen=$('screen');if(!screen)return
 if(tab==='process'){
 if(session?.preview&&session.p===draft){const pos=screen.scrollTop;draw();screen.scrollTop=pos}
 else screen.innerHTML='<p class="sub">ホームでの表示</p>'+row(draft)+'<button data-op="try" class="primary wide">回答を試す</button>'
 }else if(tab==='place')screen.innerHTML='<h2>出張先はどこですか？</h2><label class="choice"><input type="radio" checked>'+E(draft.name)+'<small>'+E(draft.distance)+' km</small></label>'
 else if(tab==='file')screen.innerHTML=doc(draft)
 else screen.innerHTML=faqRow(draft)
}
function validDraft(){
 const missing=v=>!String(v??'').trim()
 if(missing(draft.name))return '名称を入力してください。'
 if(active(tab).some(x=>x.id!==draft.id&&norm(x.name)===norm(draft.name)))return '同名の項目が公開中です。名前を変更してください。'
 if(tab==='file'&&!draft.url)return 'ファイルを選択してください。'
 if(tab==='faq'&&missing(draft.answer))return '回答を入力してください。'
 if(tab==='place'&&(missing(draft.distance)||Number(draft.distance)<0))return '0以上の距離を入力してください。'
 if(tab!=='process')return
 if(!draft.qs.length||!draft.items.length)return '質問と案内をそれぞれ1件以上登録してください。'
 for(const q of draft.qs)if(missing(q.name)||q.type==='choice'&&(q.choices.some(missing)||new Set(q.choices).size!==q.choices.length))return '質問文と重複のない選択肢を入力してください。'
 for(const t of draft.items){
 if([t.name,t.to,t.when,t.steps].some(missing))return '案内の名称・提出先・提出期限・手順を入力してください。'
 if(t.file&&t.file!=='attendance'&&!get('file',t.file))return '申請書を選び直してください。'
 for(const r of t.rules)if(!source(draft,r)||missing(r.val)||Number(r.val)<0)return '判定条件に有効な値を入力してください。'
 }
}
function save(publish){
 if(publish){const error=validDraft();if(error)return flash(error)}
 const run=()=>{
 if(!editing){editing={id:draft.id,live:null,hidden:false};db[tab].unshift(editing)}
 editing.updated=today()
 if(publish){editing.live=clone(draft);editing.draft=null;editing.hidden=false}
 else editing.draft=clone(draft)
 dirty=false;admin(tab);flash(publish?'社員画面に反映しました。':'下書きを保存しました。')
 }
 if(publish)confirmBox('社員画面に公開しますか？',draft.name+' をこのタブの社員画面に反映します。','公開する',run);else run()
}
function canRemove(r){
 const type=tab==='file'?'process':tab==='process'?'faq':null
 if(type&&db[type].some(x=>[x.live,x.draft].some(v=>v&&(type==='faq'?v.target===r.id:v.items.some(t=>t.file===r.id))))){flash('参照先があります。先にリンクまたは申請書の設定を変更してください。');return false}
 return true
}
function action(b){
 const [op,s,n]=b.dataset.op.split(':'),i=Number(s),j=Number(n),r=db[tab]?.find(v=>v.id===b.closest('[data-id]')?.dataset.id)
 if(op==='new')return editor(null)
 if(op==='edit'||op==='copy')return editor(r,op==='copy')
 if(op==='list')return leaveEditor(()=>admin(tab))
 if(op==='replay')return previewHome()
 if(op==='try')return start(draft,true)
 if(op==='publish'||op==='save')return save(op==='publish')
 if(op==='delete'||op==='visibility'){
 const del=op==='delete'
 if((del||!r.hidden)&&!canRemove(r))return
 if(!del&&r.hidden&&active(tab).some(x=>norm(x.name)===norm(r.live.name)))return flash('同名の項目が公開中です。')
 return confirmBox(b.textContent+'に進みますか？',(r.live||r.draft).name+(del?' の下書きと公開内容を削除します。':' の社員画面での表示を変更します。'),b.textContent,()=>{if(del)db[tab].splice(db[tab].indexOf(r),1);else r.hidden=!r.hidden;r.updated=today();listing()})
 }
 if(op==='log')return logCount()
 if(op==='question')draft.qs.push(blankQ())
 if(op==='item')draft.items.push(blankItem())
 if(op==='removeItem')draft.items.splice(i,1)
 if(op==='removeQ'||op==='removeOpt'){
 const q=draft.qs[i]
 if(draft.items.some(t=>t.rules.some(r=>r.q===q.id)))return flash('先に、この質問を使う判定条件を削除してください。')
 if(op==='removeQ'){if(draft.qs.length===1)return flash('質問は1つ以上必要です。');draft.qs.splice(i,1)}
 else q.choices.splice(j,1)
 }
 if(op==='option')draft.qs[i].choices.push('')
 if(op==='rule'){const q=sources(draft)[0];draft.items[i].rules.push(rule(q.id,q.type==='number'?'以上':'一致',0))}
 if(op==='removeRule')draft.items[i].rules.splice(j,1)
 dirty=true;saved();form()
 if(['question','removeQ','removeOpt'].includes(op))session=null
 preview()
}
app.onclick=e=>{
 const b=e.target.closest('button');if(!b)return
 if(b.dataset.tab)return leaveEditor(()=>admin(b.dataset.tab))
 if(b.dataset.op)return action(b)
 if(mode==='admin'&&tab==='process'&&b.dataset.start)return start(draft,true)
 if(b.dataset.start==='p5'&&mode==='admin'){$('screen').innerHTML=active('file').map(doc).join('');return}
 interact(e)
}
app.oninput=e=>{
 const b=e.target,path=b.dataset.path
 if(b.id==='upload'){
 const f=b.files[0];if(!f)return
 if(!/\.(xlsx|docx|pdf)$/i.test(f.name)||f.size>10485760){b.value='';return flash('Excel・Word・PDFで10MB以内のファイルを選んでください。')}
 draft.url=URL.createObjectURL(f);draft.filename=f.name;dirty=true;form();saved();preview();return
 }
 if(!path)return
 const part=path.split('.'),parent=part.slice(0,-1).join('.')
 if(path.endsWith('.type')&&draft.items.some(t=>t.rules.some(r=>r.q===read(parent).id))){b.value=read(path);return flash('先に、この質問を使う判定条件を削除してください。')}
 set(path,b.value);dirty=true;saved()
 if(path.endsWith('.q')){const r=read(parent),q=source(draft,r);r.val=q.id==='region'?'国内':'0';r.op=q.type==='number'?'以上':'一致';form()}
 if(path.endsWith('.type')){session=null;form()}
 preview()
}
app.onchange=e=>{
 const path=e.target.dataset.path
 if(path&&(path.startsWith('qs.')||path.match(/^items\.\d+\.name$/))&&e.target.tagName==='INPUT'){
 for(const sel of document.querySelectorAll('#fields select[data-path$=".q"],#fields select[data-path$=".val"]')){
 const r=read(sel.dataset.path.split('.').slice(0,-1).join('.')),q=source(draft,r)
 for(const o of sel.options)o.textContent=sel.dataset.path.endsWith('.q')?sources(draft).find(x=>x.id===o.value)?.name:q.id==='region'?o.value:q.choices[o.value]
 }
 }
}
function dashboard(){
 const sum=[...logs.values()].reduce((a,b)=>a+b,0),avg=sum/logs.size,resolved=votes.filter(Boolean).length
 const stat=(title,num,info)=>'<section><small>'+title+'</small><strong>'+num+'</strong><small>'+info+'</small></section>'
 $('work').innerHTML='<h1>ダッシュボード</h1><p class="sub">このタブでの操作と手入力した件数だけを集計します。再読み込みでリセットされます。</p><div class="metrics">'+stat('1日平均の問い合わせ',logs.size?avg.toFixed(1)+'件':'—',logs.size+'日分を記録')+stat('問い合わせ削減率',logs.size?((20-avg)*5).toFixed(1)+'%':'—','導入前 20件／日・目標 50％')+stat('自己解決率',votes.length?Math.round(100*resolved/votes.length)+'%':'—',resolved+'件解決 ／ 回答 '+votes.length+'件')+'</div><div class="split"><div class="box"><h2>問い合わせ件数の記録</h2><p class="sub">電話・メール・窓口の合計を入力してください。同じ日付は更新されます。</p><label class="af">日付<input type="date" id="day" value="'+new Date(Date.now()-new Date().getTimezoneOffset()*60000).toISOString().slice(0,10)+'" required></label><label class="af">件数<input type="number" min="0" max="99999" required id="count"></label>'+button('log','記録する','primary')+[...logs].sort().reverse().map(([d,n])=>'<p class="line">'+d+'<b>'+n+'件</b></p>').join('')+'</div><div class="box"><h2>検索キーワード</h2><p class="sub">検索を確定した回数の多い順</p>'+([...queries].sort((a,b)=>b[1]-a[1]).map(([k,n])=>'<p class="line">'+E(k)+'<b>'+n+'回</b></p>').join('')||'まだ検索がありません。')+'</div></div>'
}
function logCount(){if($('day').reportValidity()&&$('count').reportValidity()){logs.set($('day').value,Number($('count').value));dashboard();flash('記録しました。')}}
employee()
