import React,{useEffect,useRef,useState} from 'react';
import {createRoot} from 'react-dom/client';
import {Visi,createVisi} from 'visi-react';
import './overlay.css';
function SafeVisi(props){
 const host=useRef(null),[fallback,setFallback]=useState(false),[generation,setGeneration]=useState(0);
 useEffect(()=>{
  let retry,check;
  function fail(){if(fallback)return;setFallback(true)}
  if(fallback){retry=setTimeout(()=>{setGeneration(g=>g+1);setFallback(false)},5000);return()=>clearTimeout(retry)}
  const canvas=host.current?.querySelector('canvas');
  const lost=e=>{e.preventDefault();fail()};
  canvas?.addEventListener('webglcontextlost',lost);
  check=setTimeout(()=>{
   try{const gl=canvas?.getContext('webgl');if(!gl||gl.isContextLost()||!gl.getParameter(gl.CURRENT_PROGRAM))fail()}catch{fail()}
  },1200);
  return()=>{clearTimeout(check);canvas?.removeEventListener('webglcontextlost',lost)}
 },[fallback,generation]);
 return <div ref={host} className="safe-visi" draggable={false} onDragStart={e=>e.preventDefault()}>
 {fallback?<Fallback figure={props.label}/>:<Visi key={generation} {...props}/>}</div>
}
function Fallback({figure}){
 const id=React.useId().replaceAll(':',''),colors={keeper:['#97e4ff','#456bed'],sprout:['#bdffbc','#35bfa6'],sentinel:['#c4a6ff','#6272db'],lantern:['#ffe39b','#e78e55'],flame:['#ffb3a2','#ec478c'],warden:['#a4e8ff','#5665d9']}[figure]||['#a4f3ff','#5855e8'];
 return <svg viewBox="0 0 55 65" width="100%" height="100%" aria-hidden="true" draggable={false}>
 <defs><linearGradient id={'body'+id} x2=".3" y2="1"><stop stopColor={colors[0]}/><stop offset=".55" stopColor={colors[1]}/><stop offset="1" stopColor={colors[1]} stopOpacity="0"/></linearGradient></defs>
 <path d="M22 30 Q13 36 12 63 L43 63 Q41 36 33 30Z" fill={'url(#body'+id+')'}/>
 <rect x="18" y="5" width="19" height="29" rx="9" fill={'url(#body'+id+')'}/>
 <ellipse cx="23" cy="17" rx="2.2" ry="4" fill="#fff"/><ellipse cx="32" cy="17" rx="2.2" ry="4" fill="#fff"/>
 </svg>
}

