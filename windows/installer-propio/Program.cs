// Instalador propio de Nsound.
// Un solo .exe con el paquete de la app dentro. Se instala para el usuario actual (sin administrador) en
// %LOCALAPPDATA%\Programs\Nsound, la misma carpeta que usa el instalador de Inno Setup, así que uno se instala encima del otro.
// Opciones (las mismas que entiende la actualización automática de la app):
//   /SILENT o /VERYSILENT   sin ventana          /RELAUNCH=1   abre Nsound al terminar          /DEMO   simula, no escribe nada
// Los datos de la app (biblioteca, listas, ajustes) viven en %LOCALAPPDATA%\LibreStream y no se tocan.
using System;
using System.Diagnostics;
using System.Drawing;
using System.Drawing.Drawing2D;
using System.Drawing.Text;
using System.Globalization;
using System.IO;
using System.IO.Compression;
using System.Linq;
using System.Net;
using System.Reflection;
using System.Runtime.InteropServices;
using System.Security.Cryptography.X509Certificates;
using System.Text;
using System.Threading;
using System.Threading.Tasks;
using System.Windows.Forms;
using Microsoft.Win32;

namespace NsoundSetup
{
    static class Program
    {
        [STAThread]
        static int Main(string[] args)
        {
            try { ServicePointManager.SecurityProtocol |= SecurityProtocolType.Tls12; } catch { }
            bool Tiene(string a) => args.Any(x => x.Equals(a, StringComparison.OrdinalIgnoreCase));
            var dir = args.FirstOrDefault(x => x.StartsWith("/DIR=", StringComparison.OrdinalIgnoreCase));
            if (dir != null) { Motor.Destino = Path.GetFullPath(dir.Substring(5).Trim('"')); Motor.Aislado = true; }
            bool demo = Tiene("/DEMO") || !Motor.HayPaquete;
            if (Tiene("/SILENT") || Tiene("/VERYSILENT"))
            {
                try { Motor.Instalar((p, s) => { }, demo); if (Tiene("/RELAUNCH=1")) Motor.Abrir(); return 0; }
                catch { return 1; }
            }
            Application.EnableVisualStyles();
            Application.SetCompatibleTextRenderingDefault(false);
            Application.Run(new Ventana(demo));
            return 0;
        }
    }

    // Textos en español e inglés (según el idioma de Windows)
    static class T
    {
        public static readonly bool Es = CultureInfo.CurrentUICulture.TwoLetterISOLanguageName == "es";
        static string L(string es, string en) => Es ? es : en;
        public static string Lema => L("Música y vídeos, sin cuentas.", "Music and videos, no accounts.");
        public static string Instalar => L("Instalar", "Install");
        public static string Actualizar => L("Actualizar", "Update");
        public static string TituloActualizar => L("Actualizar Nsound", "Update Nsound");
        public static string Instalando => L("Instalando…", "Installing…");
        public static string Actualizando => L("Actualizando…", "Updating…");
        public static string Preparando => L("Preparando…", "Getting ready…");
        public static string WebView => L("Instalando Microsoft Edge WebView2…", "Installing Microsoft Edge WebView2…");
        public static string Copiando => L("Copiando archivos…", "Copying files…");
        public static string Accesos => L("Creando accesos directos…", "Creating shortcuts…");
        public static string Listo => L("Listo", "Done");
        public static string Instalada => L("Nsound está instalada.", "Nsound is installed.");
        public static string Actualizada => L("Nsound está actualizada.", "Nsound is up to date.");
        public static string Abrir => L("Abrir Nsound", "Open Nsound");
        public static string Fallo => L("No se pudo instalar", "Installation failed");
        public static string Cerrar => L("Cerrar", "Close");
        public static string SinAdmin => L("Sin permisos de administrador", "No administrator rights needed");
        public static string FaltaWebView => L(
            "Falta el componente gratuito Microsoft Edge WebView2. Descárgalo en microsoft.com/edge/webview2 y abre Nsound de nuevo.",
            "The free Microsoft Edge WebView2 component is missing. Get it at microsoft.com/edge/webview2 and open Nsound again.");
        public static string FirmaWebView => L(
            "El instalador de Microsoft Edge WebView2 descargado no tiene una firma válida de Microsoft y no se ha ejecutado. Descárgalo en microsoft.com/edge/webview2 y abre Nsound de nuevo.",
            "The downloaded Microsoft Edge WebView2 installer is not validly signed by Microsoft and was not run. Get it at microsoft.com/edge/webview2 and open Nsound again.");
    }

