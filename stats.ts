import {points,total,type Game} from './game'
export const prefix='bogzee:open:'
export function day(now=new Date()){
 return [now.getFullYear(),String(now.getMonth()+1).padStart(2,'0'),String(now.getDate()).padStart(2,'0')].join('-')
}
export function history(today:string,includeToday=false){
 const games:Game[]=[]
 try{
  for(const k of Object.keys(localStorage).sort()){
   if(!k.startsWith(prefix))continue
   const date=k.slice(prefix.length)
   if(!/^\d{4}-\d\d-\d\d$/.test(date)||date>today||(!includeToday&&date===today))continue
   try{
    const g=JSON.parse(localStorage.getItem(k)!)
    if(g?.seed===date&&g.done&&g.results?.length===3&&g.results.every((r:any)=>typeof r.word==='string'&&[0,1,2].includes(r.category)))games.push(g)
   }catch{}
  }
 }catch{}
 return games
}
export function summarize(games:Game[]){
 let high=0,sum=0
 const best=['','',''],bestPoints=[0,0,0]
 for(const g of games){
  const value=total(g)
  high=Math.max(high,value)
  sum+=value
  for(const r of g.results)
   if(points(r)>bestPoints[r.category]){best[r.category]=r.word;bestPoints[r.category]=points(r)}
 }
 return {count:games.length,high,best,bestPoints,average:games.length?(sum/games.length).toFixed(1):'—'}
}
export function awards(g:Game,previous:ReturnType<typeof summarize>){
 const badges:string[]=[]
 if(total(g)>previous.high)badges.push('New high score!')
 if(g.results.every(r=>r.word))badges.push('All three words')
 for(const r of g.results){
  const category=r.category,old=previous.bestPoints[category]
  if(old&&points(r)>old)badges.push(['4','5','6+'][category]+' letters · New best')
 }
 return badges
}
export function streakDays(games:Game[],date:string){
 const dates=new Set(games.filter(g=>g.done).map(g=>g.seed))
 let n=0,t=Date.parse(date)
 while(dates.has(new Date(t).toISOString().slice(0,10))){n++;t-=86400000}
 return n
}
