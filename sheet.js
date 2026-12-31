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
