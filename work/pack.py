from pathlib import Path
import shutil
w=Path('work')
out=Path('outputs/art');out.mkdir(exist_ok=True)
ids=[2651280,None,2215430,2322010,2420110,1895880,1245620,553850,1888930,1151640,1817070,1593500,1659420]
for i in range(16):
 def cp(a,b):shutil.copyfile(w/a,out/(str(i)+b))
 cp(f'g{i}-0.jpg','.jpg')
 if i in (1,14):
  cp('g1-4.jpg' if i==1 else 'g14-1.jpg','h.jpg')
  cp('g1-5.jpg' if i==1 else 'g14-2.jpg','l.png')
 elif i>=13:cp(f'g{i}-0.jpg','h.jpg')
 else:
  cp(f'{ids[i]}library_hero.jpg','h.jpg');cp(f'{ids[i]}logo.png','l.png')
s=(w/'react/selector.html').read_text(encoding='utf-8-sig')
s=s[:s.index("document.addEventListener('keydown'")]+s[s.index("document.addEventListener('click'"):]
s=s.replace('function choose(i){','function choose(i){if(i===4&&current===4)return openHome();').replace('if(Math.abs(d)>45)shift(Math.sign(d))',"if(Math.abs(d)>45)action(d>0?'left':'right')").replace('if(t-last<24)','if(document.body.matches(".inside,.still")||t-last<24)').replace('</html>',(w/'react/compiled.html').read_text(encoding='utf-8-sig')+'</html>')
import json,base64
s=s.replace('__FX__',json.dumps({f.stem:base64.b64encode(f.read_bytes()).decode() for f in Path('outputs/sounds').glob('*.mp3')}))
Path('outputs/index.html').write_text(s,encoding='utf8')
for f in ['4l.png','9l.png','13l.png','15l.png','9h.jpg','13h.jpg','15h.jpg']:
 shutil.copyfile(w/f,out/f)
shutil.copyfile(w/'1817070library_600x900.jpg',out/'10.jpg')
for i in [1,14]:
 shutil.copyfile(w/f'hi{i}.jpg',out/f'{i}h.jpg')
