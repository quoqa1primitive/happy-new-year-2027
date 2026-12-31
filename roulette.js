// Pose order follows the four clips, independent of the reading's display order.
const roulette=(()=>{
 const types=['FUCK_IT_LETS_GO','HOW_DARE_YOU','LOOK_AT_ME','SO_WHAT']
 const layout=[
  [-4,152,810,669,482,608,718,"fuck it, let's go","주저없이",301],
  [47,202,710,573,654,519,890,"how dare you","내맘대로",297],
  [26,217,656,649,572,595,808,"look at me","자신있게",221],
  [88,269,578,603,596,550,832,"so what","당당하게",177]
 ]
 const still=[],sheet=[],sounds=[]
 let ac,loading,active,video,fallbackLoading
 function loadImages(list,ext){
  for(let k=0;k<4;k++){
   const img=new Image()
   img.onload=()=>{list[k]=img}
   img.src='assets/spin'+k+'.'+ext
  }
 }
 function fallbackFrames(){
  if(fallbackLoading||reduced())return
  fallbackLoading=true
  loadImages(sheet,'webp')
 }
 function resumeAudio(){
  if(!ac||document.hidden||ac.state==='running'||ac.state==='closed')return
  ac.resume().catch(()=>{})
 }
 // Permission dialogs, app switching and calls can interrupt Safari audio.
 for(const event of ['focus','pageshow','pointerdown','touchend','keydown'])
   window.addEventListener(event,resumeAudio,{capture:true,passive:true})
 function unlock(){
  // Keep effects in the media session after the normal entry gesture.
  try{
   if(navigator.audioSession&&navigator.audioSession.type!=='playback')navigator.audioSession.type='playback'
  }catch{}
  try{
   if(!ac){
    ac=new (window.AudioContext||window.webkitAudioContext)()
    document.addEventListener('visibilitychange',resumeAudio)
    ac.addEventListener('statechange',()=>{
     if(ac.state==='interrupted')resumeAudio()
    })
   }
   resumeAudio()
   if(typeof pebbleAudio!=='undefined')pebbleAudio.prepare(ac)
  }catch{}
  return ac
 }
 function prepare(){
  unlock()
  if(!loading&&!reduced()){
   video=document.createElement('video')
   video.muted=true
   video.playsInline=true
   video.loop=false
   video.playbackRate=.98
   video.preload='auto'
   video.onerror=fallbackFrames
   video.src='assets/rotation.mp4?v=48'
   video.load()
  }
  if(loading)return
  loading=true
  loadImages(still,'png')
  if(ac)['transition','complete'].forEach(async(name,i)=>{
   try{
    const res=await fetch('assets/woodblock_gacha_'+name+'.wav')
    sounds[i]=await ac.decodeAudioData(await res.arrayBuffer())
   }catch{} // Visuals still work when audio is unavailable.
  })
 }
 // Accumulate intervals from elapsed time, independent of request duration.
 const fastGap=.1, fastCuts=30, fastDuration=fastGap*fastCuts
 const turns=[0]
 function crossing(n){
  while(turns.length<=n){
   const t=turns.at(-1)
   const age=Math.max(0,t-fastDuration)
   const gap=Math.min(3,fastGap+2.92*(1-Math.exp(-((age/26)**1.5))))
   turns.push(turns.length<=fastCuts?turns.length*fastGap:t+gap)
  }
  return turns[n]
 }
 function braking(t,n,target){
  // Keep early responses on the fast cadence, reserving two cuts for
  // the landing without adding time to the existing three-second reveal.
  const holdUntil=Math.min(fastCuts,Math.floor((t+3)/fastGap+1e-8)-2)
  if(n<holdUntil){
   const fast=Array.from({length:holdUntil-n},(_,j)=>[crossing(n+j+1),(n+j+1)%4])
   return fast.concat(braking(t,holdUntil,target))
  }
  const start=crossing(n),span=t+3-start
  const first=crossing(n+1)-start
  // At cruising intervals above 1.5s two full cuts may no longer fit.
  // Settle on the still directly if this clip has at least 1.5s left.
  if(2*first>span+1e-8&&t-start<=1.5)return [[start+3,target]]
  const total=2*first>span+1e-8?2*first:span
  // Increase each successive interval by a small increment. Solve for
  // the number of cuts that best fits a natural stop near the response.
  const count=Math.max(2,Math.floor(2*total/(first+Math.min(3,first+.75))))
  const delta=2*(total-count*first)/(count*(count-1))
  const cuts=[]
  for(let j=1;j<count;j++){
   let pose=(n+j)%4
   if(j===count-1)while(pose===target||pose===(n+j-1)%4)pose=(pose+1)%4
   cuts.push([start+j*first+j*(j-1)*delta/2,pose])
  }
  cuts.push([total===span?t+3:start+total,target])
  return cuts
 }
 function cancel(){active?.abort();active=null}
 window.addEventListener('pagehide',cancel)
 function run(request){
  cancel()
  unlock()
  const controller=active=new AbortController(),{signal}=controller
  const canvas=add('canvas','roulette','')
  canvas.width=1608;canvas.height=2400
  canvas.setAttribute('role','img')
  canvas.setAttribute('aria-label','Shuffling')
  const ctx=canvas.getContext('2d')
  ctx.scale(2,2)
  let watchdog,waiting
  const clearWait=()=>waiting?.remove()
  signal.addEventListener('abort',clearWait,{once:true})
  const stopVideo=()=>{clearTimeout(watchdog);video?.pause()}
  if(video&&!reduced()){
   video.play().catch(()=>{if(!signal.aborted)fallbackFrames()})
   watchdog=setTimeout(()=>{if(video.paused||video.readyState<2)fallbackFrames()},1200)
  }
  signal.addEventListener('abort',stopVideo,{once:true})
  const quiet=reduced(),started=performance.now(),voices=new Set()
  const elapsed=()=>(performance.now()-started)/1000
  let frame,card,queue,n=0,pose=0,since=0,previous,settled=false
  function hit(index,gap){
   if(quiet||!sounds[index]||ac?.state!=='running'||document.hidden)return
   const src=ac.createBufferSource(),g=ac.createGain(),at=ac.currentTime
   src.buffer=sounds[index];src.connect(g);g.connect(ac.destination)
   voices.add(src);src.onended=()=>voices.delete(src)
   g.gain.value=index?1.04:.78
   if(index)src.start(at,.048)
   else{
    const stop=at+Math.max(.06,gap-.005)
    g.gain.setValueAtTime(.78,stop-.035);g.gain.linearRampToValueAtTime(0,stop)
    src.start(at,.048,stop-at)
   }
  }
  function silence(){for(const s of voices)s.stop();voices.clear()}
  signal.addEventListener('abort',()=>{cancelAnimationFrame(frame);silence()},{once:true})
  document.addEventListener('visibilitychange',()=>{if(document.hidden)silence()},{signal})
  function tick(){
   const t=elapsed()
   let changed=false
   if(queue){
    while(queue.length&&queue[0][0]<=t){
     ;[since,pose]=queue.shift()
     changed=true
    }
    if(!queue.length){
     settled=true
     clearWait()
     stopVideo()
     const image=still[pose]
     if(!image)return result(card)
     const word=card?.idiom.hanja??designs[attitudes.indexOf(types[pose])][3]
     const [x,y,size]=layout[pose]
     function label(lang){
       canvas.lang=lang
       canvas.setAttribute('aria-label',word+' · '+layout[pose][7]+' · '+layout[pose][8])
     }
     label('ko')
     canvas.setLanguage=lang=>{
       label(lang)
       paint(ctx,image,pose,word,500)
     }
     const lift=result(card,canvas,quiet?null:{
      dx:((804-size)/2-x)/2,dy:((1200-size)/2-y)/2
     })
     hit(1)
     const start=performance.now()
     function reveal(now){
      paint(ctx,image,pose,word,quiet?500:now-start)
      if(!quiet&&now-start<500)frame=requestAnimationFrame(reveal)
      else lift?.()
     }
     reveal(start)
     return
    }
   }else{
    while(crossing(n+1)<=t){since=crossing(++n);pose=n%4;changed=true}
   }
   if(!waiting&&t>=15){
    waiting=add('p','center roulette-wait','Good things take times...',678)
    waiting.setAttribute('role','status')
    if(!quiet)waiting.animate([{opacity:0},{opacity:.7}],{duration:300,easing:'ease-out'})
   }
   if(changed)hit(0,(queue?.[0][0]??crossing(n+1))-t)
   const k=quiet?0:pose
   // Restart the forward-only clip at each cut. Hide stale frames while seeking.
   if(changed&&video&&video.readyState>=1&&!quiet){
    video.currentTime=0
    if(video.ended||video.paused)video.play().catch(fallbackFrames)
   }
   const hd=!quiet&&video&&!video.seeking&&!video.paused&&video.readyState>=2
   const img=hd?video:(!quiet&&sheet[k])||still[k]||still.find(Boolean)
   const j=hd?Math.floor(video.currentTime*24):img===sheet[k]?Math.min(71,Math.floor((t-since)*24)):0
   if(img&&(img!==previous?.img||j!==previous.j||k!==previous.k)){
    ctx.clearRect(0,0,804,1200)
    // All sources share the same square crop. Use the reveal scale while spinning.
    const size=layout[hd||img===sheet[k]?k:still.indexOf(img)][2]
    const x=(804-size)/2,y=(1200-size)/2
    const s=img===sheet[k]?384:1080
    if(hd)ctx.drawImage(img,(k%2)*960,Math.floor(k/2)*960,960,960,x,y,size,size)
    else ctx.drawImage(img,(j%8)*s,Math.floor(j/8)*s,s,s,x,y,size,size)
    previous={img,j,k}
   }
   frame=requestAnimationFrame(tick)
  }
  tick()
  return request.then(value=>{
   if(signal.aborted||settled)return
   card=value
   const fallback=({'0':1,'1':3,'2':0,'3':2}[new URLSearchParams(location.search).get('pose')]??0)
   const target=card?types.indexOf(card.attitude_type):types.indexOf(attitudes[fallback])
   if(target<0||card&&!card.idiom?.hanja)throw Error('Invalid reading')
   const t=elapsed()
   const pending=[]
   while(crossing(n+1)<=t){n++;pending.push([crossing(n),n%4])}
   queue=pending.concat(braking(t,n,target))
  })
 }
 function paint(ctx,img,id,word,t){
  const [x,y,size,cx,cy,right,base,en,ko,enWidth]=layout[id]
  ctx.clearRect(0,0,804,1200)
  ctx.drawImage(img,x,y,size,size)
  function text(str,i,X,Y,font,width){
   const u=Math.min(1,Math.max(0,(t-[0,50,100,150,190,230][i])/270))
   if(!u)return
   const left=(1-u)**3
   ctx.save()
   ctx.translate(X+(i<4?0:22*left),Y-(i<4?34*left:0))
   ctx.globalAlpha=1-left
   ctx.font=font
   const m=ctx.measureText(str),w=m.actualBoundingBoxRight+m.actualBoundingBoxLeft
   if(i>=4)ctx.scale(width/w,1)
   const px=m.actualBoundingBoxLeft-(i<4?w/2:w)
   const py=i<4?(m.actualBoundingBoxAscent-m.actualBoundingBoxDescent)/2:0
   ctx.fillStyle=ctx.strokeStyle='#ffedac';ctx.lineWidth=1.7;ctx.lineJoin='round'
   if(i===1)ctx.strokeText(str,px,py)
   else ctx.fillText(str,px,py)
   ctx.restore()
  }
  Array.from(word).forEach((c,i)=>text(c,i,cx,cy+i*84,'76px Shippori,serif'))
  text(en,4,right,base,'400 40px Orbitron',enWidth)
  text(ko,5,right,base+50,'400 38px Pretendard',134)
 }
 return {prepare,run,cancel,unlock}
})()