    // Comprobación Authenticode del instalador de WebView2 descargado: firma válida que encadena a una raíz
    // de confianza de Windows (con comprobación de revocación) y firmante «Microsoft Corporation».
    static class Firma
    {
        static readonly Guid AccionVerificar = new Guid("00AAC56B-CD44-11d0-8CC2-00C04FC295EE");   // WINTRUST_ACTION_GENERIC_VERIFY_V2

        [StructLayout(LayoutKind.Sequential, CharSet = CharSet.Unicode)]
        struct WinTrustFileInfo
        {
            public uint cbStruct;
            [MarshalAs(UnmanagedType.LPWStr)] public string pcwszFilePath;
            public IntPtr hFile;
            public IntPtr pgKnownSubject;
        }

        [StructLayout(LayoutKind.Sequential)]
        struct WinTrustData
        {
            public uint cbStruct;
            public IntPtr pPolicyCallbackData;
            public IntPtr pSIPClientData;
            public uint dwUIChoice;
            public uint fdwRevocationChecks;
            public uint dwUnionChoice;
            public IntPtr pFile;
            public uint dwStateAction;
            public IntPtr hWVTStateData;
            public IntPtr pwszURLReference;
            public uint dwProvFlags;
            public uint dwUIContext;
            public IntPtr pSignatureSettings;
        }

        [DllImport("wintrust.dll", CharSet = CharSet.Unicode)]
        static extern int WinVerifyTrust(IntPtr hwnd, [MarshalAs(UnmanagedType.LPStruct)] Guid pgActionID, ref WinTrustData pWVTData);

        const uint WTD_UI_NONE = 2, WTD_REVOKE_WHOLECHAIN = 1, WTD_CHOICE_FILE = 1;
        const uint WTD_STATEACTION_VERIFY = 1, WTD_STATEACTION_CLOSE = 2, WTD_REVOCATION_CHECK_CHAIN_EXCLUDE_ROOT = 0x80;

        static bool FirmaValida(string ruta)
        {
            var info = new WinTrustFileInfo { cbStruct = (uint)Marshal.SizeOf(typeof(WinTrustFileInfo)), pcwszFilePath = ruta };
            var pInfo = Marshal.AllocHGlobal(Marshal.SizeOf(typeof(WinTrustFileInfo)));
            Marshal.StructureToPtr(info, pInfo, false);
            try
            {
                var datos = new WinTrustData
                {
                    cbStruct = (uint)Marshal.SizeOf(typeof(WinTrustData)),
                    dwUIChoice = WTD_UI_NONE,
                    fdwRevocationChecks = WTD_REVOKE_WHOLECHAIN,
                    dwUnionChoice = WTD_CHOICE_FILE,
                    pFile = pInfo,
                    dwStateAction = WTD_STATEACTION_VERIFY,
                    dwProvFlags = WTD_REVOCATION_CHECK_CHAIN_EXCLUDE_ROOT,
                };
                int r = WinVerifyTrust(IntPtr.Zero, AccionVerificar, ref datos);
                datos.dwStateAction = WTD_STATEACTION_CLOSE;
                WinVerifyTrust(IntPtr.Zero, AccionVerificar, ref datos);
                return r == 0;
            }
            finally
            {
                Marshal.DestroyStructure(pInfo, typeof(WinTrustFileInfo));
                Marshal.FreeHGlobal(pInfo);
            }
        }

        public static bool EsDeMicrosoft(string ruta)
        {
            try
            {
                if (!FirmaValida(ruta)) return false;
                using (var cert = new X509Certificate2(X509Certificate.CreateFromSignedFile(ruta)))
                    return cert.Subject.Split(',').Select(x => x.Trim()).Contains("O=Microsoft Corporation");
            }
            catch { return false; }
        }
    }

