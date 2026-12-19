using System;
using System.Collections.Generic;
using System.Diagnostics;
using System.Runtime.InteropServices;
using System.Text.RegularExpressions;
using System.Threading;
using System.Web.Script.Serialization;
public class JoPerformance {
 [DllImport("user32.dll")] static extern bool IsIconic(IntPtr h);
 [StructLayout(LayoutKind.Sequential)] struct FT {public uint low,high;public ulong Value {get{return ((ulong)high<<32)|low;}}}
 [DllImport("kernel32.dll")] static extern bool GetSystemTimes(out FT idle,out FT kernel,out FT user);
 [StructLayout(LayoutKind.Sequential)] class Mem {public uint length,load;public ulong total,available,pageTotal,pageAvailable,virtualTotal,virtualAvailable,extended;}
 [DllImport("kernel32.dll")] static extern bool GlobalMemoryStatusEx([In,Out] Mem m);
 static ulong oldIdle,oldTotal;
 static double Cpu(){FT i,k,u;if(!GetSystemTimes(out i,out k,out u))return 0;ulong total=k.Value+u.Value;double v=oldTotal==0||total==oldTotal?0:100.0*(1.0-(double)(i.Value-oldIdle)/(total-oldTotal));oldIdle=i.Value;oldTotal=total;return Math.Max(0,Math.Min(100,v));}
 static Dictionary<string,Tuple<long,DateTime>> gpuOld=new Dictionary<string,Tuple<long,DateTime>>();
 static Dictionary<int,double> Gpu(){
  var result=new Dictionary<int,double>();var next=new Dictionary<string,Tuple<long,DateTime>>();
  try{var cat=new PerformanceCounterCategory("GPU Engine"); {
   foreach(string name in cat.GetInstanceNames()){
    var m=Regex.Match(name,@"^pid_(\d+)_.*_eng_(\d+)_");if(!m.Success)continue;
    try{using(var c=new PerformanceCounter("GPU Engine","Utilization Percentage",name,true)){
     long raw=c.RawValue;DateTime now=DateTime.UtcNow;next[name]=Tuple.Create(raw,now);
     Tuple<long,DateTime> prev;if(gpuOld.TryGetValue(name,out prev)){
      double elapsed=(now-prev.Item2).TotalMilliseconds*10000;
      double val=elapsed>0?Math.Max(0,Math.Min(100,(raw-prev.Item1)/elapsed*100)):0;
      int pid=int.Parse(m.Groups[1].Value);double old;result.TryGetValue(pid,out old);result[pid]=Math.Max(old,val);
     }
    }}catch{}
   }
  }}catch{}gpuOld=next;return result;
 }
 static Dictionary<int,Tuple<double,DateTime>> cpuOld=new Dictionary<int,Tuple<double,DateTime>>();
 public static int EndProcess(string[] args){
  try{
   int id=int.Parse(args[1]);long ticks=long.Parse(args[2]);string expected=args[3];
   using(var p=Process.GetProcessById(id)){
    if(p.Id==Process.GetCurrentProcess().Id||p.SessionId!=Process.GetCurrentProcess().SessionId)return 2;
    string win=Environment.GetFolderPath(Environment.SpecialFolder.Windows).TrimEnd('\\')+"\\";
    string exe=p.MainModule.FileName;
    if(exe.StartsWith(win,StringComparison.OrdinalIgnoreCase)||!String.Equals(exe,expected,StringComparison.OrdinalIgnoreCase)||p.StartTime.ToUniversalTime().Ticks!=ticks)return 2;
    p.Kill();return 0;
   }
  }catch{return 3;}
 }
 static void Main(string[] args){
 if(args.Length==4 && args[0]=="end"){Environment.ExitCode=EndProcess(args);return;}
  var json=new JavaScriptSerializer();json.MaxJsonLength=2000000;
  int session=Process.GetCurrentProcess().SessionId;string win=Environment.GetFolderPath(Environment.SpecialFolder.Windows).TrimEnd('\\')+"\\";
  while(true){try{
   double cpu=Cpu();var mem=new Mem();mem.length=(uint)Marshal.SizeOf(mem);GlobalMemoryStatusEx(mem);
   var disks=new List<object>();foreach(var drive in System.IO.DriveInfo.GetDrives()){try{if(drive.IsReady && drive.DriveType==System.IO.DriveType.Fixed)disks.Add(new {name=drive.Name,freeGB=Math.Round(drive.AvailableFreeSpace/1073741824.0,1),totalGB=Math.Round(drive.TotalSize/1073741824.0,1)});}catch{}}
   var gpu=Gpu();var next=new Dictionary<int,Tuple<double,DateTime>>();var rows=new List<object>();double gpuMax=0;
   foreach(double v in gpu.Values)gpuMax=Math.Max(gpuMax,v);
   foreach(var p in Process.GetProcesses()){try{
    int id=p.Id;double time=p.TotalProcessorTime.TotalSeconds;DateTime now=DateTime.UtcNow;next[id]=Tuple.Create(time,now);
    double pc=0;Tuple<double,DateTime> prev;if(cpuOld.TryGetValue(id,out prev)){double seconds=(now-prev.Item2).TotalSeconds;if(seconds>0)pc=Math.Max(0,Math.Min(100,(time-prev.Item1)/seconds/Environment.ProcessorCount*100));}
    if(p.SessionId!=session)continue;
    string exe=p.MainModule.FileName;if(String.IsNullOrEmpty(exe)||exe.StartsWith(win,StringComparison.OrdinalIgnoreCase))continue;
    long started=p.StartTime.ToUniversalTime().Ticks;double g=0;gpu.TryGetValue(id,out g);
    rows.Add(new {pid=id,name=p.ProcessName,path=exe,started=started.ToString(),cpu=Math.Round(pc,1),ramMB=Math.Round(p.WorkingSet64/1048576.0),gpu=Math.Round(g,1),window=p.MainWindowHandle!=IntPtr.Zero && !IsIconic(p.MainWindowHandle)});
   }catch{}finally{p.Dispose();}}
   cpuOld=next;
   string wall=Convert.ToString(Microsoft.Win32.Registry.GetValue(@"HKEY_CURRENT_USER\Control Panel\Desktop","WallPaper",""));bool missing=!String.IsNullOrWhiteSpace(wall)&&System.IO.Path.IsPathRooted(wall)&&!System.IO.File.Exists(wall);
   Console.WriteLine(json.Serialize(new {wallpaperMissing=missing,cpu=Math.Round(cpu,1),ramPercent=mem.load,availableGB=Math.Round(mem.available/1073741824.0,1),totalGB=Math.Round(mem.total/1073741824.0,1),gpu=gpu.Count==0?(object)null:Math.Round(gpuMax,1),disks=disks,processes=rows}));Console.Out.Flush();
  }catch{Console.WriteLine("{}");Console.Out.Flush();}
  Thread.Sleep(20000);
  }
 }
}
