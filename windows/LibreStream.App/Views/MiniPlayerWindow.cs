using System.Runtime.InteropServices;
using Microsoft.UI;
using Microsoft.UI.Windowing;
using Microsoft.UI.Xaml;
using Microsoft.UI.Xaml.Controls;
using Microsoft.UI.Xaml.Input;
using Microsoft.UI.Xaml.Media;
using Microsoft.UI.Xaml.Media.Animation;
using Microsoft.UI.Xaml.Shapes;

namespace LibreStream.App;

/// <summary>
/// Mini reproductor compacto y apaisado (diseño D, 260×192 dips de diseño), siempre encima (se puede soltar con la chincheta), con borde de 1 px
/// de acento y esquinas redondeadas. Arriba: carátula pequeña, título, artista, barritas con «tono · BPM» y guardar (corazón). Debajo: barra de
/// progreso fina que crece al pasar el ratón (se pincha o se arrastra) con el tiempo, y una fila de controles: volumen · anterior ·
/// reproducir/pausa (con ondas) · siguiente · chincheta. Volver a la ventana grande y cerrar salen como una franja pequeña arriba a la
/// derecha solo con el ratón encima. Se arrastra desde cualquier parte (doble clic en la carátula: pequeña ↔ grande) y se cambia de tamaño
/// desde la esquina. Atajos: Espacio = reproducir/pausa, ← / → = ∓5 s, Ctrl + ← / → = pista anterior / siguiente, ↑ / ↓ = volumen,
/// M = silencio, L = guardar. Las animaciones duran 150–250 ms y se quitan si Windows tiene «reducir animaciones». No reproduce nada:
/// la ventana principal le manda lo que suena y recibe sus pulsaciones.
/// Hecha solo con código (sin XAML).
/// </summary>
public sealed class MiniPlayerWindow : Window
{
    [DllImport("user32.dll")] private static extern uint GetDpiForWindow(IntPtr hWnd);
    [DllImport("user32.dll", EntryPoint = "GetWindowLongPtrW")] private static extern IntPtr GetWindowLongPtr(IntPtr hWnd, int index);
    [DllImport("user32.dll", EntryPoint = "SetWindowLongPtrW")] private static extern IntPtr SetWindowLongPtr(IntPtr hWnd, int index, IntPtr value);
    [DllImport("user32.dll")] private static extern bool ReleaseCapture();
    [DllImport("user32.dll")] private static extern bool GetCursorPos(out CursorPoint p);
    [DllImport("user32.dll")] private static extern IntPtr SendMessage(IntPtr hWnd, uint msg, IntPtr wParam, IntPtr lParam);
    [DllImport("dwmapi.dll")] private static extern int DwmSetWindowAttribute(IntPtr hwnd, int attr, ref int value, int size);
    [StructLayout(LayoutKind.Sequential)] private struct CursorPoint { public int X, Y; }

    private const double DesignW = 260, DesignH = 192;   // tamaño de diseño: todo lo demás se escala a partir de él

    private readonly Windows.UI.ViewManagement.UISettings _ui = new();
    private readonly ImageBrush _backdrop = new() { Stretch = Stretch.UniformToFill, Opacity = 0.3 };
    private readonly Image _art = new() { Stretch = Stretch.UniformToFill };
    private readonly Grid _artTile = new() { Width = 76, Height = 76, CornerRadius = new CornerRadius(18), VerticalAlignment = VerticalAlignment.Top, RenderTransformOrigin = new Windows.Foundation.Point(0.5, 0.5) };
    private readonly ScaleTransform _artScale = new();
    private readonly GradientStop _glowStop = new() { Offset = 0.25 };
    private readonly GradientStop _glowEnd = new() { Offset = 1 };
    private readonly SolidColorBrush _glowBrush = new(Windows.UI.Color.FromArgb(255, 0xFF, 0x4D, 0x62));
    private readonly Marquee _title;
    private readonly Marquee _artist;
    private readonly TextBlock _keyBpm = new() { FontSize = 11, Opacity = 0.55, VerticalAlignment = VerticalAlignment.Center, TextTrimming = TextTrimming.CharacterEllipsis, MaxLines = 1 };
    private readonly StackPanel _eq = new() { Orientation = Orientation.Horizontal, Spacing = 2, Height = 12, VerticalAlignment = VerticalAlignment.Center, Visibility = Visibility.Collapsed };
    private readonly TextBlock _elapsed = new() { FontSize = 10, Opacity = 0.7, Text = "0:00" };
    private readonly TextBlock _total = new() { FontSize = 10, Opacity = 0.7, Text = "0:00", HorizontalAlignment = HorizontalAlignment.Right };
    private readonly FontIcon _playIcon = new() { Glyph = "", FontSize = 20 };   // E768 = reproducir, E769 = pausa
    private readonly Ellipse _halo = new() { Width = 50, Height = 50, Opacity = 0, IsHitTestVisible = false, RenderTransformOrigin = new Windows.Foundation.Point(0.5, 0.5) };
    private readonly ScaleTransform _haloScale = new();
    private readonly Button _save = new() { Width = 32, Height = 32, Padding = new Thickness(0), CornerRadius = new CornerRadius(16), HorizontalAlignment = HorizontalAlignment.Right, VerticalAlignment = VerticalAlignment.Bottom, BorderThickness = new Thickness(0), Background = new SolidColorBrush(Colors.Transparent) };
    private readonly Grid _root = new();
    private readonly Storyboard _pulse = new();

