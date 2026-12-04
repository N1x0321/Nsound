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
    private const int RingCount = 72, LedCols = 32, LedRows = 8;
    private readonly DispatcherTimer _fxTimer = new() { Interval = TimeSpan.FromMilliseconds(33) };
    private readonly Line[] _ring = new Line[RingCount];
    private readonly Rectangle[,] _led = new Rectangle[LedCols, LedRows];
    private readonly SolidColorBrush _fxA = new(), _fxB = new();
    private readonly SolidColorBrush[] _ledOn = new SolidColorBrush[LedRows];
    private readonly SolidColorBrush _ledOff = new();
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
        for (var j = 0; j < LedRows; j++) _ledOn[j] = new SolidColorBrush();
        for (var i = 0; i < LedCols; i++)
            for (var j = 0; j < LedRows; j++)
            {
                _led[i, j] = new Rectangle { RadiusX = 2, RadiusY = 2, Fill = _ledOff };
                FxLed.Children.Add(_led[i, j]);
            }
        _fxTimer.Tick += (_, _) => Safe("Fondo animado", FxTick);
        FxApplyColors();
    }

    private static byte Lerp(byte a, byte b, double k) => (byte)Math.Round(a + (b - a) * k);

    private void FxApplyColors()
    {
        var accent = Hex(_palette.Accent); var second = Hex(_palette.Blue);
        _fxA.Color = Windows.UI.Color.FromArgb(0x66, accent.R, accent.G, accent.B);
        _fxB.Color = Windows.UI.Color.FromArgb(0x5C, second.R, second.G, second.B);
        for (var j = 0; j < LedRows; j++)
        {
            var k = j / (double)(LedRows - 1);   // de abajo (acento) a arriba (segundo color)
            _ledOn[j].Color = Windows.UI.Color.FromArgb(0x55, Lerp(accent.R, second.R, k), Lerp(accent.G, second.G, k), Lerp(accent.B, second.B, k));
        }
        _ledOff.Color = Windows.UI.Color.FromArgb(0x0A, 0xFF, 0xFF, 0xFF);
    }

    /// <summary>Enciende o apaga el fondo según el ajuste y si suena algo.</summary>
    private void FxUpdate()
    {
        FxInit();
        var mode = _settings.Current.Visual;
        var on = mode != "ninguno" && IsPlaying && _palette.Id != "clasico" && AppWindow is not null && NowSheet.Visibility == Visibility.Visible;   // solo en la pantalla de la canción
        FxLayer.Visibility = on ? Visibility.Visible : Visibility.Collapsed;
        FxLed.Visibility = mode == "led" ? Visibility.Visible : Visibility.Collapsed;
        FxRing.Visibility = mode == "espectro" ? Visibility.Visible : Visibility.Collapsed;
        if (on) { FxApplyColors(); if (!_fxTimer.IsEnabled) _fxTimer.Start(); } else _fxTimer.Stop();
    }

    private void FxLayer_SizeChanged(object sender, SizeChangedEventArgs e) { if (_fxTimer.IsEnabled) Safe("Fondo animado", FxTick); }

    private void Visual_Changed(object sender, SelectionChangedEventArgs e)
    {
        if (_loadingUi || VisualBox.SelectedIndex < 0) return;
        _settings.Current.Visual = VisualBox.SelectedIndex switch { 1 => "espectro", 2 => "ninguno", _ => "led" };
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
        // Ecualizador LED de fondo: ocupa todo el ancho, pegado abajo y por encima de la barra, detrás de la portada y el texto
        double gap = w * 0.004, colW = (w * 0.94 - gap * (LedCols - 1)) / LedCols, x0 = w * 0.03;
        double rowH = h * 0.17 / LedRows, yBottom = h - 92;
        for (var i = 0; i < LedCols; i++)
        {
            var band = Math.Min(3, i * 4 / LedCols);
            var target = Math.Clamp(FxLevel(band) * (0.72 + 0.28 * Math.Sin(i * 1.9 + _fxT * 2.2) * Math.Cos(i * 0.7 - _fxT * 1.3)) * 1.1, 0, 1);
            _ledLevel[i] += (target - _ledLevel[i]) * (target > _ledLevel[i] ? 0.55 : 0.2);
            var lit = (int)Math.Round(_ledLevel[i] * LedRows);
            for (var j = 0; j < LedRows; j++)
            {
                var r = _led[i, j];
                r.Width = colW; r.Height = Math.Max(2, rowH * 0.78);
                Canvas.SetLeft(r, x0 + i * (colW + gap));
                Canvas.SetTop(r, yBottom - (j + 1) * rowH);
                r.Fill = j < lit ? _ledOn[j] : _ledOff;
            }
        }
    }
}
