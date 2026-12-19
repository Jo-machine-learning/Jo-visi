const {spawn}=require('node:child_process');
const path=require('node:path'),readline=require('node:readline');
const exe=path.join(__dirname,'performance-monitor.exe');
class PerformanceMonitor {
 constructor(){this.enabled=true;this.latest=null;this.child=null;this.streak=0;this.cooldown=0;this.dismissed=new Map();this.backgroundSince=new Map();}
 start(onSample){
  if(!this.enabled||this.child)return;
  const p=spawn(exe,[],{windowsHide:true,stdio:['ignore','pipe','ignore']});this.child=p;
  readline.createInterface({input:p.stdout}).on('line',line=>{try{
   const s=JSON.parse(line);if(!Array.isArray(s.processes))return;
   this.latest=s;this.streak=this.pressure(s)?this.streak+1:0;
   const visible=new Set(s.processes.filter(p=>p.window).map(p=>p.path.toLowerCase())),next=new Map();
   for(const p of s.processes)if(this.eligible(p)&&!visible.has(p.path.toLowerCase())&&p.ramMB>=400){
    const key=p.pid+':'+p.started;next.set(key,this.backgroundSince.get(key)||Date.now());
   }
   this.backgroundSince=next;onSample(s);
  }catch{}});
  const done=()=>{if(this.child===p)this.child=null};p.on('exit',done);p.on('error',done);
 }
 stop(){if(this.child){this.child.kill();this.child=null;}this.streak=0;this.latest=null;this.backgroundSince.clear();}
 eligible(p){const f=p.path.toLowerCase();return p.pid>4&&!f.startsWith(path.resolve(__dirname,'..').toLowerCase()+'\\')&&!f.includes('\\jodesktop\\');}
 available(p){return Date.now()>(this.dismissed.get(p.pid+':'+p.started)||0);}
 pressure(s){return s.cpu>=85||s.ramPercent>=88||s.availableGB<1.5||(s.gpu!=null&&s.gpu>=92);}
 candidates(s){
  if(!s)return [];
  const ram=s.ramPercent>=88||s.availableGB<1.5,cpu=s.cpu>=85,gpu=s.gpu>=92&&s.gpu!=null;
  return s.processes.filter(p=>this.eligible(p)&&this.available(p)&&((ram&&p.ramMB>=700)||(cpu&&p.cpu>=15)||(gpu&&p.gpu>=20)))
   .sort((a,b)=>((ram?b.ramMB/100:0)+(cpu?b.cpu:0)+(gpu?b.gpu:0))-((ram?a.ramMB/100:0)+(cpu?a.cpu:0)+(gpu?a.gpu:0))).slice(0,6);
 }
 backgroundCandidates(s){return s.processes.filter(p=>this.available(p)&&Date.now()-(this.backgroundSince.get(p.pid+':'+p.started)||Date.now())>=300000).sort((a,b)=>b.ramMB-a.ramMB).slice(0,6);}
 dismiss(p){this.dismissed.set(p.pid+':'+p.started,Date.now()+3600000);}
 end(p){return new Promise(resolve=>{const child=spawn(exe,['end',String(p.pid),p.started,p.path],{windowsHide:true,stdio:'ignore'});child.on('error',()=>resolve(false));child.on('exit',code=>resolve(code===0));});}
 summary(){const s=this.latest;if(!s)return null;return {cpu:s.cpu,gpu:s.gpu,ramPercent:s.ramPercent,availableGB:s.availableGB,totalGB:s.totalGB};}
}
module.exports={PerformanceMonitor};
