using System;
using System.Threading;
using System.Windows.Automation;
public static class JoTextChanges {
 static long last;
 static void Changed(object sender, AutomationEventArgs args) {
  try {
   var element=sender as AutomationElement;
   if(element==null)return;
   var current=element.Current;
   if(!current.HasKeyboardFocus || current.IsPassword)return;
   if(current.ControlType!=ControlType.Edit && current.ControlType!=ControlType.Document)return;
   long now=DateTime.UtcNow.Ticks;
   if(now-Interlocked.Read(ref last)<1000000)return;
   Interlocked.Exchange(ref last,now);
   Console.WriteLine("typing");Console.Out.Flush();
  } catch(ElementNotAvailableException) {} catch(InvalidOperationException) {}
 }
 public static void Main() {
  Automation.AddAutomationEventHandler(TextPattern.TextChangedEvent,AutomationElement.RootElement,TreeScope.Subtree,Changed);
  Console.WriteLine("ready");Console.Out.Flush();
  Thread.Sleep(Timeout.Infinite);
 }
}