const figures=['keeper','sprout','sentinel','lantern','flame','warden'];
function Friend({figure,index,context,gaze,handlers}){
 const [v]=useState(()=>createVisi({figure,restingMood:'calm',followPointer:false}));
 useEffect(()=>{const t=setTimeout(()=>{
  if(context==='play'){v.feel(index%2?'warm':'delighted',{hold:5});v.listen();v.accent('soft-nod')}
  else{v.think();v.feel(index%2?'calm':'curious')}
 },index*180);return()=>clearTimeout(t)},[v,index,context]);
 return <div className="friend" {...handlers}><SafeVisi visi={v} target={gaze||{x:0,y:0}} label={figure}/></div>
}
function Overlay(){
 const [deviceActive,setDeviceActive]=useState(false);
 const [gaze,setGaze]=useState({x:0,y:0}),[typing,setTyping]=useState(false),[travel,setTravel]=useState(false);
 const [layout,setLayout]=useState({show:false,side:'left',context:'work'}),[friendsGaze,setFriendsGaze]=useState([]);
 const press=useRef(null),lastClick=useRef(0);
 const [visi]=useState(()=>{const v=createVisi({figure:'visitor',restingMood:'calm',followPointer:false});const s=window.visiDesktop?.getState();if(s)v.load(s);return v});
 useEffect(()=>{
  const api=window.visiDesktop;
  api?.onDeviceActivity(setDeviceActive);api?.onTravel(setTravel);api?.onGaze(setGaze);api?.onLayout(setLayout);api?.onCommunityGaze(setFriendsGaze);api?.onState(s=>visi.load(s));
  function playGesture(g){if(!['speaking','listening'].includes(visi.state.activity))visi.speak();if(visi.state.activity==='listening'&&!['soft-nod','tilt','shake','glance'].includes(g))visi.speak();visi.accent(g)}
  api?.onGesture(playGesture);
  api?.onControl(c=>{if(c.type==='reaction'){visi.feel(c.feeling,{hold:c.hold});if(c.gesture&&['speaking','listening'].includes(visi.state.activity))playGesture(c.gesture)}if(c.type==='feeling')visi.feel(c.value,c.hold?{hold:c.hold}:undefined);if(c.type==='activity')visi[({idle:'idle',listening:'listen',thinking:'think',speaking:'speak',working:'work'})[c.value]]();if(c.type==='gesture')playGesture(c.value)});
  api?.onAction(a=>{if(a==='speak'){visi.speak();visi.feel('warm');visi.accent('soft-nod')}else if(a==='idle'){visi.idle();visi.feel('calm')}else if(a==='thinking'){visi.think();visi.feel('curious')}else if(a==='angry'){visi.feel('angry',{hold:2.5})}});
  api?.onTyping(a=>{setTyping(a);if(a&&visi.state.activity==='idle')visi.think();if(!a&&visi.state.activity==='thinking')visi.idle()});
 },[visi]);
 function down(e){if(e.button!==0)return;e.preventDefault();press.current={x:e.screenX,y:e.screenY,moved:false};e.currentTarget.setPointerCapture(e.pointerId)}
 function move(e){const p=press.current;if(p&&!p.moved&&Math.hypot(e.screenX-p.x,e.screenY-p.y)>5){p.moved=true;window.visiDesktop?.dragStart()}}
 function up(){const p=press.current;if(!p)return;press.current=null;if(p.moved){window.visiDesktop?.dragEnd();return}const now=Date.now();if(now-lastClick.current<300){window.visiDesktop?.openChat();lastClick.current=0}else{window.visiDesktop?.pet();lastClick.current=now}}
 return <div onDragStart={e=>e.preventDefault()} className={'overlay'+(typing?' typing':'')+(travel?' travelling':'')} onContextMenu={e=>{e.preventDefault();window.visiDesktop?.menu()}}>
 {layout.show&&<div className={'friends '+layout.side}>{figures.map((f,i)=><Friend key={f} figure={f} index={i} context={layout.context} gaze={friendsGaze[i]} handlers={{onPointerDown:down,onPointerMove:move,onPointerUp:up,onPointerCancel:()=>{if(press.current?.moved)window.visiDesktop?.dragEnd();press.current=null}}}/>)}</div>}
 <div className={'face '+(layout.show?layout.side:'alone')} role="button" tabIndex={0} aria-label="Click to pet Jo, double-click to chat, drag to move" onPointerDown={down} onPointerMove={move} onPointerUp={up} onPointerCancel={()=>{if(press.current?.moved)window.visiDesktop?.dragEnd();press.current=null}} onKeyDown={e=>{if(e.key==='Enter'||e.key===' ')window.visiDesktop?.openChat()}}>{deviceActive&&<span className="device-indicator" role="status" aria-label="Jo is performing a device task" title="Jo is performing a device task"/>}<SafeVisi visi={visi} target={gaze} label="Desktop Jo avatar"/></div>
 {typing&&<div className="keys" style={{left:layout.show&&layout.side==="left"?314:14,width:27}}>{Array.from({length:8},(_,i)=><i key={i} style={{animationDelay:(i*.09)+'s'}}/>)}</div>}
 </div>
}
createRoot(document.getElementById('root')).render(<Overlay/>);