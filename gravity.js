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
async function fall(el,i){
 const {Engine,Composite,Bodies,Body}=Matter
 const engine=Engine.create({gravity:{x:0,y:1,scale:.0024},positionIterations:10})
 const wall=(x,y,w,h)=>Bodies.rectangle(x,y,w,h,{isStatic:true})
 const floor=wall(201,748,402,40)
 Composite.add(engine.world,[floor,wall(-20,400,40,800),wall(422,400,40,800)])
 const items=Array.from(panel.querySelectorAll('.stone'),node=>{
   const id=Number(node.dataset.id)
   const origin=node===el?[i===1?201:202,399.5,0]:pile.get(id)
   const [x,y,a]=origin
   const body=roundedBody(x,y,node.offsetWidth,a)
   // Slight release spin, never any horizontal launch velocity.
   if(node===el&&pile.size)Body.setAngularVelocity(body,(i%2?1:-1)*.009)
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
     if(hit||height===705.5)break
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
   return node.animate(frames,{duration:reduced()?0:duration,fill:'both'}).finished
 }))
}
