const {app,BrowserWindow,Tray,Menu,ipcMain,screen,dialog}=require('electron');
if(!app.requestSingleInstanceLock()){app.quit();process.exit(0)}
const fs=require('node:fs');
const path=require('node:path'),{spawn}=require('node:child_process'),readline=require('node:readline');
const maintenance=require('./maintenance.cjs');
const {PerformanceMonitor}=require('./performance.cjs');
const localAI=require('./local-ai.cjs'),{JoBehavior}=require('./behavior.cjs'),{MotionSense}=require('./motion.cjs');
const brain=new JoBehavior(),motion=new MotionSense(),clamp=(n,a,b)=>Math.max(a,Math.min(b,n));
const file=n=>path.join(__dirname,'dist',n),preload=path.join(__dirname,'preload.cjs');
let jo,prompt,studio,chat,tray,helper,speech,typingTimer,askTimer,returnPos=null,drag=null,returning=false,askAt=0;
let shown=true,askEnabled=true,voice=true,typingAcrossApps=true,communityMode='auto',context='other',lastTyping=0,current=null;
let layout={show:false,side:'left',context:'work'},ignored=true,lastTick=Date.now(),lastGaze=0;
const monitor=new PerformanceMonitor();
function performanceSample(s){if(s.wallpaperMissing)withDeviceTask(()=>maintenance.checkWallpaper(true)).catch(()=>{});reviewPerformance(s).catch(()=>{});}
let reviewOpen=false;
function performanceStatus(){
 const s=monitor.latest;
 const top=s?[...s.processes].sort((a,b)=>b.ramMB-a.ramMB).slice(0,5).map(p=>p.name+'  '+p.ramMB+' MB').join('\n'):'';
 const disks=s?.disks?.map(d=>d.name+' '+d.freeGB+' GB free / '+d.totalGB+' GB').join('\n')||'';
 const message=s?'CPU  '+s.cpu+'%   |   GPU  '+(s.gpu==null?'غير متاح':s.gpu+'%')+'\nRAM  '+s.ramPercent+'%   |   متاح '+s.availableGB+' GB من '+s.totalGB+' GB':'لسه مفيش قراءة متاحة.';
 dialog.showMessageBox({type:'info',title:'Jo — مراقبة الأداء',message,detail:(monitor.enabled?'المراقبة شغالة.':'المراقبة متوقفة.')+'\n'+disks+(top?'\n\nأعلى العمليات استهلاكًا للرام\n'+top:''),buttons:['تمام']});
}

async function reviewPerformance(s){
 if(!monitor.enabled||reviewOpen||chat||drag||Date.now()<monitor.cooldown)return;
 const pressure=monitor.streak>=3;
 const candidates=pressure?monitor.candidates(s):monitor.backgroundCandidates(s);
 if(!candidates.length)return;
 const mode=pressure?'pressure':'background';
 reviewOpen=true;monitor.cooldown=Date.now()+15*60*1000;
 try{
  let p=null;try{p=await localAI.review({...monitor.summary(),reviewMode:mode},candidates)}catch{}
  if(!p){for(const c of candidates)monitor.dismiss(c);return;}
  if(!monitor.enabled||chat||drag)return;
  const detail='CPU '+p.cpu+'%  |  RAM '+p.ramMB+' MB  |  GPU '+p.gpu+'%\nPID '+p.pid+'\nإنهاء العملية قد يفقدك أي تغييرات غير محفوظة.';
  const answer=await dialog.showMessageBox({type:'question',title:'Jo — مراقبة الأداء',message:(mode==='background'?'البرنامج شغال في الخلفية وبيستخدم رام. ':'')+'هل تسمح بإنهاء '+p.name+'؟',detail,buttons:['سيبه شغال','إنهاء العملية'],defaultId:0,cancelId:0,noLink:true});
  if(answer.response===1){const ok=await withDeviceTask(()=>monitor.end(p));if(!ok)await dialog.showMessageBox({type:'info',message:'لم أتمكن من إنهاء العملية أو تغيرت هويتها.',buttons:['تمام']});}
  monitor.dismiss(p);
 }finally{reviewOpen=false}
}

