class MotionSense {
 constructor(){this.previous=null;this.energy=0;this.turns=0;this.direction=0;this.lastFast=0;this.lastEvent=0;this.burst=false;this.lastSurprise=0}
 sample(p,now,context,interacting){
  if(!this.previous){this.previous={...p,time:now};return null}
  const old=this.previous,dt=Math.max(.01,Math.min(.1,(now-old.time)/1000));this.previous={...p,time:now};
  const dx=p.x-old.x,dy=p.y-old.y,speed=Math.hypot(dx,dy)/dt;
  if(interacting||context==='play'){this.energy=0;this.turns=0;this.burst=false;this.direction=0;return null}
  if(speed<=1700)this.energy=Math.max(0,this.energy-dt*1.5);this.turns=Math.max(0,this.turns-dt*.45);
  if(speed>1700){
   this.energy=Math.min(3,this.energy+dt);
   const direction=Math.abs(dx)>Math.abs(dy)?Math.sign(dx):Math.sign(dy)*2;
   if(this.direction&&direction!==this.direction&&now-this.lastFast<400)this.turns+=1;
   this.direction=direction;this.lastFast=now;
  }
  if(now-this.lastFast>700)this.burst=false;
  if(this.energy>.55&&this.turns>=3&&now-this.lastEvent>12000){
   this.lastEvent=now;this.energy=0;this.turns=0;this.burst=true;
   return {type:'reaction',feeling:'angry',hold:1.8};
  }
  if(this.energy>.16&&!this.burst&&now-this.lastSurprise>7000){
   this.burst=true;this.lastSurprise=now;return {type:'reaction',feeling:'startled',hold:1.1};
  }
  return null;
 }
}
module.exports={MotionSense};
