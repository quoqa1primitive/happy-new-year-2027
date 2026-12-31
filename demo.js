// The welcome notice and both result actions share the same gesture and blur.
function openSheet(kind,build,pulling=false,signal){
 const existing=document.querySelector('dialog.privacy')
 if(existing?.open)return
 if(existing){
   if(existing.nextElementSibling?.classList.contains('veil'))existing.nextElementSibling.remove()
   existing.remove()
 }
 const dlg=add('dialog','privacy','',null,document.body)
 const veil=add('div','veil','',null,document.body)
 // Move gradient masks over inert, pre-blurred copies of the stationary page.
 veil.inert=true
 veil.setAttribute('aria-hidden','true')
 for(const radius of [1.5,5,11,26]){
   const fog=add('div','fog','',null,veil)
   const copy=panel.cloneNode(true)
   copy.removeAttribute('id')
   copy.classList.add('reflection')
   fog.append(copy)
   copy.scrollTop=panel.scrollTop
   // Canvas pixels aren't cloned. Avoid allocating four offscreen bitmaps.
   const art=panel.querySelector('canvas.roulette')
   if(art&&art.getBoundingClientRect().bottom>0){
     copy.querySelector('canvas.roulette').getContext('2d').drawImage(art,0,0)
   }
   fog.style.setProperty('--radius',radius+'px')
 }
 const sheet=add('div','notice','',null,dlg)
 if(kind)dlg.classList.add(kind)
 dlg.autofocus=true
 try{build(dlg,sheet,dismiss)}
 catch(error){veil.remove();dlg.remove();throw error}
 let closing=false,drag=null
 function move(y){
   dlg.style.setProperty('--pull',y+'px')
   const progress=Math.max(0,1-y/distance)
   veil.style.setProperty('--front',38*(1-progress)+'dvh')
   veil.style.setProperty('--visibility',Math.min(1,progress*9))
 }
 function dismiss(){
   if(closing||dlg.hasAttribute('aria-busy'))return
   closing=true
   if(dlg.contains(document.activeElement))document.activeElement.blur()
   dlg.classList.remove('entering','dragging','open')
   dlg.style.removeProperty('--pull')
   const finish=()=>{if(dlg.open)dlg.close()}
   if(reduced())finish()
   else Promise.allSettled(sheet.getAnimations().map(a=>a.finished)).then(finish)
 }
 dlg.oncancel=e=>{e.preventDefault();dismiss()}

 const viewport=window.visualViewport
 function fitKeyboard(){
   dlg.style.setProperty('--available',viewport.height+'px')
   dlg.style.setProperty('--keyboard-top',viewport.offsetTop+'px')
 }
 if(kind==='note-dialog'&&viewport){
   fitKeyboard()
   viewport.addEventListener('resize',fitKeyboard)
   viewport.addEventListener('scroll',fitKeyboard)
 }
 function cleanup(){
   viewport?.removeEventListener('resize',fitKeyboard)
   viewport?.removeEventListener('scroll',fitKeyboard)
   signal?.removeEventListener('abort',cleanup)
   veil.remove()
   dlg.remove()
 }
 signal?.addEventListener('abort',cleanup,{once:true})
 dlg.onclose=cleanup
 dlg.onpointerdown=e=>{
   if(!e.isPrimary||e.button!==0||closing||dlg.hasAttribute('aria-busy')||e.target.closest('input,textarea'))return
   drag={id:e.pointerId,start:e.clientY,scroll:sheet.scrollTop,y:0,time:e.timeStamp}
 }
 dlg.onpointermove=e=>{
   if(!drag||drag.id!==e.pointerId||closing)return
   const delta=e.clientY-drag.start
   if(!drag.active){
     if(Math.abs(delta)<5)return
     drag.active=true
     dlg.setPointerCapture(e.pointerId)
     dlg.classList.remove('entering')
     dlg.classList.add('dragging')
   }
   sheet.scrollTop=Math.max(0,drag.scroll-delta)
   drag.y=drag.scroll>1?0:Math.max(0,delta)
   move(drag.y)
 }
 dlg.onpointerup=dlg.onpointercancel=e=>{
   if(!drag||drag.id!==e.pointerId)return
   const {y,time}=drag
   drag=null
   dlg.classList.remove('dragging')
   if(e.type==='pointerup'&&(y>Math.min(125,dlg.clientHeight*.16)||y>36&&y/(e.timeStamp-time)>.55))dismiss()
   else move(0)
 }

 try{dlg.showModal()}
 catch(error){cleanup();throw error}
 const distance=dlg.clientHeight-sheet.offsetTop-sheet.firstElementChild.offsetTop
 function open(){
   if(closing||dlg.hasAttribute('aria-busy'))return
   dlg.classList.remove('dragging')
   dlg.classList.add('open','entering')
   move(0)
   sheet.addEventListener('transitionend',()=>dlg.classList.remove('entering'),{once:true})
 }
 if(!pulling)open()
 else dlg.classList.add('open','dragging')

 function pull(dy){
   const y=Math.max(0,distance-dy)
   move(y)

 }
 return {pull,open,dismiss}
}

