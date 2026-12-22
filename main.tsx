import {Tutorial,needsTutorial,markSeen} from './Tutorial'
import {Scorecard} from './Scorecard'
import {Results,breakdown} from './Results'
import {points,bonuses} from './game'
import {streakDays} from './stats'
import {useState,useRef,useEffect} from 'react'
import {createRoot} from 'react-dom/client'
import {Trophy,Menu,Volume2,VolumeX,Dices,X,RefreshCw,Share2} from 'lucide-react'
import {roll,extend,score,share,advance,total,targets,fits,type Game} from './game'
import '@fontsource/fredoka/latin-700.css'
import '@fontsource/nunito/latin-800.css'
import '@fontsource/nunito/latin-900.css'
import './style.css'
import dictionary from 'an-array-of-english-words/license?raw'
import fredoka from '@fontsource/fredoka/LICENSE?raw'
import nunito from '@fontsource/nunito/LICENSE?raw'
const debug=new URLSearchParams(location.search).has('debug')
const randomSeed=()=>Math.random().toString(36).slice(2,10)
const showSeeds=debug||import.meta.env.DEV||import.meta.env.VITE_PRACTICE==='true'
import {day,prefix,history,summarize,awards} from './stats'
const key=(seed:string)=>prefix+seed
function restore(seed:string):Game{
 try{const data=localStorage.getItem(key(seed));if(data)return JSON.parse(data)}catch{}
 return roll(seed)
}
let audio:AudioContext|undefined
import {Dice} from './Dice'
function App(){
 const [tutorial,teach]=useState(()=>!debug&&needsTutorial())
 const [date,setDate]=useState(()=>day()),[g,set]=useState(()=>debug?roll(randomSeed()):restore(date))
 const [sound,mute]=useState(true),[error,msg]=useState(''),[warning,warn]=useState(false)
 const [panel,open]=useState(''),[draft,edit]=useState(''),[copy,status]=useState('')
 const [skip,choose]=useState<number|null>(null)
 const dialog=useRef<HTMLDialogElement>(null)
 const {board,path,done,seed}=g
 const word=path.map(i=>board[i]).join('').toUpperCase()
 const [reward,celebrate]=useState<Game['results'][number]|null>(null)
 useEffect(()=>{
  if(!reward)return
  const timeout=setTimeout(()=>celebrate(null),1550)
  return ()=>clearTimeout(timeout)
 },[reward])
 const [badges,showBadges]=useState<string[]>([])
 const tabs=['How to play','Daily stats','Sound']
 const menu=tabs.includes(panel)
 const stats=panel==='Daily stats'?summarize(history(date,true)):null
 const completed=done&&seed===date?[...history(date),g]:null
 const streak=completed?streakDays(completed,date):0
 const preview={word,...bonuses(word,path.length)}
 const round=g.results.length
 const slot=targets.findIndex((_,i)=>fits(word,i))
 const card=targets.map((_,i)=>g.results.find(r=>r.category===i))
 const names=['4','5','6+']
 const label=seed===date?'#'+(1+Math.floor((Date.parse(date)-Date.UTC(2025,0,1))/86400000)):'· Practice'
 const [rolling,animate]=useState(!g.done&&g.roll===1&&!path.length)
 const canRoll=!done&&g.roll<3
 useEffect(()=>{
  if(tutorial||seed!==date)return
  try{localStorage.setItem(key(seed),JSON.stringify(g))}catch{warn(true)}
 },[g,date,tutorial])
 useEffect(()=>{
  function refresh(){
   const today=day()
   if(date===today)return
   if(seed===date||seed===today){
    const fresh=restore(today)
    celebrate(null);showBadges([]);set(fresh);msg('');status('');open('')
    animate(!fresh.done&&fresh.roll===1&&!fresh.path.length)
   }
   setDate(today)
  }
  const timer=setInterval(refresh,1000)
  window.addEventListener('focus',refresh)
  document.addEventListener('visibilitychange',refresh)
  return ()=>{clearInterval(timer);window.removeEventListener('focus',refresh);document.removeEventListener('visibilitychange',refresh)}
 },[date,seed])
 useEffect(()=>{if(panel)dialog.current?.showModal();else dialog.current?.close()},[panel])
 function impact(force:number){
  if(!audio||!sound)return
  const ctx=audio,buf=ctx.createBuffer(1,Math.floor(ctx.sampleRate*.068),ctx.sampleRate)
  const data=buf.getChannelData(0),tone=550+Math.random()*600
  for(let i=0;i<data.length;i++){
   const t=i/ctx.sampleRate
   data[i]=Math.min(force/130,1)*(.32*(Math.random()-.5)*Math.exp(-t*220)+.14*Math.sin(t*tone*6.28)*Math.exp(-t*100)+.08*Math.sin(t*1440)*Math.exp(-t*70))
  }
  const src=ctx.createBufferSource();src.buffer=buf;src.connect(ctx.destination);src.start()
 }
 function play(hz:number){
  if(!sound||!window.AudioContext)return
  audio??=new AudioContext()
  if(audio.state==='suspended')void audio.resume()
  impact(hz===250?115:70)
  navigator.vibrate?.(8)
 }
 function spell(i:number){
  msg('');play(420+path.length*42)
  set({...g,path:extend(path,i)})
 }
 function submit(pass?:number){
  const next=advance(g,pass)
  if(next===g){msg(slot<0?'Need 4+ letters':card[slot]?'Already scored':'Word not found');play(170);return}
  if(next.done){
   const wins=seed===date?awards(next,summarize(history(date))):[]
   if(next.results.some(r=>r.ninefold))wins.unshift('Ninefold! All nine dice')
   if(next.results.every(r=>r.word&&r.roll===1))wins.push('First throw')
   if(next.results.some(r=>points(r)>=25))wins.push('Against the odds')
   if(seed===date&&streakDays([...history(date),next],date)===7)wins.push('On a roll')
   showBadges(wins)
  }
  if(pass===undefined){
   const rect=document.querySelector('.rack')!.getBoundingClientRect()
   const target=document.querySelectorAll('.card>div')[slot].getBoundingClientRect()
   celebrate(next.results[round]);play(840)
   if(sound)navigator.vibrate?.(22)
   if(!matchMedia('(prefers-reduced-motion: reduce)').matches){
    requestAnimationFrame(()=>{
     const dest=next.done?document.querySelectorAll('.line')[slot]?.getBoundingClientRect():target
     if(!dest)return
     const el=document.createElement('div')
     el.className='flight'+(preview.ninefold?' jackpot':'')
     el.textContent=preview.ninefold?'★ NINEFOLD ★':word
     el.setAttribute('aria-hidden','true')
     document.body.appendChild(el)
     const pos=(r:DOMRect)=>'translate('+(r.left+r.width/2)+'px,'+(r.top+r.height/2)+'px) translate(-50%,-50%)'
     const anim=el.animate([{transform:pos(rect)},{transform:pos(dest)+' scale(.72)',offset:.83},{transform:pos(dest)+' scale(.5)',opacity:0}],{duration:560,easing:'ease-in-out'})
     anim.onfinish=()=>el.remove()
    })
   }
  }
  else celebrate(null)
  msg('');open('');animate(!next.done);set(next)
 }
 const typedQu=useRef<number[]|null>(null)
 useEffect(()=>{
  if(tutorial||panel||rolling||done){typedQu.current=null;return}
  function keyDown(e:KeyboardEvent){
   if(e.defaultPrevented||e.metaKey||e.ctrlKey||e.altKey||e.isComposing)return
   const target=e.target
   if(target instanceof HTMLElement&&(target.isContentEditable||target.closest('input,textarea,select,dialog')))return
   if(e.key==='Enter'&&target instanceof HTMLButtonElement)return
   const letter=e.key.toUpperCase()
   if(!/^[a-z]$/i.test(e.key)&&!['Enter','Backspace','Escape'].includes(e.key))return
   e.preventDefault()
   if(e.repeat&&e.key!=='Backspace')return
   const afterQu=typedQu.current===path
   typedQu.current=null
   if(e.key==='Enter'){if(path.length)submit();return}
   if(target instanceof HTMLButtonElement)target.blur()
   if(e.key==='Escape'||e.key==='Backspace'){
    msg('');set({...g,path:e.key==='Escape'?[]:path.slice(0,-1)})
    return
   }
   if(afterQu&&letter==='U')return
   const i=board.findIndex((face,j)=>face[0]===letter&&!path.includes(j))
   if(i<0){msg('No '+letter+' available');return}
   const next=extend(path,i)
   if(letter==='Q')typedQu.current=next
   msg('');play(420+path.length*42);set({...g,path:next})
  }
  window.addEventListener('keydown',keyDown)
  return ()=>window.removeEventListener('keydown',keyDown)
 })
 function start(s:string){
  if(!s.trim())return
  if(debug&&s===date){location.assign("/");return}
  showBadges([]);celebrate(null);animate(s!==date);set(s===date?restore(date):roll(s.trim()));msg('');status('');open('')
 }
 async function send(){
  const text=share(g,label,streak)
  try{
   if(navigator.share)await navigator.share({text})
   else {await navigator.clipboard.writeText(text);status('Copied!')}
  }catch(e){if((e as Error).name!=='AbortError')open('Copy result')}
 }
 if(tutorial)return <Tutorial play={play} impact={impact} exit={()=>{markSeen();teach(false)}}
  exitLabel={seed!==date?'Back to practice':done?'View results':round||path.length||g.roll>1?'Continue game':"Play today’s game"}/>
 return <main>
 <header><div className="brand">
 <h1 style={{visibility:reward?'hidden':'visible'}}>Nine<span>fold</span></h1>
 {reward&&<div className="reward" key={round} role="status">
 <strong>{reward.word}</strong><span>+{points(reward)} pts</span>
 </div>}
 </div>
 <div className="puzzle"><b>{seed===date?'Daily '+label:'Practice'}</b>
 <span>{done?'Final score':'Round '+(round+1)+'/3'} · {total(g)} pts</span></div>
 <button className="circle" aria-label="Menu" aria-haspopup="dialog" onClick={()=>open('How to play')}><Menu/></button></header>
 {!done&&<Scorecard card={card} slot={slot} reward={reward}/>}
 {error&&<div className="notice" role="alert">{error}</div>}
 {!done&&<Dice impact={impact} reorder={path=>{msg('');set({...g,path})}} key={seed} g={g} spell={spell} rolling={rolling} finish={()=>animate(false)}/>}
 {done?<><Results g={g} stats={completed?summarize(completed):null} streak={streak} badges={badges}/>
 <button className="gold" onClick={send}><Share2/>{copy||'Share result'}</button></>:<>
 <div inert={rolling} className="entry" aria-live="polite">
 <div className="rack">{word?<span className="sr">{word}</span>:null}</div>
 {preview.lengthBonus>0&&!card[2]&&<span className={'bonus '+(preview.ninefold?'all':'')}>{breakdown(preview)}</span>}
 <div className="actions">
 {canRoll&&<button aria-label={'Reroll, '+(3-g.roll)+' remaining'} className="reroll"  disabled={rolling||path.length===9} onClick={()=>{msg('');play(250);animate(true);set(roll(seed,g))}}><Dices size={18}/> Reroll <span className="pips" aria-hidden="true"><i/><i className={g.roll===2?'spent':''}/></span></button>}
 {!canRoll&&<button className="skip" disabled={rolling} onClick={()=>{choose(null);open('Skip round?')}}>Skip round</button>}
 {word&&<button aria-label="Clear" onClick={()=>{msg('');set({...g,path:[]})}}><X size={19}/></button>}
 <button className="submit" disabled={rolling||!word} onClick={()=>submit()}>{slot>=0&&!card[slot]?'Lock in · '+points(preview):'Submit'}</button></div>
 </div>
 </>}
 {warning&&<p>Storage unavailable. Progress may be lost.</p>}
 {showSeeds&&<footer inert={rolling}><button onClick={()=>{edit(seed);open('Choose seed')}}>Seed · {seed}</button><button onClick={()=>start(randomSeed())}><RefreshCw size={14}/> New seed</button>{debug&&<a href="/">Back to daily</a>}</footer>}
 <dialog ref={dialog} onCancel={()=>open('')}><button className="close" aria-label="Close" onClick={()=>open('')}><X/></button><h2>{menu?'Menu':panel}</h2>
 {menu&&<nav className="tabs" aria-label="Game menu">{tabs.map(t=><button key={t} aria-pressed={panel===t} onClick={()=>open(t)}>{t==='Daily stats'?'Stats':t}</button>)}</nav>}

 {panel==='Sound'?<button className="sound" aria-pressed={!sound} onClick={()=>mute(!sound)}>
 {sound?<Volume2/>:<VolumeX/>} Mute <span>{sound?'Off':'On'}</span></button>:stats?<><div className="metrics">{[['High score',stats.count?stats.high:'—'],['Played',stats.count],['Average',stats.average]].map(([title,value])=><div key={title}><b>{value}</b>{title}</div>)}</div>
 <h3>Best words</h3>
 {stats.best.map((w,i)=><div className="best" key={i}><span>{names[i]} letters</span><b>{w||'—'}</b><span>{w?stats.bestPoints[i]+' pts':'—'}</span></div>)}
 <p className="fine">Completed daily games on this browser. The next puzzle starts at midnight in your local time.</p></>:panel==='Skip round?'?<><p>Choose one open category to cross out for 0 points. You can’t use it again this game.</p>
 <div className="passes">{card.map((r,i)=>!r&&<button key={i} aria-pressed={skip===i} onClick={()=>choose(i)}>{names[i]} letters</button>)}
 <button className="submit" disabled={skip===null} onClick={()=>skip!==null&&submit(skip)}>{skip===null?'Cross out category':'Cross out '+names[skip]+' letters'}</button>
 <button onClick={()=>open('')}>Cancel</button></div></>:panel==='How to play'?<>
 <button className="sound" onClick={()=>{open('');teach(true)}}><RefreshCw size={18}/>Replay tutorial</button>
 <p>Play three rounds. Lock in one word per round. Fill each slot once, in any order. Use <b>4 letters</b>, <b>5 letters</b> and <b>6 or more letters</b>. Your three scores add up.</p>
 <p>Tap dice or type a word. Tap a chosen die to return it. Drag letters to reorder them. Backspace removes the last die.</p>
 <p>Hold a die to see its other faces. With a keyboard, focus the die and hold <b>?</b>.</p>
 <p>Tap <b>Reroll</b> to roll the unused dice. You can do this twice per round.</p>
 <p>The small number on each die shows its points. Add the points on the dice in your word.</p>
 <p>Earn 3 extra points for 7 letters, 8 for 8 letters and 15 for 9 or more. Use all nine dice <b>in one word</b> for another 5 points.</p>
 <p>Tap <b>Lock in</b> or press Enter to score your word.</p>
 <p>After the last roll, you can use <b>Skip round</b> to cross out one category for zero points.</p>
 <p>Share your results after three rounds. A new daily game starts at local midnight.</p>
 <p>{debug?<a href="/">Back to daily</a>:<><a href="?debug">Debug mode</a> · Try new seeds without changing your daily score.</>}</p>
 <p><a style={{color:"#ffda76"}} href="/privacy.html">Privacy</a> · <a href="/notices.txt" style={{color:"#ffda76"}}>Licenses</a></p><details><summary>Dictionary and font licenses</summary><pre>{dictionary+fredoka+nunito}</pre></details></>:panel==='Choose seed'?<form onSubmit={e=>{e.preventDefault();start(draft.trim())}}><input aria-label="Seed" value={draft} maxLength={32} onChange={e=>edit(e.target.value)}/><button className="submit">Play seed</button><button type="button" onClick={()=>start(date)}>Return to daily</button></form>:<textarea readOnly value={share(g,label,streak)}/>}
 </dialog></main>
}
createRoot(document.getElementById('root')!).render(<App/>)
if(import.meta.env.PROD && 'serviceWorker' in navigator && location.protocol==='https:')navigator.serviceWorker.register('/sw.js').catch(()=>{})

// One anonymous event per online load. Analytics must never block play.
if (import.meta.env.PROD && location.hostname === 'ninefold.malcolmcrum.com'
    && navigator.onLine && navigator.doNotTrack !== '1'
    && !('globalPrivacyControl' in navigator && navigator.globalPrivacyControl)) {
  void fetch('/visit', {
    method: 'POST', credentials: 'omit', referrerPolicy: 'no-referrer',
    cache: 'no-store', redirect: 'error'
  }).catch(() => {})
}