    static class Motor
    {
        public static string Destino = Path.Combine(Environment.GetFolderPath(Environment.SpecialFolder.LocalApplicationData), "Programs", "Nsound");
        // /DIR=carpeta: solo copia los archivos (sin accesos ni entrada de desinstalación). Sirve para probar sin tocar tu Nsound instalada.
        public static bool Aislado;
        // Misma clave que usa Inno Setup: solo aparece una entrada «Nsound» en Aplicaciones instaladas
        const string ClaveDesinstalar = @"Software\Microsoft\Windows\CurrentVersion\Uninstall\{7E1B6F52-3C0A-4D6B-9A41-5F0E2B8C7D13}_is1";
        const string WebView2Cliente = @"SOFTWARE\Microsoft\EdgeUpdate\Clients\{F3017226-FE2A-4295-8BDF-00C3A9A7E4C5}";
        const string WebView2Url = "https://go.microsoft.com/fwlink/p/?LinkId=2124703";   // instalador oficial de Microsoft

        public static string FaltaWebView;   // aviso para mostrar al terminar, si no se pudo instalar

        public static Stream Paquete() => Assembly.GetExecutingAssembly().GetManifestResourceStream("payload.zip");
        public static bool HayPaquete { get { using (var s = Paquete()) return s != null; } }
        public static bool YaInstalada => File.Exists(Path.Combine(Destino, "Nsound.exe"));
        public static string Version
        {
            get
            {
                var v = Assembly.GetExecutingAssembly().GetCustomAttribute<AssemblyInformationalVersionAttribute>()?.InformationalVersion ?? "0.0.0";
                return v.Split('+')[0];
            }
        }

        static bool TieneWebView2(RegistryKey raiz)
        {
            using (var k = raiz.OpenSubKey(WebView2Cliente))
            {
                var pv = k?.GetValue("pv") as string;
                return !string.IsNullOrEmpty(pv) && pv != "0.0.0.0";
            }
        }

        public static bool WebView2Instalado()
        {
            try
            {
                using (var hklm = RegistryKey.OpenBaseKey(RegistryHive.LocalMachine, RegistryView.Registry32))
                    if (TieneWebView2(hklm)) return true;
                return TieneWebView2(Registry.CurrentUser);
            }
            catch { return false; }
        }

        public static void Abrir()
        {
            var exe = Path.Combine(Destino, "Nsound.exe");
            if (File.Exists(exe)) Process.Start(new ProcessStartInfo(exe) { UseShellExecute = true, WorkingDirectory = Destino });
        }

        static void CerrarNsound()
        {
            foreach (var p in Process.GetProcessesByName("Nsound"))
            {
                try
                {
                    var ruta = p.MainModule.FileName;
                    if (!ruta.StartsWith(Destino, StringComparison.OrdinalIgnoreCase)) continue;   // solo la que está instalada aquí
                    p.Kill(); p.WaitForExit(5000);
                }
                catch { }
                finally { p.Dispose(); }
            }
        }

        static void InstalarWebView2(Action<float, string> avisa)
        {
            avisa(.03f, T.WebView);
            // Nombre único: nadie puede dejar preparado otro archivo con el mismo nombre en la carpeta temporal
            var archivo = Path.Combine(Path.GetTempPath(), "MicrosoftEdgeWebview2Setup-" + Guid.NewGuid().ToString("N") + ".exe");
            bool firmaMala = false;
            try
            {
                using (var c = new WebClient())
                {
                    c.DownloadProgressChanged += (s, e) => avisa(.03f + .22f * e.ProgressPercentage / 100f, T.WebView);
                    c.DownloadFileTaskAsync(WebView2Url, archivo).GetAwaiter().GetResult();
                }
                // Bloqueado contra escritura y borrado desde que se comprueba la firma hasta que termina de ejecutarse
                using (new FileStream(archivo, FileMode.Open, FileAccess.Read, FileShare.Read))
                {
                    // Solo se ejecuta si lleva una firma Authenticode válida de Microsoft
                    if (!Firma.EsDeMicrosoft(archivo)) { firmaMala = true; return; }
                    // Sin permisos de administrador se instala solo para este usuario
                    using (var p = Process.Start(new ProcessStartInfo(archivo, "/silent /install") { UseShellExecute = false, CreateNoWindow = true }))
                        p.WaitForExit(5 * 60 * 1000);
                }
            }
            catch { }
            finally
            {
                try { File.Delete(archivo); } catch { }
                if (!WebView2Instalado()) FaltaWebView = firmaMala ? T.FirmaWebView : T.FaltaWebView;
            }
        }

