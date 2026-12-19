import React,{useEffect,useState} from 'react';
import {createRoot} from 'react-dom/client';
import {Visi,createVisi} from 'visi-react';
import './community.css';
const figures=['keeper','sprout','sentinel','lantern','flame','warden'];
function Friend({figure,index,context,gaze}){
 const [v]=useState(()=>createVisi({figure,restingMood:'calm',followPointer:false}));
 useEffect(()=>{
  const timer=setTimeout(()=>{
   if(context==='play'){v.feel(index%2?'warm':'delighted',{hold:5});v.listen();v.accent('soft-nod')}
   else if(context==='work'){v.think();v.feel(index%2?'calm':'curious')}
   else{v.idle();v.feel('calm')}
  },index*180);return()=>clearTimeout(timer)
 },[v,context,index]);
 return <div className="friend" aria-label={figure}><Visi visi={v} target={gaze} label={figure}/></div>
}
function Community(){
 const [context,setContext]=useState('work'),[gazes,setGazes]=useState([]);
 useEffect(()=>{window.visiDesktop?.onCommunity(setContext);window.visiDesktop?.onCommunityGaze(setGazes)},[]);
 return <div className="community">{figures.map((f,i)=><Friend key={f} figure={f} index={i} context={context} gaze={gazes[i]||{x:0,y:0}}/>)}</div>
}
createRoot(document.getElementById('root')).render(<Community/>);
