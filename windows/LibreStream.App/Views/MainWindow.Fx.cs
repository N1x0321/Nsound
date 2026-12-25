using Microsoft.UI.Xaml;
using Microsoft.UI.Xaml.Controls;
using Microsoft.UI.Xaml.Media;
using Microsoft.UI.Xaml.Shapes;

namespace LibreStream.App;

/// <summary>
/// Fondo animado que reacciona a la música: «Ecualizador LED» (columnas de bloques que suben y bajan, del acento al segundo
/// color del estilo) o «Espectro circular» (72 barras en anillo). Vive dentro de la pantalla de la canción, detrás de la portada y los controles, y no recibe clics.
/// Con el sonido real usa los niveles del analizador; sin él, un ritmo suave inventado. Se apaga si no suena nada o está «Ninguno».
/// </summary>
public sealed partial class MainWindow
{
    private const int RingCount = 72, LedCols = 48;
    private readonly DispatcherTimer _fxTimer = new() { Interval = TimeSpan.FromMilliseconds(33) };
    private readonly Line[] _ring = new Line[RingCount];
    private readonly Rectangle[] _led = new Rectangle[LedCols], _cap = new Rectangle[LedCols], _mirror = new Rectangle[LedCols];
    private readonly LinearGradientBrush _barBrush = new() { StartPoint = new(0, 1), EndPoint = new(0, 0) }, _mirrorBrush = new() { StartPoint = new(0, 0), EndPoint = new(0, 1) };
    private readonly LinearGradientBrush _flagBrush = new() { StartPoint = new(0, 0), EndPoint = new(0, 1) }, _flagMirrorBrush = new() { StartPoint = new(0, 0), EndPoint = new(0, 1) };   // variante «Colombia»
    private readonly double[] _capLevel = new double[LedCols];
    private readonly SolidColorBrush _fxA = new(), _fxB = new();
    private readonly SolidColorBrush _capBrush = new();
    private readonly double[] _ledLevel = new double[LedCols];
    private double _fxT;
    private bool _fxInit;

    private void FxInit()
    {
        if (_fxInit) return;
        _fxInit = true;
        for (var i = 0; i < RingCount; i++)
        {
            _ring[i] = new Line { StrokeThickness = 3, StrokeStartLineCap = PenLineCap.Round, StrokeEndLineCap = PenLineCap.Round, Stroke = i % 2 == 0 ? _fxA : _fxB };
            FxRing.Children.Add(_ring[i]);
        }
        for (var i = 0; i < LedCols; i++)
        {
            _mirror[i] = new Rectangle { RadiusX = 3, RadiusY = 3, Fill = _mirrorBrush };
            _led[i] = new Rectangle { RadiusX = 3, RadiusY = 3, Fill = _barBrush };
            _cap[i] = new Rectangle { RadiusX = 2, RadiusY = 2, Fill = _capBrush };
            FxLed.Children.Add(_mirror[i]); FxLed.Children.Add(_led[i]); FxLed.Children.Add(_cap[i]);
        }
        FxBuildFlag();
        _fxTimer.Tick += (_, _) => Safe("Fondo animado", FxTick);
        FxApplyColors();
    }

    /// <summary>Colores de la bandera de Colombia, con sus proporciones (amarillo 1/2, azul 1/4, rojo 1/4): cada barra del ecualizador es una bandera en pequeño.</summary>
    private void FxBuildFlag()
    {
        var yellow = Windows.UI.Color.FromArgb(0xE0, 0xFC, 0xD1, 0x16);
        var blue = Windows.UI.Color.FromArgb(0xE0, 0x00, 0x38, 0x93);
        var red = Windows.UI.Color.FromArgb(0xE0, 0xCE, 0x11, 0x26);
        _flagBrush.GradientStops.Clear();
        foreach (var (o, c) in new[] { (0.0, yellow), (0.5, yellow), (0.5, blue), (0.75, blue), (0.75, red), (1.0, red) })
            _flagBrush.GradientStops.Add(new GradientStop { Offset = o, Color = c });
        _flagMirrorBrush.GradientStops.Clear();
        _flagMirrorBrush.GradientStops.Add(new GradientStop { Offset = 0, Color = Windows.UI.Color.FromArgb(0x48, 0xCE, 0x11, 0x26) });
        _flagMirrorBrush.GradientStops.Add(new GradientStop { Offset = 1, Color = Windows.UI.Color.FromArgb(0x00, 0xCE, 0x11, 0x26) });
    }