        public static void Instalar(Action<float, string> avisa, bool simulado)
        {
            FaltaWebView = null;
            if (simulado)
            {
                var pasos = new[] { T.Preparando, T.Copiando, T.Copiando, T.Accesos };
                for (int i = 0; i <= 100; i++) { avisa(i / 100f, pasos[Math.Min(3, i / 26)]); Thread.Sleep(40); }
                return;
            }
            avisa(0, T.Preparando);
            bool primera = !YaInstalada;
            CerrarNsound();
            if (!WebView2Instalado()) InstalarWebView2(avisa);

            Directory.CreateDirectory(Destino);
            var raiz = Path.GetFullPath(Destino).TrimEnd('\\') + "\\";
            using (var flujo = Paquete())
            using (var zip = new ZipArchive(flujo, ZipArchiveMode.Read))
            {
                long total = zip.Entries.Sum(x => x.Length), hecho = 0;
                foreach (var x in zip.Entries)
                {
                    var nombre = x.FullName.Replace('\\', '/');
                    var ruta = Path.GetFullPath(Path.Combine(Destino, nombre.Replace('/', '\\')));
                    if (!ruta.StartsWith(raiz, StringComparison.OrdinalIgnoreCase)) continue;   // nada fuera de la carpeta
                    if (nombre.EndsWith("/")) { Directory.CreateDirectory(ruta); continue; }
                    Directory.CreateDirectory(Path.GetDirectoryName(ruta));
                    x.ExtractToFile(ruta, true);
                    hecho += x.Length;
                    avisa(.25f + (total == 0 ? .7f : .7f * hecho / total), T.Copiando);
                }
            }

            if (Aislado) { avisa(1, T.Accesos); return; }
            avisa(.96f, T.Accesos);
            var exe = Path.Combine(Destino, "Nsound.exe");
            if (!File.Exists(exe)) throw new FileNotFoundException("Nsound.exe");
            Acceso(Path.Combine(Environment.GetFolderPath(Environment.SpecialFolder.Programs), "Nsound.lnk"), exe);
            // El del escritorio solo la primera vez: si lo quitaste, al actualizar no vuelve
            if (primera) Acceso(Path.Combine(Environment.GetFolderPath(Environment.SpecialFolder.DesktopDirectory), "Nsound.lnk"), exe);
            Desinstalador();
            avisa(1, T.Accesos);
        }

        static void Acceso(string lnk, string exe)
        {
            try
            {
                var sh = Activator.CreateInstance(Type.GetTypeFromProgID("WScript.Shell"));
                dynamic l = ((dynamic)sh).CreateShortcut(lnk);
                l.TargetPath = exe; l.WorkingDirectory = Path.GetDirectoryName(exe); l.IconLocation = exe + ",0"; l.Save();
            }
            catch { }
        }