function homeDisplay(){const p=screen.getPrimaryDisplay();return screen.getAllDisplays().filter(d=>d.id!==p.id).sort((a,b)=>a.bounds.x-b.bounds.x)[0]||p}
function home(){const a=homeDisplay().workArea;return {x:a.x+a.width-59,y:a.y+a.height-69}}
function savePosition(){if(jo){const b=joBounds();try{fs.writeFileSync(path.join(__dirname,'position.json'),JSON.stringify({x:b.x,y:b.y}))}catch{}}}
function restorePosition(){try{const p=JSON.parse(fs.readFileSync(path.join(__dirname,'position.json'),'utf8'));if(Number.isFinite(p.x)&&Number.isFinite(p.y)){const a=areaAt({x:p.x+27,y:p.y+32});return {x:clamp(p.x,a.x,a.x+a.width-55),y:clamp(p.y,a.y,a.y+a.height-65)}}}catch{}return home()}
function react(kind){const r=brain.reaction(kind);if(r)send('control',r)}
function send(c,v){if(jo&&!jo.isDestroyed())jo.webContents.send(c,v)}
const deviceTasks=new Set();
function beginDeviceTask(){const token=Symbol();deviceTasks.add(token);send('device-activity',true);return ()=>{deviceTasks.delete(token);send('device-activity',deviceTasks.size>0)}}
async function withDeviceTask(fn){const done=beginDeviceTask();try{return await fn()}finally{done()}}
function deviceAction(fn){return ()=>withDeviceTask(fn).catch(()=>{})}
function joBounds(){const b=jo.getBounds();return {x:b.x+(layout.show&&layout.side==='left'?300:0),y:b.y,width:55,height:65}}
function place(x,y,area,show=layout.show,mode=layout.context){
 show=show&&area.width>=355;
 x=Math.round(clamp(x,area.x,area.x+area.width-55));y=Math.round(clamp(y,area.y,area.y+area.height-65));
 let side='left';
 if(show){
  if(x-300>=area.x)side='left';
  else if(x+355<=area.x+area.width)side='right';
  else{x=Math.round(clamp(x,area.x+300,area.x+area.width-55));side='left'}
 }
 const next={show,side,context:mode},bounds={x:x+(show&&side==='left'?-300:0),y,width:show?355:55,height:65};
 const old=jo.getBounds(),changed=layout.show!==show||layout.side!==side||layout.context!==mode;
 layout=next;
 if(old.x!==bounds.x||old.y!==bounds.y||old.width!==bounds.width||old.height!==bounds.height)jo.setBounds(bounds);
 if(changed)send('layout',layout);
}
function areaAt(p){return screen.getDisplayNearestPoint(p).bounds}
function over(b,p){const x=(p.x-b.x)/b.width-.5,y=(p.y-b.y)/b.height;return (x/.19)**2+((y-.29)/.24)**2<=1||(y>=.44&&y<=.96&&Math.abs(x)<.12+(y-.44)*.32)}
function overFriends(p){if(!layout.show)return false;const b=jo.getBounds(),start=layout.side==='left'?b.x:b.x+55;for(let i=0;i<6;i++){if(over({x:start+i*50,y:b.y,width:50,height:65},p))return true}return false}
function desiredCommunity(now){return communityMode==='off'?'':communityMode==='always'?(context==='play'?'play':'work'):context==='play'||context==='work'?context:now-lastTyping<12000?'work':''}
function stopSpeech(){if(speech){speech.kill();speech=null}send('action','idle')}
function say(text){
 stopSpeech();send('action','speak');if(!voice){setTimeout(()=>send('action','idle'),1800);return}
 const script="[Console]::InputEncoding=[System.Text.Encoding]::UTF8; $text=[Console]::In.ReadToEnd(); Add-Type -AssemblyName System.Speech; $speaker=New-Object System.Speech.Synthesis.SpeechSynthesizer; if($text -match \"[؀-ۿ]\"){ $v=$speaker.GetInstalledVoices() | Where-Object { $_.Enabled -and $_.VoiceInfo.Culture.Name -like \"ar-*\" } | Sort-Object { if($_.VoiceInfo.Culture.Name -eq \"ar-EG\"){0}else{1} } | Select-Object -First 1; if($v){$speaker.SelectVoice($v.VoiceInfo.Name)} }; $speaker.Rate=0; $speaker.Speak($text); $speaker.Dispose()";
 const p=spawn('powershell.exe',['-NoProfile','-NonInteractive','-Command',script],{windowsHide:true,stdio:['pipe','ignore','ignore']});
 speech=p;p.stdin.on('error',()=>{});p.stdin.end(text,'utf8');
 const done=()=>{if(speech===p){speech=null;send('action','idle')}};p.on('exit',done);p.on('error',done);
}
function closePrompt(){if(prompt&&!prompt.isDestroyed()){prompt.removeAllListeners('closed');prompt.close()}prompt=null;clearTimeout(askTimer)}
function scheduleAsk(){
 closePrompt();returning=false;returnPos=null;askAt=0;
 if(!askEnabled||!jo)return;
 const b=joBounds(),h=home();if(Math.hypot(b.x-h.x,b.y-h.y)<4)return;
 askAt=Date.now()+60000+Math.random()*180000;
}
function askHome(){
 if(!shown||drag||chat||speech||!askEnabled){askAt=Date.now()+15000;return}
 const b=joBounds(),a=areaAt({x:b.x+27,y:b.y+32});
 const x=clamp(b.x-204>=a.x?b.x-204:b.x+59,a.x,a.x+a.width-198),y=clamp(b.y-76>=a.y?b.y-76:b.y+67,a.y,a.y+a.height-72);
 prompt=new BrowserWindow({width:198,height:72,x,y,frame:false,resizable:false,alwaysOnTop:true,skipTaskbar:true,show:false,webPreferences:{preload}});
 prompt.setAlwaysOnTop(true,'screen-saver');prompt.loadFile(file('home-prompt.html'));
 prompt.once('ready-to-show',()=>prompt?.showInactive());
 prompt.on('closed',()=>{prompt=null});askAt=0;
 askTimer=setTimeout(()=>{closePrompt();if(askEnabled)askAt=Date.now()+60000+Math.random()*180000},45000);
}
function goHome(){closePrompt();askAt=0;returning=true;returnPos=null;send('travel',true);send('control',{type:'feeling',value:'warm',hold:2})}
function openChat(){
 if(chat&&!chat.isDestroyed()){chat.show();chat.focus();return}
 closePrompt();if(returning){returning=false;returnPos=null;send('travel',false);scheduleAsk()}
 const b=joBounds(),a=areaAt({x:b.x+27,y:b.y+32}),x=b.x+375<=a.x+a.width?b.x+55:Math.max(a.x,b.x-332);
 chat=new BrowserWindow({width:320,height:370,x,y:clamp(b.y,a.y,a.y+a.height-370),title:'Talk to Jo',resizable:false,alwaysOnTop:true,webPreferences:{preload}});
 chat.loadFile(file('chat.html'));chat.on('closed',()=>{chat=null;if(askEnabled&&!askAt&&!returning)scheduleAsk()});
}
function showStudio(){if(studio&&!studio.isDestroyed()){studio.show();studio.focus();return}studio=new BrowserWindow({width:1000,height:740,title:'Jo Studio',webPreferences:{preload}});studio.loadFile(file('index.html'));studio.on('closed',()=>{studio=null})}
function typingPulse(active){clearTimeout(typingTimer);send('typing',!!active);if(active){lastTyping=Date.now();react('typing');typingTimer=setTimeout(()=>send('typing',false),1000)}}
function startHelper(){
 if(helper)return;
 helper=spawn(path.join(__dirname,'desktop-signals.exe'),[],{windowsHide:true,stdio:['ignore','pipe','ignore']});
 const p=helper,done=()=>{if(helper===p)helper=null};p.on('error',done);p.on('exit',done);
 readline.createInterface({input:p.stdout}).on('line',line=>{if(line==='typing'&&typingAcrossApps)typingPulse(true);if(line.startsWith('context:'))context=line.slice(8)});
}
const feelings=['calm','warm','curious','unsure','delighted','startled','angry','deflated','docile','disdainful','neutral'];
const activities=['idle','listening','thinking','speaking','working'];
const gestures=['up-nod','hard-nod','soft-nod','small-beat','eye-lead','body-lift','reverse','gap','hold','take','shake','tilt','look-away','glance','lean-in'];
const label=s=>s[0].toUpperCase()+s.slice(1).replaceAll('-',' ');
const sub=(type,items)=>items.map(value=>({label:label(value),click:()=>send('control',{type,value})}));
function refreshMenu(){tray?.setContextMenu(menu())}
function visible(v){shown=v;if(v)jo.showInactive();else{jo.hide();closePrompt()}refreshMenu()}
function menu(){return Menu.buildFromTemplate([
 {label:'Talk to Jo',click:openChat},{label:'Expression',submenu:sub('feeling',feelings)},{label:'Activity',submenu:sub('activity',activities)},{label:'Gesture',submenu:sub('gesture',gestures)},
 {type:'separator'},{label:'Ask before going home',type:'checkbox',checked:askEnabled,click:i=>{askEnabled=i.checked;if(!askEnabled){askAt=0;closePrompt()}else scheduleAsk();refreshMenu()}},
 {label:'Send Jo home now',click:goHome},
 {label:'Community',submenu:['auto','always','off'].map(mode=>({label:label(mode),type:'radio',checked:communityMode===mode,click:()=>{communityMode=mode;refreshMenu()}}))},
 {label:'React to typing in other apps',type:'checkbox',checked:typingAcrossApps,click:i=>{typingAcrossApps=i.checked;refreshMenu()}},
 {label:'Voice on',type:'checkbox',checked:voice,click:i=>{voice=i.checked;if(!voice)stopSpeech();refreshMenu()}},
 {label:'Display and recovery',submenu:[{label:'Save current wallpaper',click:deviceAction(maintenance.saveWallpaper)},{label:'Restore saved wallpaper',click:deviceAction(maintenance.restoreWallpaper)},{label:'Refresh graphics',click:deviceAction(maintenance.refreshGraphics)},{label:'Restart Windows',click:deviceAction(maintenance.restartWindows)}]},{label:'Performance monitor',submenu:[{label:'Show readings',click:performanceStatus},{label:'Monitor enabled',type:'checkbox',checked:monitor.enabled,click:i=>{monitor.enabled=i.checked;if(i.checked)monitor.start(performanceSample);else monitor.stop();refreshMenu()}}]},{label:'Open controls',click:showStudio},{label:shown?'Hide Jo':'Show Jo',click:()=>visible(!shown)},
 {type:'separator'},{label:'Quit Jo',click:()=>app.quit()}
])}
app.whenReady().then(()=>{
 const h=restorePosition();
 jo=new BrowserWindow({width:55,height:65,x:h.x,y:h.y,frame:false,transparent:true,backgroundColor:'#00000000',alwaysOnTop:true,resizable:false,skipTaskbar:true,title:'Jo',show:false,webPreferences:{preload}});
 jo.setAlwaysOnTop(true,'screen-saver');jo.setIgnoreMouseEvents(true);
 const report=(kind,detail)=>{try{fs.appendFileSync(path.join(__dirname,'jo-renderer.log'),new Date().toISOString()+' '+kind+' '+String(detail).slice(0,400)+'\n')}catch{}};
 const reloadJo=()=>setTimeout(()=>{if(jo&&!jo.isDestroyed())jo.loadFile(file('overlay.html')).catch(()=>{})},1500);
 jo.webContents.on('will-navigate',e=>e.preventDefault());
 jo.webContents.on('console-message',(_,level,message)=>{if(level>=2)report('renderer',message)});
 jo.webContents.on('did-fail-load',(_,code,description,url,main)=>{if(main){report('load',code+' '+description);reloadJo()}});
 jo.webContents.on('render-process-gone',(_,details)=>{report('process',details.reason);reloadJo()});
 jo.loadFile(file('overlay.html'));
 jo.once('ready-to-show',()=>{if(shown)jo.showInactive();scheduleAsk()});jo.webContents.on('did-finish-load',()=>send('layout',layout));
 jo.on('close',e=>{if(!app.isQuitting){e.preventDefault();visible(false)}});
 tray=new Tray(path.join(__dirname,'icon.png'));tray.setToolTip('Jo');refreshMenu();tray.on('click',()=>{visible(true);openChat()});startHelper();monitor.start(performanceSample);
 ipcMain.on('get-state',e=>{e.returnValue=current});
 ipcMain.on('publish-state',(e,s)=>{if(e.sender===studio?.webContents){current=s;send('state',s)}});
 ipcMain.on('gesture',(e,g)=>{if(e.sender===studio?.webContents)send('gesture',g)});
 ipcMain.on('open-studio',showStudio);ipcMain.on('open-chat',openChat);ipcMain.on('hide-overlay',()=>visible(false));ipcMain.on('overlay-menu',()=>menu().popup({window:jo}));
 ipcMain.on('pet',()=>react('pet'));ipcMain.on('typing',(_,a)=>typingPulse(a));
 ipcMain.on('drag-start',e=>{if(e.sender!==jo.webContents)return;closePrompt();askAt=0;returning=false;returnPos=null;send('travel',false);react('drag');const p=screen.getCursorScreenPoint(),b=joBounds();drag={x:p.x-b.x,y:p.y-b.y}});
 ipcMain.on('drag-end',()=>{drag=null;savePosition();scheduleAsk()});
 ipcMain.on('home-choice',(e,choice)=>{if(!prompt||e.sender!==prompt.webContents)return;if(choice==='go')goHome();else{closePrompt();askAt=0}});
 ipcMain.handle('chat-send',async(_,text)=>{
  const input=String(text).slice(0,500),r=brain.respond(input);
  if(r.command){returning=false;returnPos=null;askAt=0;send('travel',false);closePrompt()}
  const direct=!!r.command||/\b(time|clock|date|what day|my name|who are you|help|commands)\b/i.test(input)||r.text.startsWith('Here is my ');
  let answer=r.text;if(!direct){send('action','thinking');try{answer=await withDeviceTask(()=>localAI.answer(input,brain.name))}catch{answer='Local AI is unavailable right now. '+r.text}}
  if(chat&&!chat.isDestroyed()){say(answer);if(r.feeling)send('control',{type:'feeling',value:r.feeling,hold:4})}else send('action','idle');return answer;
 });
 ipcMain.on('chat-close',()=>chat?.close());
 screen.on('display-removed',()=>{const b=joBounds(),a=areaAt({x:b.x+27,y:b.y+32});place(b.x,b.y,a,false);returnPos=null});
 setInterval(()=>{
  const now=Date.now(),dt=clamp((now-lastTick)/1000,.01,.06);lastTick=now;
  const p=screen.getCursorScreenPoint(),b=joBounds(),r=motion.sample(p,now,context,!!drag||!!chat||!!speech);if(r)send('control',r);
  if(!shown)return;
  const ignore=!drag&&!over(b,p)&&!overFriends(p);if(ignore!==ignored){jo.setIgnoreMouseEvents(ignore);ignored=ignore}
  if(now-lastGaze>80){
   const dx=p.x-b.x-b.width/2,dy=b.y+b.height*.35-p.y,d=Math.max(160,Math.hypot(dx,dy));send('gaze',{x:dx/d,y:dy/d});
   if(layout.show){const wb=jo.getBounds(),start=layout.side==='left'?wb.x:wb.x+55;send('community-gaze',Array.from({length:6},(_,i)=>{const x=p.x-(start+i*50+25),y=wb.y+65*.35-p.y,n=Math.max(160,Math.hypot(x,y));return {x:x/n,y:y/n}}))}
   lastGaze=now;
  }
  if(drag){place(p.x-drag.x,p.y-drag.y,areaAt(p),layout.show,layout.context);returnPos=null}
  else{
   const mode=desiredCommunity(now);place(b.x,b.y,areaAt({x:b.x+27,y:b.y+32}),!!mode,mode||'work');
   if(returning&&!chat&&!over(b,p)){
    const h=home(),distance=Math.hypot(h.x-b.x,h.y-b.y);
    if(distance<3){returning=false;returnPos=null;place(h.x,h.y,homeDisplay().workArea);savePosition();send('travel',false);send('control',{type:'feeling',value:'calm'})}
    else{
     if(!returnPos)returnPos={x:b.x,y:b.y};
     const dx=h.x-returnPos.x,dy=h.y-returnPos.y,d=Math.hypot(dx,dy),step=Math.min(d,60*dt);
     if(d>0){returnPos.x+=dx/d*step;returnPos.y+=dy/d*step}
     let x=Math.round(returnPos.x),y=Math.round(returnPos.y);const a=areaAt({x:x+27,y:y+32}),fx=clamp(x,a.x,a.x+a.width-55),fy=clamp(y,a.y,a.y+a.height-65);
     if(fx!==x||fy!==y){const ha=homeDisplay().workArea;x=clamp(b.x,ha.x,ha.x+ha.width-55);y=clamp(b.y,ha.y,ha.y+ha.height-65);returnPos={x,y}}
     place(x,y,areaAt({x:x+27,y:y+32}));
    }
   }else if(returning)returnPos=null;
   if(askAt&&now>=askAt&&!prompt&&!returning)askHome();
  }
 },30);
});
app.on('before-quit',()=>{app.isQuitting=true;monitor.stop();closePrompt();stopSpeech();helper?.kill();localAI.stop()});
app.on('window-all-closed',()=>{});app.on('second-instance',()=>visible(true));
