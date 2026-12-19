using System;
using System.Runtime.InteropServices;
public class JoMaintenance {
 [DllImport("user32.dll",CharSet=CharSet.Unicode,SetLastError=true)] static extern bool SystemParametersInfo(int action,int param,string value,int flags);
 [DllImport("user32.dll")] static extern void keybd_event(byte key,byte scan,uint flags,UIntPtr extra);
 static void Key(byte k,bool up){keybd_event(k,0,up?2u:0u,UIntPtr.Zero);}
 public static int Main(string[] args){
  if(args.Length==2&&args[0]=="save"){
   try{string current=Convert.ToString(Microsoft.Win32.Registry.GetValue(@"HKEY_CURRENT_USER\Control Panel\Desktop","WallPaper",""));
    if(!System.IO.File.Exists(current))return 1;
    System.IO.Directory.CreateDirectory(System.IO.Path.GetDirectoryName(args[1]));
    System.IO.File.Copy(current,args[1],true);return 0;
   }catch{return 1;}
  }
  if(args.Length==2&&args[0]=="wallpaper")return System.IO.File.Exists(args[1])&&SystemParametersInfo(20,0,args[1],3)?0:1;
  if(args.Length==1&&args[0]=="graphics"){
   byte[] keys={0x5B,0x11,0x10,0x42};
   try{foreach(byte k in keys)Key(k,false);}finally{for(int i=keys.Length-1;i>=0;i--)Key(keys[i],true);}
   return 0;
  }
  return 1;
 }
}
