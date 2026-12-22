import {useEffect,useState} from 'react'
import {Dices} from 'lucide-react'
import {Dice} from './Dice'
import {Scorecard} from './Scorecard'
import {breakdown} from './Results'
import {bonuses,current,fits,points,score,targets,type Game,type Result} from './game'

const seenKey='ninefold:tutorial:v1'
export function needsTutorial(){
 try{return !localStorage.getItem(seenKey)}catch{return true}
}
export function markSeen(){
 try{localStorage.setItem(seenKey,'seen')}catch{}
}

// Columns are physical dice. Only dice outside the rack change faces.
const boards=['RAPXOLNID','MAPEULNCB','TAPESLNFH']
const dice=['RMTDIO','AEIOUS','PBORUD','XEDIOU','OUSABI','LIMONE','NAEIRT','ICFRAE','DBHEAR'].map(s=>[...s])
const initial:Game={seed:'tutorial',dice,board:[...boards[0]],path:[],roll:1,results:[],done:false}

function instruction(word:string,action:string){
 switch(action){
  case 'inspect':return <>Hold <b>X</b> to see its other faces.</>
  case 'reroll':return word==='PLAN'?<>Keep <b>PLAN</b>. Reroll the other dice.</>:<>You could lock in <b>PLANE</b> now. Use your last reroll to try for a longer word.</>
  case 'E':return <>Add <b>E</b> to make PLANE.</>
  case 'T':return <>Add <b>T</b> to make PLANET.</>
  case 'S':return <>Add <b>S</b> for a length bonus.</>
  case 'lock':return <>Lock in <b>PLANETS</b> for 12 points.</>
  default:return <>Tap <b>{action}</b> to spell PLAN.</>
 }
}

type Props={play:(hz:number)=>void,impact:(force:number)=>void,exit:()=>void,exitLabel:string}
export function Tutorial({play,impact,exit,exitLabel}:Props){
 const [g,set]=useState(initial)
 const [rolling,animate]=useState(false)
 const [inspected,inspect]=useState(false)
 const [result,finish]=useState<Result|null>(null)
 const word=current(g)
 const action=word==='PLAN'&&g.roll===1?(inspected?'reroll':'inspect'):
  word==='PLANE'&&g.roll===2?'reroll':'PLANETS'[word.length]??'lock'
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
  if(action!=='lock'||result)return
  play(840)
  finish({...preview,category:slot,roll:g.roll})
  markSeen()
 }
 useEffect(()=>{
  if(result||rolling)return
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
 return <main className="lesson" data-intro={word.length===0} data-scoring={word.length>0&&word.length<4}>
  <header><div className="brand"><h1>Nine<span>fold</span></h1></div>
   <div className="puzzle"><b>Tutorial</b></div>
   {!result&&<button className="leave" onClick={exit}>Skip tutorial</button>}
  </header>
  <Scorecard card={[undefined,undefined,result??undefined]} slot={slot} reward={result}/>
  {result?<div className="lesson-end" role="status">
   <h2>Nice work!</h2>
   <b>{breakdown(result)} = {points(result)} points</b>
   <p>Fill all three categories. Your scores add up.</p>
   <p>After two rerolls, you can skip a category for zero points.</p>
   <p>Use all nine dice <b>in one word</b> for 5 extra points.</p>
   <button autoFocus className="gold" onClick={exit}>{exitLabel}</button>
  </div>:<>
   <div className="lesson-tip" role="status" aria-atomic="true">
    {rolling?'Rolling…':<>
     {!word&&<span>Make three words in any order.</span>}
     {word.length>0&&word.length<4&&<span>The small number on each die shows its points.</span>}
     <div>{instruction(word,action)}</div>
     {action==='inspect'&&<button onClick={()=>inspect(true)}>Show faces</button>}
    </>}
   </div>
   <Dice g={g} rolling={rolling} finish={()=>animate(false)} impact={impact} spell={add} reorder={()=>{}}
    guide={{target,inspect:action==='inspect'?()=>inspect(true):undefined,preview:inspected&&g.roll===1?g.board.indexOf('X'):null}}/>
   <div className="entry">
    <div className="rack"><span className="sr">{word}</span></div>
    <span className="bonus" aria-live="polite">
     {preview.lengthBonus>0?breakdown(preview):word.length===1?`${word} is worth ${score(word)} points`:
      word.length>1&&word.length<=4?`${Array.from(word,score).join(' + ')} = ${score(word)} points`:null}
    </span>
    <div className="actions">
     {g.roll<3?<button className="reroll" disabled={rolling||action!=='reroll'} onClick={reroll}>
      <Dices size={18}/>Reroll<span className="pips"><i/><i className={g.roll===2?'spent':''}/></span>
     </button>:<button className="skip" disabled>Skip round</button>}
     <button className="submit" disabled={action!=='lock'} onClick={lock}>
      {slot<0?'Submit':'Lock in · '+points(preview)}
     </button>
    </div>
   </div>
  </>}
 </main>
}