    // Barra de progreso propia: fina, crece al pasar el ratón, se pincha o se arrastra
    private readonly Grid _bar = new() { Height = 18, Background = new SolidColorBrush(Colors.Transparent) };
    private readonly Grid _rail = new() { Height = 4, VerticalAlignment = VerticalAlignment.Center, RenderTransformOrigin = new Windows.Foundation.Point(0.5, 0.5) };
    private readonly ScaleTransform _railScale = new();
    private readonly Border _fill = new() { Height = 4, Width = 0, CornerRadius = new CornerRadius(2), HorizontalAlignment = HorizontalAlignment.Left };
    private readonly Ellipse _thumb = new() { Width = 12, Height = 12, HorizontalAlignment = HorizontalAlignment.Left, VerticalAlignment = VerticalAlignment.Center, Opacity = 0, IsHitTestVisible = false };
    private double _pos, _dur, _scrubPos;

    // Volumen
    private readonly Button _volBtn = new() { Width = 36, Height = 36, Padding = new Thickness(0), CornerRadius = new CornerRadius(18), BorderThickness = new Thickness(0), Background = new SolidColorBrush(Colors.Transparent) };
    private readonly FontIcon _volIcon = new() { Glyph = "", FontSize = 16 };
    private readonly Slider _vol = new() { Minimum = 0, Maximum = 100, Value = 80, Width = 150, IsThumbToolTipEnabled = false };
    private readonly StackPanel _volPanel = new() { Orientation = Orientation.Horizontal, Spacing = 8 };
    private double _volume = 80, _beforeMute = 80;

    private readonly FontIcon _pinIcon = new() { Glyph = "", FontSize = 14 };
    private readonly Grid _top = new() { Height = 32, HorizontalAlignment = HorizontalAlignment.Right, VerticalAlignment = VerticalAlignment.Top, Opacity = 0, IsHitTestVisible = false };

    private bool _setting, _scrubbing, _small, _pulsing, _overBar, _wasSaved;
    private readonly bool _live;   // la ventana principal manda los niveles del sonido real (barritas y carátula siguen la música)
    private string? _trackId;

    /// <summary>El usuario movió el volumen (0–100) en la tarjeta.</summary>
    public event Action<double>? VolumeChanged;

    /// <summary>true si Windows no pide «reducir animaciones».</summary>
    private bool Animations { get { try { return _ui.AnimationsEnabled; } catch { return true; } } }

