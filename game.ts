import raw from 'an-array-of-english-words/index.json?raw'
const words = new Set<string>(JSON.parse(raw))
const bag='AAAAAAAAABBCCDDDDEEEEEEEEEEEEFFGGGHHIIIIIIIIIJKLLLLMMNNNNNNOOOOOOOOPPQRRRRRRSSSSTTTTTTUUUUVVWWXYYZ'
const values = [1,3,3,2,1,4,2,4,1,8,5,1,3,1,1,3,10,1,1,1,1,4,4,8,4,10]
export const score=(word:string)=>Array.from(word).reduce((n,c)=>n+values[c.toUpperCase().charCodeAt(0)-65],0)
export const valid=(word:string)=>word.length>=3 && words.has(word.toLowerCase())
export function extend(path:number[],i:number){
 return path.includes(i)?path.filter(j=>j!==i):[...path,i]
}
export const targets=[4,5,6]
export const fits=(word:string,r:number)=>r===2?word.length>=6:word.length===targets[r]
// One representative per set of tiles. Qu occupies one die but counts as two letters.
const signatures=new Map<string,string>()
for(const w of words)if(w.length>=4&&!/q(?!u)/.test(w)){
 const tiles=w.replaceAll('qu','q')
 if(tiles.length>9)continue
 const key=[...tiles].sort().join('')
 if(!signatures.has(key))signatures.set(key,w)
}
export function playable(board:string[],r:number){
 const letters=board.map(c=>c[0].toLowerCase()).sort()
 function search(i:number,s:string,n:number):boolean{
  if(n===targets[r]||(r===2&&n>6)){
   // Preserve the original seeded roll selection, including its ten-letter limit.
   if(n<=10&&signatures.has(s))return true
   if(r!==2)return false
  }
  if(n>targets[r]&&r!==2)return false
  for(let j=i;j<letters.length;j++){
   if(j>i&&letters[j]===letters[j-1])continue
   if(search(j+1,s+letters[j],n+(letters[j]==='q'?2:1)))return true
  }
  return false
 }
 return search(0,'',0)
}
const ready=(board:string[])=>targets.every((_,i)=>playable(board,i))
export type Result={lengthBonus?:number,ninefold?:number,category:number,word:string,roll:number}
export type Game={seed:string,roll:number,board:string[],previousBoards?:string[],dice:string[][],path:number[],results:Result[],done:boolean}
const boardKey=(board:string[])=>board.map(c=>c[0]).join('')
function random(seed:string){
 let state=2166136261
 for(const c of seed)state=Math.imul(state^c.charCodeAt(0),16777619)
 return (limit:number)=>{
  state=(Math.imul(state,1664525)+1013904223)>>>0
  return Math.floor(state/4294967296*limit)
 }
}
function begin(seed:string,results:Result[]):Game{
 const r=results.length,pick=random(seed+'|round'+r)
 const draw=()=>{const c=bag[pick(bag.length)];return c==='Q'?'Qu':c}
 let board:string[]
 do{board=Array.from({length:9},draw)}while(!ready(board))
 const dice=board.map(c=>{
  const faces=[c]
  while(faces.length<6){
   const next=draw()
   if(!faces.includes(next))faces.splice(pick(faces.length+1),0,next)
  }
  return faces
 })
 return {seed,results,dice,board,path:[],roll:1,done:false}
}
export function roll(seed:string,g?:Game):Game{
 if(!g)return begin(seed,[])
 if(g.done||g.roll===3||g.path.length===9)return g
 const pick=random(seed+'|round'+g.results.length+'|'+g.roll)
 // Draw the same candidate for everyone before applying individual holds.
 // A hold may trade a guaranteed solution for a chance at a higher score.
 for(let k=0;k<128;k++){
  const candidate=g.dice.map(faces=>faces[pick(6)])
  if(ready(candidate)||k===127){
   const board=candidate.map((face,i)=>g.path.includes(i)?g.board[i]:face)
   // Save the board being replaced, including the actual faces kept by the player.
   const previousBoards=[...(g.previousBoards??[]),boardKey(g.board)]
   return {...g,board,previousBoards,roll:g.roll+1}
  }
 }
 return {...g,roll:g.roll+1}
}
export const current=(g:Game)=>g.path.map(i=>g.board[i]).join('').toUpperCase()
export function advance(g:Game,pass?:number){
 if(g.done)return g
 const word=pass!==undefined?'':current(g)
 const category=pass??targets.findIndex((_,i)=>fits(word,i))
 if(!(category in targets)||g.results.some(r=>r.category===category))return g
 if(pass!==undefined?g.roll!==3:!valid(word))return g
 const results=[...g.results,{category,word,roll:g.roll,...bonuses(word,pass===undefined?g.path.length:0)}]
 return results.length===3?{...g,done:true,results}:roll(g.seed,{...g,results,path:[],roll:0})
}
export function bonuses(word:string,dice:number){
 return {lengthBonus:word.length>=9?15:word.length===8?8:word.length===7?3:0,ninefold:dice===9?5:0}
}
export function points(r:Pick<Result,'word'|'lengthBonus'|'ninefold'>){
 return score(r.word)+(r.lengthBonus??0)+(r.ninefold??0)
}
export const total=(g:Game)=>g.results.reduce((sum,r)=>sum+points(r),0)
type Longest={word:string,round:number,roll:number,found:boolean,partial:boolean}
export function longestWord(g:Game):Longest|undefined{
 if(!g.done)return
 const boards=[...(g.previousBoards??[]),boardKey(g.board)]
 // Old saves only contain the last board. Align recorded rolls from the end.
 const missing=g.results.reduce((sum,r)=>sum+r.roll,0)-boards.length
 let index=-missing
 let best:Longest|undefined
 for(const [round,result] of g.results.entries()){
  for(let roll=1;roll<=result.roll;roll++){
   const board=boards[index++]
   if(!board)continue
   const tiles=[...board.toLowerCase()].sort()
   // At most 511 nonempty subsets per board. Never mix tiles across rolls.
   for(let mask=1;mask<1<<tiles.length;mask++){
    let key=''
    for(let i=0;i<tiles.length;i++)if(mask&(1<<i))key+=tiles[i]
    const candidate=signatures.get(key)
    if(!candidate||candidate.length<=(best?.word.length??0))continue
    best={word:candidate.toUpperCase(),round:round+1,roll,found:false,partial:missing>0}
   }
  }
  // Prefer the player's own word on a tie, including alternate anagrams.
  if(result.word&&result.word.length>=(best?.word.length??0)){
   best={word:result.word,round:round+1,roll:result.roll,found:true,partial:missing>0}
  }
 }
 return best
}
export function share(g:Game,label:string,streak=0){
 const rows=[...g.results].sort((a,b)=>a.category-b.category).map(r=>{
  const squares=r.word?'🟩'.repeat(r.roll)+'⬜'.repeat(3-r.roll):'❌⬜⬜'
  return (r.category===2?'6+':targets[r.category])+'  '+squares+'  '+points(r)+' pts'
 })
 return ['🎲 Ninefold '+label,'',...rows,'','🏆 '+total(g)+' points',
 ...(g.results.some(r=>r.ninefold)?['✨ Ninefold!']:[]),...(streak?['🔥 '+streak+' day'+(streak===1?'':'s')]:[]),'https://ninefold.malcolmcrum.com/'].join('\n')
}
