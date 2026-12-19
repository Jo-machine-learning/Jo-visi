import React,{useState,useEffect} from 'react';
import {createRoot} from 'react-dom/client';
import {Visi,createVisi,useVisi,FEELING_NAMES,FIGURE_NAMES,ACCENT_NAMES} from 'visi-react';
import './style.css';
const activities=['idle','listening','thinking','speaking','working'];
const methods={idle:'idle',listening:'listen',thinking:'think',speaking:'speak',working:'work'};
const title=s=>s.charAt(0).toUpperCase()+s.slice(1).replaceAll('-',' ');
function App(){
 const [visi]=useState(()=>{const v=createVisi({figure:'visitor',restingMood:'calm'});const saved=window.visiDesktop?.getState();if(saved)v.load(saved);return v});
 const state=useVisi(visi); useEffect(()=>{window.visiDesktop?.publish(state)},[state]);
 const [feeling,setFeeling]=useState('calm'),[figure,setFigure]=useState('visitor'),[spikes,setSpikes]=useState(.3),[framing,setFraming]=useState('bust'),[last,setLast]=useState('Ready'),[demo,setDemo]=useState(false);
 useEffect(()=>()=>{},[]);
 useEffect(()=>{if(!demo)return; let i=0; const steps=[['listening','warm'],['thinking','curious'],['working','calm'],['speaking','delighted'],['idle','calm']]; const tick=()=>{const [a,f]=steps[i++%steps.length];visi[methods[a]]();visi.feel(f);setFeeling(f);setLast('Sequence: '+title(a));};tick();const t=setInterval(tick,3000);return()=>clearInterval(t)},[demo,visi]);
 function feel(f){setDemo(false);setFeeling(f);visi.feel(f);setLast('Feeling: '+title(f))}
 function activity(a){setDemo(false);visi[methods[a]]();setLast('Activity: '+title(a))}
 function gesture(g){setDemo(false);if(!['speaking','listening'].includes(visi.state.activity))visi.speak(); if(visi.state.activity==='listening'&&!['soft-nod','tilt','shake','glance'].includes(g))visi.speak();visi.accent(g);window.visiDesktop?.gesture(g);setLast('Gesture: '+title(g))}
 function reset(){setDemo(false);visi.idle();visi.feel('calm');visi.character({figure:'visitor'});visi.setSpikiness(.3);visi.form('figure');setFeeling('calm');setFigure('visitor');setSpikes(.3);setFraming('bust');setLast('Reset complete')}
 return <main><header><div className="brand"><span className="mark">◉</span><span>Jo - JAW Studio</span></div><div className="header-right"><span className="live"><i/> Live canvas</span><button onClick={reset}>Reset</button></div></header>
 <section className="intro"><h1>Avatar playground</h1><p>Explore how a face responds to an agent’s state.</p></section>
 <div className="workspace"><section className="stage"><div className="stage-top"><span>Preview</span><span className="stage-tag">{title(state.activity)}</span></div><div className="scene"><div className="rings"/><div className="avatar"><Visi visi={visi} framing={framing} label="Animated Jo avatar"/></div></div><div className="stage-bottom"><span><i/> {last}</span><button className={demo?'active':''} onClick={()=>setDemo(!demo)}>{demo?'Stop sequence':'Play sequence'}</button></div></section>
 <aside><section><h2>Expression</h2><p>Choose a feeling to apply.</p><div className="chips">{FEELING_NAMES.map(f=><button key={f} className={feeling===f?'selected':''} aria-pressed={feeling===f} onClick={()=>feel(f)}>{title(f)}</button>)}</div></section>
 <section><h2>Activity</h2><div className="chips">{activities.map(a=><button key={a} className={state.activity===a?'selected':''} aria-pressed={state.activity===a} onClick={()=>activity(a)}>{title(a)}</button>)}</div></section>
 <section><h2>Gesture</h2><div className="row"><select aria-label="Gesture" id="gesture" defaultValue="soft-nod">{ACCENT_NAMES.map(g=><option key={g} value={g}>{title(g)}</option>)}</select><button onClick={()=>gesture(document.getElementById('gesture').value)}>Play</button></div></section></aside></div>
 <section className="settings"><div><h2>Character</h2><div className="row"><select aria-label="Figure" value={figure} onChange={e=>{setDemo(false);setFigure(e.target.value);visi.character({figure:e.target.value});setLast('Character updated')}}>{FIGURE_NAMES.map(f=><option key={f} value={f}>{title(f)}</option>)}</select><select aria-label="Framing" value={framing} onChange={e=>setFraming(e.target.value)}><option value="bust">Bust view</option><option value="face">Face view</option></select></div></div><div><h2>Spikiness <small>{Math.round(spikes*100)}%</small></h2><input aria-label="Spikiness" type="range" min="0" max="1" step=".01" value={spikes} onChange={e=>{setSpikes(+e.target.value);visi.setSpikiness(+e.target.value)}}/></div><div><h2>Form</h2><div className="chips">{['figure','ball'].map(f=><button key={f} className={state.form===f?'selected':''} onClick={()=>visi.form(f)}>{title(f)}</button>)}</div></div></section>
 <footer>Jo · Desktop avatar</footer></main>
}
createRoot(document.getElementById('root')).render(<App/>);