// Each view starts in Korean. Both buttons remain in place when copy reflows.
function languageSwitch(parent,renderLanguage,{koreanOnly=false}={}){
 const group=add('div','language-switch','',null,parent)
 group.lang='en'
 group.setAttribute('role','group')
 group.setAttribute('aria-label','Language')
 const buttons=['Kor','Eng'].map((label,index)=>{
   const button=add('button','',label,null,group)
   button.type='button'
   button.setAttribute('aria-label',index?'English':'한국어')
   if(koreanOnly&&index===1)button.setAttribute('aria-disabled','true')
   button.onclick=()=>{
     if(koreanOnly&&index===1){
       group.classList.remove('blocked')
       void group.offsetWidth
       group.classList.add('blocked')
       return
     }
     if(button.getAttribute('aria-pressed')==='true')return
     if(typeof pebbleAudio!=='undefined')pebbleAudio.click?.()
     select(index)
   }
   return button
 })
 function select(index){
   if(buttons[index].getAttribute('aria-pressed')==='true')return
   buttons.forEach((b,j)=>b.setAttribute('aria-pressed',String(index===j)))
   renderLanguage(index?'en':'ko')
 }
 select(0)
 return group
}

function solidify(button){
 button.classList.add('freezing')
 const animation=button.getAnimations({subtree:true}).find(a=>a.animationName==='solidify')
 if(typeof pebbleAudio!=='undefined')pebbleAudio.freeze(animation)
 return animation
}