    public MiniPlayerWindow(Action previous, Action playPause, Action next, Action expand, Action<double> seek, Action save, ElementTheme theme, bool live = false)
    {
        _live = live;
        _title = new Marquee(16, bold: true, 1.0, () => Animations);
        _artist = new Marquee(12, bold: false, 0.72, () => Animations);
        Title = "Nsound";
        _root.Width = DesignW; _root.Height = DesignH;

        // Sin barra de título ni borde, siempre encima; Windows 11 le redondea las esquinas
        ExtendsContentIntoTitleBar = true;   // el contenido ocupa también el hueco de la barra de título: sin franja vacía debajo
        OverlappedPresenter? presenter = AppWindow.Presenter as OverlappedPresenter;
        if (presenter is not null)
        {
            presenter.SetBorderAndTitleBar(true, false);   // con borde de DWM (se pinta del color del fondo) y sin barra de título
            presenter.IsAlwaysOnTop = true;
            presenter.IsMaximizable = false;
            presenter.IsMinimizable = false;
            presenter.IsResizable = false;
        }
        var hwnd = WinRT.Interop.WindowNative.GetWindowHandle(this);
        // Sin barra de título de verdad: si no, Windows deja su hueco (una franja negra) bajo la tarjeta
        try { var st = GetWindowLongPtr(hwnd, -16).ToInt64(); SetWindowLongPtr(hwnd, -16, (IntPtr)(st & ~0x00C00000L)); } catch { /* se queda como estaba */ }
        void Frame()
        {
            try
            {
                var bgc = ((SolidColorBrush)Application.Current.Resources["NsBgBrush"]).Color;
                var round = 2; DwmSetWindowAttribute(hwnd, 33, ref round, sizeof(int));                       // esquinas redondeadas
                var edge = bgc.R | bgc.G << 8 | bgc.B << 16; DwmSetWindowAttribute(hwnd, 34, ref edge, sizeof(int));   // el filo del borde, del color del fondo
            }
            catch { /* Windows 10: esquinas rectas */ }
        }
        Frame();
        Activated += (_, _) => Frame();   // WinUI vuelve a pintar el marco al mostrarse
        var scale = Math.Max(1.0, GetDpiForWindow(hwnd) / 96.0);
        void SetWidth(double dips) => AppWindow.ResizeClient(new Windows.Graphics.SizeInt32((int)(dips * scale), (int)(dips * DesignH / DesignW * scale)));   // misma proporción siempre
        _small = true; SetWidth(260);
        try { AppWindow.SetIcon(System.IO.Path.Combine(AppContext.BaseDirectory, "Assets", "icon.ico")); } catch { /* sin icono: se queda el predeterminado */ }

        var bg = ((SolidColorBrush)Application.Current.Resources["NsBgBrush"]).Color;
        var accent = (Brush)Application.Current.Resources["NsAccentBrush"];
        var onAccent = (Brush)Application.Current.Resources["TextOnAccentFillColorPrimaryBrush"];
        var textBrush = (Brush)Application.Current.Resources["TextFillColorPrimaryBrush"];
        Windows.UI.Color Bg(byte a) => Windows.UI.Color.FromArgb(a, bg.R, bg.G, bg.B);

        // Los botones no cogen el foco al pulsarlos: así el Espacio y las flechas siempre son los atajos de la tarjeta
        Button Icon(string glyph, Action click, string name, double size = 18, double box = 40)
        {
            var b = new Button { Content = new FontIcon { Glyph = glyph, FontSize = size }, Width = box, Height = box, Padding = new Thickness(0),
                CornerRadius = new CornerRadius(box / 2), Background = new SolidColorBrush(Colors.Transparent), BorderThickness = new Thickness(0) };
            Microsoft.UI.Xaml.Automation.AutomationProperties.SetName(b, name);
            ToolTipService.SetToolTip(b, name);
            b.Click += (_, _) => click();
            Juicy(b);
            return b;
        }

        // Capas del fondo (todas con las esquinas de la tarjeta): color de la app, portada desenfocada muy tenue y brillo de la canción
        var radius = new CornerRadius(26);
        _root.Children.Add(new Border { CornerRadius = radius, Background = new SolidColorBrush(bg), IsHitTestVisible = false });
        _root.Children.Add(new Border { CornerRadius = radius, Background = _backdrop, IsHitTestVisible = false });
        _root.Children.Add(new Border
        {
            Width = 240, Height = 190, CornerRadius = radius, HorizontalAlignment = HorizontalAlignment.Left, VerticalAlignment = VerticalAlignment.Top, IsHitTestVisible = false,
            Background = new RadialGradientBrush { Center = new Windows.Foundation.Point(0.3, 0.45), GradientOrigin = new Windows.Foundation.Point(0.3, 0.45), GradientStops = { _glowStop, _glowEnd } },
        });

        _root.Children.Add(new Border   // cristal: un velo más claro arriba, igual que la barra de la pantalla de la canción
        {
            CornerRadius = radius, IsHitTestVisible = false,
            Background = new LinearGradientBrush { StartPoint = new Windows.Foundation.Point(0, 0), EndPoint = new Windows.Foundation.Point(0, 1), GradientStops = { new GradientStop { Color = Windows.UI.Color.FromArgb(0x26, 255, 255, 255), Offset = 0 }, new GradientStop { Color = Windows.UI.Color.FromArgb(0x08, 255, 255, 255), Offset = 1 } } },
        });

        var content = new Grid { Margin = new Thickness(12, 12, 12, 8) };
        content.RowDefinitions.Add(new RowDefinition { Height = GridLength.Auto });
        content.RowDefinitions.Add(new RowDefinition { Height = GridLength.Auto });
        content.RowDefinitions.Add(new RowDefinition { Height = GridLength.Auto });
        content.RowDefinitions.Add(new RowDefinition { Height = new GridLength(1, GridUnitType.Star) });
        _root.Children.Add(content);

        // Fila de arriba: carátula pequeña (doble clic: pequeña ↔ grande) y, a su derecha, título, artista, barritas con tono · BPM y guardar
        _artTile.RenderTransform = _artScale;
        _artTile.Children.Add(new FontIcon { Glyph = "\uE8D6", FontSize = 28, Opacity = 0.5 });
        _art.OpacityTransition = new ScalarTransition { Duration = TimeSpan.FromMilliseconds(250) };
        _artTile.Children.Add(_art);
        _artTile.DoubleTapped += (_, _) => { _small = !_small; SetWidth(_small ? 260 : 340); };

        foreach (var h in new[] { 0.6, 1.0, 0.4 })
        {
            var bar = new Rectangle { Width = 3, Height = 12, RadiusX = 1.5, RadiusY = 1.5, Fill = _glowBrush, RenderTransformOrigin = new Windows.Foundation.Point(0.5, 1), RenderTransform = new ScaleTransform { ScaleY = h } };
            _eq.Children.Add(bar);
        }
        var line3 = new StackPanel { Orientation = Orientation.Horizontal, Spacing = 7, VerticalAlignment = VerticalAlignment.Bottom, Margin = new Thickness(0, 0, 0, 8) };
        line3.Children.Add(_eq); line3.Children.Add(_keyBpm);
        Microsoft.UI.Xaml.Automation.AutomationProperties.SetName(_save, "Guardar en Mi biblioteca");
        ToolTipService.SetToolTip(_save, "Guardar en Mi biblioteca (L)");
        _save.Click += (_, _) => save();
        Juicy(_save);
        var right = new Grid { Margin = new Thickness(12, 0, 0, 0) };
        right.ColumnDefinitions.Add(new ColumnDefinition { Width = new GridLength(1, GridUnitType.Star) });
        right.ColumnDefinitions.Add(new ColumnDefinition { Width = GridLength.Auto });
        right.RowDefinitions.Add(new RowDefinition { Height = GridLength.Auto });
        right.RowDefinitions.Add(new RowDefinition { Height = GridLength.Auto });
        right.RowDefinitions.Add(new RowDefinition { Height = new GridLength(1, GridUnitType.Star) });
        Grid.SetColumnSpan(_title, 2); right.Children.Add(_title);
        Grid.SetRow(_artist, 1); Grid.SetColumnSpan(_artist, 2); _artist.Margin = new Thickness(0, 2, 0, 0); right.Children.Add(_artist);
        Grid.SetRow(line3, 2); right.Children.Add(line3);
        Grid.SetRow(_save, 2); Grid.SetColumn(_save, 1); right.Children.Add(_save);
        var head = new Grid();
        head.ColumnDefinitions.Add(new ColumnDefinition { Width = GridLength.Auto });
        head.ColumnDefinitions.Add(new ColumnDefinition { Width = new GridLength(1, GridUnitType.Star) });
        head.Children.Add(_artTile);
        Grid.SetColumn(right, 1); head.Children.Add(right);
        content.Children.Add(head);

        // Progreso: barra fina que crece al pasar el ratón, con el tiempo actual y el total debajo
        _rail.RenderTransform = _railScale;
        _rail.Children.Add(new Border { Height = 4, CornerRadius = new CornerRadius(2), Background = textBrush, Opacity = 0.22 });
        _fill.Background = accent;
        _rail.Children.Add(_fill);
        _thumb.Fill = textBrush;
        _bar.Children.Add(_rail);
        _bar.Children.Add(_thumb);
        _bar.SizeChanged += (_, _) => LayoutBar();
        _bar.PointerEntered += (_, _) => { _overBar = true; GrowBar(true); };
        _bar.PointerExited += (_, _) => { _overBar = false; if (!_scrubbing) GrowBar(false); };
        _bar.PointerPressed += (_, e) =>
        {
            if (!e.GetCurrentPoint(_bar).Properties.IsLeftButtonPressed) return;
            e.Handled = true;   // no arrastra la ventana
            if (_dur <= 0) return;
            _scrubbing = true;
            _bar.CapturePointer(e.Pointer);
            GrowBar(true);
            Scrub(e);
        };
        _bar.PointerMoved += (_, e) => { if (_scrubbing) Scrub(e); };
        _bar.PointerReleased += (_, e) =>
        {
            if (!_scrubbing) return;
            Scrub(e);
            _scrubbing = false;
            var to = _scrubPos;
            _bar.ReleasePointerCapture(e.Pointer);
            e.Handled = true;
            if (!_overBar) GrowBar(false);
            _pos = to;
            seek(to);
        };
        _bar.PointerCaptureLost += (_, _) => { _scrubbing = false; if (!_overBar) GrowBar(false); LayoutBar(); };
        var times = new Grid { Margin = new Thickness(0, -3, 0, 0) };
        times.Children.Add(_elapsed); times.Children.Add(_total);
        var progress = new StackPanel { Margin = new Thickness(2, 8, 2, 0) };
        progress.Children.Add(_bar); progress.Children.Add(times);
        Grid.SetRow(progress, 1); content.Children.Add(progress);

        // Controles en una sola fila: Volumen · Anterior · Reproducir/Pausa (con ondas) · Siguiente · Chincheta
        var playBtn = new Button { Content = _playIcon, Width = 50, Height = 50, Padding = new Thickness(0), CornerRadius = new CornerRadius(25), Background = accent, BorderThickness = new Thickness(0) };
        _playIcon.Foreground = onAccent;
        Microsoft.UI.Xaml.Automation.AutomationProperties.SetName(playBtn, "Reproducir o pausar");
        ToolTipService.SetToolTip(playBtn, "Reproducir o pausar (Espacio)");
        playBtn.Click += (_, _) => playPause();
        Juicy(playBtn, 1.07);
        _halo.Fill = accent;
        _halo.RenderTransform = _haloScale;
        var playHost = new Grid { Width = 50, Height = 50 };
        playHost.Children.Add(_halo); playHost.Children.Add(playBtn);
        var prevBtn = Icon("\uE892", previous, "Anterior (Ctrl + ←)", 18, 40);
        var nextBtn = Icon("\uE893", next, "Siguiente (Ctrl + →)", 18, 40);

        var pinBtn = Icon("\uE718", () => { }, "Anclada encima de las demás ventanas", 14, 36);
        pinBtn.Content = _pinIcon;
        var pinned = true;
        void ShowPin()
        {
            _pinIcon.Foreground = pinned ? accent : textBrush;
            _pinIcon.Opacity = pinned ? 1 : 0.7;
            var tip = pinned ? "Anclada encima de las demás ventanas (clic para soltarla)" : "Anclar encima de las demás ventanas";
            ToolTipService.SetToolTip(pinBtn, tip);
            Microsoft.UI.Xaml.Automation.AutomationProperties.SetName(pinBtn, tip);
        }
        pinBtn.Click += (_, _) => { pinned = !pinned; if (presenter is not null) presenter.IsAlwaysOnTop = pinned; ShowPin(); };
        ShowPin();

        BuildVolume();
        Microsoft.UI.Xaml.Automation.AutomationProperties.SetName(_volBtn, "Volumen");
        ToolTipService.SetToolTip(_volBtn, "Volumen (↑ ↓ · M: silencio)");
        _volBtn.Content = _volIcon;
        Juicy(_volBtn);

        var controls = new Grid { Margin = new Thickness(0, 2, 0, 0) };
        foreach (var w in new[] { new GridLength(1, GridUnitType.Star), new GridLength(1, GridUnitType.Star), GridLength.Auto, new GridLength(1, GridUnitType.Star), new GridLength(1, GridUnitType.Star) })
            controls.ColumnDefinitions.Add(new ColumnDefinition { Width = w });
        void Put(FrameworkElement e, int col) { e.HorizontalAlignment = HorizontalAlignment.Center; e.VerticalAlignment = VerticalAlignment.Center; Grid.SetColumn(e, col); controls.Children.Add(e); }
        Put(_volBtn, 0); Put(prevBtn, 1); Put(playHost, 2); Put(nextBtn, 3); Put(pinBtn, 4);
        Grid.SetRow(controls, 2); content.Children.Add(controls);

        // Franja de arriba a la derecha (superpuesta, no mueve nada): volver a Nsound y cerrar; solo se ve con el ratón encima
        _top.Background = new SolidColorBrush(Bg(0xEE));
        _top.CornerRadius = new CornerRadius(0, 26, 0, 16);
        var expandBtn = Icon("\uE73F", expand, "Volver a la ventana grande de Nsound", 13, 28);
        var closeBtn = Icon("\uE711", () => Close(), "Cerrar el mini reproductor", 12, 28);
        var topRow = new StackPanel { Orientation = Orientation.Horizontal, Spacing = 2, Margin = new Thickness(8, 2, 6, 2), VerticalAlignment = VerticalAlignment.Center };
        topRow.Children.Add(expandBtn); topRow.Children.Add(closeBtn);
        _top.Children.Add(topRow);
        _root.Children.Add(_top);
        _root.Children.Add(new Border { CornerRadius = radius, BorderBrush = new LinearGradientBrush { StartPoint = new Windows.Foundation.Point(0, 0), EndPoint = new Windows.Foundation.Point(0, 1), GradientStops = { new GradientStop { Color = Windows.UI.Color.FromArgb(0x66, 255, 255, 255), Offset = 0 }, new GradientStop { Color = Windows.UI.Color.FromArgb(0x14, 255, 255, 255), Offset = 1 } } }, BorderThickness = new Thickness(1), IsHitTestVisible = false });   // borde de cristal

        SetSaved(false);
        SetVolume(80);
        _root.RequestedTheme = theme;
        _volPanel.RequestedTheme = theme;
        BuildPulse();

        // Tirador de la esquina de abajo a la derecha: arrastrando se cambia el tamaño (de 220 a 560 puntos de ancho)
        var grip = new Border { Width = 30, Height = 30, HorizontalAlignment = HorizontalAlignment.Right, VerticalAlignment = VerticalAlignment.Bottom, Background = new SolidColorBrush(Colors.Transparent) };
        grip.Child = new TextBlock { Text = "◢", FontSize = 12, Opacity = 0.35, HorizontalAlignment = HorizontalAlignment.Right, VerticalAlignment = VerticalAlignment.Bottom, Margin = new Thickness(0, 0, 7, 5) };
        ToolTipService.SetToolTip(grip, "Arrastra para cambiar el tamaño · doble clic en la carátula: pequeña o grande");
        CursorPoint start = default; int startW = 0;
        grip.PointerPressed += (_, e) => { e.Handled = true; grip.CapturePointer(e.Pointer); GetCursorPos(out start); startW = AppWindow.ClientSize.Width; };
        grip.PointerMoved += (_, e) =>
        {
            if (!e.GetCurrentPoint(grip).Properties.IsLeftButtonPressed) return;
            GetCursorPos(out var now);
            var w = Math.Clamp(startW + (now.X - start.X), (int)(220 * scale), (int)(560 * scale));
            AppWindow.ResizeClient(new Windows.Graphics.SizeInt32(w, (int)(w * DesignH / DesignW)));
        };
        grip.PointerReleased += (_, e) => grip.ReleasePointerCapture(e.Pointer);

        // Todo el contenido se escala con la ventana (ancho y alto a la vez)
        var host = new Grid { Background = new SolidColorBrush(bg) };
        host.Children.Add(new Viewbox { Stretch = Stretch.Uniform, Child = _root });
        host.Children.Add(grip);
        // La tarjeta puede tener el foco del teclado (los botones no lo cogen): así Espacio, flechas, M y L siempre llegan
        var shell = new ContentControl { Content = host, IsTabStop = true, UseSystemFocusVisuals = false, Padding = new Thickness(0), BorderThickness = new Thickness(0),
            HorizontalContentAlignment = HorizontalAlignment.Stretch, VerticalContentAlignment = VerticalAlignment.Stretch };
        Content = shell;
        Activated += (_, a) => { if (a.WindowActivationState != WindowActivationState.Deactivated) shell.Focus(FocusState.Programmatic); };
        Closed += (_, _) => { _pulse.Stop(); _title.Stop(); _artist.Stop(); };   // nada de animaciones sueltas tras cerrar
        SetGlow(((SolidColorBrush)accent).Color);

        // Arrastrar la ventana desde cualquier parte que no sea un botón, la barra o el tirador (esos marcan el evento como atendido)
        // El arrastre empieza al mover (más de 4 px con el botón pulsado), no al pulsar: así el doble clic de la carátula llega entero
        Windows.Foundation.Point? downAt = null;
        host.PointerPressed += (_, e) =>
        {
            shell.Focus(FocusState.Programmatic);
            if (e.Handled || !e.GetCurrentPoint(host).Properties.IsLeftButtonPressed) return;
            downAt = e.GetCurrentPoint(host).Position;
        };
        host.PointerMoved += (_, e) =>
        {
            if (downAt is not { } d) return;
            var pt = e.GetCurrentPoint(host);
            if (!pt.Properties.IsLeftButtonPressed) { downAt = null; return; }
            if (Math.Abs(pt.Position.X - d.X) < 4 && Math.Abs(pt.Position.Y - d.Y) < 4) return;
            downAt = null;
            ReleaseCapture(); SendMessage(hwnd, 0xA1, (IntPtr)2, IntPtr.Zero);   // como si fuera la barra de título
        };
        host.PointerReleased += (_, _) => downAt = null;
        host.PointerCanceled += (_, _) => downAt = null;

        // Los botones de arriba solo se ven con el ratón encima (o con el teclado dentro)
        host.PointerEntered += (_, _) => { _top.IsHitTestVisible = true; Anim(_top, "Opacity", 1, 200); };
        host.PointerExited += (_, _) => { _top.IsHitTestVisible = false; Anim(_top, "Opacity", 0, 250); };   // invisibles = no se pueden pulsar sin querer

        // Atajos (valen estén donde estén el foco y el ratón dentro de la tarjeta)
        void Key(Windows.System.VirtualKey key, Action act, Windows.System.VirtualKeyModifiers mods = Windows.System.VirtualKeyModifiers.None)
        {
            var acc = new KeyboardAccelerator { Key = key, Modifiers = mods };
            acc.Invoked += (_, e) => { e.Handled = true; act(); };
            shell.KeyboardAccelerators.Add(acc);
        }
        void Skip(double seconds)
        {
            if (_dur <= 0) return;
            _pos = Math.Clamp(_pos + seconds, 0, _dur);
            seek(_pos);
            if (!_scrubbing) { _elapsed.Text = MediaCard.Format(TimeSpan.FromSeconds(_pos)); LayoutBar(); }
        }
        Key(Windows.System.VirtualKey.Space, playPause);
        Key(Windows.System.VirtualKey.Left, () => Skip(-5));
        Key(Windows.System.VirtualKey.Right, () => Skip(5));
        Key(Windows.System.VirtualKey.Left, previous, Windows.System.VirtualKeyModifiers.Control);
        Key(Windows.System.VirtualKey.Right, next, Windows.System.VirtualKeyModifiers.Control);
        Key(Windows.System.VirtualKey.Up, () => PushVolume(_volume + 5));
        Key(Windows.System.VirtualKey.Down, () => PushVolume(_volume - 5));
        Key(Windows.System.VirtualKey.M, ToggleMute);
        Key(Windows.System.VirtualKey.L, save);
    }

