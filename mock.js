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
function add(tag,cls,text,top,parent=panel){
 const el=document.createElement(tag)
 el.className=cls
 el.textContent=text
 if(top!=null)el.style.top=top+'px'
 parent.append(el)
 return el
}
// Standalone preview. No gate, profile, motion permission or generation endpoint.
function begin(){panel.replaceChildren();panel.scrollTop=0}
const service=null
let index=Number(new URLSearchParams(location.search).get('attitude')??3)
if(!Number.isInteger(index)||!attitudes[index])index=3
function startMock(){
 roulette.prepare()
 panel.classList.remove('result')
 begin()
 const selected=index
 const [, , ,hanja,reading,meaning,,yearly_flow,title,artist]=designs[selected]
 const card={
  attitude_type:attitudes[selected],
  idiom:{hanja,reading,meaning,reason:examples[selected][0]},
  reading:{
   headline:['그래서요? 제 속도로 갈 건데요.','올해는 사양 좀 하겠습니다.','망하면 어때요. 일단 갑시다.','겸손은 작년에 충분히 했어요.'][selected],
   yearly_flow,music:{title,artist,reason:examples[selected][1]},
   domains:Object.fromEntries(areas.map(([,observation,suggestion],i)=>[fields[i],{observation,suggestion}]))
  }
 }
 const observer=new MutationObserver(()=>{
  if(!panel.querySelector('.reading'))return
  observer.disconnect()
  const replay=add('button','link','Replay',null,panel.querySelector('.trade'))
  replay.style.cssText='display:block;margin:22px auto 0;border:0'
  replay.onclick=()=>{index=(index+1)%4;startMock()}
 })
 observer.observe(panel,{childList:true})
 roulette.run(new Promise(resolve=>setTimeout(()=>resolve(card),6000)))
}
for(let k=0;k<4;k++)for(const ext of ["webp","png"]){const img=new Image();img.src="assets/spin"+k+"."+ext}
Promise.all(['18px Orbitron','18px Pretendard','76px Shippori'].map(f=>document.fonts.load(f))).then(()=>{
 const play=add('button','center ready enter','Play',410)
 play.onclick=startMock
})
