# Co ok. 50 ms zapisuje widoczne okna programów z podanych folderów i co `Co` ms robi zdjęcie okna na wierzchu. Tylko te okna, nie cały pulpit.
param([string]$Foldery, [string]$Gdzie, [int]$Sekundy = 90, [int]$Co = 400)
Add-Type -AssemblyName System.Drawing
Add-Type -ReferencedAssemblies System.Drawing @'
using System; using System.Collections.Generic; using System.Drawing; using System.Runtime.InteropServices; using System.Text;
public static class Okna {
  delegate bool P(IntPtr h, IntPtr l); [StructLayout(LayoutKind.Sequential)] public struct R { public int L, T, Pr, D; }
  [DllImport("user32.dll")] static extern bool EnumWindows(P p, IntPtr l); [DllImport("user32.dll")] static extern bool IsWindowVisible(IntPtr h); [DllImport("user32.dll")] static extern bool IsIconic(IntPtr h);
  [DllImport("user32.dll")] static extern uint GetWindowThreadProcessId(IntPtr h, out uint p); [DllImport("user32.dll")] static extern bool GetWindowRect(IntPtr h, out R r); [DllImport("user32.dll")] static extern bool PrintWindow(IntPtr h, IntPtr dc, uint f); [DllImport("user32.dll")] public static extern bool SetProcessDPIAware();
  [DllImport("kernel32.dll")] static extern IntPtr OpenProcess(uint a, bool i, uint p); [DllImport("kernel32.dll")] static extern bool CloseHandle(IntPtr h); [DllImport("kernel32.dll", CharSet = CharSet.Unicode)] static extern bool QueryFullProcessImageName(IntPtr h, uint f, StringBuilder s, ref uint n);
  [DllImport("user32.dll")] static extern int GetWindowLong(IntPtr h, int i); [DllImport("user32.dll")] static extern bool GetLayeredWindowAttributes(IntPtr h, out uint k, out byte a, out uint f);
  /// Okno w pełni przezroczyste jest dla człowieka niewidoczne, więc go nie liczymy.
  static bool Przezroczyste(IntPtr h) { uint k, f; byte a; return (GetWindowLong(h, -20) & 0x80000) != 0 && GetLayeredWindowAttributes(h, out k, out a, out f) && (f & 2) != 0 && a < 250; }
  static Dictionary<uint, string> nazwy = new Dictionary<uint, string>();
  static string Plik(uint p) { string n; if (nazwy.TryGetValue(p, out n)) return n; n = ""; var h = OpenProcess(0x1000, false, p); if (h != IntPtr.Zero) { var s = new StringBuilder(600); uint d = 600; if (QueryFullProcessImageName(h, 0, s, ref d)) n = s.ToString(); CloseHandle(h); } nazwy[p] = n; return n; }
  public static List<string> Lista(string[] foldery) { var w = new List<string>(); EnumWindows((h, l) => { if (!IsWindowVisible(h) || IsIconic(h) || Przezroczyste(h)) return true; uint p; GetWindowThreadProcessId(h, out p); var n = Plik(p).ToLower(); foreach (var f in foldery) if (n.StartsWith(f.ToLower())) { R r; GetWindowRect(h, out r); if (r.Pr - r.L > 300 && r.D - r.T > 200) w.Add(h.ToInt64() + "|" + System.IO.Path.GetFileName(n) + "|" + p + "|" + r.L + "," + r.T + "," + (r.Pr - r.L) + "," + (r.D - r.T)); } return true; }, IntPtr.Zero); return w; }
  public static void Zdjecie(long h, string plik) { R r; GetWindowRect(new IntPtr(h), out r); using (var b = new Bitmap(r.Pr - r.L, r.D - r.T)) { using (var g = Graphics.FromImage(b)) { var dc = g.GetHdc(); PrintWindow(new IntPtr(h), dc, 2); g.ReleaseHdc(dc); } b.Save(plik, System.Drawing.Imaging.ImageFormat.Jpeg); } }
}
'@
[void][Okna]::SetProcessDPIAware(); $f = $Foldery.Split(';'); $s = [Diagnostics.Stopwatch]::StartNew(); $ost = -1000; $log = New-Object IO.StreamWriter("$Gdzie\okna.txt"); $log.AutoFlush = $true
while ($s.Elapsed.TotalSeconds -lt $Sekundy -and -not (Test-Path "$Gdzie\koniec")) {
  $l = [Okna]::Lista($f); $t = $s.ElapsedMilliseconds; $log.WriteLine("$([DateTimeOffset]::UtcNow.ToUnixTimeMilliseconds()) $($l -join ' ; ')")
  if ($l.Count -and $t - $ost -ge $Co) { $ost = $t; try { [Okna]::Zdjecie([long]($l[0].Split('|')[0]), "$Gdzie\k$('{0:d6}' -f $t).jpg") } catch {} }
  Start-Sleep -Milliseconds 40
}
$log.Close()
