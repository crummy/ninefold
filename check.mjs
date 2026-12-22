import {chromium} from 'playwright-core'
import assert from 'node:assert/strict'
import words from 'an-array-of-english-words/index.json' with {type:'json'}
const dict=new Set(words)
const browser=await chromium.launch({executablePath:'/usr/bin/chromium',args:['--no-sandbox']})
try{
for(const mobile of [true,false]){
 const page=await browser.newPage({viewport:mobile?{width:390,height:844}:{width:1366,height:768},hasTouch:mobile})
 await page.addInitScript(()=>localStorage.setItem('ninefold:tutorial:v1','seen'))
 page.on('pageerror',console.error)
 await page.route('http://localhost:4173/',route=>route.fulfill({path:'dist/index.html'}));await page.goto('http://localhost:4173/')
 await page.waitForTimeout(2300)
 await page.screenshot({path:'/tmp/'+mobile+'.png'})
 const tiles=page.locator('.die')
 const letters=()=>tiles.evaluateAll(els=>els.map(el=>el.getAttribute('aria-label').split(' ')[0].toLowerCase()))
 assert.equal(await tiles.count(),9)
 const initial=await page.locator('.die').evaluateAll(els=>els.map(el=>el.getAttribute('aria-label').split(' ')[0]))
 const tap=async i=>tiles.nth(i)[mobile?'tap':'click']()
 const box=await tiles.first().boundingBox()
 const pt={x:box.x+box.width/2,y:box.y+box.height/2}
 const touch=await page.context().newCDPSession(page)
 if(mobile)await touch.send('Input.dispatchTouchEvent',{type:'touchStart',touchPoints:[pt]})
 else{await page.mouse.move(pt.x,pt.y);await page.mouse.down()}
 await page.waitForTimeout(600)
 assert.equal(await page.locator('.peek span').count(),5)
 assert.equal(await page.locator(".peek b").count(),0)
 await page.screenshot({path:'/tmp/peek'+mobile+'.png'})
 if(mobile)await touch.send('Input.dispatchTouchEvent',{type:'touchEnd',touchPoints:[]})
 else await page.mouse.up()
 await page.locator('.peek').waitFor({state:'hidden'})
 const r=await tiles.first().boundingBox(),x=r.x+r.width/2,y=r.y+r.height/2
 if(mobile){
 const cd=await page.context().newCDPSession(page)
 for(const [type,touchPoints] of [["touchStart",[{x,y}]],["touchMove",[{x:x+55,y:y+32}]],["touchEnd",[]]])await cd.send("Input.dispatchTouchEvent",{type,touchPoints})
 }else{await page.mouse.move(x,y);await page.mouse.down();await page.mouse.move(x+55,y+32,{steps:6});await page.mouse.up()}
 assert.ok(Math.abs((await tiles.first().boundingBox()).x-r.x)>4)
 assert.equal(await page.locator(".racked").count(),0)
 for(const i of [8,0,6,0])await tap(i)
 const rack=async()=>page.locator(".racked").evaluateAll(els=>els.sort((a,b)=>a.getBoundingClientRect().x-b.getBoundingClientRect().x).map(el=>el.getAttribute("aria-label").split(" ")[0]))
 await page.waitForTimeout(320)
 assert.deepEqual(await rack(),[initial[8],initial[6]])
 await page.screenshot({path:"/tmp/rack"+mobile+".png"})
 const left=await tiles.nth(8).boundingBox(),right=await tiles.nth(6).boundingBox()
 const from={x:left.x+left.width/2,y:left.y+left.height/2},to={x:right.x+right.width/2,y:from.y}
 if(mobile){
  for(const [type,touchPoints] of [['touchStart',[from]],['touchMove',[to]],['touchEnd',[]]])await touch.send('Input.dispatchTouchEvent',{type,touchPoints})
 }else{
  await page.mouse.move(from.x,from.y);await page.mouse.down()
  await page.mouse.move(to.x,to.y,{steps:6});await page.mouse.up()
 }
 await page.waitForTimeout(300)
 assert.deepEqual(await rack(),[initial[6],initial[8]])
 assert.equal(await page.locator('.status').count(),0)
 await page.screenshot({path:'/tmp/reorder'+mobile+'.png'})
 const bar=await page.locator(".rack").boundingBox()
 const pos=await tiles.nth(8).boundingBox()
 assert.ok(pos.y>=bar.y-1&&pos.y+pos.height<=bar.y+bar.height+1)
 assert.equal(await page.locator(".die:not(.racked)").count(),7)
 await page.getByLabel('Clear',{exact:true}).click()
 const first=(await letters())[0]
 await tiles.first()[mobile?'tap':'click']()
 await tiles.nth(1)[mobile?"tap":"click"]()
 assert.equal(await page.locator(".chosen").count(),0)
 const colors=await page.locator(".held .face:first-child").evaluateAll(els=>els.map(el=>getComputedStyle(el).backgroundColor))
 assert.deepEqual(colors,["rgb(255, 207, 89)","rgb(255, 207, 89)"])
 await tiles.nth(1)[mobile?"tap":"click"]()
 assert.equal(await page.locator('.pips i:not(.spent)').count(),2)
 await page.locator('.reroll').click()
 await page.reload()
 await page.waitForTimeout(500)
 assert.equal(await page.locator('.held').count(),1)
 assert.deepEqual(await rack(),[initial[0]])
 await tap(8)
 await page.locator('.racked').first().click()
 assert.equal(await tiles.first().getAttribute('aria-pressed'),'false')
 const saved=await rack()
 assert.equal(await page.locator('.pips i:not(.spent)').count(),1)
 await page.locator('.reroll').click()
 await page.waitForTimeout(2200)
 assert.equal(await page.locator('.held').count(),0)
 assert.deepEqual(await rack(),saved)
 await page.getByLabel('Clear',{exact:true}).click()
 const faces=()=>tiles.evaluateAll(els=>els.map(el=>Array.from(el.querySelectorAll(".face"),face=>face.textContent).sort()))
 const original=await faces()
 for(const target of [6,4,5]){
 await page.locator('.scatter[aria-busy=false]').waitFor()
 assert.deepEqual(await faces(),original)
 assert.equal(await page.locator(".held").count(),0)
 const b=await letters()
 function find(p=[],s=''){
  if((s.length===target||target===6&&s.length>=6)&&dict.has(s))return p
  if(target<6&&s.length>=target)return
  for(let i=0;i<9;i++){
   if(p.includes(i))continue
   const path=find([...p,i],s+b[i]);if(path)return path
  }
 }
 const path=find()
 for(const i of path)await tap(i)
 console.log(await page.locator('.entry').innerText())
 await page.locator('.submit').click({timeout:2000})
 assert.equal(await page.locator('.won').count(),target===5?0:1)
 assert.equal(await page.locator('.reward strong').innerText(),path.map(i=>b[i]).join('').toUpperCase())
 if(target===6){await page.waitForTimeout(380);await page.screenshot({path:'/tmp/win'+mobile+'.png'})}
 }
 await page.reload()
 await page.locator('.result').waitFor()
 assert.equal(await page.locator('.result').count(),1)
 console.log('Passed',mobile)
}
}finally{await browser.close()}
