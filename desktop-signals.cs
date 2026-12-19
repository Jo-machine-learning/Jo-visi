using System;
using System.Diagnostics;
using System.IO;
using System.Runtime.InteropServices;
using System.Threading;
using System.Windows.Automation;
public static class JoDesktopSignals {
 [DllImport("user32.dll")] static extern IntPtr GetForegroundWindow();
 [DllImport("user32.dll")] static extern uint GetWindowThreadProcessId(IntPtr h,out uint id);
 static long last;static string lastContext="";
 static void Changed(object sender,AutomationEventArgs args) {
  try {
   var e=sender as AutomationElement;if(e==null)return;var c=e.Current;
   if(!c.HasKeyboardFocus||c.IsPassword||(c.ControlType!=ControlType.Edit&&c.ControlType!=ControlType.Document))return;
   long now=DateTime.UtcNow.Ticks;if(now-Interlocked.Read(ref last)<1000000)return;
   Interlocked.Exchange(ref last,now);Console.WriteLine("typing");Console.Out.Flush();
  } catch(ElementNotAvailableException){}catch(InvalidOperationException){}
 }
 static void Context(object state){
  try{
   uint id;GetWindowThreadProcessId(GetForegroundWindow(),out id);if(id==0)return;
   string name="",file="";
   using(var p=Process.GetProcessById((int)id)){name=p.ProcessName.ToLowerInvariant();try{file=(p.MainModule.FileName??"").ToLowerInvariant();}catch{}}
   string context="other";
   if(file.Contains(@"\steamapps\common\")||name=="rob run"||name=="rob-run"||name=="valorant-win64-shipping"||name=="minecraft"||name=="javaw")context="play";
   else if(Array.IndexOf(new[]{"code","code - insiders","devenv","winword","excel","powerpnt","onenote","notepad","notepad++","blender","photoshop","illustrator","unity","unity editor","unrealeditor","studio64","windowsterminal","wt","pycharm64","idea64","rider64","figma","obs64"},name)>=0)context="work";
   if(context!=lastContext){lastContext=context;Console.WriteLine("context:"+context);Console.Out.Flush();}
  }catch{}
 }
 public static void Main(){
  Automation.AddAutomationEventHandler(TextPattern.TextChangedEvent,AutomationElement.RootElement,TreeScope.Subtree,Changed);
  var timer=new Timer(Context,null,0,1200);Console.WriteLine("ready");Console.Out.Flush();
  Thread.Sleep(Timeout.Infinite);GC.KeepAlive(timer);
 }
}
