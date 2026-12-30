const fs=require('fs'),esbuild=require('esbuild')
const old=fs.readFileSync('work/home.txt','utf8')
const icons=[...old.matchAll(/rail\.(?:first|last)Child.innerHTML='(.*)'/g)].map(m=>m[1])
esbuild.buildSync({entryPoints:['work/react/components.jsx'],bundle:true,minify:true,define:{'process.env.NODE_ENV':'"production"'},outfile:'outputs/console-ui.js'})
function between(s,a,b,repl){
 const i=s.indexOf(a),j=s.indexOf(b,i+1)
 if(i<0||j<0)throw Error(a)
 return s.slice(0,i)+repl+'\n'+s.slice(j)
}
let picker=fs.readFileSync('work/picker.html','utf8').replace('<script>','<script src="console-ui.js"></script><script>')
picker=between(picker,"$('article').innerHTML=","$('#status').textContent","consoleUI.picker($('article'),{start,count,current,names,colors,photos})")
let s=between(old," rail.innerHTML="," paint()", " if(!n)pos++")
s=s.replace(" let tiles=all('.tile')",` const marks=${JSON.stringify(icons)}
 const items=tab?media:['Store',...recent,'Game Library']
 consoleUI.rail(rail,{items,selected:pos,media:tab,titles,icons:items.map((_,j)=>tab?appMark(j):marks[j?1:0]),select:j=>{if(j===pos)details();else{pos=j;row=1;paint()}}})
 let tiles=all('.tile')`)
s=between(s," $('#hero').innerHTML="," for(const el of [$('#hero'),$('#progress')])",` consoleUI.hero($('#hero'),{id,title,media:tab,description:id!=null?descriptions[id]:tab?'Media app':'Explore the collection',choose:hubAction})
 if(id==null)$('#progress').replaceChildren()
 stats(id);$('#progress').onclick=()=>hubAction(2)`)
s=s.replace(":[full,...cats]",":[full,...cats]").replace(":cats) ",":[full,...cats]) ").replace(":cats)\n",":[full,...cats])\n").replaceAll("returnIndex=cats.indexOf(v);","returnIndex=cats.indexOf(v)+1;")
s=s.replace("group?[...group.slice(1),'Back']:cats)", "group?[...group.slice(1),'Back']:[full,...cats])")
s=between(s," all('.prefs .items button').forEach"," cursor=Math.min(at",` const host=$('.prefs .items')
 host.replaceChildren()
 consoleUI.settings(host,{items:options,icons:options.map((v,j)=>v==='Back'?'M20 12H4m7-7-7 7 7 7':v===full?'M9 3H3v6M15 3h6v6M3 15v6h6M21 15v6h-6':paths[group?cats.indexOf(section)+1:j]),onPick:j=>{cursor=j;activate()},onMove:j=>{if(cursor!==j){cursor=j;highlight();fx('move')}}})`)
s=s.replace("function details(info=false){",`let unlocked=false,pinCommand=null
function askPin(id){
 panel='Password';syncMusic()
 const host=document.createElement('div')
 overlay.replaceChildren(host)
 function leave(){consoleUI.clear(host);pinCommand=null;closePanel()}
 consoleUI.password(host,{title:{id,name:titles[id]},bind:fn=>pinCommand=fn,sound:fx,close:leave,done:()=>{unlocked=true;leave();fx('confirm');intro(id)}})
}
function details(info=false){`).replace("if(id!=null&&!tab&&!info)return intro(id)","if(id!=null&&!tab&&!info)return unlocked?intro(id):askPin(id)")
s=s.replace("function dispatchAction(a){","function dispatchAction(a){\n if(pinCommand)return pinCommand(a)")
s=s.replace("overlay.onclick=e=>{if(e.target===overlay)closePanel()}","overlay.onclick=e=>{if(e.target===overlay)pinCommand?pinCommand('back'):closePanel()}")
s=s.replace("if(e.key==='Tab'&&home)",`if(pinCommand&&!$('.unlock.offers')&&/^[0-9]$|^Backspace$/.test(e.key)&&e.target.tagName!=='INPUT'){
 e.preventDefault();const input=$('.unlock input');input.focus()
 Object.getOwnPropertyDescriptor(HTMLInputElement.prototype,'value').set.call(input,e.key==='Backspace'?input.value.slice(0,-1):(input.value+e.key).slice(0,4))
 input.dispatchEvent(new Event('input',{bubbles:true}));return}
 if(e.key==='Tab'&&home)`)
s=s.replace('function syncMusic(){',`const readyTracks=new Map()
function warmTrack(id){
 if(id==null||id<0||customTracks.has(id)||readyTracks.has(id)||playingMusic?.id===id)return
 const a=new Audio()
 a.preload='auto';a.src='themes/'+id+'.mp3'
 readyTracks.set(id,a)
 if(readyTracks.size>4){const [key,old]=readyTracks.entries().next().value;readyTracks.delete(key);old.removeAttribute('src');old.load()}
}
function syncMusic(){`).replace('musicTarget=id;clearTimeout(musicTimer)','musicTarget=id;clearTimeout(musicTimer);warmTrack(id)').replace("const source=new Audio('themes/'+id+'.mp3')","const source=readyTracks.get(id)||new Audio('themes/'+id+'.mp3');readyTracks.delete(id)").replace('track,musicLevel/100,420','track,musicLevel/100,185').replace('arrival.length?1350:290','arrival.length?1250:105').replace('if(playingMusic?.id===id)return','if(playingMusic?.id===id)return\n  const i=recent.indexOf(id);if(i>=0){warmTrack(recent[i+1]);warmTrack(recent[i-1])}')
s=s.replace('if(!audioCtx||!fxLevel)return','if(!audioCtx||!fxLevel)return')
s=s.replace('</style>',fs.readFileSync('work/react/pin.css','utf8')+'</style>')
fs.writeFileSync('work/react/compiled.html',s)
fs.writeFileSync('work/react/selector.html',picker)