    // ===================== Barra de progreso =====================

    private void LayoutBar()
    {
        var w = _bar.ActualWidth;
        if (w <= 0) return;
        var shown = _scrubbing ? _scrubPos : _pos;
        var f = _dur > 0 ? Math.Clamp(shown / _dur, 0, 1) : 0;
        _fill.Width = w * f;
        _thumb.Margin = new Thickness(Math.Max(0, w * f - 6), 0, 0, 0);
    }

    private void Scrub(PointerRoutedEventArgs e)
    {
        var w = _bar.ActualWidth;
        if (w <= 0 || _dur <= 0) return;
        var x = e.GetCurrentPoint(_bar).Position.X;
        _scrubPos = Math.Clamp(x / w, 0, 1) * _dur;
        _elapsed.Text = MediaCard.Format(TimeSpan.FromSeconds(_scrubPos));
        LayoutBar();
    }

    /// <summary>La barra pasa de fina a gruesa y aparece el punto cuando el ratón está encima.</summary>
    private void GrowBar(bool on)
    {
        Anim(_railScale, "ScaleY", on ? 2 : 1, 150);
        Anim(_thumb, "Opacity", on ? 1 : 0, 150);
    }

    // ===================== Volumen =====================

    private void BuildVolume()
    {
        var mute = new Button { Width = 32, Height = 32, Padding = new Thickness(0), CornerRadius = new CornerRadius(16), Background = new SolidColorBrush(Colors.Transparent), BorderThickness = new Thickness(0),
            Content = new FontIcon { Glyph = "", FontSize = 14 }, VerticalAlignment = VerticalAlignment.Center };
        mute.IsTabStop = false; mute.AllowFocusOnInteraction = false;   // que Espacio siga siendo play/pausa y no pulse este botón
        Microsoft.UI.Xaml.Automation.AutomationProperties.SetName(mute, "Silenciar o activar el sonido");
        ToolTipService.SetToolTip(mute, "Silenciar (M)");
        mute.Click += (_, _) => ToggleMute();
        _vol.VerticalAlignment = VerticalAlignment.Center;
        _vol.ValueChanged += (_, e) => { if (!_setting) PushVolume(e.NewValue); };
        Microsoft.UI.Xaml.Automation.AutomationProperties.SetName(_vol, "Volumen");
        _volPanel.Children.Add(mute); _volPanel.Children.Add(_vol);
        _volBtn.Flyout = new Flyout { Content = _volPanel, Placement = Microsoft.UI.Xaml.Controls.Primitives.FlyoutPlacementMode.Top };
    }

