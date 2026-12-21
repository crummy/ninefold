import {Body,Box,Vec3,World,Quaternion} from 'cannon-es'
export type Pose={x:number,y:number,a:number}
export const layout=()=>[[18,15,-12],[47,11,9],[77,17,-7],[11,42,8],[37,37,-5],[62,43,13],[89,44,-10],[26,67,12],[57,69,-9]].map(([x,y,a])=>({x,y,a}))
const bound=(n:number,limit:number)=>Math.min(limit-10.5,Math.max(10.5,n))
export function pack(p:Pose[],fixed:number[]=[]){
 for(let k=0;k<42;k++)for(const [i,b] of p.entries()){
  for(let j=0;j<i;j++){
   const c=p[j],dx=b.x-c.x||.001,dy=b.y-c.y,d=Math.hypot(dx,dy)
   if(d>=22)continue
   const w=fixed.includes(i)?0:1,v=fixed.includes(j)?0:1
   if(!w&&!v)continue
   const shift=(22-d)/d/(w+v)
   b.x+=dx*shift*w;b.y+=dy*shift*w;c.x-=dx*shift*v;c.y-=dy*shift*v
  }
  b.x=bound(b.x,100);b.y=bound(b.y,82)
 }
}
const z=new Vec3(0,0,1)
const yaw=(angle:number)=>new Quaternion().setFromAxisAngle(z,angle*Math.PI/180)
export function paint(el:HTMLElement,p:Pose,q=yaw(p.a),height=0){
 el.style.left=p.x+'%'
 el.style.top=(p.y-Math.min(height*.26,p.y-7))+'cqw'
 el.style.zIndex=String(1+Math.round(height))
 const [axis,angle]=q.toAxisAngle()
 el.style.setProperty('--spin','rotate3d('+[axis.x,axis.y,axis.z,angle+'rad'].join(',')+')')
 el.style.setProperty('--lift',String(1+height*.005))
 el.style.setProperty('--shadow',(.9+height*.32)+'cqw')
}
// Simulate first so we can assign the seeded letter to the face that lands up.
export function toss(start:Pose[],fixed:number[]){
 const world=new World({gravity:new Vec3(0,0,-620)})
 world.defaultContactMaterial.friction=.48
 world.defaultContactMaterial.restitution=.76
 world.defaultContactMaterial.contactEquationStiffness=1e8
 function box(x:number,y:number,h:number,w:number,l:number,d:number,mass=0){
  const body=new Body({mass,position:new Vec3(x,y,h),shape:new Box(new Vec3(w,l,d))})
  world.addBody(body)
  return body
 }
 box(50,41,-10,60,51,10)
 for(const x of [-10,110])box(x,41,40,10,60,80)
 for(const y of [-10,92])box(50,y,40,60,10,80)
 const rand=()=>Math.random()-.5
 let force=0
 const impacts:number[]=[]
 const bodies=start.map(({x,y,a},i)=>{
  const held=fixed.includes(i)
  const b=box(x,y,8.5,8.5,8.5,8.5,held?0:1)
  b.quaternion.copy(yaw(a))
  if(!held){
   b.addEventListener("collide",({contact}:{contact:{getImpactVelocityAlongNormal:()=>number}})=>{force=Math.max(force,Math.abs(contact.getImpactVelocityAlongNormal()))})
   b.velocity.set(rand()*140,rand()*140,198+rand()*46)
   b.angularVelocity.set((i%2?1:-1)*(12+rand()*10),rand()*27,rand()*11)
   b.angularDamping=.55
   b.linearDamping=.45
  }
  return b
 })
 const frames=Array.from({length:252},()=>{
  world.step(1/120)
  impacts.push(force);force=0
  return bodies.map(b=>({x:b.position.x,y:b.position.y,h:b.position.z-8.5,q:b.quaternion.clone()}))
 })
 const end=bodies.map((b,i)=>fixed.includes(i)?{...start[i]}:{x:b.position.x,y:b.position.y,a:rand()*26})
 pack(end,fixed)
 if(end.some((b,i)=>end.some((c,j)=>j<i&&Math.hypot(b.x-c.x,b.y-c.y)<20.5)))end.splice(0,9,...start)
 const turns=[0,1,2,3].map(i=>yaw(i*90))
 const orientations=[...[0,1,2,3].map(i=>new Quaternion().setFromAxisAngle(new Vec3(1,0,0),i*Math.PI/2)),...[1,-1].map(s=>new Quaternion().setFromAxisAngle(new Vec3(0,1,0),s*Math.PI/2))]
 const corrections=bodies.map((b,i)=>{
  const target=yaw(end[i].a)
  const options=orientations.flatMap(r=>turns.map(t=>r.mult(t)))
  // Pick the nearest of the 24 symmetries of the cube.
  const error=(r:Quaternion)=>Math.abs(target.inverse().mult(b.quaternion).mult(r).w)
  return options.sort((a,b)=>error(b)-error(a))[0]
 })
 return {end,impacts,draw(els:HTMLElement[],t:number){
  const frame=frames[Math.min(251,Math.floor(t*252))]
  frame.forEach(({x,y,h,q},i)=>{
   if(fixed.includes(i))return
   const p=end[i],u=Math.max(0,(t-.80)*5),blend=u*u*(3-2*u)
   const spin=q.mult(corrections[i]).slerp(yaw(p.a),blend)
   paint(els[i],{x:x+(p.x-x)*blend,y:y+(p.y-y)*blend,a:p.a},spin,Math.max(0,h)*(1-blend))
  })
 }}
}
