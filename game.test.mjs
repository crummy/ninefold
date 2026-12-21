import test from 'node:test'
import assert from 'node:assert/strict'
import {registerHooks} from "node:module"
import {readFileSync} from "node:fs"
registerHooks({load(url,ctx,next){
 if(!url.endsWith("?raw"))return next(url,ctx)
 return {format:"module",shortCircuit:true,source:"export default "+JSON.stringify(readFileSync(new URL(url),"utf8"))}
}})
const {advance,total,bonuses,points,fits,roll,extend,valid,playable,score,share}=await import("./game.ts")
test('any order, remove and reinsert',()=>{
 assert.deepEqual(extend([8,0],6),[8,0,6])
 assert.deepEqual(extend([8,0,6],0),[8,6])
 assert.deepEqual(extend([8,6],0),[8,6,0])
})
test('dictionary and values',()=>{
 assert.ok(valid('CAT')&&valid('QUIZ')&&!valid('IT')&&!valid('ZZZZZX'))
 assert.equal(score('Qu'),11)
 assert.equal(score('BUZZY'),28)
})
test('fixed dice, target words and passes',()=>{
 for(let n=0;n<60;n++){
  const seed=String(n)
  let g=roll(seed)
  assert.deepEqual(g,roll(seed))
  for(let r=0;r<3;r++){
   for(const i of [0,1,2])assert.ok(playable(g.board,i))
   assert.equal(advance(g,r),g)
   assert.equal(advance(g),g)
   const start=g
   g={...g,path:[2,0]}
   for(let k=0;k<2;k++){
    g=roll(seed,g)
    const free=roll(seed,{...start,roll:k+1,path:[]});g.board.forEach((c,i)=>{if(!g.path.includes(i))assert.equal(c,free.board[i])})
    for(const i of g.path)assert.equal(g.board[i],start.board[i])
    g.board.forEach((c,i)=>assert.ok(start.dice[i].includes(c)&&new Set(g.dice[i]).size===6))
   }
   assert.equal(roll(seed,g),g)
   g=advance(g,r)
   assert.equal(g.dice,start.dice)
   if(!g.done){assert.deepEqual(g.path,[]);assert.equal(g.roll,1);g.board.forEach((c,i)=>assert.ok(start.dice[i].includes(c)))}
  }
  assert.ok(g.done&&total(g)===0)
 }
})
test('targets, score and spoiler-free sharing',()=>{
 let g=roll('cat')
 for(const w of ['FISH','QUEEN','ELEPHANT']){
  const board=w.replace('QU','Q').split('').map(l=>l==='Q'?'Qu':l)
  g=advance({...g,board,path:board.map((_,i)=>i)})
 }
 assert.ok(g.done&&!fits('FISH',1)&&fits('QUEENS',2)&&fits('SEVENTH',2))
 assert.equal(total(g),score('FISHQUEENELEPHANT')+8)
 assert.ok(!share(g,'Daily').includes('FISH'))
})
test('every ordering, repeated categories and passing out of order',()=>{
 const play=(g,word)=>advance({...g,board:[...word],path:[...word].map((_,i)=>i)})
 for(const order of ['012','021','102','120','201','210']){
  let g=roll(order)
  for(const n of order){
   const word=['FISH','HORSE','GARDEN'][Number(n)]
   const dice=g.dice
   g=play(g,word)
   assert.equal(g.dice,dice)
   if(!g.done){assert.deepEqual(g.path,[]);assert.equal(g.roll,1)}
   assert.equal(g.results.at(-1).category,Number(n))
   assert.equal(play(g,word).results.length,g.results.length)
  }
  assert.ok(g.done)
  assert.equal(total(g),score('FISHHORSEGARDEN'))
  assert.ok(share(g,'test').includes('6+  🟩'))
 }
 let g=advance({...roll('pass'),roll:3},2)
 assert.equal(g.results[0].category,2)
 assert.equal(advance({...g,roll:3},2).results.length,1)
 assert.equal(play(g,'GARDEN').results.length,1)
})
test('skip only on the last roll, including last category, preserves points',()=>{
 const game=advance({...roll('skip'),board:[...'FISH'],path:[0,1,2,3]})
 for(const n of [1,2,3]){
  const g={...game,roll:n,path:[1,2]}
  assert.equal(advance(g,0),g)
  const next=advance(g,2)
  if(n<3){assert.equal(next,g);continue}
  assert.equal(next.roll,1)
  assert.deepEqual(next.path,[])
  assert.equal(advance(next,2),next)
  const end=advance({...next,roll:3},1)
  assert.ok(end.done)
  assert.equal(total(end),score('FISH'))
 }
})
test('length vs dice count and legacy scores',()=>{
 for(const [word,n,bonus] of [['GARDEN',6,0],['GARDENS',7,3],['ELEPHANT',8,8],['QUESTIONS',8,15],['ADVENTURE',9,20],['QUESTIONSX',9,20]]){
  assert.equal(points({word,...bonuses(word,n)}),score(word)+bonus)
  assert.equal(points({word}),score(word))
 }
 const g=advance({...roll('all'),board:[...'ADVENTURE'],path:[0,1,2,3,4,5,6,7,8]})
 assert.equal(total(g),score('ADVENTURE')+20)
 assert.ok(share(g,'Daily',3).includes('🔥 3 days'))
 assert.ok(!share(g,'Daily',3).includes('ADVENTURE'))
})