        const string ScriptDesinstalar = @"$ErrorActionPreference = 'SilentlyContinue'
Add-Type -AssemblyName System.Windows.Forms
$es = (Get-UICulture).TwoLetterISOLanguageName -eq 'es'
$msg = if ($es) { '¿Quitar Nsound de este equipo? Tu biblioteca y tus ajustes no se borran.' } else { 'Remove Nsound from this computer? Your library and settings are kept.' }
if ([System.Windows.Forms.MessageBox]::Show($msg, 'Nsound', 'YesNo', 'Question') -ne 'Yes') { exit }
$dir = $PSScriptRoot
Get-Process Nsound | Where-Object { $_.Path -like ($dir + '*') } | Stop-Process -Force
Start-Sleep -Seconds 1
Remove-Item -LiteralPath (Join-Path ([Environment]::GetFolderPath('Programs')) 'Nsound.lnk') -Force
Remove-Item -LiteralPath (Join-Path ([Environment]::GetFolderPath('DesktopDirectory')) 'Nsound.lnk') -Force
Remove-Item -LiteralPath 'HKCU:\Software\Microsoft\Windows\CurrentVersion\Uninstall\{7E1B6F52-3C0A-4D6B-9A41-5F0E2B8C7D13}_is1' -Recurse -Force
Start-Process cmd.exe -WindowStyle Hidden -ArgumentList ('/c ping 127.0.0.1 -n 3 >nul & rmdir /s /q ""' + $dir + '""')
";

        // Entrada en «Aplicaciones instaladas» y el script que la quita (los datos de la biblioteca se conservan)
        static void Desinstalador()
        {
            var script = Path.Combine(Destino, "desinstalar.ps1");
            File.WriteAllText(script, ScriptDesinstalar, new UTF8Encoding(true));
            foreach (var viejo in Directory.GetFiles(Destino, "unins000.*")) { try { File.Delete(viejo); } catch { } }   // restos del instalador de Inno
            var exe = Path.Combine(Destino, "Nsound.exe");
            using (var k = Registry.CurrentUser.CreateSubKey(ClaveDesinstalar))
            {
                k.SetValue("DisplayName", "Nsound");
                k.SetValue("DisplayVersion", Version);
                k.SetValue("Publisher", "Nsound");
                k.SetValue("InstallLocation", Destino);
                k.SetValue("DisplayIcon", exe);
                k.SetValue("URLInfoAbout", "https://n1x0321.github.io/Nsound/");
                k.SetValue("UninstallString", "powershell.exe -NoProfile -ExecutionPolicy Bypass -WindowStyle Hidden -File \"" + script + "\"");
                k.SetValue("NoModify", 1, RegistryValueKind.DWord);
                k.SetValue("NoRepair", 1, RegistryValueKind.DWord);
            }
        }
    }

    class Ventana : Form
    {
        enum Fase { Inicio, Instalando, Listo, Error }
        const float Ancho = 460, Alto = 340;

        readonly bool simulado, actualizando, claro;
        readonly Image logo;
        readonly System.Windows.Forms.Timer reloj = new System.Windows.Forms.Timer { Interval = 16 };
        volatile Fase fase = Fase.Inicio;
        volatile float progreso;
        volatile string estado = "";
        float mostrado, t;
        string aviso;
        readonly RectangleF boton = new RectangleF(130, 262, 200, 46), cerrar = new RectangleF(Ancho - 40, 8, 30, 30);
        bool sobreBoton, sobreCerrar;
        Point arrastre;

        // Paleta según el modo de Windows (claro u oscuro)
        readonly Color fondoArriba, fondoAbajo, texto, suave, acento, acentoSobre, acento2, pista;

