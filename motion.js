// Two views separated by 38 degrees, rotating around the same optical centre.
// The pile stays in focus between the two views. Project the entire group
// together so contacts and angles are preserved through the camera move.
async function pitchDown(departure){
 const stones=[...panel.querySelectorAll('.stone')]
 const arrival=[...panel.children].filter(el=>!el.classList.contains('stone'))
 function plane(children){
   const layer=add('div','camera-plane','')
   layer.inert=true
   layer.append(...children)
   return layer
 }
 const top=plane(departure),bottom=plane(arrival),pilePlane=plane(stones)
 const timing={duration:960,easing:'cubic-bezier(.42,0,.2,1)',fill:'both'}
 const view=angle=>`perspective(760px) translateZ(760px) rotateX(${angle}deg) translateZ(-760px)`
 const frames=Array.from({length:49},(_,j)=>{
   const t=j/48,arc=Math.sin(Math.PI*t)
   // Ease the near plane into a front-facing view at each end of the arc.
   const transform=`perspective(760px) translateY(${shakeLift*(1-t)}px) translateZ(${-28*arc}px) rotateX(${-17*arc}deg)`
   return {offset:t,transform}
 })
 const moves=[
   top.animate([{transform:view(0)},{transform:view(-38)}],timing),
   bottom.animate([{transform:view(38)},{transform:view(0)}],timing),
   pilePlane.animate(frames,timing)
 ]
 await Promise.all(moves.map(a=>a.finished))
 if(top.isConnected)panel.replaceChildren(...stones,...arrival)
 moves.forEach(a=>a.cancel())
}

// Each row is a link in a hanging string. The top moves first. A delayed,
// damped return travels down the string after the leading edge stops.
function passRoll(outgoing,incoming,previous,next){
 const effects=[]
 for(const [group,enter] of [[outgoing,false],[incoming,true]]){
   const rows=[...group.querySelectorAll('.row,.upload')]
   rows.sort((a,b)=>Number(a.dataset.row)-Number(b.dataset.row))
   // The skip control is a sibling so it stays outside the wheel's drag area.
   const tail=enter&&group.matches('.track')&&panel.querySelector('.skip')
   const lastRoll=Math.max(rows.length-1,1)
   if(tail)rows.push(tail)
   const count=rows.length
   if(previous)rows.push(enter?next:previous)
   if(enter)rows.push(...group.querySelectorAll('.hint'))
   rows.forEach((row,j)=>{
     const heading=j>=count
     const t=heading?0:Math.min(j/lastRoll,1)
     const phase=enter?1:-1
     const curve=(x,y,angle,offset,easing)=>({
       translate:x+'px '+y+'px',rotate:angle+'deg',offset,easing
     })
     const frames=enter?[
       curve(heading?402:312,0,0,0,'cubic-bezier(.25,.02,.22,1)'),
       curve(-8-t*13,-2*t,-2-3*t,.62,'ease-in-out'),
       curve(3+4*t,0,1+1.4*t,.83,'ease-out'),
       curve(0,0,0,1,'linear')
     ]:[
       curve(0,0,0,0,'ease-out'),
       curve(5+6*t,0,1+t,.17,'cubic-bezier(.47,0,.72,.5)'),
       curve(phase*(heading?402:322),-9*t,-5-5*t,1,'linear')
     ]
     effects.push(row.animate(frames,{duration:enter?690:420,
       delay:heading?(enter?280+38*(j-count):0):(enter?145:0)+j*38,fill:'both'}))
   })
 }
 return Promise.all(effects.map(a=>a.finished)).then(()=>{
   previous?.remove()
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
   if(i>7)return
   marks.set(i,{index:frames.length,positions:new Map(pile)})
 }
 // The rewind destination and the actual release differ for file chips:
 // the file's freeze animation runs after mark() but before it drops.
 function release(i){
   const entry=marks.get(i)
   if(entry)entry.dock=frames.length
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
   pebbleAudio.click?.()
   panel.inert=true
   scene=null
   let cursor=frames.length-1
   if(!reduced()&&cursor>=mark.index){
     const end=frames[cursor].time
     const span=end-frames[mark.index].time
     const duration=Math.max(1,Math.min(2200,span*.36))
     const docks=Array.from(marks.values(),m=>m.dock)
       .filter(index=>index>=mark.index&&index<=cursor).sort((a,b)=>a-b)
     await new Promise(resolve=>{
       let start
       function tick(now){
         if(start==null){
           start=now
           pebbleAudio.rewind?.(duration/1000)
         }
         const t=Math.min(1,(now-start)/duration)
         const time=end-span*(.28*t+.72*t*t)
         if(t===1)cursor=mark.index
         while(cursor>mark.index&&frames[cursor].time>time)cursor--
         show(frames[cursor])
         // A dropped display frame may cross a docking frame without drawing it.
         while(docks.length&&cursor<=docks.at(-1)){
           docks.pop()
           pebbleAudio.click?.()
         }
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
 return {watch,mark,release,rewind,clear}
})()
