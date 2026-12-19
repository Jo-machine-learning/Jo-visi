const {spawnSync}=require('node:child_process');
const path=require('node:path'),fs=require('node:fs');
if(process.platform!=='win32')throw Error('Jo desktop requires Windows.');
const framework=path.join(process.env.WINDIR,'Microsoft.NET','Framework64','v4.0.30319');
const wpf=path.join(framework,'WPF'),compiler=path.join(framework,'csc.exe');
const jobs=[
 ['desktop-signals',['UIAutomationClient.dll','UIAutomationTypes.dll','WindowsBase.dll']],
 ['performance-monitor',['System.Web.Extensions.dll']],
 ['maintenance',[]]
];
for(const [name,refs] of jobs){
 const args=['/nologo','/optimize+','/out:'+name+'.exe',...refs.map(r=>'/r:'+(fs.existsSync(path.join(wpf,r))?path.join(wpf,r):r)),name+'.cs'];
 const p=spawnSync(compiler,args,{stdio:'inherit',windowsHide:true});if(p.error)throw p.error;if(p.status!==0)process.exit(p.status||1);
}