;
const panel=document.querySelector('main')
// Let iOS Safari apply :active to touch targets without delaying scrolling.
document.addEventListener('touchstart',()=>{},{passive:true})
const reduced=()=>matchMedia('(prefers-reduced-motion: reduce)').matches
const fit=()=>Math.min(innerWidth/402,innerHeight/754,innerWidth>600?innerHeight/874:1.2)
const sideways=matchMedia('(orientation: landscape) and (any-pointer: coarse)')
const rotation=document.createElement('dialog')
rotation.className='rotation'
rotation.lang='en'
rotation.innerHTML='<i></i><i></i><h2 id="rotate-title">Please turn your phone upright.</h2>'
rotation.setAttribute('aria-labelledby','rotate-title')
rotation.oncancel=e=>e.preventDefault()
function resize(){
 if(sideways.matches){
   if(!rotation.open){
     document.body.append(rotation)
     rotation.showModal()
   }
   return
 }
 if(rotation.open){
   rotation.close()
   rotation.remove()
 }
 document.documentElement.style.setProperty('--fit',fit())
}
sideways.addEventListener('change',resize)
resize()
addEventListener('resize',resize)
const range=(n,start=0)=>Array.from({length:n},(_,i)=>start+i)
const choices=[range(127,1900),'JAN FEB MAR APR MAY JUN JUL AUG SEP OCT NOV DEC'.split(' '),[],range(24),range(60),['Male','Female','Non-binary'],'INFJ INFP INTJ INTP ISFJ ISFP ISTJ ISTP ENFJ ENFP ENTJ ENTP ESFJ ESFP ESTJ ESTP'.split(' ')]
const defaults=[2000,'JAN',1,12,0,'Female','INTJ']
const gradients=[143.738,141.527,137.755,135.39,138.203,150,143.74]
const rollFreezeDelay=500,buttonFreezeDelay=1000
const shakeOffset=30,shakeLift=(typeof pileFloor==="number"?pileFloor:728)-(464+shakeOffset)
const values=[]
let stage,session,locked=false
function label(i,v){
 if(i===2)return v+([11,12,13].includes(v)?'th':(['th','st','nd','rd'][v%10]||'th'))
 if(i===3)return v+'h'
 if(i===4)return String(v).padStart(2,'0')+'m'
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
 if(i<7)reportFile=null
 session?.abort()
 session=new AbortController()
 stage=i
 locked=false
 panel.replaceChildren()
 for(let j=0;j<8;j++)if(j!==i&&values[j]!=null)stone(j,i===8?-shakeLift:0)
}
// Unrotated component sizes from the 402px frame. For other strings use Hug contents.
const figmaSamples=[1960,'MAR',17,12,12,'Female']
function sizePebble(el,i,v){
 if(i<figmaSamples.length&&v===figmaSamples[i])el.style.width=[78,72,63,58,64,102][i]+'px'
}
function stone(i,shift=0){
 const pose=pile.get(i)??[i===1||i===7?201:202,i===7?366:399.5,0]
 const el=add('button','stone',label(i,values[i]),shift-22.5)
 if(i===7)el.classList.add('attachment')
 sizePebble(el,i,values[i])
 el.style.setProperty('--gradient',(gradients[i]??143.74)+'deg')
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
 const pebble=panel.querySelector('.ready')
 if(pebble&&v!=null){
   // Keep the recess on the departing row so it follows the roll in both directions.
   const row=panel.querySelector('.track .row[tabindex="0"]')
   row.getAnimations().forEach(a=>a.cancel())
   row.classList.add('recess')
   row.disabled=true
   row.textContent=''
   row.style.cssText=`left:${pebble.offsetLeft}px;top:${pebble.offsetTop-row.parentElement.offsetTop}px;width:${pebble.offsetWidth}px;height:${pebble.offsetHeight}px;transform:translateX(-50%)`
 }
 panel.querySelectorAll('.ready,.skip').forEach(n=>n.remove())
 if(i<7&&v!=null){
   tape.release?.(i)
   await fall(stone(i),i)
 }
 render(i===3&&v===null?5:i+1)
}
function render(i,edit=false){
 roulette.unlock()
 const old=panel.querySelector('.track')
 const previous=panel.querySelector('h1')
 const departure=i===8&&stage===7&&!reduced()?[...panel.querySelectorAll('h1,.report')]:null
 if(departure){
   const pick=panel.querySelector('.pick')
   if(pick?.classList.contains('freezing'))pick.classList.replace('freezing','frozen')
 }
 begin(i)
 if(i===8)return shake(departure)
 if(i===7){report();if(old&&!reduced())transition(old,panel.querySelector(".report"),previous);return}
 if(i===2)choices[2]=range(days(),1)
 const heading=i<5?'select date & time of birth':i===5?'select your gender':'select your MBTI'
 add('h1',i===5?'gender-heading':'',heading).lang='en'
 if([3,4,5].includes(i)){
   const skip=add('button','center link skip'+(i===5?' gender':''),i===5?'Prefer not to say':"I don't know")
   skip.onclick=()=>choose(i,null)
 }
 const track=add('div','track','')
 const entering=old&&!edit&&!reduced()
 const startTimer=wheel(track,i,edit,session.signal,entering)
 if(entering)transition(old,track,previous).then(startTimer)
}
function transition(old,incoming,previous){
 locked=true
 old.className='leaving'
 old.style.pointerEvents='none'
 panel.append(old)
 const next=panel.querySelector('h1')
 const change=previous&&previous.textContent!==next.textContent
 if(change){
   previous.setAttribute('aria-hidden','true')
   panel.append(previous)
 }
 return passRoll(old,incoming,change?previous:null,next).then(()=>{locked=false})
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
 let position=list.indexOf(values[i]??defaults[i])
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
   for(const [j,el] of rows)if(j<first||j>last){el.remove();rows.delete(j)}
   const sizes=[20,20,13,13],alphas=[1,.7,.5,0]
   const heights=[399.5,333.5,273,212.5]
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
     const base=Number.isInteger(position)?sizes[k]:sizes[0]
     el.style.fontSize=base+'px'
     el.style.height=[25,25,16][Number.isInteger(position)?k:0]+'px'
     el.style.lineHeight=el.style.height
     el.style.transform=`translate3d(-50%,${y-185-parseFloat(el.style.height)/2}px,0) scale(${lerp(sizes)/base})`
     el.tabIndex=u<.5?0:-1
   }
 }
 // Keep transient touch feedback outside the recorded rewind subtree.
 function clearPress(){document.documentElement.removeAttribute('data-roll-press')}
 signal.addEventListener('abort',clearPress,{once:true})
 function cancel(){
   clearPress()
   clearTimeout(timer);cancelAnimationFrame(raf)
   if(ready){
     // The first movement breaks both forming and fully frozen pebbles.
     ready.iceAnimation?.cancel()
     pebbleAudio.crack?.()
     for(const row of rows.values())row.getAnimations().forEach(a=>a.cancel())
   }
   ready?.remove();ready=null
 }
 function form(){
   if(signal.aborted||drag||ready)return
   ready=add('button','ready',label(i,list[mod(position)]))
   sizePebble(ready,i,list[mod(position)])
   ready.style.left=cx+'px'
   ready.style.pointerEvents='none'
   ready.style.setProperty('--gradient',(gradients[i]??143.74)+'deg')
   paint()
   if(edit||reduced())return
   ready.iceAnimation=solidify(ready)
   // Wait for the background only. The label stays at its final size and opacity.
   ready.freeze=Promise.all(ready.getAnimations({subtree:true})
     .filter(a=>a.animationName==='solidify').map(a=>a.finished))
   ready.freeze.catch(()=>{})
 }
 function rest(){
   position=target=Math.round(position)
   paint()
   timer=setTimeout(form,rollFreezeDelay)
 }
 function settle(to,duration){
   cancel()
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
   pebbleAudio.click?.()
   dialProbe?.pulse('tap')
   if(!ready)form()
   choose(i,list[mod(j)],ready?.freeze)
 }
 const opts={signal}
 // pointerup already selects a row. Suppress WebKit's subsequent synthetic
 // click, which can land on the NEXT screen when reduced motion is on.
 track.addEventListener('touchstart',e=>e.preventDefault(),{signal,passive:false})
 track.addEventListener('pointerdown',e=>{
   if(locked||drag||!e.isPrimary)return
   clearTimeout(timer);cancelAnimationFrame(raf)
   track.setPointerCapture(e.pointerId)
   let row=e.target.dataset.row
   if(ready){
     const r=ready.getBoundingClientRect()
     if(e.clientX>=r.left&&e.clientX<=r.right&&e.clientY>=r.top&&e.clientY<=r.bottom){
       document.documentElement.setAttribute('data-roll-press','')
       row=String(position)
     }
   }
   drag={scale:fit(),id:e.pointerId,y:e.clientY,start:position,last:e.clientY,time:e.timeStamp,v:0,moved:false,row}
 },opts)
 track.addEventListener('pointermove',e=>{
   if(!drag||drag.id!==e.pointerId)return
   const delta=(drag.y-e.clientY)/drag.scale
   if(!drag.moved&&Math.abs(delta)<3)return
   if(!drag.moved){cancel();drag.moved=true}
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
   clearPress()
   const d=drag;drag=null
   if(!d.moved&&e.type==='pointerup'&&d.row!=null)return tap(Number(d.row))
   // A tap in a gap or a cancelled touch does not move a frozen roll.
   if(!d.moved&&ready)return
   const velocity=e.type==='pointercancel'||e.timeStamp-d.time>85?0:Math.max(-4,Math.min(4,d.v))
   const destination=Math.round(position+velocity*170/66.5)
   settle(destination,Math.min(900,220+Math.abs(destination-position)*85))
 }
 track.addEventListener('pointerup',release,opts)
 track.addEventListener('pointercancel',release,opts)
 track.addEventListener('lostpointercapture',release,opts)
 track.addEventListener('click',e=>{if(e.detail===0&&e.target.dataset.row!=null)tap(+e.target.dataset.row)},opts)
 track.addEventListener('wheel',e=>{
   e.preventDefault()
   if(drag||locked)return
   const delta=e.deltaY*(e.deltaMode?18:1)
   if(!delta)return
   if(Math.abs(delta)>=80&&e.timeStamp-lastWheel>90)settle(Math.round(target)+Math.sign(delta),260)
   else{
     cancel();position+=delta/66.5;target=position;paint()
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
// Public GitHub Pages always uses bundled examples. A private build must explicitly
// supply a same-origin adapter and a compatible CSP. Never enable via query strings.
const service=window.cardService
let reportFile=null
function privacy(pulling=false){
 if(stage===9||pulling&&stage!==-1)return
 return openSheet('',(dlg,sheet)=>{
 const title=add('h2','','',null,sheet)
 const text=add('div','notice-body','',null,sheet)
 title.id='privacy-title'
 // Focus the stationary viewport. WebKit scrolls an offscreen autofocus target into view.
 dlg.setAttribute('aria-labelledby',title.id)
 const lines=service?service.notice:[
  '입력한 생년월일과 시각, 성별, MBTI는 브라우저 안에서만 처리해요.',
  '입력 내용은 되감기를 위해 잠시 기억하고, 결과를 열거나 페이지를 나가면 비워요. 입력 내용과 파일을 OpenAI에 보내지 않아요.',
  '제작자에게 입력값이나 풀이가 자동으로 전달되지 않아요.',
  '사이트를 열면 호스팅 서비스인 GitHub Pages에 접속 기록이 남을 수 있어요.'
 ]
 const english=service?service.noticeEn:[
   'Your birth date and time, gender and MBTI are processed only in your browser.',
   'Your browser temporarily remembers your answers so you can go back. It clears them when you open your result or leave the page. Your answers and files aren’t sent to OpenAI.',
   'Your answers and reading aren’t automatically shared with the creator.',
   'GitHub Pages hosts this site and may log your visit.'
 ]
 const toggle=languageSwitch(sheet,lang=>{
   dlg.lang=lang
   const ko=lang==='ko'
   title.textContent=ko?'개인정보 이용 안내':'how your data is used'
   text.replaceChildren()
   for(const line of ko?lines:english)add('p','',line,null,text)
   sheet.scrollTop=0
 })
 sheet.prepend(toggle)
 },pulling,session.signal)
}
function welcomeGesture(signal){
 let gesture
 const opts={signal,capture:true}
 window.addEventListener('pointerdown',e=>{
   if(!e.isPrimary||e.button!==0||document.querySelector('dialog[open]'))return
   gesture={id:e.pointerId,x:e.clientX,y:e.clientY,time:e.timeStamp}
 },opts)
 window.addEventListener('pointermove',e=>{
   if(!gesture||gesture.id!==e.pointerId)return
   const dy=gesture.y-e.clientY
   if(!gesture.view){
     if(Math.max(Math.abs(e.clientX-gesture.x),Math.abs(dy))<10)return
     if(dy<=Math.abs(e.clientX-gesture.x)){gesture=null;return}
     gesture.view=privacy(true)
   }
   gesture.view?.pull(Math.max(0,dy))
 },opts)
 function release(e){
   if(!gesture||gesture.id!==e.pointerId)return
   const {view,y,time}=gesture
   gesture=null
   if(!view)return
   const dy=y-e.clientY
   if(e.type==='pointerup'&&(dy>Math.min(125,innerHeight*.16)||dy>36&&dy/(e.timeStamp-time)>.55))view.open()
   else view.dismiss()
 }
 window.addEventListener('pointerup',release,opts)
 window.addEventListener('pointercancel',release,opts)
 window.addEventListener('wheel',e=>{
   if(!e.ctrlKey&&e.deltaY>0&&e.deltaY>Math.abs(e.deltaX)&&!document.querySelector('dialog[open]'))privacy()
 },{signal,passive:true})
}
function privacyLink(y){
 add('button','center link privacy-link','how your data is used',y).onclick=()=>privacy()
}
function freezeButton(button){
 const signal=session.signal
 const timer=setTimeout(()=>{if(!reduced()&&!signal.aborted)solidify(button)},buttonFreezeDelay)
 signal.addEventListener('abort',()=>clearTimeout(timer),{once:true})
}
function attachmentLabel(name){
 const text=name.normalize('NFC')
 const letters=Intl.Segmenter
   ? Array.from(new Intl.Segmenter('ko',{granularity:'grapheme'}).segment(text),part=>part.segment)
   : Array.from(text)
 return letters.slice(0,8).join('')+(letters.length>8?'…':'')
}
function report(){
 values.length=7
 const signal=session.signal
 reportFile=null
 add('h1','report-heading','Have a Saju report?\nAdd it for a deeper insights.')
 const group=add('div','report','')
 const hint=add('p','hint','',474,group)
 const file=add('input','','',null,group)
 file.type='file';file.hidden=true
 file.accept='.pdf,.png,.jpg,.jpeg,.webp,.txt'
 const pick=add('button','center ready pick upload','Choose a file',343.5,group)
 freezeButton(pick)
 pick.onclick=()=>{if(!locked){pebbleAudio.click?.();file.click()}}
 file.onchange=async()=>{
   const chosen=file.files[0];file.value=''
   if(locked||!chosen)return
   if(!chosen.size||chosen.size>10*1024*1024){
     hint.textContent='Choose a non-empty file up to 10 MB.'
     return
   }
   locked=true
   try{
     if(service)reportFile=chosen
     else{
       const {validateAttachment}=await import('./preview.mjs?v=29')
       await validateAttachment(chosen)
     }
   }catch{
     if(!signal.aborted){
       hint.textContent='Choose an unlocked PDF, PNG, JPG, WebP or TXT file.'
       locked=false
     }
     return
   }
   if(signal.aborted)return
   tape.mark(7)
   values[7]=attachmentLabel(chosen.name)
   group.replaceChildren()
   const chip=add('span','center ready pick upload attachment',values[7],343.5,group)
   if(!reduced())solidify(chip)
   await new Promise(resolve=>setTimeout(resolve,reduced()?600:1250))
   if(signal.aborted)return
   chip.remove()
   tape.release?.(7)
   await fall(stone(7),7,[201,366,0])
   if(!signal.aborted)render(8)
 }
 add('button','center link upload','No thanks',420,group).onclick=()=>{if(!locked)render(8)}
}
function profile(){
 const [year,month,day,h,m,gender,mbti]=values
 const pad=n=>String(n).padStart(2,'0')
 return {birthDate:[year,pad(choices[1].indexOf(month)+1),pad(day)].join('-'),
   birthTime:h==null?null:pad(h)+(m==null?'':':'+pad(m)),gender,mbti}
}
// iOS requires a real user gesture. Request access on entry, collect nothing until shake().
let motionPermission
function requestMotionOnEntry(){
 if(!isSecureContext||!window.DeviceMotionEvent)return Promise.resolve(false)
 if(typeof DeviceMotionEvent.requestPermission!=='function')return Promise.resolve(true)
 try{
   return DeviceMotionEvent.requestPermission().then(state=>state==='granted',()=>false)
 }catch{return Promise.resolve(false)}
}
// Only fresh IMU samples count. Brief zero crossings occur between strokes.
function shakeDetector(onStop=()=>{}){
 // Require repeated opposing strokes, not a pickup or a single bump.
 const minStroke=7 // m/s², after removing gravity
 let start,stroke,active,timer,reversals=0
 function deliberate(){
   return reversals>=3&&stroke.time-start>=350
 }
 function reset(){
   clearTimeout(timer)
   start=stroke=active=null
   reversals=0
 }
 function stop(){
   if(deliberate())onStop()
   reset()
 }
 function sample(a,now){
   const strength=Math.hypot(...a)
   if(stroke&&(now-active>180||now-stroke.time>450))stop()
   if(strength<3)return false
   active=now
   if(stroke&&stroke.time>start){
     clearTimeout(timer)
     timer=setTimeout(stop,Math.min(181,451-(now-stroke.time)))
   }
   if(strength<minStroke)return false
   if(!stroke){
     start=now
     stroke={a,time:now,strength}
     return false
   }
   const dot=a.reduce((sum,v,i)=>sum+v*stroke.a[i],0)
   if(now-stroke.time>=65&&dot<-.35*strength*stroke.strength){
     reversals++
     stroke={a,time:now,strength}
     clearTimeout(timer)
     timer=setTimeout(stop,181)
   }else if(dot>0&&strength>stroke.strength){
     stroke.a=a
     stroke.strength=strength
   }
   return deliberate()&&now-start>=2000&&now-stroke.time<=250
 }
 return {reset,sample}
}
function shake(departure){
 const signal=session.signal
 const status=add('div','center','Shake your fate',508+shakeOffset)
 status.setAttribute('aria-live','polite')
 if(departure){
   locked=true
   pitchDown(departure).then(()=>{if(!signal.aborted)locked=false})
 }
 const drive=reduced()?null:shakeWorld(signal)
 const finish=async()=>{
   if(locked||signal.aborted||document.querySelector('dialog[open]'))return
   locked=true
   if(drive)navigator.vibrate?.([22,45,22])
   session.abort()
   const payload=service?profile():null
   const file=reportFile
   clearInputs()
   panel.replaceChildren()
   try{
     await roulette.run(service?service.generate(payload,file):Promise.resolve(null))
   }catch{
     roulette.cancel()
     panel.replaceChildren()
     add('p','hint','Something went wrong. Please try again later.',355)
     add('button','center link','Try again',410).onclick=welcome
   }
 }
 const blocked=()=>locked||signal.aborted||document.hidden||document.querySelector('dialog[open]')
 function listen(){
   if(signal.aborted)return
   let gravity,lastSample=-Infinity,hasLinear=false
   const sustained=shakeDetector(()=>{
     if(!blocked())status.textContent='Shake longer!'
   })
   signal.addEventListener('abort',sustained.reset,{once:true})
   const vector=a=>a&&[a.x,a.y,a.z].every(Number.isFinite)?[a.x,a.y,a.z]:null
   function reset(){gravity=null;lastSample=-Infinity;sustained.reset()}
   document.addEventListener('visibilitychange',reset,{signal})
   sideways.addEventListener('change',reset,{signal})
   window.addEventListener('devicemotion',e=>{
     if(blocked()){reset();return}
     const now=performance.now()
     const dt=now-lastSample
     if(dt>300)reset()
     lastSample=now
     // Use acceleration without gravity. If unavailable, remove the slow tilt component.
     const total=vector(e.accelerationIncludingGravity)
     let a=vector(e.acceleration)
     if(a?.some(Boolean))hasLinear=true
     if(total){
       gravity??=total.slice()
       const alpha=1-Math.exp(-dt/350)
       gravity=total.map((v,i)=>gravity[i]+alpha*(v-gravity[i]))
       if(!a||!hasLinear)a=total.map((v,i)=>v-gravity[i])
     }
     if(!a)return
     drive?.(a,now)
     if(sustained.sample(a,now))finish()
   },{signal})
 }
 motionPermission.then(allowed=>{
   if(signal.aborted)return
   if(allowed)listen()
 })
}
function clearInputs(){
 tape.clear()
 pile.clear()
 values.length=0
 reportFile=null
}
window.addEventListener('pagehide',()=>{
 session?.abort()
 clearInputs()
 panel.replaceChildren()
 document.querySelector('dialog')?.remove()
})
window.addEventListener('pageshow',event=>{if(event.persisted)location.reload()})
function welcome(){
 begin(-1)
 const intro=add('p','intro',`welcome to 2027.

curious about what
the new year holds for you?

let’s find out.

Turn up the Sound
for the full experience.`)
 intro.insertAdjacentHTML('beforeend','<svg aria-hidden="true" width="28" height="28" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.7" stroke-linecap="round" stroke-linejoin="round"><path d="M3 9h4l5-4v14l-5-4H3zM16 8a6 6 0 0 1 0 8M19 5a10 10 0 0 1 0 14"/></svg>')
 const enter=add('button','center ready enter','let me in',537)
 const signal=session.signal
 let entering=false
 const waitForIce=()=>Promise.race([pebbleAudio.ready,new Promise(r=>setTimeout(r,1500))])
 // QR entry may have no audio context until the first gesture.
 const timer=setTimeout(()=>{
   if(!reduced()&&!entering&&!signal.aborted)solidify(enter)
 },buttonFreezeDelay)
 signal.addEventListener('abort',()=>clearTimeout(timer),{once:true})
 enter.onclick=async()=>{
   if(entering)return
   entering=true
   clearTimeout(timer)
   const ice=enter.getAnimations({subtree:true}).find(a=>a.animationName==='solidify'&&a.playState==='running')
   ice?.pause()
   pebbleAudio.stop()
   roulette.unlock()
   pebbleAudio.click?.()
   motionPermission??=requestMotionOnEntry()
   const granted=await motionPermission
   if(signal.aborted)return
   roulette.unlock()
   if(ice){
     ice.play()
     pebbleAudio.freeze(ice)
     await ice.finished.catch(()=>{})
     if(signal.aborted)return
   }
   if(!granted){
     motionPermission=null
     entering=false
     if(!reduced()&&!enter.classList.contains('freezing'))solidify(enter)
     if(!panel.querySelector('.motion-help'))add('p','hint motion-help',
       !isSecureContext||!window.DeviceMotionEvent?'Open this link on a phone with motion sensors.':'Allow motion access in your browser settings, then tap “let me in” again.',660)
     return
   }
   roulette.prepare()
   // An early tap (or direct, ungated entry) defers the button effect until permission settles.
   if(!reduced()&&!enter.classList.contains('freezing')){
     await waitForIce()
     if(signal.aborted)return
     await solidify(enter)?.finished.catch(()=>{})
   }
   if(signal.aborted)return
   tape.watch()
   render(0)
 }
 privacyLink(602)
 welcomeGesture(session.signal)
}
Promise.all(['18px Orbitron','20px Orbitron','18px Pretendard','22px Shippori'].map(font=>document.fonts.load(font))).then(welcome)
