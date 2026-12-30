const panel=document.querySelector('main')
const reduced=()=>matchMedia('(prefers-reduced-motion: reduce)').matches
const fit=()=>Math.min(innerWidth/402,innerHeight/754,innerWidth>600?innerHeight/874:1.2)
function resize(){panel.style.setProperty('--fit',fit())}
resize()
addEventListener('resize',resize)
const range=(n,start=0)=>Array.from({length:n},(_,i)=>start+i)
const choices=[range(127,1900),'JAN FEB MAR APR MAY JUN JUL AUG SEP OCT NOV DEC'.split(' '),[],range(24),range(60),['Male','Female','Non-binary'],'INFJ INFP INTJ INTP ISFJ ISFP ISTJ ISTP ENFJ ENFP ENTJ ENTP ESFJ ESFP ESTJ ESTP'.split(' ')]
const defaults=[1960,'MAR',17,12,12,'Female','INTJ']
const gradients=[143.738,141.527,137.755,135.39,138.203,150]
const values=[]
let stage,session,locked=false
function label(i,v){
 if(i===2)return v+([11,12,13].includes(v)?'th':(['th','st','nd','rd'][v%10]||'th'))
 if(i===3||i===4)return v+(i===3?'h':'m')
 return v
}
function add(tag,cls,text,top,parent=panel){
 const el=document.createElement(tag)
 el.className=cls
 el.textContent=text
 if(top!=null)el.style.top=top+'px'
 parent.append(el)
 return el
}
function begin(i){
 session?.abort()
 session=new AbortController()
 stage=i
 locked=false
 panel.replaceChildren()
 for(let j=0;j<6;j++)if(j!==i&&values[j]!=null)stone(j,i===8?-264:0)
}
// Unrotated component sizes from the 402px frame. For other strings use Hug contents.
function sizePebble(el,i,v){
 if(v===defaults[i]&&i<6)el.style.width=[78,72,63,58,64,102][i]+'px'
}
function stone(i,shift=0){
 const pose=pile.get(i)??[i===1?201:202,399.5,0]
 const el=add('button','stone',label(i,values[i]),shift-22.5)
 sizePebble(el,i,values[i])
 el.style.setProperty('--gradient',gradients[i]+'deg')
 el.dataset.id=i
 el.style.left=-el.offsetWidth/2+'px'
 el.style.transform=poseAt(pose)
 el.onclick=()=>tape.rewind(i)
 return el
}
function days(){return new Date(values[0],choices[1].indexOf(values[1])+1,0).getDate()}
async function choose(i,v,freeze){
 if(locked)return
 locked=true
 session.abort()
 if(freeze)await freeze
 tape.mark(i)
 values[i]=v
 panel.querySelectorAll('.ready,.skip').forEach(n=>n.remove())
 if(i<6&&v!=null){
   await fall(stone(i),i)
 }
 render(i===3&&v===null?5:i+1)
}
function render(i,edit=false){
 const old=panel.querySelector('.track')
 begin(i)
 if(i===8)return shake()
 if(i===7){report();if(old&&!reduced())transition(old,panel.querySelector(".report"));return}
 if(i===2)choices[2]=range(days(),1)
 add('h1','',i<5?'select date & time of birth':i===5?'select your gender':'select your MBTI')
 if([3,4,5].includes(i)){
   const skip=add('button','center link skip'+(i===5?' gender':''),i===5?'Prefer not to say':'I don’t know')
   skip.onclick=()=>choose(i,null)
 }
 const track=add('div','track','')
 const entering=old&&!edit&&!reduced()
 const startTimer=wheel(track,i,edit,session.signal,entering)
 if(entering)transition(old,track).then(startTimer)
}
function transition(old,incoming){
 locked=true
 old.className='leaving'
 old.style.pointerEvents='none'
 panel.append(old)
 const edges=add('div','edges','')
 for(let j=0;j<3;j++)add('div','edge','',null,edges)
 return passRoll(old,incoming).then(()=>{edges.remove();locked=false})
}
// Continuous item coordinate. Each DOM row stays attached to its value during a drag.
// Test only. A DOM switch change does not confirm physical haptic feedback.
function createDialProbe(){
 if(new URLSearchParams(location.search).get('haptic')!=='1')return null
 const label=document.createElement('label')
 const input=document.createElement('input')
 input.type='checkbox'
 input.setAttribute('switch','')
 input.tabIndex=-1
 label.setAttribute('aria-hidden','true')
 label.style.cssText='position:fixed;left:-100px;top:0;opacity:0;pointer-events:none'
 label.append(input)
 document.body.append(label)
 const counts={drag:0,settle:0,tap:0,changes:0}
 input.onchange=()=>counts.changes++
 return {counts,pulse(phase){
   counts[phase]++
   label.click()
 }}
}
const dialProbe=createDialProbe()
function wheel(track,i,edit,signal,entering){
 const list=choices[i],gender=i===5,limit=gender?1:2
 const cx=i===1?201:202
 let position=list.indexOf(values[i]??defaults[i]),initial=i===0&&!edit
 let timer,raf,ready,drag,lastWheel=0,target=position
 let centered=Math.round(position)
 const rows=new Map()
 const mod=n=>(n%list.length+list.length)%list.length
 function paint(){
   const current=Math.round(position)
   if(current!==centered){
     centered=current
     dialProbe?.pulse(drag?'drag':'settle')
   }
   const first=Math.floor(position-limit),last=Math.ceil(position+limit)
   track.classList.toggle('initial',initial)
   for(const [j,el] of rows)if(j<first||j>last){el.remove();rows.delete(j)}
   const sizes=[22,20,13,13],alphas=[1,.7,.5,0]
   const heights=initial?[409,338.5,274.5,210]:[400,333.5,273,212.5]
   for(let j=first;j<=last;j++){
     let el=rows.get(j)
     if(!el){
       el=add('button','row',label(i,list[mod(j)]),null,track)
       el.style.left=cx+'px'
       el.dataset.row=j
       rows.set(j,el)
     }
     const d=j-position,u=Math.abs(d),k=Math.min(2,Math.floor(u)),f=u-k
     const lerp=arr=>arr[k]+(arr[k+1]-arr[k])*f
     const y=heights[0]+Math.sign(d)*(heights[0]-lerp(heights))
     const alpha=gender&&u>1?.7*(2-u):lerp(alphas)
     el.style.opacity=ready&&u===0?0:alpha
     const base=Number.isInteger(position)?sizes[k]:22
     el.style.fontSize=base+'px'
     el.style.height=(initial?[32,29,19]:[28,25,16])[Number.isInteger(position)?k:0]+'px'
     el.style.lineHeight=el.style.height
     el.style.transform=`translate3d(-50%,${y-185-parseFloat(el.style.height)/2}px,0) scale(${lerp(sizes)/base})`
     el.tabIndex=u<.5?0:-1
   }
 }
 function cancel(){
   clearTimeout(timer);cancelAnimationFrame(raf)
   if(ready)for(const row of rows.values())row.getAnimations().forEach(a=>a.cancel())
   ready?.remove();ready=null
 }
 function form(){
   if(signal.aborted||drag||ready)return
   const center=rows.get(position)
   const oldTransform=center.style.transform
   const startFont=getComputedStyle(center).fontFamily
   initial=false
   ready=add('button','ready',label(i,list[mod(position)]))
   sizePebble(ready,i,list[mod(position)])
   ready.style.left=cx+'px'
   ready.style.pointerEvents='none'
   ready.style.setProperty('--gradient',(gradients[i]??143.74)+'deg')
   paint()
   if(edit||reduced())return
   const timing={duration:1250,fill:'both',easing:'ease-in-out'}
   const fade=center.animate([{opacity:1,fontFamily:startFont,transform:oldTransform},
     {opacity:0,fontFamily:startFont,transform:'translate3d(-50%,200.5px,0) scale(.91)',offset:.48},
     {opacity:0}],timing)
   const ice=ready.animate([{opacity:0},{opacity:1,offset:.48},{opacity:1}],timing)
   ready.freeze=Promise.all([fade.finished,ice.finished])
   ready.freeze.catch(()=>{})
   ready.classList.add('freezing')
 }
 function rest(){
   position=target=Math.round(position)
   paint()
   timer=setTimeout(form,1000)
 }
 function settle(to,duration){
   cancel()
   initial=false
   const from=position,start=performance.now()
   target=Math.round(to)
   function tick(now){
     const t=Math.max(0,Math.min(1,(now-start)/duration))
     position=from+(target-from)*(1-(1-t)**3)
     if(t>=1)return rest()
     paint();raf=requestAnimationFrame(tick)
   }
   if(reduced()){position=target;rest()}else raf=requestAnimationFrame(tick)
 }
 function tap(j){
   if(locked)return
   if(j!==Math.round(position)||Math.abs(position-j)>.01)return settle(j,245)
   dialProbe?.pulse('tap')
   if(!ready)form()
   choose(i,list[mod(j)],ready?.freeze)
 }
 const opts={signal}
 track.addEventListener('pointerdown',e=>{
   if(locked||drag||!e.isPrimary)return
   clearTimeout(timer);cancelAnimationFrame(raf)
   track.setPointerCapture(e.pointerId)
   drag={scale:fit(),id:e.pointerId,y:e.clientY,start:position,last:e.clientY,time:e.timeStamp,v:0,moved:false,row:e.target.dataset.row}
 },opts)
 track.addEventListener('pointermove',e=>{
   if(!drag||drag.id!==e.pointerId)return
   const delta=(drag.y-e.clientY)/drag.scale
   if(!drag.moved&&Math.abs(delta)<3)return
   if(!drag.moved){cancel();initial=false;drag.moved=true}
   const dt=e.timeStamp-drag.time
   if(dt>0){
     const speed=(drag.last-e.clientY)/fit()/dt
     drag.v=drag.v*.55+speed*.45
     drag.last=e.clientY;drag.time=e.timeStamp
   }
   position=drag.start+delta/66.5
   paint()
 },opts)
 function release(e){
   if(!drag||drag.id!==e.pointerId)return
   const d=drag;drag=null
   if(!d.moved&&e.type==='pointerup'&&d.row!=null)return tap(Number(d.row))
   const velocity=e.type==='pointercancel'||e.timeStamp-d.time>85?0:Math.max(-4,Math.min(4,d.v))
   const destination=Math.round(position+velocity*170/66.5)
   settle(destination,Math.min(900,220+Math.abs(destination-position)*85))
 }
 track.addEventListener('pointerup',release,opts)
 track.addEventListener('pointercancel',release,opts)
 track.addEventListener('click',e=>{if(e.detail===0&&e.target.dataset.row!=null)tap(+e.target.dataset.row)},opts)
 track.addEventListener('wheel',e=>{
   e.preventDefault()
   if(drag||locked)return
   const delta=e.deltaY*(e.deltaMode?18:1)
   if(!delta)return
   if(Math.abs(delta)>=80&&e.timeStamp-lastWheel>90)settle(Math.round(target)+Math.sign(delta),260)
   else{
     cancel();initial=false;position+=delta/66.5;target=position;paint()
     timer=setTimeout(()=>settle(position,220),90)
   }
   lastWheel=e.timeStamp
 },{signal,passive:false})
 window.addEventListener('keydown',e=>{
   if(locked)return
   if(e.key==='ArrowDown'||e.key==='ArrowUp'){
     e.preventDefault();settle(target+(e.key==='ArrowDown'?1:-1),260)
   }
 },opts)
 signal.addEventListener('abort',()=>{clearTimeout(timer);cancelAnimationFrame(raf)},{once:true})
 if(edit){paint();form();edit=false}
 else if(entering){paint();return rest}
 else rest()
}
function report(){
 add('h1','','Already have a Saju report?').append(document.createElement('br'),'than it will 반영해서 더 자세한 풀이')
 const group=add('div','report','')
 const file=add('input','','')
 file.type='file';file.hidden=true
 file.onchange=()=>{file.value='';render(8)}
 add('button','center link upload','Upload the file',352,group).onclick=()=>{if(!locked)file.click()}
 add('button','center link upload','No, I don’t',420,group).onclick=()=>{if(!locked)render(8)}
}
function shake(){
 if(!reduced()){
   locked=true
   Promise.all([...panel.querySelectorAll('.stone')].map(n=>n.animate(
     [{translate:'0 264px'},{translate:'0 0'}],{duration:520,easing:'ease-in-out'}).finished))
     .then(()=>locked=false)
 }
 const button=add('button','center','Shake for the Saju!!',508)
 const signal=session.signal
 const finish=()=>{
   if(locked||signal.aborted)return
   locked=true;session.abort()
   if(!reduced()){
     navigator.vibrate?.([22,45,22])
     panel.querySelectorAll('.stone').forEach((el,j)=>el.animate([{translate:'0'},{translate:(j%2?9:-9)+'px -24px'},{translate:'0'}],{duration:230,iterations:2}))
   }
   setTimeout(result,reduced()?0:460)
 }
 button.onclick=finish
 let prev,last=0,count=0
 window.addEventListener('devicemotion',e=>{
   const a=e.accelerationIncludingGravity
   if(!a||a.x==null)return
   const now=performance.now()
   if(prev&&now-last>100&&Math.hypot(a.x-prev.x,a.y-prev.y,a.z-prev.z)>13){
     count=now-last<650?count+1:1;last=now
     if(count>=2)finish()
   }
   prev=a
 },{signal})
}
function welcome(){
 begin(-1)
 add('p','intro',`welcome to the new years
fortune teller!
do you wanna enter?
you enter data, but the data
only used for a saju poori,
and the data will be deleted`)
 add('button','center link','Yes, let me in',548).onclick=()=>{tape.watch();render(0)}
}
const resultText="풀이 텍스트풀이 텍스트풀이 텍스트풀이 텍스트풀이 텍스트풀이 텍스트풀이 텍스트 풀이 텍스트풀이 텍스트풀이 텍스트풀이 텍스트풀이 텍스트풀이 텍스트풀이 텍스트풀이 텍스트풀이 텍스트풀이 텍스트풀이 텍스트풀이 텍스트풀이 텍스트풀이 텍스트"
function result(){
 tape.clear()
 pile.clear()
 values.length=0
 begin(9)
 panel.classList.add('result')
 const poses=[
 [2322,98,259,234,[[77,216],[278,172],[48,444],[278,427]]],
 [963,34,237,340,[[47,211],[272,157],[23,503],[302,509]]],
 [1034,52,258,304,[[52,258],[286,188],[58,507],[280,490]]],
 [1036,8,262,394,[[53,244],[273,166],[98,473],[284,403]]]]
 const n=Number(new URLSearchParams(location.search).get('pose'))
 const [id,x,y,w,points]=poses[n]||poses[0]
 const img=add('img','',null,y)
 img.src='assets/'+id+'.png';img.width=w;img.style.left=x+'px'
 points.forEach(([l,t],j)=>add('span','hanja','苦盡甘來'[j],t).style.left=l+'px')
 if(!n){
   const card=add('section','card','')
   card.innerHTML='<strong>2027년은 누가 뭐래도 <b>“So What?”</b>하는 태도로</strong>'
   card.append(resultText)
 }
 const trade=add('section','trade','')
 if(n)trade.style.marginTop='636px'
 add('h2','','Show me yours,\nI’ll show you mine.',null,trade)
 add('p','','서로의 2027년을 살짝 들여다볼까요?',null,trade)
 const exchange=add('button','','Trade readings with Yutaek ↗',null,trade)
 exchange.disabled=true
}
Promise.all(['18px Orbitron','20px Orbitron','18px Pretendard','22px Shippori'].map(font=>document.fonts.load(font))).then(welcome)
