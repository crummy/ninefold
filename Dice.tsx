import {useState,useLayoutEffect,useRef,type PointerEvent} from 'react'
import {LockKeyhole} from 'lucide-react'
import {layout,pack,paint,toss} from './physics'
import {score,type Game} from './game'

const sides=['rotateY(90deg)','rotateY(-90deg)','rotateX(90deg)','rotateX(-90deg)','rotateY(180deg)']
const spacing=(n:number)=>Math.min(13.6,94/n)
const size=(n:number)=>(spacing(n)-.85)/17
const center=(i:number,n:number)=>50+(i-(n-1)/2)*spacing(n)
export function Dice({g,spell,finish,rolling,reorder,impact,guide}:{guide?:{target:number,inspect?:()=>void,preview:number|null},g:Game,impact:(force:number)=>void,reorder:(path:number[])=>void,spell:(i:number)=>void,finish:()=>void,rolling:boolean}){
 const [visible,show]=useState<number|null>(null)
 const peek=guide?guide.preview:visible
 const [moving,lift]=useState<{id:number,x:number,order:number[]}|null>(null)
 const order=moving?.order??g.path
 const hit=useRef(impact);hit.current=impact
 const timer=useRef<number|undefined>(undefined)
 const tray=useRef<HTMLDivElement>(null)
 const poses=useRef(layout())
 const last=useRef(g.path)
 const drag=useRef<{id:number,i:number,x:number,y:number,ox:number,oy:number,moved:boolean}|null>(null)
 const elements=()=>Array.from(tray.current!.querySelectorAll<HTMLElement>('.die'))
 useLayoutEffect(()=>{
  const els=elements(),p=poses.current
  const active=p.map((_,i)=>i).filter(i=>!g.path.includes(i))
  pack(active.map(i=>p[i]))
  const rest=()=>els.forEach((el,i)=>paint(el,poses.current[i]))
  rest()
  if(!rolling)return ()=>clearTimeout(timer.current)
  clearTimeout(timer.current);show(null)
  drag.current=null;lift(null)
  const sim=toss(active.map(i=>p[i]),[])
  const loose=active.map(i=>els[i])
  const start=performance.now(),duration=matchMedia('(prefers-reduced-motion: reduce)').matches?0:1620
  let frame=0
  let last=0
  function tick(now:number){
   const t=duration?Math.max(0,(now-start)/duration):1
   if(t<1){const limit=Math.floor(t*sim.impacts.length);const strength=Math.max(0,...sim.impacts.slice(last,limit));last=limit;if(strength>23)hit.current(strength);sim.draw(loose,t);frame=requestAnimationFrame(tick)}
   else{active.forEach((i,k)=>p[i]=sim.end[k]);rest();finish()}
  }
  frame=requestAnimationFrame(tick)
  return ()=>cancelAnimationFrame(frame)
 },[g.roll,g.seed,rolling])
 useLayoutEffect(()=>{
  const before=last.current
  last.current=g.path
  if(rolling||before===g.path)return
  const p=poses.current
  const loose=p.filter((_,i)=>!g.path.includes(i))
  pack(loose)
  const reduced=matchMedia('(prefers-reduced-motion: reduce)').matches
  elements().forEach((el,i)=>{
   const from=before.indexOf(i),to=g.path.indexOf(i)
   paint(el,p[i])
   if(reduced||before.length===g.path.length||from===to&&before.length===g.path.length||from<0&&to<0)return
   const width=tray.current!.clientWidth/100
   const oldX=from<0?p[i].x:center(from,before.length)
   const oldY=from<0?p[i].y:90+11/width
   const x=to<0?p[i].x:center(to,g.path.length)
   const y=to<0?p[i].y:90+11/width
   const scale=to<0?1:size(g.path.length)
   el.animate([{transform:'translate('+((oldX-x)*width/scale)+'px,'+((oldY-y)*width/scale)+'px) scale('+((from<0?1:size(before.length))/scale)+')'},{transform:'none'}],{duration:235,easing:'ease-out'})
  })
 },[g.path,rolling])
 // Keep the net aligned with the actual die, including its tilt and tray scale.
 useLayoutEffect(()=>{
  if(peek===null)return
  const die=elements()[peek]
  const trayEl=tray.current!
  function fit(){
   die.style.removeProperty('translate')
   const bounds=trayEl.getBoundingClientRect()
   const sides=Array.from(die.querySelectorAll('.peek span'),face=>face.getBoundingClientRect())
   const shift=(lo:number,hi:number,start:number,end:number)=>Math.max(start-lo,Math.min(0,end-hi))
   const dx=shift(Math.min(...sides.map(r=>r.left)),Math.max(...sides.map(r=>r.right)),
    Math.max(6,bounds.left-6),Math.min(window.innerWidth-6,bounds.right+6))
   const dy=shift(Math.min(...sides.map(r=>r.top)),Math.max(...sides.map(r=>r.bottom)),
    Math.max(6,bounds.top),Math.min(window.innerHeight-6,bounds.bottom+(die.classList.contains('racked')?bounds.width*.18+11:0)))
   die.style.translate=`calc(-50% + ${dx}px) calc(-50% + ${dy}px)`
  }
  fit()
  const observer=new ResizeObserver(fit)
  observer.observe(trayEl)
  return ()=>{observer.disconnect();die.style.removeProperty('translate')}
 },[peek,g.path])
 function down(e:PointerEvent<HTMLButtonElement>,i:number){
  if(drag.current||e.button!==0||rolling)return
  e.currentTarget.setPointerCapture(e.pointerId)
  timer.current=window.setTimeout(()=>{
   const d=drag.current
   if(d&&!d.moved){d.moved=true;if(guide)guide.inspect?.();else show(i)}
  },450)
  const p=poses.current[i]
  drag.current={id:e.pointerId,i,x:e.clientX,y:e.clientY,ox:p.x,oy:p.y,moved:false}
 }
 function move(e:PointerEvent<HTMLButtonElement>){
  const d=drag.current
  if(!d||d.id!==e.pointerId)return
  if(peek!==null)return
  const dx=e.clientX-d.x,dy=e.clientY-d.y
  if(!d.moved&&Math.hypot(dx,dy)<6)return
  clearTimeout(timer.current)
  d.moved=true
  const index=g.path.indexOf(d.i)
  if(guide)return
  if(index>=0){
   const n=g.path.length
   const offset=dx*100/tray.current!.clientWidth
   const x=Math.max(7,Math.min(93,center(index,n)+offset))
   const dest=Math.max(0,Math.min(n-1,Math.round(index+offset/spacing(n))))
   const next=g.path.slice()
   next.splice(index,1)
   next.splice(dest,0,d.i)
   lift({id:d.i,x,order:next})
   return
  }
  const scale=100/tray.current!.clientWidth,p=poses.current,b=p[d.i]
  const x=d.ox+dx*scale,y=d.oy+dy*scale
  const steps=Math.min(60,Math.ceil(Math.hypot(x-b.x,y-b.y)/4))
  for(let k=steps;k>0;k--){
   b.x+=(x-b.x)/k;b.y+=(y-b.y)/k
   pack(p.filter((_,i)=>!g.path.includes(i)))
  }
  elements().forEach((el,i)=>paint(el,p[i],undefined,i===d.i?6:0))
 }
 function up(e:PointerEvent<HTMLButtonElement>){
  const d=drag.current
  if(d?.id!==e.pointerId)return
  clearTimeout(timer.current);show(null)
  if(moving&&e.type==='pointerup')reorder(moving.order)
  lift(null)
  if(!d.moved&&e.type==="pointerup")spell(d.i)
  paint(e.currentTarget,poses.current[d.i])
  drag.current=null
 }
 return <div className="scatter" ref={tray} aria-busy={rolling}>
 {g.board.map((c,i)=>{
  const chosen=g.path.includes(i),held=g.roll<3&&!g.done&&chosen
  const floating=moving?.id===i
  const rackX=floating?moving.x:center(order.indexOf(i),order.length)
  return <button data-i={i} key={i} disabled={g.done||rolling||!!guide&&guide.target!==i}
   style={chosen?{'--rack-x':rackX+'%','--size':size(order.length)} as React.CSSProperties:undefined}
   aria-label={c+' '+score(c)+' points'+(held?', locked':'')} aria-pressed={chosen} aria-description={guide?(guide.inspect?'Hold to see the other faces':'Add to your word'):chosen?'Drag to rearrange or tap to return to the table':'Tap to add to your word'}
   className={'die '+(peek===i?'inspecting ':'')+(guide?.target===i&&!rolling?'guided ':'')+(floating?'floating ':'')+(moving?'sorting ':'')+(chosen?'racked ':'')+(held?'held':chosen?'chosen':'')}
   onContextMenu={e=>e.preventDefault()} onLostPointerCapture={up}
   onKeyDown={e=>{if(e.key==='?'){if(guide)guide.inspect?.();else show(i)}}} onKeyUp={()=>show(null)} onBlur={()=>show(null)}
   onPointerDown={e=>down(e,i)} onPointerMove={move} onPointerUp={up} onPointerCancel={up}
   onClick={e=>{if(e.detail===0){if(guide?.inspect)guide.inspect();else spell(i)}}}>
   {peek===i&&<span className={'peek'+(chosen||poses.current[i].y>45?' upward':'')} role="status">
    {g.dice[i].filter(face=>face!==c).map(face=><span key={face}>{face}<small>{score(face)}</small></span>)}
   </span>}
   <span className="cube">
    <span className="face">{held&&<LockKeyhole/>}{c}<small>{score(c)}</small></span>
    {sides.map((r,j)=>{
     const letter=g.dice[i].filter(face=>face!==c)[j]
     return <span key={r} className="face side" style={{transform:r+' translateZ(8.5cqw)'}} aria-hidden="true">{letter}<small>{score(letter)}</small></span>
    })}
   </span>
  </button>
 })}

 </div>
}
