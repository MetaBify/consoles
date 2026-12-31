exec(open('work/audit.py').read().split(" key('Enter','Enter')")[0]+"""
 p.set_default_timeout(3500)
 key('Enter','Enter','Enter')
 p.wait_for_timeout(300)  # let the password dialog mount before sending pad presses
 p.evaluate("pads=[{index:0,id:'DualShock 4 054c',buttons:[],axes:[0,0],mapping:'standard'}]")
 for i in [12,12,0,12,12,15,0,14,0,14,0,13,13,13,13,0]:
  p.evaluate('i=>pads[0].buttons[i]={pressed:true}',i)
  p.wait_for_timeout(65)
  p.evaluate('pads[0].buttons=[]')
  p.wait_for_timeout(55)
  print(i,p.evaluate("[$('.unlock .sel')?.innerText,$('.unlock input')?.value]"))
 assert p.evaluate("unlocked&&panel==='Launch'"),p.inner_text('.unlock')
 key('Escape')
 p.wait_for_function('playingMusic?.source.currentTime>0.15')
 print(p.evaluate('readyTracks.size'))
 key('ArrowRight','ArrowRight','ArrowLeft')
 p.wait_for_function('playingMusic?.id===1&&playingMusic.source.currentTime>0.1')
 for i in range(16):
  p.evaluate('i=>{show("Game Library");cursor=options.indexOf(i);activate()}',i)
  p.wait_for_function('i=>playingMusic?.id===i&&playingMusic.source.currentTime>0.04',arg=i)
  assert p.locator('.hot').count()==1
  assert p.locator('#actions button').count()==2
 assert not errors,errors
 print('passed')
""")
