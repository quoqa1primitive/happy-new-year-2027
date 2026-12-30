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
 Composite.add(engine.world,[wall(201,748,402,40),wall(-20,400,40,800),wall(422,400,40,800)])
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
 let quiet=0
 for(let t=0;t<240&&quiet<10;t++){
   Engine.update(engine,stepMs)
   for(const {body:b,path} of items){
     // Dampen rolling and resist overturning so labels remain legible.
     if(b.position.y>440){
       const torque=Math.sign(b.angle)*Math.max(0,Math.abs(b.angle)-.6)*.07
       Body.setAngularVelocity(b,b.angularVelocity*.94-torque)
     }
     path.push([b.position.x,b.position.y,b.angle])
   }
   quiet=items.every(({body:b})=>b.speed<.1&&b.angularSpeed<.003)?quiet+1:0
 }
 await Promise.all(items.map(({node,id,path})=>{
   pile.set(id,path.at(-1))
   return node.animate(path.map(p=>({transform:poseAt(p)})),{
     duration:reduced()?0:(path.length-1)*stepMs,fill:'both'
   }).finished
 }))
}
