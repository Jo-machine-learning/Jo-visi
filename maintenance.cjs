const {spawn}=require('node:child_process');
const path=require('node:path'),fs=require('node:fs');
const {dialog}=require('electron');
const exe=path.join(__dirname,'maintenance.exe'),wallpaper=path.join(require('electron').app.getPath('userData'),'wallpaper-backup.jpg');
function run(program,args){return new Promise(resolve=>{const p=spawn(program,args,{windowsHide:true,stdio:'ignore'});p.on('error',()=>resolve(false));p.on('exit',c=>resolve(c===0));});}
async function restore(){
 if(!fs.existsSync(wallpaper))return false;
 return run(exe,['wallpaper',wallpaper]);
}
async function notify(ok,success){await dialog.showMessageBox({type:ok?'info':'warning',title:'Jo',message:ok?success:'تعذر تنفيذ العملية.',buttons:['تمام']});}
async function saveWallpaper(){
 const r=await dialog.showMessageBox({type:'question',title:'Jo',message:'تحفظ الخلفية الحالية كنسخة استرجاع؟',buttons:['إلغاء','حفظ'],defaultId:0,cancelId:0});
 if(r.response===1)await notify(await run(exe,['save',wallpaper]),'تم حفظ الخلفية.');
}
async function restoreWallpaper(){
 const r=await dialog.showMessageBox({type:'question',title:'Jo',message:'ترجع الخلفية المحفوظة؟',buttons:['إلغاء','استرجاع'],defaultId:0,cancelId:0});
 if(r.response===1)await notify(await restore(),'تم استرجاع الخلفية.');
}
async function refreshGraphics(){
 const r=await dialog.showMessageBox({type:'warning',title:'Jo',message:'تعيد تهيئة عرض كارت الشاشة؟',detail:'الشاشة ممكن ترمش لحظيًا. احفظ شغلك الأول.',buttons:['إلغاء','تهيئة العرض'],defaultId:0,cancelId:0});
 if(r.response===1)await notify(await run(exe,['graphics']),'تم إرسال اختصار إعادة تهيئة العرض إلى Windows.');
}
async function restartWindows(){
 const r=await dialog.showMessageBox({type:'warning',title:'Jo',message:'تعيد تشغيل Windows؟',detail:'إعادة التشغيل هتنهي جلسة العمل. احفظ شغلك الأول.',buttons:['إلغاء','إعادة التشغيل'],defaultId:0,cancelId:0});
 if(r.response===1)await notify(await run('shutdown.exe',['/r','/t','0']),'تم طلب إعادة تشغيل Windows.');
}
let lastMissing=0;
async function checkWallpaper(missing){
 if(!missing||Date.now()-lastMissing<3600000||!fs.existsSync(wallpaper))return;
 lastMissing=Date.now();await restoreWallpaper();
}
module.exports={saveWallpaper,restoreWallpaper,refreshGraphics,restartWindows,checkWallpaper};