    /// <summary>Un cambio hecho aquí: se refleja y se avisa a la ventana principal.</summary>
    private void PushVolume(double v)
    {
        v = Math.Clamp(Math.Round(v), 0, 100);
        if (v > 0) _beforeMute = v;
        SetVolume(v);
        VolumeChanged?.Invoke(v);
    }

    private void ToggleMute() => PushVolume(_volume > 0 ? 0 : (_beforeMute > 0 ? _beforeMute : 50));

    /// <summary>Volumen actual (0–100), también cuando lo cambia la ventana principal.</summary>
    public void SetVolume(double v)
    {
        _volume = Math.Clamp(v, 0, 100);
        if (_volume > 0) _beforeMute = _volume;
        _setting = true;
        _vol.Value = _volume;
        _setting = false;
        _volIcon.Glyph = _volume <= 0 ? "" : "";   // E74F = silencio, E767 = volumen
    }

    // ===================== Animaciones =====================

    /// <summary>Anima una propiedad hasta un valor (con «reducir animaciones», al instante).</summary>
    private void Anim(DependencyObject target, string property, double to, int ms)
    {
        var a = new DoubleAnimation
        {
            To = to, Duration = TimeSpan.FromMilliseconds(Animations ? ms : 0), EnableDependentAnimation = true,
            EasingFunction = new CubicEase { EasingMode = EasingMode.EaseOut },
        };
        Storyboard.SetTarget(a, target);
        Storyboard.SetTargetProperty(a, property);
        var sb = new Storyboard();
        sb.Children.Add(a);
        sb.Begin();
    }

