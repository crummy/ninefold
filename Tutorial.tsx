import {useEffect,useState} from 'react'
import {Dices} from 'lucide-react'
import {Dice} from './Dice'
import {Scorecard} from './Scorecard'
import {breakdown} from './Results'
import {bonuses,current,fits,points,score,targets,total,type Game} from './game'

const seenKey='ninefold:tutorial:v1'
export function needsTutorial(){
 try{return !localStorage.getItem(seenKey)}catch{return true}
}
export function markSeen(){
 try{localStorage.setItem(seenKey,'seen')}catch{}
}

// Columns are physical dice. Only dice outside the rack change faces.
const rounds=[
 {goal:'POND',boards:['MEPOSINCD']},
 {goal:'PLANETS',boards:['RAPXOLNID','MAPEULNCB','TAPESLNFH']},
 {goal:'EARTH',boards:['MERXALTCH']}
]
const dice=['RMTDIO','AEIOUS','PBORUD','XEDIOU','OUSABI','LIMONE','NAEIRT','ICFRAE','DBHEAR'].map(s=>[...s])
const initial:Game={seed:'tutorial',dice,board:[...rounds[0].boards[0]],path:[],roll:1,results:[],done:false}

function instruction(word:string,action:string,goal:string){
 if(goal==='POND')return action==='lock'?<>Lock in <b>POND</b> to fill the 4-letter slot.</>:<>Tap <b>{action}</b> to spell POND.</>
 if(goal==='EARTH')return action==='lock'?<>Lock in <b>EARTH</b> to finish the game.</>:<>Tap <b>{action}</b> to spell EARTH.</>
 switch(action){
  case 'inspect':return <>Hold <b>X</b> to see its other faces.</>
  case 'reroll':return word==='PLAN'?<>Keep <b>PLAN</b>. Reroll the other dice.</>:<>You could lock in <b>PLANE</b> now... but let's use your last reroll to try for a longer word.</>
  case 'E':return <>Add <b>E</b> to make PLANE.</>
  case 'T':return <>Add <b>T</b> to make PLANET.</>
  case 'S':return <>Add <b>S</b> for a length bonus.</>
  case 'lock':return <>Lock in <b>PLANETS</b> for 12 points.</>
  default:return <>Start with PLAN. Tap <b>{action}</b>.</>
 }
}

type Props={play:(hz:number)=>void,impact:(force:number)=>void,exit:()=>void,exitLabel:string}
export function Tutorial({play,impact,exit,exitLabel}:Props){
 const [g,set]=useState(initial)
 const [rolling,animate]=useState(false)
 const [inspected,inspect]=useState(false)
 const round=g.results.length
 const {goal,boards}=rounds[Math.min(round,rounds.length-1)]
 const card=targets.map((_,i)=>g.results.find(r=>r.category===i))
 const reward=g.results[round-1]??null
 const word=current(g)
 const action=word==='PLAN'&&g.roll===1?(inspected?'reroll':'inspect'):
  word==='PLANE'&&g.roll===2?'reroll':goal[word.length]??'lock'
 const target=g.board.indexOf(action==='inspect'?'X':action)
 const slot=targets.findIndex((_,i)=>fits(word,i))
 const preview={word,...bonuses(word,g.path.length)}

 function add(i:number){
  if(rolling||i!==target||i<0||action==='inspect')return
  play(420+g.path.length*42)
  set({...g,path:[...g.path,i]})
 }
 function reroll(){
  if(rolling||action!=='reroll')return
  play(250)
  animate(true)
  set({...g,board:[...boards[g.roll]],roll:g.roll+1})
 }
 function lock(){
  if(action!=='lock'||g.done||rolling||slot<0||card[slot])return
  play(840)
  const results=[...g.results,{...preview,category:slot,roll:g.roll}]
  const next=rounds[round+1]
  if(next){
   animate(true)
   inspect(false)
   set({...initial,board:[...next.boards[0]],results})
  }else{
   set({...g,results,done:true})
   markSeen()
  }
 }
 useEffect(()=>{
  if(g.done||rolling)return
  function key(e:KeyboardEvent){
   if(e.defaultPrevented||e.repeat||e.ctrlKey||e.altKey||e.metaKey||e.isComposing)return
   if(e.key==='Enter'){
    if(e.target instanceof HTMLButtonElement)return
    e.preventDefault()
    if(action==='reroll')reroll()
    if(action==='lock')lock()
   }else if(action==='inspect'&&e.key==='?')inspect(true)
   else if(e.key.toUpperCase()===action)add(target)
  }
  window.addEventListener('keydown',key)
  return ()=>window.removeEventListener('keydown',key)
 })
 return <main className="lesson" data-intro={round===0&&!word} data-scoring={round===0&&word.length>0&&word.length<4}>
  <header><div className="brand"><h1>Nine<span>fold</span></h1></div>
   <div className="puzzle"><b>Tutorial</b><span>{g.done?'Total':'Round '+(round+1)+'/3'} · {total(g)} pts</span></div>
   {!g.done&&<button className="leave" onClick={exit}>Skip tutorial</button>}
  </header>
  <Scorecard card={card} slot={slot} reward={reward}/>
  {g.done?<div className="lesson-end" role="status">
   <h2>Nice work!</h2>
   <b>{g.results.map(points).join(' + ')} = {total(g)} points</b>
   <p>Three rounds, one word per round. Fill each slot once, in any order.</p>
   <p>After two rerolls, you can skip a category for zero points.</p>
   <p>Use all nine dice <b>in one word</b> for 5 extra points.</p>
   <button autoFocus className="gold" onClick={exit}>{exitLabel}</button>
  </div>:<>
   <div className="lesson-tip" role="status" aria-atomic="true">
    {rolling?'Rolling…':<>
     {round===0&&!word&&<span>Three rounds. Fill one slot per round, in any order.</span>}
     {round===1&&word.length<4&&<span>POND took the 4-letter slot. Build a longer word.</span>}
     {round===2&&word.length<5&&<span>Only the 5-letter slot is left.</span>}
     {round===0&&word.length>0&&word.length<4&&<span>The small number on each die shows its points.</span>}
     <div>{instruction(word,action,goal)}</div>
     {action==='inspect'&&<button onClick={()=>inspect(true)}>Show faces</button>}
    </>}
   </div>
   <Dice key={round} g={g} rolling={rolling} finish={()=>animate(false)} impact={impact} spell={add} reorder={()=>{}}
    guide={{target,inspect:action==='inspect'?()=>inspect(true):undefined,preview:inspected&&g.roll===1?g.board.indexOf('X'):null}}/>
   <div className="entry">
    <div className="rack"><span className="sr">{word}</span></div>
    <span className="bonus" aria-live="polite">
     {preview.lengthBonus>0?breakdown(preview):round!==0?null:word.length===1?`${word} is worth ${score(word)} points`:
      word.length>1&&word.length<=4?`${Array.from(word,score).join(' + ')} = ${score(word)} points`:null}
    </span>
    <div className="actions">
     {g.roll<3?<button className="reroll" disabled={rolling||action!=='reroll'} onClick={reroll}>
      <Dices size={18}/>Reroll<span className="pips"><i/><i className={g.roll===2?'spent':''}/></span>
     </button>:<button className="skip" disabled>Skip round</button>}
     <button className="submit" disabled={action!=='lock'} onClick={lock}>
      {slot<0?'Submit':card[slot]?'Slot filled':'Lock in · '+points(preview)}
     </button>
    </div>
   </div>
  </>}
 </main>
}
