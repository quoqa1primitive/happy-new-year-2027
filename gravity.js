// Share the audio context unlocked by the entry tap with the roulette.
const pebbleAudio=(()=>{
 let ac,output,ice,iceReady,stone,last=-Infinity,freezing
 const voices=new Set()
 function prepare(context){
   if(!context||ac)return
   ac=context
   output=ac.createDynamicsCompressor()
   output.threshold.value=-9
   output.ratio.value=8
   output.connect(ac.destination)
   async function load(name){
     const res=await fetch('assets/'+name+'.wav')
     return ac.decodeAudioData(await res.arrayBuffer())
   }
   iceReady=load('ice_freeze_soft_high_spatial').then(b=>ice=b).catch(()=>{})
   load('pebble_fall_spatial').then(b=>stone=b).catch(()=>{})
 }
 function play(buffer,volume,at,offset){
   if(!buffer||ac.state!=='running'||document.hidden||voices.size>=6)return
   const src=ac.createBufferSource(),gain=ac.createGain()
   src.buffer=buffer
   gain.gain.value=volume
   if(buffer===ice&&offset>0){
     gain.gain.setValueAtTime(0,at)
     gain.gain.linearRampToValueAtTime(volume,at+.008)
   }
   src.connect(gain).connect(output)
   const voice={src,gain}
   voices.add(voice)
   src.onended=()=>voices.delete(voice)
   src.start(at,offset)
   return voice
 }
 function fade(voice){
   if(!voices.has(voice))return
   voice.gain.gain.setTargetAtTime(0,ac.currentTime,.012)
   voice.src.stop(ac.currentTime+.06)
 }
 async function freeze(animation){
   fade(freezing)
   if(!animation||!iceReady)return
   await iceReady
   if(!ice||animation.playState!=='running')return
   // Match the clip's 550–600ms peak to the fastest part of the 1250ms mask.
   const elapsed=(animation.currentTime??0)/1000
   const delay=.05-elapsed-(ac.outputLatency||ac.baseLatency||0)
   if(elapsed>.3)return
   const voice=freezing=play(ice,.34,ac.currentTime+Math.max(0,delay),Math.max(0,-delay))
   if(voice)animation.finished.then(()=>fade(voice),()=>fade(voice))
 }
 function impact(speed,delay=0){
   if(!stone||speed<2.5)return
   const at=ac.currentTime+delay
   if(at-last<.115)return
   if(play(stone,Math.min(.66,.12+speed*.026),at,.072))last=at
 }
 function stop(){
   for(const voice of voices)fade(voice)
   last=-Infinity
 }
 document.addEventListener('visibilitychange',()=>{if(document.hidden)stop()})
 return {prepare,freeze,impact,stop,get ready(){return iceReady}}
})()

// Matter reports new contacts before resolving them. Ignore resting contacts.
function impacts(engine,hit){
 Matter.Events.on(engine,'collisionStart',({pairs})=>{
   let peak=0
   for(const {bodyA:a,bodyB:b,collision:{normal:n}} of pairs){
     const speed=(a.velocity.x-b.velocity.x)*n.x+(a.velocity.y-b.velocity.y)*n.y
     peak=Math.max(peak,Math.abs(speed)*2)
   }
   if(peak>=2.5)hit(peak)
 })
}

