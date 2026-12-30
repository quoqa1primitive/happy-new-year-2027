// Three.js computes the projected position and local axes of each label and
// pebble. Rendering those axes directly keeps Safari and Chrome in agreement
// even when nested translucent layers are composited differently.
function cameraPath(items){
 const {PerspectiveCamera,Object3D,Matrix4}=CardThree
 const focal=520,drop=215,steps=72
 const camera=new PerspectiveCamera(2*Math.atan(437/focal)*180/Math.PI,402/874,1,3000)
 const wall=new Object3D(),floor=new Object3D(),table=new Object3D()
 wall.position.set(0,238,-540)
 wall.scale.setScalar((focal+540)/focal)
 floor.position.set(0,-drop,26)
 floor.rotation.x=-Math.PI/2
 const pivot=new Matrix4().makeTranslation(0,-26,0)
 for(let j=0;j<=steps;j++){
   const t=j/steps,theta=t*Math.PI/2,arc=Math.sin(t*Math.PI)
   const height=-drop*t,offset=238-264*t,distance=focal+78*arc
   camera.rotation.x=-theta
   camera.position.set(0,height+distance*Math.sin(theta)+offset*Math.cos(theta),
     distance*Math.cos(theta)-offset*Math.sin(theta))
   camera.updateMatrixWorld()
   table.position.y=height
   table.rotation.x=-Math.PI/2*(1-(1-t)**5)
   const matrices=[wall,floor,table].map(obj=>{
     obj.updateMatrixWorld()
     const m=camera.projectionMatrix.clone().multiply(camera.matrixWorldInverse).multiply(obj.matrixWorld)
     if(obj===table)m.multiply(pivot)
     return m.elements
   })
   for(const {face,x,y,frames} of items){
     const m=matrices[face]
     const w=m[3]*(x-201)+m[7]*(437-y)+m[15]
     // Cull the departing wall before it crosses the camera near plane.
     if(face===0&&w<100){
       frames.push({...frames.at(-1),offset:t,opacity:0})
       continue
     }
     const u=(m[0]*(x-201)+m[4]*(437-y)+m[12])/w
     const v=(m[1]*(x-201)+m[5]*(437-y)+m[13])/w
     const dx=201*u+201-x,dy=437-437*v-y
     const ax=201*(m[0]-u*m[3])/w,ay=-437*(m[1]-v*m[3])/w
     const bx=-201*(m[4]-u*m[7])/w,by=437*(m[5]-v*m[7])/w
     const zx=201*(m[8]-u*m[11])/w,zy=-437*(m[9]-v*m[11])/w
     const values=[ax,ay,0,0,bx,by,0,0,zx,zy,1,0,dx,dy,0,1]
     const transform='matrix3d('+values.map(n=>+n.toFixed(7)).join(',')+')'
     frames.push({offset:t,transform,opacity:1})
   }
 }
}
async function pitchDown(departure){
 const stones=[...panel.querySelectorAll('.stone')]
 const arrival=[...panel.children].filter(el=>!el.classList.contains('stone'))
 const scene=add('div','camera-scene','')
 scene.inert=true
 const items=[]
 function place(el,face,x,y){
   const layer=add('div','camera-plane','',null,scene)
   layer.append(el)
   if(face!==2){
     x=el.offsetLeft
     y=el.offsetTop+el.offsetHeight/2
     if(!el.matches('.center,h1'))x+=el.offsetWidth/2
   }
   layer.style.transformOrigin=x+'px '+y+'px'
   items.push({layer,face,x,y,frames:[]})
   return layer
 }
 const [title,report]=departure
 place(title,0)
 for(const el of report.querySelectorAll('.hint,.upload'))place(el,0)
 for(const el of arrival)place(el,1)
 for(const stone of stones){
   const [x,y]=pile.get(Number(stone.dataset.id))
   const layer=place(stone,2,x,y-264)
   const rim=add('div','camera-rim','',null,layer)
   Object.assign(rim.style,{width:stone.offsetWidth+'px',height:'45px',
     top:stone.style.top,left:stone.style.left,transform:stone.style.transform})
   for(let z=1;z<=10;z++){
     const slice=add('i','','',null,rim)
     slice.style.transform='translateZ(-'+z+'px)'
   }
 }
 const moves=[]
 try{
   cameraPath(items)
   const timing={duration:1260,easing:'cubic-bezier(.42,0,.24,1)',fill:'both'}
   for(const {layer,frames} of items)moves.push(layer.animate(frames,timing))
   scene.style.animation=`rimLight ${timing.duration}ms ${timing.easing} both`
   await Promise.all(moves.map(a=>a.finished))
 }catch(error){
   if(error.name!=='AbortError')throw error
 }finally{
   if(scene.isConnected)panel.replaceChildren(...stones,...arrival)
   moves.forEach(a=>a.cancel())
 }
}

