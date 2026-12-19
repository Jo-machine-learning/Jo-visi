const pick=(items,history,random=Math.random)=>{
 const fresh=items.filter(x=>!history.some(h=>JSON.stringify(h)===JSON.stringify(x)));const pool=fresh.length?fresh:items;
 const chosen=pool[Math.floor(random()*pool.length)];history.push(chosen);while(history.length>2)history.shift();return chosen;
};
class JoBehavior {
 constructor(random=Math.random){this.random=random;this.recent={};this.lastPet=0;this.petCount=0;this.lastReaction={};this.name='';this.pending='';this.turn=0;this.lastReplies=[]}
 reaction(kind,now=Date.now()){
  if(now-(this.lastReaction[kind]||0)<({typing:900,fast:4500,pet:220,drag:1500}[kind]||0))return null;
  this.lastReaction[kind]=now;
  let options;
  if(kind==='pet'){
   this.petCount=now-this.lastPet<3000?this.petCount+1:1;this.lastPet=now;
   options=this.petCount>=4?[['docile',1.8],['warm',2]]:this.petCount>=2?[['delighted',2,'soft-nod'],['warm',2,'tilt']]:[['warm',2,'soft-nod'],['curious',2,'tilt'],['delighted',2,'soft-nod']];
  }else if(kind==='fast')options=[['angry',2.5],['angry',2,'shake']];
  else if(kind==='drag')options=[['startled',1.5],['unsure',1.7]];
  else if(kind==='typing')options=[['curious',2],['calm',2]];
  else return null;
  const history=this.recent[kind]||(this.recent[kind]=[]);
  const entry=pick(options,history,this.random);
  return {type:'reaction',feeling:entry[0],hold:entry[1],gesture:entry[2]};
 }
 respond(input){
  const raw=input.trim(),t=raw.toLowerCase();this.turn++;
  const choose=items=>pick(items,this.lastReplies,this.random);
  const named=raw.match(/\bmy name is\s+([\p{L}][\p{L} '-]{0,35})/iu);
  if(named){this.name=named[1].trim().replace(/[.!?]+$/,'');return {text:'Nice to meet you, '+this.name+'. I will remember that while I am running.'}}
  if(/\b(what is my name|what's my name|remember my name)\b/.test(t))return {text:this.name?'You told me your name is '+this.name+'.':"You have not told me your name yet."};
  if(/\b(stop|pause)\b/.test(t)&&/\b(follow|move|moving|following)\b/.test(t))return {text:"Okay, I'll stay put.",command:'stop'};
  if(/\b(follow|move|moving)\b/.test(t))return {text:"I'll follow your pointer gently.",command:'follow'};
  if(/\b(time|clock)\b/.test(t))return {text:'It is '+new Date().toLocaleTimeString()+'.'};
  if(/\b(date|what day|today)\b/.test(t))return {text:'Today is '+new Date().toLocaleDateString(undefined,{weekday:'long',month:'long',day:'numeric'})+'.'};
  if(/\b(happy|sad|angry|curious|calm|warm|unsure|delighted|startled|deflated|docile|disdainful|neutral)\b/.test(t)){
   const mood=t.match(/\b(happy|sad|angry|curious|calm|warm|unsure|delighted|startled|deflated|docile|disdainful|neutral)\b/)[1];
   const feeling=({happy:'delighted',sad:'deflated'})[mood]||mood;
   if(/\b(be|feel|look|show|seem|act|make)\b/.test(t))return {text:"Here is my "+feeling+" expression.",feeling};
   return {text:choose(["That sounds like a lot to feel. Want to tell me more?","I'm listening. What happened?"]),feeling:mood==='sad'?'warm':mood==='angry'?'calm':'curious'};
  }
  if(/\b(name|who are you|what are you)\b/.test(t))return {text:"I'm Jo, your desktop companion. I can react, chat, and show expressions."};
  if(/\b(help|commands|can you)\b/.test(t))return {text:'I can tell the time or date, follow your pointer, and change expressions. Right-click me for controls.'};
  if(/\b(thanks|thank you)\b/.test(t))return {text:choose(["You're welcome!","Anytime.","Glad I could help."])};
  if(/\b(hi|hello|hey|yo)\b/.test(t))return {text:choose(["Hey"+(this.name?', '+this.name:'')+"! What are we doing today?","Hi! I'm here. What's on your mind?","Hey there. How is your day going?"])};
  if(/\b(tired|sleepy|exhausted)\b/.test(t))return {text:"Sounds like you could use a break. I can stay quiet while you rest.",feeling:'warm'};
  if(/\b(game|gaming|playing)\b/.test(t)){this.pending='game';return {text:"What are you playing?",feeling:'curious'}}
  if(this.pending==='game'){this.pending='';return {text:'Got it, '+raw.slice(0,70)+'. How is it going?',feeling:'curious'}}
  if(/\b(build|building|project|code|coding)\b/.test(t)){this.pending='project';return {text:'What are you building? I can keep you company while you work.',feeling:'curious'}}
  if(this.pending==='project'){this.pending='';return {text:'That sounds interesting. What part are you working on now?',feeling:'curious'}}
  if(/\b(bye|goodnight|good night)\b/.test(t))return {text:'See you later. I will be here when you need me.',feeling:'warm'};
  if(/\b(joke|funny)\b/.test(t))return {text:choose(["Why did the computer get cold? It left its Windows open.","What do you call a sleeping computer? A snooze machine."]),feeling:'delighted'};
  return {text:choose(raw.endsWith('?')?["I don't know that one yet. I can help with the time, date, or my expressions.","I'm limited to local replies right now. Try asking me about my controls."]:["I'm listening. Tell me a little more.","Got it. What would you like to do next?"]),feeling:'curious'};
 }
}
module.exports={JoBehavior};