// Fixed 120 Hz integration in Figma pixels. Playback uses the same samples on all displays.
const pile=new Map()
const stepMs=1000/120
function roundedBody(x,y,w,angle){
 const vertices=[]
 for(let q=0;q<4;q++)for(let k=0;k<=6;k++){
   const a=(q*6+k)*Math.PI/12
   vertices.push({x:(q===0||q===3?1:-1)*(w/2-16)+16*Math.cos(a),
                  y:(q<2?1:-1)*6.5+16*Math.sin(a)})
 }
 return Matter.Bodies.fromVertices(x,y,vertices,{angle,restitution:.29,friction:.4,frictionAir:.006})
}
function poseAt([x,y,a]){
 return `translate3d(${x}px,${y}px,0) rotate(${a}rad)`
}
async function fall(el,i,release=[i===1?201:202,399.5,0]){
 const {Engine,Composite,Bodies,Body}=Matter
 const engine=Engine.create({gravity:{x:0,y:1,scale:.0024},positionIterations:10})
 const wall=(x,y,w,h)=>Bodies.rectangle(x,y,w,h,{isStatic:true})
 const floor=wall(201,748,402,40)
 Composite.add(engine.world,[floor,wall(-20,400,40,800),wall(422,400,40,800)])
 const items=Array.from(panel.querySelectorAll('.stone'),node=>{
   const id=Number(node.dataset.id)
   const origin=node===el?release:pile.get(id)
   const [x,y,a]=origin
   const body=roundedBody(x,y,node.offsetWidth,a)
   // Slight release spin, never any horizontal launch velocity.
   if(node===el)Body.setAngularVelocity(body,(i%2?1:-1)*.009)
   Composite.add(engine.world,body)
   return {node,id,body,path:[origin]}
 })
 // Follow upward contact normals from the floor through the pile.
 function supported(){
   const resting=new Set([floor])
   let count
   do{
     count=resting.size
     for(const {isActive,collision:c} of engine.pairs.list){
       if(!isActive||Math.abs(c.normal.y)<.05)continue
       const [upper,lower]=c.normal.y<0?[c.parentA,c.parentB]:[c.parentB,c.parentA]
       if(resting.has(lower)&&!upper.isStatic)resting.add(upper)
     }
   }while(count!==resting.size)
   return resting.size===items.length+1
 }
 const contacts=[]
 impacts(engine,speed=>contacts.push({tick:items[0].path.length,speed}))
 let quiet=0,best=Infinity,stop=0
 for(let t=0;t<=720&&quiet<14;t++){
   Engine.update(engine,stepMs)
   for(const {body:b,path} of items){
     // Dampen rolling and resist overturning so labels remain legible.
     if(b.position.y>440){
       if(t>200){
         b.restitution=0
         b.frictionAir=.045
         b.friction=.3
       }
       const torque=Math.sign(b.angle)*Math.max(0,Math.abs(b.angle)-.6)*.07
       Body.setAngularVelocity(b,b.angularVelocity*.94-torque)
     }
     path.push([b.position.x,b.position.y,b.angle])
   }
   if(supported()){
     const speed=Math.max(...items.map(({body:b})=>Math.max(b.speed,30*Math.abs(b.angularVelocity))))
     quiet=speed<.08?quiet+1:0
     if(speed<best){best=speed;stop=t+2}
   }else quiet=0
   // Persistent contact jitter can keep the solver awake. Only end on support.
   if(t>=720&&stop){
     for(const {path} of items)path.length=stop
     break
   }
 }
 // A wedged solver must not block input. Replay a vertical drop onto
 // the last stable pile if no fully supported sample was ever found.
 if(!stop){
   const fixed=[]
   for(const item of items){
     const [x,y,a]=item.path[0]
     item.path.length=1
     if(item.node!==el)fixed.push(roundedBody(x,y,item.node.offsetWidth,a))
   }
   const falling=items.find(item=>item.node===el)
   const [x,y]=falling.path[0]
   const probe=roundedBody(x,y,el.offsetWidth,0)
   for(let tick=1;;tick++){
     const height=Math.min(705.5,y+.0012*(tick*stepMs)**2)
     Body.setPosition(probe,{x,y:height})
     const hit=fixed.find(b=>Matter.Collision.collides(probe,b))
     let landing=height
     if(hit){
       let lo=falling.path.at(-1)[1]
       for(let j=0;j<12;j++){
         const mid=(lo+landing)/2
         Body.setPosition(probe,{x,y:mid})
         if(fixed.some(b=>Matter.Collision.collides(probe,b)))landing=mid
         else lo=mid
       }
     }
     for(const item of items)item.path.push(item===falling?[x,landing,0]:item.path[0])
     if(hit||height===705.5){
       contacts.splice(0,contacts.length,{tick,speed:16})
       break
     }
   }
 }
 await Promise.all(items.map(({node,id,path})=>{
   pile.set(id,path.at(-1))
   const duration=Math.min(1900,(path.length-1)*stepMs)
   // Preserve the first half-second of gravity, compress only long settling tails.
   const frames=path.map((p,j)=>({
     transform:poseAt(p),
     offset:duration<1900?j/(path.length-1):j<=60?j*stepMs/duration:
       (500+1400*(j-60)/(path.length-61))/duration
   }))
   // The simulation ran ahead, so use the same time mapping as the animation.
   if(node===el&&!reduced())for(const {tick,speed} of contacts){
     if(frames[tick])pebbleAudio.impact(speed,frames[tick].offset*duration/1000)
   }
   return node.animate(frames,{duration:reduced()?0:duration,fill:'both'}).finished
 }))
}

