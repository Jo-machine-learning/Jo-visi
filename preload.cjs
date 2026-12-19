const {contextBridge,ipcRenderer}=require('electron');
contextBridge.exposeInMainWorld('visiDesktop',{
 onDeviceActivity:fn=>ipcRenderer.on('device-activity',(_,v)=>fn(v)),
 onTravel:fn=>ipcRenderer.on('travel',(_,v)=>fn(v)),
 onLayout:fn=>ipcRenderer.on('layout',(_,v)=>fn(v)),homeChoice:v=>ipcRenderer.send('home-choice',v),
 onControl:fn=>ipcRenderer.on('control',(_,c)=>fn(c)),
 onTyping:fn=>ipcRenderer.on('typing',(_,v)=>fn(v)),typing:v=>ipcRenderer.send('typing',v),pet:()=>ipcRenderer.send('pet'),
 onCommunityGaze:fn=>ipcRenderer.on('community-gaze',(_,v)=>fn(v)),
 onCommunity:fn=>ipcRenderer.on('community',(_,v)=>fn(v)),
 getState:()=>ipcRenderer.sendSync('get-state'),
 publish:s=>ipcRenderer.send('publish-state',s),gesture:g=>ipcRenderer.send('gesture',g),
 onState:fn=>ipcRenderer.on('state',(_,s)=>fn(s)),onGesture:fn=>ipcRenderer.on('gesture',(_,g)=>fn(g)),
 onGaze:fn=>ipcRenderer.on('gaze',(_,p)=>fn(p)),onAction:fn=>ipcRenderer.on('action',(_,a)=>fn(a)),
 openStudio:()=>ipcRenderer.send('open-studio'),openChat:()=>ipcRenderer.send('open-chat'),
 hide:()=>ipcRenderer.send('hide-overlay'),menu:()=>ipcRenderer.send('overlay-menu'),
 dragStart:()=>ipcRenderer.send('drag-start'),dragEnd:()=>ipcRenderer.send('drag-end'),
 sendChat:t=>ipcRenderer.invoke('chat-send',t),closeChat:()=>ipcRenderer.send('chat-close')
});