// Each row is a link in a hanging string. The top moves first. A delayed,
// damped return travels down the string after the leading edge stops.
function passRoll(outgoing,incoming){
 const effects=[]
 for(const [group,enter] of [[outgoing,false],[incoming,true]]){
   const rows=[...group.querySelectorAll('.row,.upload')]
   rows.sort((a,b)=>Number(a.dataset.row)-Number(b.dataset.row))
   rows.forEach((row,j)=>{
     const t=j/Math.max(rows.length-1,1)
     const phase=enter?1:-1
     const curve=(x,y,angle,offset,easing)=>({
       translate:x+'px '+y+'px',rotate:angle+'deg',offset,easing
     })
     const frames=enter?[
       curve(312,0,0,0,'cubic-bezier(.25,.02,.22,1)'),
       curve(-8-t*13,-2*t,-2-3*t,.62,'ease-in-out'),
       curve(3+4*t,0,1+1.4*t,.83,'ease-out'),
       curve(0,0,0,1,'linear')
     ]:[
       curve(0,0,0,0,'ease-out'),
       curve(5+6*t,0,1+t,.17,'cubic-bezier(.47,0,.72,.5)'),
       curve(phase*322,-9*t,-5-5*t,1,'linear')
     ]
     effects.push(row.animate(frames,{duration:enter?690:420,
       delay:(enter?145:0)+j*38,fill:'both'}))
   })
 }
 return Promise.all(effects.map(a=>a.finished)).then(()=>{
   outgoing.remove()
   effects.forEach(a=>a.cancel())
 })
}

// Save the actual presentation timeline in memory. A DOM snapshot is shared
// for the duration of each animation. No input files or screenshots are retained.
const tape=(()=>{
 const frames=[],marks=new Map()
 let liveStart=null
 let dirty=true,scene,nodes,playing=false,raf=0,lastTime
 const observer=new MutationObserver(()=>{dirty=true;request()})
 function request(){
   if(!playing&&!raf)raf=requestAnimationFrame(record)
 }
 function record(now){
   raf=0
   if(playing||stage<0||stage>8)return
   if(dirty||!scene){
     scene=panel.innerHTML
     nodes=[...panel.querySelectorAll('*')]
     dirty=false
   }
   const animations=panel.getAnimations({subtree:true})
   const styles=[],css=[]
   const seen=new Set()
   for(const a of animations){
     if(a.animationName){css.push([a.animationName,a.currentTime]);continue}
     const node=a.effect.target
     if(seen.has(node))continue
     seen.add(node)
     const s=getComputedStyle(node)
     styles.push([nodes.indexOf(node),s.transform,s.opacity,s.translate,s.rotate,s.fontFamily])
   }
   // Bound the sensor-driven tail without discarding earlier input marks.
   if(stage===8&&!locked){
     liveStart??=frames.length
     if(frames.length-liveStart>=240){
       frames.splice(liveStart,1)
       const gap=frames[liveStart].time-(frames[liveStart-1]?.time??0)
       for(let j=liveStart;j<frames.length;j++)frames[j].time-=gap
     }
   }
   const previous=frames.at(-1)
   const dt=lastTime==null?0:Math.min(50,Math.max(0,now-lastTime))
   frames.push({scene,styles,css,time:(previous?.time??0)+dt})
   lastTime=now
   if(animations.some(a=>a.playState==='running'||a.pending))request()
 }
 function watch(){
   dirty=true
   observer.observe(panel,{childList:true,attributes:true,subtree:true})
   request()
 }
 function mark(i){
   if(i>=7)return
   marks.set(i,{index:frames.length,positions:new Map(pile)})
 }
 function show(frame){
   if(frame.scene!==scene){
     panel.innerHTML=scene=frame.scene
     nodes=[...panel.querySelectorAll('*')]
     for(const a of panel.getAnimations({subtree:true}))a.pause()
   }
   for(const [index,transform,opacity,translate,rotate,fontFamily] of frame.styles){
     if(nodes[index])Object.assign(nodes[index].style,{transform,opacity,translate,rotate,fontFamily})
   }
   if(frame.css.length)for(const a of panel.getAnimations({subtree:true})){
     const key=frame.css.find(([name])=>name===a.animationName)
     if(key)a.currentTime=key[1]
   }
 }
 async function rewind(i){
   const mark=marks.get(i)
   if(locked||!mark||playing)return
   locked=playing=true
   observer.disconnect()
   cancelAnimationFrame(raf);raf=0
   session.abort()
   panel.inert=true
   scene=null
   let cursor=frames.length-1
   if(!reduced()&&cursor>=mark.index){
     const end=frames[cursor].time
     const span=end-frames[mark.index].time
     const duration=Math.max(1,Math.min(2200,span*.36))
     await new Promise(resolve=>{
       let start
       function tick(now){
         start??=now
         const t=Math.min(1,(now-start)/duration)
         const time=end-span*(.28*t+.72*t*t)
         if(t===1)cursor=mark.index
         while(cursor>mark.index&&frames[cursor].time>time)cursor--
         show(frames[cursor])
         if(cursor===mark.index)resolve()
         else requestAnimationFrame(tick)
       }
       requestAnimationFrame(tick)
     })
   }
   liveStart=null
   frames.length=mark.index
   for(const key of marks.keys())if(key>=i)marks.delete(key)
   pile.clear()
   for(const [key,pose] of mark.positions)pile.set(key,pose)
   values.length=i+1
   panel.inert=false
   render(i,true)
   playing=false
   lastTime=null
   watch()
 }
 function clear(){
   observer.disconnect();cancelAnimationFrame(raf)
   liveStart=null
   frames.length=0;marks.clear();scene=nodes=null
 }
 return {watch,mark,rewind,clear}
})()