    /// <summary>Botón con estados claros: crece un poco al pasar el ratón y se hunde al pulsar. No coge el foco (los atajos siguen valiendo).</summary>
    private void Juicy(Button b, double hover = 1.1)
    {
        var st = new ScaleTransform { ScaleX = 1, ScaleY = 1 };
        b.RenderTransform = st;
        b.RenderTransformOrigin = new Windows.Foundation.Point(0.5, 0.5);
        b.IsTabStop = false;
        b.AllowFocusOnInteraction = false;
        void To(double v) { Anim(st, "ScaleX", v, 150); Anim(st, "ScaleY", v, 150); }
        b.PointerEntered += (_, _) => To(hover);
        b.PointerExited += (_, _) => To(1);
        b.AddHandler(UIElement.PointerPressedEvent, new PointerEventHandler((_, _) => To(0.9)), true);
        b.AddHandler(UIElement.PointerReleasedEvent, new PointerEventHandler((_, _) => To(hover)), true);
        b.AddHandler(UIElement.PointerCaptureLostEvent, new PointerEventHandler((_, _) => To(1)), true);
    }

    private void BuildPulse()
    {
        void Add(DependencyObject target, string prop, double from, double to, double secs, bool reverse = true)
        {
            var a = new DoubleAnimation
            {
                From = from, To = to, Duration = TimeSpan.FromSeconds(secs), AutoReverse = reverse, RepeatBehavior = RepeatBehavior.Forever,
                EnableDependentAnimation = true, EasingFunction = new SineEase { EasingMode = EasingMode.EaseInOut },
            };
            Storyboard.SetTarget(a, target);
            Storyboard.SetTargetProperty(a, prop);
            _pulse.Children.Add(a);
        }
        foreach (var prop in new[] { "ScaleX", "ScaleY" }) Add(_haloScale, prop, 1, 1.5, 1.8, reverse: false);
        Add(_halo, "Opacity", 0.45, 0, 1.8, reverse: false);
        if (_live) return;   // con niveles en vivo, la carátula y las barritas las mueve SetLevels
        foreach (var prop in new[] { "ScaleX", "ScaleY" }) Add(_artScale, prop, 1, 1.04, 2.2);
        var secs = new[] { 0.42, 0.58, 0.36 };
        for (var i = 0; i < _eq.Children.Count; i++)
            Add(((FrameworkElement)_eq.Children[i]).RenderTransform, "ScaleY", 0.2, 1, secs[i]);
    }