    private static byte Lerp(byte a, byte b, double k) => (byte)Math.Round(a + (b - a) * k);

    private void FxApplyColors()
    {
        var accent = _songColor;   // el color de la canción (de su portada); sin canción, el acento del estilo
        var second = Windows.UI.Color.FromArgb(255, Lerp(accent.R, 255, 0.5), Lerp(accent.G, 255, 0.5), Lerp(accent.B, 255, 0.5));   // el mismo tono, más claro, para el degradado
        _fxA.Color = Windows.UI.Color.FromArgb(0x66, accent.R, accent.G, accent.B);
        _fxB.Color = Windows.UI.Color.FromArgb(0x5C, second.R, second.G, second.B);
        // Barras con degradado del segundo color (arriba) al acento (abajo), reflejo suave debajo y puntito que cae despacio
        _barBrush.GradientStops.Clear();
        _barBrush.GradientStops.Add(new GradientStop { Offset = 0, Color = Windows.UI.Color.FromArgb(0xD0, accent.R, accent.G, accent.B) });
        _barBrush.GradientStops.Add(new GradientStop { Offset = 1, Color = Windows.UI.Color.FromArgb(0x38, second.R, second.G, second.B) });
        _mirrorBrush.GradientStops.Clear();
        _mirrorBrush.GradientStops.Add(new GradientStop { Offset = 0, Color = Windows.UI.Color.FromArgb(0x40, accent.R, accent.G, accent.B) });
        _mirrorBrush.GradientStops.Add(new GradientStop { Offset = 1, Color = Windows.UI.Color.FromArgb(0x00, accent.R, accent.G, accent.B) });
        _capBrush.Color = Windows.UI.Color.FromArgb(0xE6, 0xFF, 0xFF, 0xFF);
    }

    /// <summary>Enciende o apaga el fondo según el ajuste y si suena algo.</summary>
    private void FxUpdate()
    {
        FxInit();
        var mode = _settings.Current.Visual;
        var on = mode != "ninguno" && IsPlaying && _palette.Id != "clasico" && AppWindow is not null && NowSheet.Visibility == Visibility.Visible;   // solo en la pantalla de la canción
        FxLayer.Visibility = on ? Visibility.Visible : Visibility.Collapsed;
        var flag = mode == "colombia";
        for (var i = 0; i < LedCols && _led[i] is not null; i++) { _led[i].Fill = flag ? _flagBrush : _barBrush; _mirror[i].Fill = flag ? _flagMirrorBrush : _mirrorBrush; }
        FxLed.Visibility = mode is "led" or "colombia" ? Visibility.Visible : Visibility.Collapsed;
        FxRing.Visibility = mode == "espectro" ? Visibility.Visible : Visibility.Collapsed;
        if (on) { FxApplyColors(); if (!_fxTimer.IsEnabled) _fxTimer.Start(); } else _fxTimer.Stop();
    }

    private void FxLayer_SizeChanged(object sender, SizeChangedEventArgs e) { if (_fxTimer.IsEnabled) Safe("Fondo animado", FxTick); }

    private void Visual_Changed(object sender, SelectionChangedEventArgs e)
    {
        if (_loadingUi || VisualBox.SelectedIndex < 0) return;
        _settings.Current.Visual = VisualBox.SelectedIndex switch { 1 => "espectro", 2 => "ninguno", 3 => "colombia", _ => "led" };
        ScheduleSave();
        FxUpdate();
    }

