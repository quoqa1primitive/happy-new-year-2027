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
 function unlock(){
  try{
   ac??=new (window.AudioContext||window.webkitAudioContext)()
   ac.resume().catch(()=>{})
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
 // Inverse of accumulated turns. No assumed response time or fixed waiting loop.
 function crossing(n){
  if(n>34)return crossing(34)+(n-34)*4/3
  const b=30-n
  return 6*n/(Math.sqrt(b*b+6.6*n)+b)
 }
 function braking(t,n,target){
  const cuts=[]
  const age=t-crossing(n)
  // If this pose is already over a second old, spread the remaining time
  // over three cuts so none exceeds two seconds or accelerates at the end.
  if(age>1){
   const step=(3+age)/3
   const a=(n+1)%4
   let b=(a+1)%4
   while(b===target||b===a)b=(b+1)%4
   return [[crossing(n)+step,a],[crossing(n)+2*step,b],[t+3,target]]
  }
  let last=n+1
  while(crossing(last+1)<=t+1)last++
  const span=crossing(last)-t
  const brake=span>0?1/(span*span)-1:0
  for(let k=n+1;k<last;k++){
   const x=crossing(k)-t
   cuts.push([x<=0?t:t+x/Math.sqrt(1-brake*x*x),k%4])
  }
  let pose=last%4
  while(pose===target||pose===(last-1)%4)pose=(pose+1)%4
  // Late responses can fall inside an already long cut. Avoid speeding it up.
  const end=Math.max(t+1,Math.min(crossing(last),t+(3-(t-crossing(n)))/2))
  cuts.push([end,pose],[t+3,target])
  return cuts
 }
 function cancel(){active?.abort();active=null}
 window.addEventListener('pagehide',cancel)
 function run(request){
  cancel()
  const controller=active=new AbortController(),{signal}=controller
  const canvas=add('canvas','roulette','')
  canvas.width=1608;canvas.height=2400
  canvas.setAttribute('role','img')
  canvas.setAttribute('aria-label','Shuffling')
  const ctx=canvas.getContext('2d')
  ctx.scale(2,2)
  let watchdog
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
     stopVideo()
     const image=still[pose]
     if(!image)return result(card)
     const word=card?.idiom.hanja??designs[attitudes.indexOf(types[pose])][3]
     const [x,y,size]=layout[pose]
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
     canvas.setAttribute('aria-label',word+' · '+layout[pose].slice(7,9).join(' · '))
     reveal(start)
     return
    }
   }else{
    while(crossing(n+1)<=t){since=crossing(++n);pose=n%4;changed=true}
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
   ctx.scale(width/w,1)
   const px=m.actualBoundingBoxLeft-(i<4?w/2:w)
   const py=i<4?(m.actualBoundingBoxAscent-m.actualBoundingBoxDescent)/2:0
   ctx.fillStyle=ctx.strokeStyle='#ffedac';ctx.lineWidth=1.7;ctx.lineJoin='round'
   if(i===1)ctx.strokeText(str,px,py)
   else ctx.fillText(str,px,py)
   ctx.restore()
  }
  Array.from(word).forEach((c,i)=>text(c,i,cx,cy+i*84,'76px Shippori,serif',i===1?71:68))
  text(en,4,right,base,'400 40px Orbitron',enWidth)
  text(ko,5,right,base+50,'400 38px Pretendard',134)
 }
 return {prepare,run,cancel,unlock}
})()
