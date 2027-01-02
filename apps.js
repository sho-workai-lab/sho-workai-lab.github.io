const apps=[
 {id:5,title:"納期遅延の予兆をチェック",name:"納期モニター",cat:"生産管理",text:"55件の案件から注意が必要な工程を絞り込み、判定理由と進捗を確認。担当者や対応状況を記録できます。",tags:"製造 設計 調達 納期遅延 リスク 工程管理 更新漏れ",pic:"noki.svg",repo:"sho-workai-lab/sho-workai-lab.github.io/tree/main/noki",post:"",url:"https://sho-workai-lab.github.io/noki/",devices:"ブラウザ版"},
 {id:4,title:"社内手続きナビ",name:"さくら製作所",cat:"申請・承認",text:"出張先・宿泊・予定額を選んで、必要な手続きと申請書を確認。管理者は判定条件を編集して、社員画面での見え方を試せます。",tags:"出張 休暇 経費 申請書 総務 FAQ",pic:"navi.svg",repo:"sho-workai-lab/sho-workai-lab.github.io/tree/main/navi",post:"",url:"https://sho-workai-lab.github.io/navi/",devices:"スマホ・PC"},
 {id:3,title:"見積書の作成と承認",name:"見積承認",cat:"申請・承認",text:"金額や値引率、粗利率から承認の要否を自動判定。条件を変えて、承認が必要な見積書が何件になるか試せます。",tags:"見積もり 営業 申請 粗利 差し戻し",pic:"quote.svg",repo:"sho-workai-lab/sho-workai-lab.github.io/tree/main/quote",post:"",url:"https://sho-workai-lab.github.io/quote/",devices:"スマホ・PC"},
 {id:2,title:"図面から製品仕様を確認",name:"SpecLens",cat:"資料確認",text:"図面の型番をタップするか、カーソルを合わせると仕様を表示。電圧や寸法を選ぶと、仕様書の該当箇所まで移動します。",tags:"PDF 設計図 型式",pic:"spec.svg",repo:"sho-workai/speclens",post:"2138131878263873879",url:"https://sho-workai.github.io/speclens/",devices:"スマホ・PC"},
 {id:1,title:"PC貸出の申請と進捗管理",name:"DeskFlow",cat:"申請・承認",text:"貸出申請から上長の承認、PCの準備、引き渡しまでをひとつの画面で確認。サンプル入力で各担当者の操作も試せます。",tags:"パソコン 貸し出し レンタル",pic:"desk.svg",repo:"sho-workai/deskflow",post:"2137808676631216406",url:"https://sho-workai.github.io/deskflow/",devices:"スマホ・PC"}
]
const $=s=>document.querySelector(s),norm=s=>s.normalize("NFKC").toLowerCase().trim()
let cat="すべて"
function render(){
 const rows=apps.filter(a=>(cat==="すべて"||a.cat===cat)&&norm([a.title,a.name,a.cat,a.text,a.tags,"#"+String(a.id).padStart(3,"0")].join(" ")).includes(norm($("#q").value))).sort((a,b)=>(a.id-b.id)*Number($("#order").value))
 $("#list").replaceChildren();$("#empty").hidden=!!rows.length
 for(const b of $("#tabs").children)b.setAttribute("aria-pressed",b.dataset.cat===cat)
 for(const a of rows){
 const card=document.createElement("article")
 card.innerHTML=(a.pic?'<img alt="" src="'+a.pic+'">':'<div class="fallback">'+a.name+'</div>')+'<div class="body"><div class="meta"><b>#'+String(a.id).padStart(3,"0")+'</b> '+a.name+'<span>'+a.devices+'</span></div><h2>'+a.title+'</h2><p>'+a.text+'</p><div class="actions"><a class="btn" href="'+a.url+'">アプリを試す ↗</a>'+(a.post?'<a href="https://x.com/sho_workai/status/'+a.post+'">Xで動画を見る</a>':'')+'<a href="https://github.com/'+a.repo+'">コード ↗</a></div></div>'
 $("#list").append(card)
 }
}
for(const c of ["すべて",...new Set(apps.map(a=>a.cat))]){
 const b=document.createElement("button");b.textContent=c+" "+apps.filter(a=>c==="すべて"||a.cat===c).length;b.dataset.cat=c;b.onclick=()=>{cat=c;render()};$("#tabs").append(b)
}
$("#clear").onclick=()=>{cat="すべて";$("#q").value="";render()}
$("#q").oninput=$("#order").onchange=render;render()