    // ===================== Lo que manda la ventana principal =====================

    /// <summary>Lo que suena ahora. Las imágenes solo se cambian al cambiar de canción (sin parpadeos en cada actualización).</summary>
    public void SetTrack(string id, string title, string artist, ImageSource? art, Brush? tile, ImageSource? backdrop, bool playing)
    {
        _title.Text = string.IsNullOrWhiteSpace(title) ? "Nada en reproducción" : title;
        _artist.Text = artist;
        if (id != _trackId)
        {
            _trackId = id;
            _artTile.Background = tile;
            _backdrop.ImageSource = backdrop;
            _art.Opacity = 0;
            _art.Source = art;
            DispatcherQueue.TryEnqueue(Microsoft.UI.Dispatching.DispatcherQueuePriority.Low, () => _art.Opacity = 1);
        }
        SetPlaying(playing);
    }

    /// <summary>La portada cuadrada oficial, cuando se encuentra después de empezar la canción.</summary>
    public void SetCover(ImageSource art, ImageSource? backdrop)
    {
        _art.Opacity = 0;
        _art.Source = art;
        if (backdrop is not null) _backdrop.ImageSource = backdrop;
        DispatcherQueue.TryEnqueue(Microsoft.UI.Dispatching.DispatcherQueuePriority.Low, () => _art.Opacity = 1);
    }

    /// <summary>Niveles del sonido (graves → agudos, 0–1); null = en pausa (todo en reposo).</summary>
    public void SetLevels(IReadOnlyList<double>? levels)
    {
        if (!_live) return;
        var calm = !Animations;
        var bass = levels is null || calm ? 0 : levels[0];
        _artScale.ScaleX = _artScale.ScaleY = 1 + 0.06 * bass;
        for (var i = 0; i < _eq.Children.Count; i++)
            if (((FrameworkElement)_eq.Children[i]).RenderTransform is ScaleTransform st)
                st.ScaleY = levels is null || calm ? 0.4 : 0.2 + 0.8 * levels[Math.Min(i + 1, levels.Count - 1)];
    }

    /// <summary>Color de la canción (sale de la portada): tiñe el brillo de detrás de la carátula y las barritas.</summary>
    public void SetGlow(Windows.UI.Color c)
    {
        var ms = Animations ? 900 : 0;
        Animate(_glowStop, Windows.UI.Color.FromArgb(0x90, c.R, c.G, c.B));
        Animate(_glowEnd, Windows.UI.Color.FromArgb(0, c.R, c.G, c.B));
        Animate(_glowBrush, c);

        void Animate(DependencyObject target, Windows.UI.Color to)
        {
            var a = new ColorAnimation { To = to, Duration = TimeSpan.FromMilliseconds(ms), EnableDependentAnimation = true, EasingFunction = new CubicEase { EasingMode = EasingMode.EaseInOut } };
            Storyboard.SetTarget(a, target);
            Storyboard.SetTargetProperty(a, "Color");
            var sb = new Storyboard();
            sb.Children.Add(a);
            sb.Begin();
        }
    }

