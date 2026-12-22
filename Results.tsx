import {useEffect,useState,useMemo} from 'react'
import {Trophy,Flame} from 'lucide-react'
import {longestWord,points,total,score,type Game,type Result} from './game'
import {summarize} from './stats'

export function breakdown(r:Pick<Result,'word'|'lengthBonus'|'ninefold'>){
 return [score(r.word)+' base',r.lengthBonus?'+'+r.lengthBonus+' length':'',r.ninefold?'+5 Ninefold':''].filter(Boolean).join(' · ')
}
function Countdown(){
 const remaining=()=>{
  const now=new Date(),midnight=new Date(now)
  midnight.setHours(24,0,0,0)
  const s=Math.ceil((+midnight- +now)/1000)
  return [Math.floor(s/3600),Math.floor(s%3600/60),s%60].map(n=>String(n).padStart(2,'0')).join(':')
 }
 const [time,setTime]=useState(remaining)
 useEffect(()=>{const id=setInterval(()=>setTime(remaining()),1000);return ()=>clearInterval(id)},[])
 return <div className="countdown">Next puzzle in <b>{time}</b></div>
}
export function Results({g,stats,badges,streak}:{g:Game,stats:ReturnType<typeof summarize>|null,badges:string[],streak:number}){
 const longest=useMemo(()=>longestWord(g),[g])
 return <div className={'result '+(badges.length?'record':'')}>
 <div className="grand"><b>{total(g)}</b> POINTS</div>
 {badges.length>0&&<div className="awards" role="status">{badges.map((badge,i)=><strong key={badge} style={{animationDelay:i*.15+'s'}}><Trophy size={18}/>{badge}</strong>)}</div>}
 {[...g.results].sort((a,b)=>a.category-b.category).map(r=><div className="line" key={r.category}>
 <span>{['4','5','6+'][r.category]}</span><div>{r.word||'Skipped'}{!!r.lengthBonus&&<small>{breakdown(r)}</small>}</div><b>{points(r)}</b>
 </div>)}
 {longest&&<div className="longest">
  <div>{longest.partial?'Longest known word':'Longest possible word'}{longest.found&&<span>✓ You found it!</span>}</div>
  <b>{longest.word}</b>
  <small>{longest.word.length} letters · Round {longest.round} · Roll {longest.roll}</small>
  {longest.partial&&<small>Earlier rolls weren’t saved.</small>}
 </div>}
 {stats&&<><div className="metrics">{[['Played',stats.count],['Average',stats.average],['Best',stats.high]].map(([name,value])=><div key={name}><b>{value}</b>{name}</div>)}</div>
 <strong className="flame"><Flame size={19}/>{streak}-day streak</strong></>}
 <Countdown/>
 </div>
}
