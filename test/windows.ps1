# About every 50 ms it writes down the visible windows of programs from the given folders, and every `Every` ms takes a picture of the top one. Only these windows, not the whole desktop.
param([string]$Folders, [string]$Where, [int]$Seconds = 90, [int]$Every = 400)
Add-Type -AssemblyName System.Drawing
Add-Type -ReferencedAssemblies System.Drawing @'
using System; using System.Collections.Generic; using System.Drawing; using System.Runtime.InteropServices; using System.Text;
public static class Windows {
  delegate bool P(IntPtr h, IntPtr l); [StructLayout(LayoutKind.Sequential)] public struct R { public int Left, Top, Right, Bottom; }
  [DllImport("user32.dll")] static extern bool EnumWindows(P p, IntPtr l); [DllImport("user32.dll")] static extern bool IsWindowVisible(IntPtr h); [DllImport("user32.dll")] static extern bool IsIconic(IntPtr h);
  [DllImport("user32.dll")] static extern uint GetWindowThreadProcessId(IntPtr h, out uint p); [DllImport("user32.dll")] static extern bool GetWindowRect(IntPtr h, out R r); [DllImport("user32.dll")] static extern bool PrintWindow(IntPtr h, IntPtr dc, uint f); [DllImport("user32.dll")] public static extern bool SetProcessDPIAware();
  [DllImport("kernel32.dll")] static extern IntPtr OpenProcess(uint a, bool i, uint p); [DllImport("kernel32.dll")] static extern bool CloseHandle(IntPtr h); [DllImport("kernel32.dll", CharSet = CharSet.Unicode)] static extern bool QueryFullProcessImageName(IntPtr h, uint f, StringBuilder s, ref uint n);
  [DllImport("user32.dll")] static extern int GetWindowLong(IntPtr h, int i); [DllImport("user32.dll")] static extern bool GetLayeredWindowAttributes(IntPtr h, out uint k, out byte a, out uint f);
  /// A fully transparent window is invisible to a person, so it does not count.
  static bool IsTransparent(IntPtr h) { uint k, f; byte a; return (GetWindowLong(h, -20) & 0x80000) != 0 && GetLayeredWindowAttributes(h, out k, out a, out f) && (f & 2) != 0 && a < 250; }
  static Dictionary<uint, string> names = new Dictionary<uint, string>();
  static string FileOf(uint p) { string n; if (names.TryGetValue(p, out n)) return n; n = ""; var h = OpenProcess(0x1000, false, p); if (h != IntPtr.Zero) { var s = new StringBuilder(600); uint d = 600; if (QueryFullProcessImageName(h, 0, s, ref d)) n = s.ToString(); CloseHandle(h); } names[p] = n; return n; }
  public static List<string> Find(string[] folders) { var w = new List<string>(); EnumWindows((h, l) => { if (!IsWindowVisible(h) || IsIconic(h) || IsTransparent(h)) return true; uint p; GetWindowThreadProcessId(h, out p); var n = FileOf(p).ToLower(); foreach (var f in folders) if (n.StartsWith(f.ToLower())) { R r; GetWindowRect(h, out r); if (r.Right - r.Left > 300 && r.Bottom - r.Top > 200) w.Add(h.ToInt64() + "|" + System.IO.Path.GetFileName(n) + "|" + p + "|" + r.Left + "," + r.Top + "," + (r.Right - r.Left) + "," + (r.Bottom - r.Top)); } return true; }, IntPtr.Zero); return w; }
  public static void Picture(long h, string file) { R r; GetWindowRect(new IntPtr(h), out r); using (var b = new Bitmap(r.Right - r.Left, r.Bottom - r.Top)) { using (var g = Graphics.FromImage(b)) { var dc = g.GetHdc(); PrintWindow(new IntPtr(h), dc, 2); g.ReleaseHdc(dc); } b.Save(file, System.Drawing.Imaging.ImageFormat.Jpeg); } }
}
'@
[void][Windows]::SetProcessDPIAware(); $f = $Folders.Split(';'); $s = [Diagnostics.Stopwatch]::StartNew(); $last = -1000; $log = New-Object IO.StreamWriter("$Where\windows.txt"); $log.AutoFlush = $true
while ($s.Elapsed.TotalSeconds -lt $Seconds -and -not (Test-Path "$Where\end")) {
  $l = [Windows]::Find($f); $t = $s.ElapsedMilliseconds; $log.WriteLine("$([DateTimeOffset]::UtcNow.ToUnixTimeMilliseconds()) $($l -join ' ; ')")
  if ($l.Count -and $t - $last -ge $Every) { $last = $t; try { [Windows]::Picture([long]($l[0].Split('|')[0]), "$Where\k$('{0:d6}' -f $t).jpg") } catch {} }
  Start-Sleep -Milliseconds 40
}
$log.Close()
