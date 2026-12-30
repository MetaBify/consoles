from playwright.sync_api import sync_playwright
from pathlib import Path
with sync_playwright() as pw:
 b=pw.chromium.launch(channel='msedge')
 p=b.new_page(viewport=dict(width=880,height=495))
 errors=[]
 p.on('pageerror',lambda e: errors.append(str(e)))
 p.context.set_offline(True)
 p.add_init_script("window.pads=[];navigator.getGamepads=()=>pads")
 p.goto(Path('outputs/index.html').resolve().as_uri())
 def key(*ks):
  for k in ks:p.keyboard.press(k)
 key('Enter','Enter')
 p.wait_for_timeout(2200)
 for width,height in [(880,495),(390,844),(360,640),(844,390),(1366,768),(1920,1080),(3840,2160),(768,1024),(320,568),(2560,1080)]:
  p.set_viewport_size(dict(width=width,height=height))
  p.wait_for_timeout(430)
  print(width,p.evaluate("""()=>{
  const keys=['#bar','.tile.hot','#caption','#hero','#progress','#hints']
  let r=keys.map(k=>document.querySelector(k).getBoundingClientRect()),bad=[]
  r.forEach((v,i)=>{if(v.left<0||v.right>innerWidth||v.bottom>innerHeight)bad.push(keys[i])
  r.slice(0,i).forEach((a,j)=>{if(a.left<v.right&&a.right>v.left&&a.bottom>v.top&&a.top<v.bottom)bad.push(keys[i]+keys[j])})})
  return [bad,r[1].x,r[1].width]
  }"""),flush=True)
  if width in (880,390,844):p.screenshot(path='work/test'+str(width)+'.png')
 p.set_viewport_size(dict(width=1280,height=720))
 key('ArrowRight','ArrowDown','ArrowRight','Enter')
 assert p.inner_text('.box h2')=='Options'
 key('Escape','ArrowRight','Enter');assert p.inner_text('.box h2')=='Trophies'
 key('Escape','ArrowUp','ArrowUp','ArrowRight','ArrowRight','ArrowRight','Enter')
 assert p.inner_text('.prefs h2')=='Settings'
 key('Enter')
 p.wait_for_function('!!document.fullscreenElement',timeout=3000)
 key('Enter')
 p.wait_for_function('!document.fullscreenElement',timeout=3000)
 key('Escape','ArrowDown','m','ArrowRight','Enter')
 assert p.locator('.grid button').count()==16
 for j in range(16):
  if j:key('m','ArrowRight','Enter')
  p.locator('.grid button').nth(j).evaluate('b=>b.click()')
  assert p.evaluate('recent[0]===list['+str(j)+']')
  assert p.inner_text('#actions button:first-child')=='Play Game'
  key('ArrowDown','ArrowRight','ArrowRight','Enter')
  assert p.locator('.record').count()==5
  key('Escape')
 key('m','ArrowUp')
 assert p.evaluate("cursor===11")
 p.wait_for_timeout(500);p.screenshot(path='work/center.png')
 key('ArrowDown','Escape')
 for kind in ['Xbox','DualShock 4 054c']:
  p.evaluate('name=>pads=[{index:0,id:name,buttons:[],axes:[0,0],mapping:"standard"}]',kind)
  for i in [5,4,9,1]:
   p.evaluate('i=>pads[0].buttons[i]={pressed:true}',i);p.wait_for_timeout(115);p.evaluate('pads[0].buttons=[]');p.wait_for_timeout(95)
   if i==5:assert p.evaluate('tab')==1
   if i==9:assert p.evaluate('panel')=='Control Center'
  p.evaluate('pads=[]');p.wait_for_timeout(100)
 print('checked all games',errors)
 assert not errors
