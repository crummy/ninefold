import {points,type Result} from './game'

export function Scorecard({card,slot,reward}:{
 card:(Result|undefined)[],slot:number,reward:Result|null
}){
 const names=['4','5','6+']
 return <div className="card">{card.map((result,i)=><div key={i} className={result?.word?(reward===result?'filled won':'filled'):result?.word===''?'crossed':!result&&i===slot?'active':''}>
 <span>{result?.word&&'✓ '}{names[i]} letters</span>
 {reward===result&&reward&&<div className="burst" aria-hidden="true">{Array.from({length:26},(_,j)=>{
  const angle=j*2.4, radius=32+(j*17)%65
  return <i key={j} style={{'--dx':Math.cos(angle)*radius+'px','--dy':Math.sin(angle)*radius-26+'px',animationDelay:j%5*30+'ms'} as React.CSSProperties}/>
 })}</div>}
 {result?<b>{result.word?result.word+' · '+points(result):'Skipped · 0'}</b>:null}
 </div>)}</div>
}