        public Ventana(bool simulado)
        {
            this.simulado = simulado;
            actualizando = Motor.YaInstalada;
            claro = ModoClaro();
            if (claro)
            {
                fondoArriba = Color.FromArgb(226, 232, 248); fondoAbajo = Color.FromArgb(245, 246, 250);
                texto = Color.FromArgb(15, 24, 38); suave = Color.FromArgb(74, 80, 100);
                acento = Color.FromArgb(37, 99, 235); acentoSobre = Color.FromArgb(59, 120, 245); acento2 = Color.FromArgb(255, 42, 77); pista = Color.FromArgb(220, 224, 236);
            }
            else
            {
                fondoArriba = Color.FromArgb(52, 22, 34); fondoAbajo = Color.FromArgb(20, 22, 26);
                texto = Color.White; suave = Color.FromArgb(160, 164, 174);
                acento = Color.FromArgb(255, 42, 77); acentoSobre = Color.FromArgb(255, 80, 108); acento2 = Color.FromArgb(59, 130, 246); pista = Color.FromArgb(40, 44, 52);
            }
            using (var s = Assembly.GetExecutingAssembly().GetManifestResourceStream(claro ? "logo-claro.png" : "logo-oscuro.png"))
                logo = Image.FromStream(s);

            Text = actualizando ? T.TituloActualizar : "Nsound";
            AccessibleName = Text;
            FormBorderStyle = FormBorderStyle.None; StartPosition = FormStartPosition.CenterScreen;
            AutoScaleMode = AutoScaleMode.None; DoubleBuffered = true; KeyPreview = true;
            float esc;
            using (var g = CreateGraphics()) esc = g.DpiX / 96f;
            ClientSize = new Size((int)(Ancho * esc), (int)(Alto * esc));
            Icon = Icon.ExtractAssociatedIcon(Assembly.GetExecutingAssembly().Location);
            Redondear();
            SizeChanged += (_, __) => Redondear();

            reloj.Tick += (_, __) => { t += .016f; mostrado += (progreso - mostrado) * .12f; Invalidate(); };
            reloj.Start();

            MouseDown += (_, e) => arrastre = e.Location;
            MouseMove += (_, e) =>
            {
                var p = Logico(e.Location);
                sobreBoton = fase != Fase.Instalando && boton.Contains(p);
                sobreCerrar = fase != Fase.Instalando && cerrar.Contains(p);
                Cursor = sobreBoton || sobreCerrar ? Cursors.Hand : Cursors.Default;
                if (e.Button == MouseButtons.Left && !boton.Contains(Logico(arrastre)) && !cerrar.Contains(Logico(arrastre)))
                    Location = new Point(Location.X + e.X - arrastre.X, Location.Y + e.Y - arrastre.Y);
            };
            MouseClick += (_, e) =>
            {
                var p = Logico(e.Location);
                if (fase == Fase.Instalando) return;
                if (cerrar.Contains(p)) Close(); else if (boton.Contains(p)) Pulsar();
            };
            KeyDown += (_, e) =>
            {
                if (fase == Fase.Instalando) return;
                if (e.KeyCode == Keys.Escape) Close();
                else if (e.KeyCode == Keys.Enter) Pulsar();
            };
            FormClosing += (_, e) => { if (fase == Fase.Instalando) e.Cancel = true; };
        }

        static bool ModoClaro()
        {
            try { return Convert.ToInt32(Registry.GetValue(@"HKEY_CURRENT_USER\Software\Microsoft\Windows\CurrentVersion\Themes\Personalize", "AppsUseLightTheme", 0)) == 1; }
            catch { return false; }
        }

        float Escala => Width / Ancho;
        PointF Logico(Point p) => new PointF(p.X / Escala, p.Y / Escala);

        void Redondear()
        {
            using (var r = Redondo(new RectangleF(0, 0, Width, Height), 24 * Escala)) Region = new Region(r);
        }

        static GraphicsPath Redondo(RectangleF r, float d)
        {
            var p = new GraphicsPath();
            p.AddArc(r.X, r.Y, d, d, 180, 90); p.AddArc(r.Right - d, r.Y, d, d, 270, 90);
            p.AddArc(r.Right - d, r.Bottom - d, d, d, 0, 90); p.AddArc(r.X, r.Bottom - d, d, d, 90, 90);
            p.CloseFigure(); return p;
        }

        async void Pulsar()
        {
            if (fase == Fase.Listo) { try { Motor.Abrir(); } catch { } Close(); return; }
            if (fase == Fase.Error) { Close(); return; }
            fase = Fase.Instalando; sobreBoton = sobreCerrar = false; Cursor = Cursors.Default;
            try
            {
                await Task.Run(() => Motor.Instalar((p, s) => { progreso = p; estado = s; }, simulado));
                aviso = Motor.FaltaWebView;
                fase = Fase.Listo;
            }
            catch (Exception ex) { estado = ex.Message; fase = Fase.Error; }
        }