// The shake screen raises the pile by shakeLift in CSS. Keep the same world
// coordinates as fall(), including the floor at y=728.
function shakeWorld(signal){
 const {Engine,Composite,Bodies,Body}=Matter
 const engine=Engine.create({gravity:{x:0,y:1,scale:.0024},positionIterations:10})
 const wall=(x,y,w,h)=>Bodies.rectangle(x,y,w,h,{isStatic:true,restitution:.32})
 const stones=Array.from(panel.querySelectorAll('.stone'),node=>{
   const [x,y,a]=pile.get(Number(node.dataset.id))
   const body=roundedBody(x,y,node.offsetWidth,a)
   body.frictionAir=.019
   body.friction=.27
   return {body,node}
 })
 Composite.add(engine.world,[wall(201,748,402,40),wall(201,330,402,40),
   wall(-20,530,40,500),wall(422,530,40,500),...stones.map(s=>s.body)])
 let raf=0,last=0,elapsed=0,sample=-Infinity,ax=0,ay=0,quiet=0
 let lastShake=-Infinity
 impacts(engine,speed=>{
   if(performance.now()-lastShake<450)pebbleAudio.impact(speed)
 })
 function frame(now){
   raf=0
   if(signal.aborted)return
   elapsed+=Math.max(0,Math.min(50,now-last))
   last=now
   // Stop driving the pile if sensor updates stop. Gravity continues.
   const decay=Math.exp(-Math.max(0,now-sample-45)/48)
   engine.gravity.x=ax*decay
   engine.gravity.y=1+ay*decay
   while(elapsed>=stepMs){
     Engine.update(engine,stepMs)
     elapsed-=stepMs
     for(const {body:b} of stones){
       if(b.speed>32)Body.setSpeed(b,32)
       Body.setAngularVelocity(b,Math.max(-.18,Math.min(.18,b.angularVelocity*.978)))
     }
   }
   for(const {body:b,node} of stones){
     node.style.transform=poseAt([b.position.x,b.position.y,b.angle])
   }
   quiet=now-sample>200&&stones.every(({body:b})=>b.speed<.08&&b.angularSpeed<.003)?quiet+1:0
   if(quiet<12)raf=requestAnimationFrame(frame)
 }
 signal.addEventListener('abort',()=>{cancelAnimationFrame(raf);pebbleAudio.stop();Engine.clear(engine)},{once:true})
 return ([x,y,z],now)=>{
   if(signal.aborted||!stones.length)return
   const angle=(screen.orientation?.angle??window.orientation??0)*Math.PI/180
   // Inertial force opposes device motion. Project depth onto the vertical
   // axis so shaking the screen towards the viewer lifts the stones too.
   const limit=v=>Math.max(-4,Math.min(4,v/5))
   ax=limit(-x*Math.cos(angle)+y*Math.sin(angle))
   ay=limit(x*Math.sin(angle)+y*Math.cos(angle)-.8*Math.abs(z))
   if(Math.hypot(ax,ay)<.18){ax=ay=0;return}
   if(Math.hypot(x,y,z)>=7&&now-lastShake>=210){
     lastShake=now
     pebbleAudio.impact(8)
   }
   sample=now
   if(!raf){quiet=0;last=now;raf=requestAnimationFrame(frame)}
 }
}
