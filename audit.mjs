import test from 'node:test'
import assert from 'node:assert/strict'
import {registerHooks} from "node:module"
import {readFileSync} from "node:fs"
registerHooks({load(url,ctx,next){
 if(!url.endsWith("?raw"))return next(url,ctx)
 return {format:"module",shortCircuit:true,source:"export default "+JSON.stringify(readFileSync(new URL(url),"utf8"))}
}})
const {roll,playable,advance}=await import('./game.ts')
const list=JSON.parse(readFileSync('node_modules/an-array-of-english-words/index.json'))
const words=list.filter(w=>/^[a-z]{4,10}$/.test(w)&&! /q(?!u)/.test(w)&&w.replaceAll('qu','q').length<=9)
console.log('Dictionary entries',list.length,'usable',words.length)
const freq={},solutions=[0,0,0]
let changed=0,held=0,low=0
const n=3000
for(let i=0;i<n;i++){
 const seed=new Date(Date.UTC(2026,0,1+i)).toISOString().slice(0,10)
 let g=roll(seed)
 assert.deepEqual(g,roll(seed))
 for(let r=0;r<3;r++){
  for(let k=1;k<=3;k++){
   for(const c of g.board)freq[c]=(freq[c]||0)+1
   if(g.board.filter(c=>'AEIOU'.includes(c)).length<2)low++
   for(const j of [0,1,2])if(playable(g.board,j))solutions[j]++
   if(k===3)break
   const free=roll(seed,g)
   const locked=roll(seed,{...g,path:[i%9,(i+3)%9]})
   for(let j=0;j<9;j++){
    assert.ok(g.dice[j].includes(free.board[j]))
    if(locked.path.includes(j))assert.equal(locked.board[j],g.board[j])
    else if(locked.board[j]!==free.board[j])changed++
   }
   if(!playable(locked.board,2))held++
   g=free
  }
  g=advance(g,r)
 }
}
console.log({seeds:n,boards:n*9,solutions,changed,low,held,freq})
assert.equal(changed,0)