        protected override void OnPaint(PaintEventArgs e)
        {
            var g = e.Graphics;
            g.SmoothingMode = SmoothingMode.AntiAlias; g.InterpolationMode = InterpolationMode.HighQualityBicubic;
            g.TextRenderingHint = TextRenderingHint.AntiAliasGridFit;
            using (var br = new LinearGradientBrush(ClientRectangle, fondoArriba, fondoAbajo, 80f)) g.FillRectangle(br, ClientRectangle);
            g.ScaleTransform(Escala, Escala);

            var f = fase;
            int dy = (int)(Math.Sin(t * 1.6) * 5);
            g.DrawImage(logo, new RectangleF(Ancho / 2 - 46, 34 + dy, 92, 92));
            using (var fT = new Font("Segoe UI Semibold", 22f, FontStyle.Regular, GraphicsUnit.Pixel))
            using (var fS = new Font("Segoe UI", 13f, FontStyle.Regular, GraphicsUnit.Pixel))
            using (var fB = new Font("Segoe UI Semibold", 15f, FontStyle.Regular, GraphicsUnit.Pixel))
            using (var fP = new Font("Segoe UI", 11f, FontStyle.Regular, GraphicsUnit.Pixel))
            using (var c = new StringFormat { Alignment = StringAlignment.Center, Trimming = StringTrimming.EllipsisWord })
            using (var bt = new SolidBrush(texto)) using (var bs = new SolidBrush(suave))
            {
                string titulo = f == Fase.Inicio ? (actualizando ? T.TituloActualizar : "Nsound")
                              : f == Fase.Instalando ? (actualizando ? T.Actualizando : T.Instalando)
                              : f == Fase.Listo ? T.Listo : T.Fallo;
                string sub = f == Fase.Inicio ? T.Lema : f == Fase.Instalando ? estado
                           : f == Fase.Listo ? (aviso ?? (actualizando ? T.Actualizada : T.Instalada)) : estado;
                g.DrawString(titulo, fT, bt, new RectangleF(0, 134, Ancho, 40), c);
                g.DrawString(sub, fS, bs, new RectangleF(30, 176, Ancho - 60, 50), c);

                if (f == Fase.Instalando)
                {
                    var barra = new RectangleF(100, 232, 260, 8);
                    using (var p = Redondo(barra, 8)) using (var b = new SolidBrush(pista)) g.FillPath(b, p);
                    float w = Math.Max(8, barra.Width * mostrado);
                    using (var p = Redondo(new RectangleF(barra.X, barra.Y, w, 8), 8)) using (var b = new LinearGradientBrush(barra, acento, acento2, 0f)) g.FillPath(b, p);
                    using (var b = new SolidBrush(Color.FromArgb(200, acento)))
                        for (int i = 0; i < 7; i++)
                        {
                            float h = 6 + 16 * (float)(.5 + .5 * Math.Sin(t * 6 + i * .9));
                            g.FillRectangle(b, Ancho / 2 - 31 + i * 9, 292 - h, 5, h);
                        }
                }
                else
                {
                    string txt = f == Fase.Inicio ? (actualizando ? T.Actualizar : T.Instalar) : f == Fase.Listo ? T.Abrir : T.Cerrar;
                    using (var p = Redondo(boton, 20)) using (var b = new SolidBrush(sobreBoton ? acentoSobre : acento)) g.FillPath(b, p);
                    g.DrawString(txt, fB, Brushes.White, new RectangleF(boton.X, boton.Y + 13, boton.Width, 30), c);
                    using (var l = new Pen(sobreCerrar ? texto : suave, 1.6f))
                    {
                        g.DrawLine(l, cerrar.X + 10, cerrar.Y + 10, cerrar.X + 20, cerrar.Y + 20);
                        g.DrawLine(l, cerrar.X + 20, cerrar.Y + 10, cerrar.X + 10, cerrar.Y + 20);
                    }
                }
                if (f == Fase.Inicio)
                    g.DrawString(T.SinAdmin + "  ·  v" + Motor.Version, fP, bs, new RectangleF(0, 316, Ancho, 18), c);
            }
        }

        protected override void Dispose(bool disposing)
        {
            if (disposing) { reloj.Dispose(); logo.Dispose(); }
            base.Dispose(disposing);
        }
    }
}