    private double FxLevel(int i)
    {
        if (_live) return Math.Clamp(_levels[i % _levels.Length], 0, 1);
        var b = Math.Pow(Math.Max(0, Math.Sin(_fxT * 3.2)), 6);   // sin acceso al sonido: ritmo suave de relleno
        return Math.Clamp((0.3 + 0.7 * b) * (i == 0 ? 1 : 0.55 + 0.45 * Math.Abs(Math.Sin(_fxT * (2 + i)))), 0, 1);
    }

    private void FxTick()
    {
        if (AppWindow is null || !AppWindow.IsVisible) return;   // escondida junto al reloj: nada que dibujar
        _fxT += 0.033;
        double w = FxLayer.ActualWidth, h = FxLayer.ActualHeight;
        if (w < 50 || h < 50) return;
        // Todo se coloca según la portada real (su posición y tamaño), para que el efecto salga de ella y no invada la pantalla
        double cl = (w - 340) / 2, ct = h * 0.1, cs = 340;
        try
        {
            var p = NpCover.TransformToVisual(FxLayer).TransformPoint(new Windows.Foundation.Point(0, 0));
            if (NpCover.ActualWidth > 40) { cl = p.X; ct = p.Y; cs = NpCover.ActualWidth; }
        }
        catch { /* sin portada medida todavía: se usa el cálculo de reserva */ }
        if (_settings.Current.Visual == "espectro")
        {
            double cx = cl + cs / 2, cy = ct + cs / 2, r = cs * 0.57, max = cs * 0.20;   // anillo alrededor de la portada
            for (var i = 0; i < RingCount; i++)
            {
                var a = i / (double)RingCount * Math.PI * 2 - Math.PI / 2;
                var v = FxLevel(i % 4) * (0.55 + 0.45 * Math.Sin(i * 0.5 + _fxT * 2));
                var len = 6 + max * Math.Max(0, v);
                var l = _ring[i];
                l.X1 = cx + Math.Cos(a) * r; l.Y1 = cy + Math.Sin(a) * r;
                l.X2 = cx + Math.Cos(a) * (r + len); l.Y2 = cy + Math.Sin(a) * (r + len);
            }
            return;
        }
        // Ecualizador de fondo: barras redondeadas a todo el ancho, pegadas por encima de la barra de reproducción, con reflejo y puntito de pico
        double gap = w * 0.006, colW = (w * 0.94 - gap * (LedCols - 1)) / LedCols, x0 = w * 0.03;
        double maxH = h - 150, yBottom = h - 130;   // pueden subir hasta arriba del todo si el ritmo lo pide
        for (var i = 0; i < LedCols; i++)
        {
            var band = Math.Min(3, i * 4 / LedCols);
            var lvl = FxLevel(band) * (0.62 + 0.38 * Math.Sin(i * 0.55 + _fxT * 2.1) * Math.Cos(i * 0.21 - _fxT * 1.2)) * 1.1;
            var target = Math.Clamp(Math.Pow(Math.Clamp(lvl, 0, 1), 1.5) * (1.15 - 0.35 * band / 3.0), 0.03, 1);   // lo flojo se queda abajo, los golpes y los graves llegan arriba
            _ledLevel[i] += (target - _ledLevel[i]) * (target > _ledLevel[i] ? 0.5 : 0.12);
            _capLevel[i] = Math.Max(_ledLevel[i], _capLevel[i] - 0.012);
            double bh = Math.Max(4, _ledLevel[i] * maxH), x = x0 + i * (colW + gap);
            var r = _led[i]; r.Width = colW; r.Height = bh; Canvas.SetLeft(r, x); Canvas.SetTop(r, yBottom - bh);
            var m = _mirror[i]; m.Width = colW; m.Height = bh * 0.38; Canvas.SetLeft(m, x); Canvas.SetTop(m, yBottom + 4);
            var c = _cap[i]; c.Width = colW; c.Height = 3; Canvas.SetLeft(c, x); Canvas.SetTop(c, yBottom - Math.Max(bh, _capLevel[i] * maxH) - 7);
        }
    }
}