    /// <summary>Tono y BPM detectados («La menor · 128 BPM»); vacío si aún no hay dato fiable.</summary>
    public void SetKeyBpm(string text) => _keyBpm.Text = text;

    public void SetPlaying(bool playing)
    {
        _playIcon.Glyph = playing ? "" : "";
        _playIcon.Margin = new Thickness(playing ? 0 : 3, 0, 0, 0);   // el triángulo se ve centrado
        _eq.Visibility = playing ? Visibility.Visible : Visibility.Collapsed;
        if (playing == _pulsing) return;
        _pulsing = playing;
        if (playing && Animations) _pulse.Begin(); else _pulse.Stop();
    }

    /// <summary>Guardado: corazón relleno del color de acento (con un pequeño «latido» al guardar); sin guardar: corazón vacío.</summary>
    public void SetSaved(bool saved)
    {
        var heart = new FontIcon { Glyph = saved ? "" : "", FontSize = 16, RenderTransformOrigin = new Windows.Foundation.Point(0.5, 0.5) };
        var st = new ScaleTransform { ScaleX = 1, ScaleY = 1 };
        heart.RenderTransform = st;
        if (saved) heart.Foreground = (Brush)Application.Current.Resources["NsAccentBrush"];   // sin guardar: el color del texto
        _save.Content = heart;
        if (saved && !_wasSaved && Animations)
        {
            foreach (var prop in new[] { "ScaleX", "ScaleY" })
            {
                var a = new DoubleAnimation { From = 1.4, To = 1, Duration = TimeSpan.FromMilliseconds(250), EnableDependentAnimation = true, EasingFunction = new BackEase { EasingMode = EasingMode.EaseOut, Amplitude = 0.6 } };
                Storyboard.SetTarget(a, st);
                Storyboard.SetTargetProperty(a, prop);
                var sb = new Storyboard();
                sb.Children.Add(a);
                sb.Begin();
            }
        }
        _wasSaved = saved;
    }

    public void SetProgress(TimeSpan position, TimeSpan total)
    {
        _total.Text = MediaCard.Format(total);
        _dur = Math.Max(0, total.TotalSeconds);
        if (_scrubbing) return;                 // mientras el usuario arrastra, no se le mueve la barra
        _pos = Math.Clamp(position.TotalSeconds, 0, _dur);
        _elapsed.Text = MediaCard.Format(position);
        LayoutBar();
    }

    public void SetTheme(ElementTheme theme) { _root.RequestedTheme = theme; _volPanel.RequestedTheme = theme; }

    /// <summary>
    /// Texto de una línea: si no cabe, se desplaza despacio de un lado a otro (con pausas); con «reducir animaciones» se corta con puntos suspensivos.
    /// </summary>
    private sealed class Marquee : Grid
    {
        private readonly TextBlock _text;
        private readonly StackPanel _lane = new() { Orientation = Orientation.Horizontal, HorizontalAlignment = HorizontalAlignment.Left };
        private readonly TranslateTransform _shift = new();
        private readonly Func<bool> _animated;
        private Storyboard? _run;

        public Marquee(double size, bool bold, double opacity, Func<bool> animated)
        {
            _animated = animated;
            _text = new TextBlock
            {
                FontSize = size, Opacity = opacity, TextWrapping = TextWrapping.NoWrap, MaxLines = 1,
                FontWeight = bold ? Microsoft.UI.Text.FontWeights.Bold : Microsoft.UI.Text.FontWeights.Normal,
            };
            _lane.RenderTransform = _shift;
            _lane.Children.Add(_text);
            Children.Add(_lane);
            SizeChanged += (_, _) => Refresh();
        }

        public void Stop() { _run?.Stop(); _run = null; _shift.X = 0; }

        public string Text
        {
            get => _text.Text;
            set { if (_text.Text == value) return; _text.Text = value; Refresh(); }
        }

        private void Refresh()
        {
            _run?.Stop();
            _run = null;
            _shift.X = 0;
            var w = ActualWidth;
            if (w <= 0) return;
            Clip = new RectangleGeometry { Rect = new Windows.Foundation.Rect(0, 0, w, Math.Max(ActualHeight, 1)) };
            _text.TextTrimming = TextTrimming.None;
            _text.MaxWidth = double.PositiveInfinity;
            _text.Measure(new Windows.Foundation.Size(double.PositiveInfinity, double.PositiveInfinity));
            var over = _text.DesiredSize.Width - w;
            if (over <= 1) return;
            if (!_animated())
            {
                _text.TextTrimming = TextTrimming.CharacterEllipsis;
                _text.MaxWidth = w;
                return;
            }
            var travel = over + 6;
            var scroll = travel / 36.0;                    // unos 36 puntos por segundo: se lee con calma
            const double wait = 1.8, hold = 1.4, back = 0.4;
            var total = wait + scroll + hold + back;
            var anim = new DoubleAnimationUsingKeyFrames { Duration = TimeSpan.FromSeconds(total), RepeatBehavior = RepeatBehavior.Forever };
            void Frame(double at, double value) => anim.KeyFrames.Add(new LinearDoubleKeyFrame { KeyTime = KeyTime.FromTimeSpan(TimeSpan.FromSeconds(at)), Value = value });
            Frame(0, 0);
            Frame(wait, 0);
            Frame(wait + scroll, -travel);
            Frame(wait + scroll + hold, -travel);
            Frame(total, 0);
            Storyboard.SetTarget(anim, _shift);
            Storyboard.SetTargetProperty(anim, "X");
            _run = new Storyboard();
            _run.Children.Add(anim);
            _run.Begin();
        }
    }
}
