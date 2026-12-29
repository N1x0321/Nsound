using System.Diagnostics;
using System.Globalization;
using System.Numerics;
using System.Text.Json;
using LibreStream.Core;
using LibreStream.Core.Services.Audio;
using Microsoft.UI.Xaml;
using Microsoft.UI.Xaml.Controls;
using Microsoft.UI.Xaml.Controls.Primitives;
using Microsoft.UI.Xaml.Input;
using Microsoft.UI.Xaml.Media.Animation;
using Microsoft.UI.Xaml.Media;
using Microsoft.UI.Xaml.Media.Imaging;
using Microsoft.Web.WebView2.Core;

namespace LibreStream.App;

public sealed partial class MainWindow : Window
{
    private const string CatalogUrl = "https://n1x0321.github.io/Nsound/catalog.json";
    private const string PlayerHost = "app.librestream";

    private enum Mode { None, Native, YouTube }

    private sealed record Shelf(string Title, List<MediaCard> Cards);

    private static readonly string DataDir = App.DataDir;

    private readonly AudioPlayerManager _player = AudioPlayerManager.Shared;
    private readonly CatalogService _catalog = new(new Uri(CatalogUrl), DataDir);
    private readonly LibraryStore _library = new(DataDir);
    private readonly PlaylistStore _playlists = new(DataDir);
    private readonly SettingsStore _settings = new(DataDir);
    private readonly DownloadStore _downloads = new(DataDir);
    private readonly HttpClient _http = new() { Timeout = TimeSpan.FromSeconds(20) };
    private readonly HttpClient _dl = new() { Timeout = Timeout.InfiniteTimeSpan };
    private readonly DispatcherTimer _timer = new() { Interval = TimeSpan.FromMilliseconds(500) };
    private readonly DispatcherTimer _searchDelay = new() { Interval = TimeSpan.FromMilliseconds(700) };
    private readonly DispatcherTimer _heroTimer = new() { Interval = TimeSpan.FromSeconds(9) };
    private readonly DispatcherTimer _saveTimer = new() { Interval = TimeSpan.FromMilliseconds(600) };

    // Listas visibles
    private List<MediaCard> _youtube = [];
    private List<MediaCard> _saved = [];
    private List<MediaCard> _releases = [];
    private List<Shelf> _shelves = [];
    private bool _shelvesLoading, _shelvesLoaded;
    private MediaCard? _featured;
    private int _heroIndex;
    private string _kind = "all";
    private string? _listArtist, _listType;
    private static string Fold(string t) => MetadataMatcher.Fold(t);
    private string _musicFilter = "songs";    // filtro de la búsqueda de Música: songs | albums | artists
    private MusicArtist? _artist;               // página de artista abierta (sus canciones y su discografía)
    private List<MusicEntry> _entries = [];
    private string _entriesKey = "";
    private CancellationTokenSource? _entriesCts;
    private string _scope = "all";            // filtro de Inicio: all | track | video
    private string _youtubeQuery = "";
    private CancellationTokenSource? _searchCts;

    // Reproducción
    private Mode _mode = Mode.None;
    private List<MediaCard> _queue = [];
    private int _index = -1;
    private MediaCard? _now;
    private bool _updatingProgress;
    private bool _audioOnly;
    private bool _ytLayerShown;
    private string _repeat = QueueOps.RepeatOff;   // repetir: off | all (la lista) | one (la canción)
    private bool _shuffle;
    private List<string> _seen = [];                // aleatorio: canciones ya sonadas
    private readonly List<string> _hist = [];       // aleatorio: para que «anterior» vuelva a la que sonó antes

    // Géneros (apartado Música) y letra
    private static readonly string[] GenreNames = ["Éxitos", "Reggaetón", "Pop", "Rock", "Electrónica", "Hip hop", "Latino", "Lo-fi"];
    private string _genre = GenreNames[0];
    private Lyrics? _lyrics;
    private string _lyricsFor = "";
    private int _lyricIndex = -1;
    private CancellationTokenSource? _lyricsCts;

    // Reproductor de YouTube embebido y ecualizador
    private bool _ytReady, _ytPlaying;
    private string? _ytPending;
    private double _ytTime, _ytDuration;
    private int _errorStreak;   // saltos automáticos seguidos por error (máximo 3)
    private readonly List<CoreWebView2Frame> _ytFrames = [];
    private string _eqScript = "";
    private bool _loadingUi;
    private int _eqTick;

    /// <summary>Qué se muestra: en Música solo música, en Vídeos solo vídeos; en Inicio lo decide el filtro.</summary>
    private string Scope => _kind switch { "track" => "track", "video" => "video", "all" => _scope, _ => "all" };

    public MainWindow()
    {
        InitializeComponent();
        SetupSmtc();
        Root.KeyDown += (_, e) => { if (_bigVideo && e.Key == Windows.System.VirtualKey.Escape) { SetBigVideo(false); e.Handled = true; } };
        ExtendsContentIntoTitleBar = true;
        try { AppWindow.SetIcon(Path.Combine(AppContext.BaseDirectory, "Assets", "icon.ico")); } catch (Exception ex) { App.Log("Icono de la ventana", ex); }
        SetTitleBar(TitleBar);

        // Tamaño inicial: 85 % del área de trabajo, centrada (nunca detrás de la barra de tareas)
        var area = Microsoft.UI.Windowing.DisplayArea.GetFromWindowId(AppWindow.Id, Microsoft.UI.Windowing.DisplayAreaFallback.Primary).WorkArea;
        int w = (int)(area.Width * 0.85), h = (int)(area.Height * 0.88);
        AppWindow.MoveAndResize(new Windows.Graphics.RectInt32(area.X + (area.Width - w) / 2, area.Y + (area.Height - h) / 2, w, h));

        // Botones en la vista previa de la barra de tareas (Anterior, Reproducir/Pausa, Siguiente, Guardar)
        try
        {
            _thumb = new ThumbBar(WinRT.Interop.WindowNative.GetWindowHandle(this),
                () => Safe("Barra de tareas: anterior", Previous),
                () => Safe("Barra de tareas: reproducir", () => Play_Click(this, null!)),
                () => Safe("Barra de tareas: siguiente", Next),
                () => Safe("Barra de tareas: guardar", () => Save_Click(this, null!)));
        }
        catch (Exception ex) { App.Log("Barra de tareas", ex); }

        AdBlock.Enabled = _settings.Current.AdBlock;
        // El deslizador no lleva valor inicial en el XAML: con él, al cargar la ventana pisaba el volumen guardado con 80
        Volume.Value = _settings.Current.Volume;
        Video.SetMediaPlayer(_player.Player);
        _player.Volume = Volume.Value / 100;
        _repeat = _settings.Current.Repeat; _shuffle = _settings.Current.Shuffle;
        _player.QueueEnded += () => DispatcherQueue.TryEnqueue(() => Safe("Fin de la cola", OnNativeQueueEnded));
        _player.StateChanged += () => DispatcherQueue.TryEnqueue(OnNativeStateChanged);
        _analyzer.Updated += text => DispatcherQueue.TryEnqueue(() => { _keyBpm = text; ShowKeyBpm(); });
        _analyzer.Start();
        Closed += (_, _) => _analyzer.Dispose();

        _timer.Tick += (_, _) => Safe("Reloj", () =>
        {
            UpdateProgress();
            if (_kind == "settings" && ++_eqTick % 4 == 0) _ = RefreshEqStatusAsync();
        });
        _timer.Start();
        _heroTimer.Tick += (_, _) => Safe("Destacado", () =>
        {
            if (_releases.Count > 1 && Hero.Visibility == Visibility.Visible)
            {
                _heroIndex = (_heroIndex + 1) % _releases.Count;
                _featured = _releases[_heroIndex];
                UpdateHero();
            }
        });
        _heroTimer.Start();
        _colorDelay.Tick += (_, _) => Safe("Color", ApplyPendingAccent);
        _searchDelay.Tick += (_, _) => { _searchDelay.Stop(); _ = SearchYouTubeAsync(Search.Text); };
        _saveTimer.Tick += (_, _) => { _saveTimer.Stop(); Safe("Guardar ajustes", _settings.Save); };
        Closed += (_, _) => Safe("Cierre", () => { _settings.Save(); _timer.Stop(); _heroTimer.Stop(); _vizTimer.Stop(); _thumb?.Dispose(); _mini?.Close(); });

        ShowYouTubeLayer(false);
        RebuildPlaylistNav();
        BuildChips(Genres, GenreNames, Genre_Click);
        BuildChips(ScopeChips, ["Todo", "Música", "Vídeos"], Scope_Click, ["all", "track", "video"]);
        BuildChips(MusicChips, ["Canciones", "Álbumes", "Artistas"], MusicFilter_Click, ["songs", "albums", "artists"]);
        BuildEqUi();
        PaintModes();
        RadioToggle.IsOn = _settings.Current.Radio;
        LookBox.ItemsSource = Themes.Names;
        ApplyLook(_settings.Current.Look);
        StartKenBurns();
        foreach (var r in PlayingBars.Children.OfType<Microsoft.UI.Xaml.Shapes.Rectangle>()) r.Fill = _songBrush;
        _ = LoadAsync();
        _ = InitYouTubePlayerAsync();
        StartUpdateChecks();
        StartRemoteConfig();
        StartTray();
    }

    /// <summary>Ejecuta una acción de interfaz anotando cualquier fallo en vez de cerrar la app.</summary>
    private static void Safe(string origin, Action action)
    {
        try { action(); }
        catch (Exception ex) { App.LogOnce(origin, ex); }
    }

    private void ScheduleSave()
    {
        _saveTimer.Stop();
        _saveTimer.Start();
    }

    private static void BuildChips(StackPanel host, string[] labels, RoutedEventHandler click, string[]? tags = null)
    {
        for (var i = 0; i < labels.Length; i++)
        {
            var chip = new Button { Content = labels[i], Tag = tags?[i] ?? labels[i], CornerRadius = new CornerRadius(16), Padding = new Thickness(14, 6, 14, 6) };
            chip.Click += click;
            host.Children.Add(chip);
        }
    }

    private static void Highlight(StackPanel host, string selected)
    {
        foreach (var chip in host.Children.OfType<Button>())
            chip.Style = (Style)Application.Current.Resources[(string)chip.Tag == selected ? "AccentButtonStyle" : "DefaultButtonStyle"];
    }

    // ===================== Catálogo y listas =====================

    private async Task LoadAsync()
    {
        try
        {
            await _catalog.RefreshAsync();
        }
        catch (Exception ex)
        {
            App.LogOnce("Catálogo", ex); // sin conexión: se usa la copia local si la hay
        }
        ApplyFilter();
        _ = LoadReleasesAsync();
        _ = SearchYouTubeAsync(Search.Text);
        DispatcherQueue.TryEnqueue(Microsoft.UI.Dispatching.DispatcherQueuePriority.Low, () => Browse.ChangeView(null, 0, null, true));
    }

    private void ShowStatus(string? text)
    {
        Status.Text = text ?? "";
        Status.Visibility = string.IsNullOrEmpty(text) ? Visibility.Collapsed : Visibility.Visible;
    }

    private static Visibility Vis(bool visible) => visible ? Visibility.Visible : Visibility.Collapsed;

    private void ApplyFilter()
    {
        var q = MetadataMatcher.Fold(Search.Text ?? "");
        var raw = Search.Text?.Trim() ?? "";
        bool Match(string text) => q.Length == 0 || MetadataMatcher.Fold(text).Contains(q);
        var playlist = _kind.StartsWith("pl:", StringComparison.Ordinal) ? _playlists.Find(_kind[3..]) : null;
        var fav = _kind == "fav";
        var isList = playlist is not null || fav;
        var library = _kind == "library" || isList;
        var special = _kind is "settings" or "downloads" or "week";
        WeekSection.Visibility = Vis(_kind == "week");
        var scope = Scope;

        SettingsSection.Visibility = Vis(_kind == "settings");
        DownloadsSection.Visibility = Vis(_kind == "downloads");
        ScopeChips.Visibility = Vis(_kind == "all");
        Highlight(ScopeChips, _scope);
        Highlight(Genres, _genre);
        Genres.Visibility = Vis(_kind == "track" && q.Length == 0);
        var artistView = _kind == "track" && _artist is not null;
        var entriesMode = _kind == "track" && q.Length > 1 && _musicFilter != "songs" && !artistView;
        MusicChips.Visibility = Vis(_kind == "track" && q.Length > 1 && !artistView);
        Highlight(MusicChips, _musicFilter);
        ArtistHeader.Visibility = Vis(artistView);
        ArtistPlay.Visibility = Vis(artistView && _youtube.Count > 0);
        PlaylistActions.Visibility = Vis(isList);
        DeleteListBtn.Visibility = Vis(playlist is not null);
        CoverBtn.Visibility = Vis(playlist is not null);
        CoverClearBtn.Visibility = Vis(playlist?.Cover is not null);
        LibraryActions.Visibility = Vis(_kind == "library");
        ShelvesHost.Visibility = Vis(_kind == "video" && q.Length == 0);

        // Título y ayuda de cada apartado
        (PageTitle.Text, var hint) = _kind switch
        {
            "track" => ("Música", q.Length > 0 ? $"Canciones para «{raw}». Solo música, sin vídeo." : "Elige un género o busca un artista. Aquí solo hay música y suena sin vídeo."),
            "video" => ("Vídeos", q.Length > 0 ? $"Vídeos para «{raw}». Solo vídeos." : "Eventos, series, YouTubers y más. Busca para encontrar cualquier vídeo."),
            "library" => ("Mi biblioteca", q.Length > 0 ? $"Listas que coinciden con «{raw}»." : "Tus listas y tus canciones favoritas."),
            "fav" => ("Favoritas", ""),
            "downloads" => ("Descargas", "Contenido libre que puedes ver sin conexión."),
            "week" => ("Tu semana", "Lo que has escuchado en los últimos 7 días. Se calcula solo en este PC."),
            "settings" => ("Ajustes", "Ecualizador, descargas y privacidad."),
            _ => ("Inicio", q.Length > 0 ? $"{(scope == "track" ? "Canciones" : scope == "video" ? "Vídeos" : "Resultados")} para «{raw}»." : ""),
        };
        if (playlist is not null)
        {
            PageTitle.Text = playlist.Name;
            hint = playlist.Items.Count == 1 ? "Lista · 1 elemento" : $"Lista · {playlist.Items.Count} elementos";
        }
        if (fav) hint = _library.Items.Count == 1 ? "Lista · 1 elemento" : $"Lista · {_library.Items.Count} elementos";
        if (artistView) { PageTitle.Text = _artist!.Name; hint = ""; }
        else if (entriesMode) hint = _musicFilter == "albums" ? $"Álbumes para «{raw}». Pulsa uno y suena entero." : $"Artistas para «{raw}». Pulsa uno para ver sus canciones y discos.";
        PageHint.Text = hint;
        PageHint.Visibility = Vis(hint.Length > 0);
        PageTitle.Visibility = Vis(!artistView);
        ShowArtistHero(artistView);

        if (special)
        {
            SavedSection.Visibility = YouTubeSection.Visibility = Visibility.Collapsed;
            SavedEmpty.Visibility = Visibility.Collapsed;
            ArtistsSection.Visibility = AlbumsSection.Visibility = EntriesSection.Visibility = Visibility.Collapsed;
            MixesSection.Visibility = RecentSection.Visibility = OfficialSection.Visibility = Visibility.Collapsed;
            _homeShown = false;
            Hero.Visibility = Visibility.Collapsed;
            _featured = null;
            if (_kind == "downloads") BuildDownloads(); else if (_kind == "week") BuildWeek(); else RefreshSettingsUi();
            return;
        }

        IEnumerable<SavedItem> listItems = playlist?.Items ?? (fav ? _library.Items : []);
        var listAll = listItems.ToList();
        var listArtists = isList ? ListArtists.From(listAll.Where(s => KindMatches(s, _listType))) : [];
        if (_listArtist is not null && !listArtists.Contains(_listArtist, StringComparer.OrdinalIgnoreCase)) _listArtist = null;
        BuildListTools(isList, listArtists, listAll);
        ShowListCover(playlist, fav);
        BuildLibraryLists(_kind == "library" ? q : null, Match);
        var inList = Fold(ListSearch.Text ?? "");
        _saved = !isList ? [] : SortList(listItems, newestLast: playlist is not null)
            .Where(s => Match($"{s.Title} {s.Subtitle}") && (inList.Length == 0 || Fold($"{s.Title} {s.Subtitle}").Contains(inList))
                && ListArtists.Is(s, _listArtist) && KindMatches(s, _listType))
            .Select(s => new MediaCard(s, _catalog.Items.FirstOrDefault(i => i.Id == s.Id)))
            .Where(c => c.IsPlayable).ToList();

        // Inicio sin búsqueda: fila con lo último guardado
        var home = _kind == "all" && q.Length == 0;
        if (home)
            _saved = _library.Items.Take(8)
                .Select(x => new MediaCard(x, _catalog.Items.FirstOrDefault(i => i.Id == x.Id)))
                .Where(c => c.IsPlayable).ToList();

        var showYouTube = !library && (q.Length > 0 || _kind is "track" or "all") && !entriesMode;
        if (!showYouTube || !_youtubeQuery.StartsWith($"{_kind}|{scope}|", StringComparison.Ordinal)) { _youtube = []; _youtubeQuery = ""; }

        YouTubeTitle.Text = (_kind, q.Length > 0) switch
        {
            ("track", false) => _genre == GenreNames[0] ? $"Éxitos del momento en {CountryLabel}" : _genreTitles.TryGetValue(_genre, out var gt) ? $"{_genre} · {gt}" : _genre,
            ("track", true) => "Música en YouTube",
            ("all", false) => scope switch { "track" => "Canciones del momento", "video" => "Videoclips del momento", _ => $"Éxitos del momento en {CountryLabel}" },
            _ => scope == "track" ? "Música en YouTube" : scope == "video" ? "Vídeos de YouTube" : "Resultados en YouTube",
        };
        if (artistView) YouTubeTitle.Text = "Canciones";
        SavedTitle.Text = isList ? (_listArtist ?? "Canciones") : library ? (q.Length > 0 ? "Resultados" : "Guardado") : "De tu biblioteca";
        var template = (DataTemplate)Root.Resources[scope == "track" ? "TrackCard" : "VideoCard"];
        if (!ReferenceEquals(YouTubeRepeater.ItemTemplate, template)) YouTubeRepeater.ItemTemplate = template;

        SavedRepeater.ItemsSource = _saved;
        YouTubeRepeater.ItemsSource = _youtube;
        SavedSection.Visibility = Vis(isList || (home && _saved.Count > 0));
        SavedEmpty.Text = q.Length > 0 || _listArtist is not null ? "Nada coincide con la búsqueda."
            : playlist is not null ? "Lista vacía. Reproduce algo y pulsa + en la barra inferior para añadirlo."
            : "Aún no tienes favoritas. Reproduce algo y pulsa el corazón de la barra inferior.";
        SavedEmpty.Visibility = Vis(isList && _saved.Count == 0);
        YouTubeSection.Visibility = Vis(showYouTube);
        ArtistsSection.Visibility = Vis(home);
        if (home) BuildArtistsRow();
        ShowPersonalRows(home);
        EntriesTitle.Text = artistView ? "Discografía" : _musicFilter == "albums" ? "Álbumes" : "Artistas";
        EntriesRepeater.ItemsSource = _entries;
        EntriesSection.Visibility = Vis(entriesMode || (artistView && _entries.Count > 0));
        AlbumsSection.Visibility = Vis(!entriesMode && !artistView && (AlbumsVisible(raw) || (_kind == "track" && _albumsArtist.Length > 0 && ArtistCatalog.Fold(raw).StartsWith(_albumsArtist, StringComparison.Ordinal) && AlbumsInfo.Text.Length > 0)));

        // Anuncio de lanzamientos nuevos: solo en Inicio y sin búsqueda
        _featured = home && _releases.Count > 0 ? _releases[_heroIndex % _releases.Count] : null;
        Hero.Visibility = Vis(_featured is not null);
        UpdateHero();
    }

    // ===================== Anuncio de lanzamientos =====================

    /// <summary>Canciones publicadas esta semana: mezcla búsqueda en español y en inglés.</summary>
    private async Task LoadReleasesAsync()
    {
        if (_releases.Count > 0) return;
        try
        {
            // Al arrancar se lanzan muchas peticiones a la vez y YouTube puede contestar con páginas vacías (sin error): se reintenta con esperas crecientes
            List<YouTubeVideo> latin = [], world = [];
            for (var attempt = 0; attempt < 3 && latin.Count + world.Count == 0; attempt++)
            {
                if (attempt > 0) await Task.Delay(4000 * attempt);
                latin = await YouTubeSearch.SearchAsync(_http, "nuevo lanzamiento oficial video musical", default, thisWeek: true);
                world = await YouTubeSearch.SearchAsync(_http, "new music official video", default, thisWeek: true);
            }
            var mixed = new List<YouTubeVideo>();
            for (var i = 0; i < Math.Max(latin.Count, world.Count); i++)
            {
                if (i < world.Count) mixed.Add(world[i]);
                if (i < latin.Count) mixed.Add(latin[i]);
            }
            _releases = mixed.Where(v => ContentFilter.IsSong(v) && v.DurationSec <= 480).DistinctBy(v => v.Id).Take(6).Select(v => new MediaCard(v)).ToList();
            _heroIndex = 0;
            ApplyFilter();
        }
        catch (Exception ex)
        {
            App.LogOnce("Lanzamientos", ex); // sin conexión: simplemente no se muestra el anuncio
        }
    }

    private void UpdateHero()
    {
        if (_featured is not { } card) return;
        HeroTile.Background = card.Tile;
        var image = new BitmapImage(new Uri($"https://i.ytimg.com/vi/{card.Id}/maxresdefault.jpg"));
        image.ImageFailed += (_, _) => HeroImage.Source = new BitmapImage(new Uri($"https://i.ytimg.com/vi/{card.Id}/hqdefault.jpg"));
        HeroImage.Source = image;
        HeroLabel.Text = string.IsNullOrEmpty(card.Published) ? "NUEVO LANZAMIENTO" : $"NUEVO LANZAMIENTO · {card.Published.ToUpperInvariant()}";
        var (_, title) = LyricsService.GuessTrack(card.Title, card.Subtitle);
        HeroTitle.Text = title;
        HeroSubtitle.Text = $"{card.Subtitle} · {card.DurationText}";
        HeroDots.Children.Clear();
        for (var i = 0; i < _releases.Count; i++)
            HeroDots.Children.Add(new Microsoft.UI.Xaml.Shapes.Ellipse
            {
                Width = 8, Height = 8,
                Fill = new SolidColorBrush(i == _heroIndex % _releases.Count ? Microsoft.UI.Colors.White : Windows.UI.Color.FromArgb(90, 255, 255, 255)),
            });
    }

    // ===================== País, éxitos y artistas del país =====================

    private string? _country;
    private readonly Dictionary<string, List<YouTubeVideo>> _hitsCache = [];

    /// <summary>País del usuario por el idioma/región de Windows («es-MX» → MX); España si no se sabe. NSOUND_PAIS=XX lo fuerza en pruebas.</summary>
    private string Country => _country ??= System.Text.RegularExpressions.Regex.IsMatch(Environment.GetEnvironmentVariable("NSOUND_PAIS") ?? "", "^[A-Za-z]{2}$")
        ? Environment.GetEnvironmentVariable("NSOUND_PAIS")!.ToUpperInvariant()
        : YouTubeMusic.UserCountry([CultureInfo.CurrentCulture.Name, CultureInfo.CurrentUICulture.Name]);

    private string CountryLabel => YouTubeMusic.CountryName(Country);

    /// <summary>Lista oficial de éxitos del país (YouTube Music), con caché de una hora.</summary>
    private async Task<List<YouTubeVideo>> CountryHitsAsync(CancellationToken ct)
    {
        var key = $"{Country}|{DateTime.UtcNow:yyyyMMddHH}";
        if (_hitsCache.TryGetValue(key, out var cached)) return cached;
        var hits = await YouTubeMusic.CountryHitsAsync(_http, Country, ct);
        if (hits.Count > 0) _hitsCache[key] = hits;
        return hits;
    }

    // ===================== Inicio personalizado: «Hecho para ti» y «Seguir escuchando» =====================

    private readonly ListenHistory _history = new(DataDir);
    private string? _countedKey;
    private List<MediaCard> _recent = [];
    private List<(MixSeed Seed, List<MediaCard> Cards)> _mixes = [];
    private DateTime _mixesAt = DateTime.MinValue;
    private string _mixesSig = "";
    private bool _mixesLoading;

    // Género favorito: las veces que abres cada género en Música (genres.json, solo en este PC)
    private static string GenresFile => Path.Combine(DataDir, "genres.json");
    private static Dictionary<string, int> GenreCounts()
    {
        try { return File.Exists(GenresFile) ? JsonSerializer.Deserialize<Dictionary<string, int>>(File.ReadAllText(GenresFile)) ?? [] : []; }
        catch (Exception ex) when (ex is JsonException or IOException) { return []; }
    }
    private static void GenreBump(string genre)
    {
        var counts = GenreCounts();
        counts[genre] = counts.GetValueOrDefault(genre) + 1;
        try { File.WriteAllText(GenresFile, JsonSerializer.Serialize(counts)); } catch (IOException) { /* se cuenta la próxima vez */ }
    }
    /// <summary>Solo la música del historial: lo que se vio en vídeo (también lo anterior a la beta 22) no alimenta radios, listas ni la semana.</summary>
    private IReadOnlyList<PlayRecord> MusicEntries => _history.Entries.Where(e => IsMusic(e.Item)).ToList();
    private List<PlayRecord> MixSignals() => ListenHistory.MixSignals(MusicEntries, _library.Items, DateTime.Now,
        s => LyricsService.GuessTrack(s.Title, s.Subtitle.Split(" · ")[0]).Artist);
    private string MixesSignature() => ListenHistory.FavoriteGenre(GenreCounts(), GenreNames) + "|" + _history.Entries.Count + "|" + _library.Items.Count;

    /// <summary>Cuenta la canción como escuchada cuando ha sonado 30 s (o la mitad, si es corta). Solo se guarda en este PC.</summary>
    private void RecordListen(double position)
    {
        if (_now is not { } card || _countedKey == Key(card) || position < ListenHistory.CountsAfter(card.DurationSec)) return;
        _countedKey = Key(card);
        if (VideoNow) return;   // los vídeos no entran en tu historial de gustos, radios ni semana
        var artist = card.Item?.Artist ?? LyricsService.GuessTrack(card.Title, card.Subtitle.Split(" · ")[0]).Artist;
        var saved = card.ToSaved() with { ArtworkUrl = CoverUrl(card) ?? card.ArtworkUrl?.AbsoluteUri };
        _history.Add(new PlayRecord(saved, artist, DateTime.Now));
        _mixesAt = DateTime.MinValue; _officialAt = DateTime.MinValue;   // lo que acabas de escuchar cambia tus radios y tus listas
    }

    private void ShowPersonalRows(bool home)
    {
        _homeShown = home;
        if (!home) { MixesSection.Visibility = RecentSection.Visibility = OfficialSection.Visibility = Visibility.Collapsed; return; }
        _recent = ListenHistory.RecentDistinct(_history.Entries, 14)
            .Select(s => new MediaCard(s, _catalog.Items.FirstOrDefault(i => i.Id == s.Id))).Where(c => c.IsPlayable).ToList();
        RecentRepeater.ItemsSource = _recent;
        RecentSection.Visibility = Vis(_recent.Count > 0);
        MixesSection.Visibility = Vis(_mixes.Count > 0 && Feature("mixes"));
        if (!Feature("mixes")) return;
        // las mezclas se rehacen cada media hora, o antes si cambia lo escuchado, la biblioteca o el género favorito
        if ((DateTime.Now - _mixesAt).TotalMinutes > 30 || MixesSignature() != _mixesSig) _ = LoadMixesAsync();
        _ = LoadOfficialListsAsync();
    }

    /// <summary>Cada mezcla: la radio de su canción semilla y, si es de un artista, también sus canciones, alternadas.</summary>
    private async Task LoadMixesAsync()
    {
        if (_mixesLoading) return;
        _mixesLoading = true;
        _mixesAt = DateTime.Now;
        _mixesSig = MixesSignature();
        try
        {
            var built = new List<(MixSeed, List<MediaCard>)>();
            var genre = ListenHistory.FavoriteGenre(GenreCounts(), GenreNames);
            foreach (var mix in ListenHistory.Mixes(MixSignals(), DateTime.Now, genre))
            {
                if (mix.Seed is null)
                {
                    // «Radio <género>»: los éxitos del país o la lista oficial del género, como en Música
                    try
                    {
                        var songs = mix.Genre == GenreNames[0] ? await CountryHitsAsync(CancellationToken.None) : (await GenreSongsAsync(mix.Genre!, CancellationToken.None)).Item1;
                        var list = songs.Where(v => v.DurationSec is > 0 and <= 900 && ContentFilter.IsSong(v)).Take(30).ToList();
                        if (list.Count >= 6) built.Add((mix, list.Select(v => new MediaCard(v)).ToList()));
                    }
                    catch (Exception ex) { App.LogOnce("Radio del género", ex); }
                    continue;
                }
                var seed = new MediaCard(mix.Seed, _catalog.Items.FirstOrDefault(i => i.Id == mix.Seed.Id));
                var radio = await FetchRadioAsync(seed);
                List<YouTubeVideo> own = [];
                if (mix.Kind == "artist")
                {
                    try { own = (await YouTubeMusic.SearchSongsAsync(_http, mix.Artist)).Where(ContentFilter.IsSong).ToList(); }
                    catch (Exception ex) { App.LogOnce("Mezcla de artista", ex); }
                }
                var items = ListenHistory.Interleave<YouTubeVideo>([own, radio], v => v.Id, [], 40)
                    .Where(v => v.DurationSec is > 0 and <= 900).Take(30).ToList();
                if (items.Count >= 6) built.Add((mix, items.Select(v => new MediaCard(v)).ToList()));
            }
            _mixes = built;
            BuildMixesRow();
            MixesSection.Visibility = Vis(_kind == "all" && (Search.Text ?? "").Trim().Length == 0 && _mixes.Count > 0);
        }
        catch (Exception ex) { App.LogOnce("Hecho para ti", ex); }
        finally { _mixesLoading = false; }
    }

    /// <summary>Tarjeta de mezcla: mosaico con 4 portadas, teñido con un color propio, el nombre encima y los artistas debajo.</summary>
    private void BuildMixesRow()
    {
        MixesRow.Children.Clear();
        foreach (var (mix, cards) in _mixes)
        {
            var hue = Math.Abs((mix.Artist + mix.Kind).Aggregate(23, (a, c) => a * 31 + c)) % 360;
            var tint = HsvToColor(hue, 0.7, 0.75);
            var tile = new Grid { Width = 196, Height = 196, CornerRadius = new CornerRadius(18), Background = new SolidColorBrush(HsvToColor(hue, 0.5, 0.35)) };
            var arts = cards.Where(c => c.Artwork is not null).DistinctBy(c => c.ArtworkUrl?.AbsoluteUri).Take(4).ToList();
            if (arts.Count >= 4)
            {
                tile.RowDefinitions.Add(new RowDefinition()); tile.RowDefinitions.Add(new RowDefinition());
                tile.ColumnDefinitions.Add(new ColumnDefinition()); tile.ColumnDefinitions.Add(new ColumnDefinition());
                for (var i = 0; i < 4; i++)
                {
                    var img = new Image { Source = arts[i].Artwork, Stretch = Stretch.UniformToFill };
                    Grid.SetRow(img, i / 2); Grid.SetColumn(img, i % 2);
                    tile.Children.Add(img);
                }
            }
            else if (arts.Count > 0) tile.Children.Add(new Image { Source = arts[0].Artwork, Stretch = Stretch.UniformToFill });
            var shade = new Border
            {
                Background = new LinearGradientBrush
                {
                    StartPoint = new Windows.Foundation.Point(0.5, 0), EndPoint = new Windows.Foundation.Point(0.5, 1),
                    GradientStops =
                    {
                        new GradientStop { Color = Windows.UI.Color.FromArgb(0, tint.R, tint.G, tint.B), Offset = 0.35 },
                        new GradientStop { Color = Windows.UI.Color.FromArgb(0xF0, (byte)(tint.R * 0.45), (byte)(tint.G * 0.45), (byte)(tint.B * 0.45)), Offset = 1 },
                    },
                },
            };
            var label = new StackPanel { VerticalAlignment = VerticalAlignment.Bottom, Margin = new Thickness(14, 0, 14, 12), Spacing = 0 };
            label.Children.Add(new TextBlock { Text = mix.Kind == "artist" ? "MEZCLA" : mix.Kind == "genre" ? "RADIO" : "PORQUE ESCUCHASTE", FontSize = 10, CharacterSpacing = 120, Opacity = 0.85, Foreground = new SolidColorBrush(Microsoft.UI.Colors.White) });
            label.Children.Add(new TextBlock
            {
                Text = mix.Kind == "artist" ? mix.Artist : mix.Kind == "genre" ? mix.Genre ?? "" : mix.Seed?.Title ?? "", FontSize = 20, FontWeight = Microsoft.UI.Text.FontWeights.Bold,
                Foreground = new SolidColorBrush(Microsoft.UI.Colors.White), TextTrimming = TextTrimming.CharacterEllipsis, MaxLines = 2, TextWrapping = TextWrapping.Wrap,
            });
            var strip = new Border { Height = 5, VerticalAlignment = VerticalAlignment.Bottom, Background = new SolidColorBrush(tint) };
            var hover = new Border
            {
                Name = "HoverPlay", Opacity = 0, IsHitTestVisible = false, Background = new SolidColorBrush(Windows.UI.Color.FromArgb(0x30, 0, 0, 0)),
                OpacityTransition = new ScalarTransition { Duration = TimeSpan.FromMilliseconds(180) },
                Child = new Border
                {
                    Width = 46, Height = 46, CornerRadius = new CornerRadius(23), Background = (Brush)Application.Current.Resources["NsAccentBrush"],
                    HorizontalAlignment = HorizontalAlignment.Right, VerticalAlignment = VerticalAlignment.Top, Margin = new Thickness(10),
                    Child = new FontIcon { Glyph = "\uE768", FontSize = 17, Margin = new Thickness(2, 0, 0, 0), Foreground = (Brush)Application.Current.Resources["TextOnAccentFillColorPrimaryBrush"] },
                },
            };
            foreach (var layer in new UIElement[] { shade, label, strip, hover })
            {
                if (tile.RowDefinitions.Count > 0) { Grid.SetRowSpan((FrameworkElement)layer, 2); Grid.SetColumnSpan((FrameworkElement)layer, 2); }
                tile.Children.Add(layer);
            }

            var artists = cards.Select(c => c.Subtitle.Split(" · ")[0].Trim()).Where(a => a.Length > 0).DistinctBy(MetadataMatcher.Fold).Take(3).ToList();
            var subtitle = artists.Count == 0 ? $"{cards.Count} canciones" : string.Join(", ", artists) + " y más";
            var body = new StackPanel { Width = 196, Spacing = 4 };
            body.Children.Add(tile);
            body.Children.Add(new TextBlock { Text = mix.Title, FontWeight = Microsoft.UI.Text.FontWeights.SemiBold, TextTrimming = TextTrimming.CharacterEllipsis, Margin = new Thickness(0, 4, 0, 0) });
            body.Children.Add(new TextBlock { Text = subtitle, FontSize = 12, Opacity = 0.65, TextTrimming = TextTrimming.CharacterEllipsis });
            var button = new Button { Content = body, Style = (Style)Root.Resources["CardButton"] };
            Microsoft.UI.Xaml.Automation.AutomationProperties.SetName(button, $"{mix.Title}: reproducir la mezcla");
            var list = cards;
            button.Click += (_, _) => Play(list[0], list);
            button.PointerEntered += Card_PointerEntered;
            button.PointerExited += Card_PointerExited;
            MixesRow.Children.Add(button);
        }
    }

    // ===================== Radios al momento y listas oficiales de YouTube Music =====================

    private void RefreshMixes_Click(object sender, RoutedEventArgs e)
    {
        _mixesAt = DateTime.MinValue; _mixesSig = ""; _officialAt = DateTime.MinValue;
        ShowToast("\uE72C", "Actualizando tus radios…");
        _ = LoadMixesAsync();
        _ = LoadOfficialListsAsync();
    }

    private bool _homeShown;   // las listas oficiales solo se ven en Inicio, nunca en Ajustes ni en otras vistas
    private DateTime _officialAt = DateTime.MinValue;
    private string _officialSig = "";
    private bool _officialLoading;
    private List<MusicPlaylist> _official = [];

    /// <summary>Listas oficiales de YouTube Music según lo que escuchas: tus dos artistas más escuchados y tu género favorito (solo música; los vídeos no cuentan).</summary>
    private async Task LoadOfficialListsAsync()
    {
        if (_officialLoading || !Feature("mixes")) return;
        var queries = ListenHistory.TopArtists(MusicEntries, DateTime.Now.AddDays(-60), 2).Select(a => a.Artist).Where(a => a.Length > 0).ToList();
        var genre = ListenHistory.FavoriteGenre(GenreCounts(), GenreNames);
        if (genre != GenreNames[0]) queries.Add(genre);
        if (queries.Count == 0) { OfficialSection.Visibility = Visibility.Collapsed; return; }
        var sig = string.Join("|", queries);
        if ((DateTime.Now - _officialAt).TotalMinutes <= 60 && sig == _officialSig) { BuildOfficialRow(); return; }
        _officialLoading = true;
        try
        {
            var results = new List<IReadOnlyList<MusicPlaylist>>();
            foreach (var q in queries)
            {
                try { results.Add(await YouTubeMusic.SearchPlaylistsAsync(_http, q)); }
                catch (Exception ex) { App.LogOnce("Listas oficiales", ex); results.Add([]); }
            }
            _official = YouTubeMusic.PickOfficialPlaylists(results, 6);
            _officialAt = DateTime.Now; _officialSig = sig;
            BuildOfficialRow();
        }
        finally { _officialLoading = false; }
    }

    private void BuildOfficialRow()
    {
        OfficialRow.Children.Clear();
        var home = _homeShown && _kind == "all" && (Search.Text ?? "").Trim().Length == 0;
        foreach (var p in _official)
        {
            var hue = Math.Abs(p.Title.Aggregate(23, (a, c) => a * 31 + c)) % 360;
            var tile = new Grid { Width = 196, Height = 196, CornerRadius = new CornerRadius(18), Background = new SolidColorBrush(HsvToColor(hue, 0.5, 0.35)) };
            if (p.Art is { } art && Uri.TryCreate(art, UriKind.Absolute, out var uri))
                tile.Children.Add(new Image { Source = new Microsoft.UI.Xaml.Media.Imaging.BitmapImage(uri), Stretch = Stretch.UniformToFill });
            tile.Children.Add(new TextBlock { Text = "YOUTUBE MUSIC", FontSize = 10, CharacterSpacing = 120, Margin = new Thickness(12), VerticalAlignment = VerticalAlignment.Bottom, Opacity = 0.9 });
            var body = new StackPanel { Width = 196, Spacing = 4 };
            body.Children.Add(tile);
            body.Children.Add(new TextBlock { Text = p.Title, FontWeight = Microsoft.UI.Text.FontWeights.SemiBold, TextTrimming = TextTrimming.CharacterEllipsis, Margin = new Thickness(0, 4, 0, 0) });
            body.Children.Add(new TextBlock { Text = p.Count > 0 ? $"{p.Count} canciones" : "Lista oficial", FontSize = 12, Opacity = 0.65, TextTrimming = TextTrimming.CharacterEllipsis });
            var button = new Button { Content = body, Style = (Style)Root.Resources["CardButton"] };
            Microsoft.UI.Xaml.Automation.AutomationProperties.SetName(button, $"{p.Title}: lista oficial de YouTube Music");
            var list = p;
            button.Click += async (_, _) => await OpenOfficialListAsync(list);
            button.PointerEntered += Card_PointerEntered;
            button.PointerExited += Card_PointerExited;
            OfficialRow.Children.Add(button);
        }
        OfficialSection.Visibility = Vis(home && _official.Count > 0);
    }

    private async Task OpenOfficialListAsync(MusicPlaylist p)
    {
        ShowToast("\uE93E", $"Abriendo «{p.Title}»…");
        try
        {
            var songs = (await YouTubeMusic.BrowseTracksAsync(_http, p.Id)).Where(v => v.DurationSec is > 0 and <= 900).Select(v => new MediaCard(v)).ToList();
            if (songs.Count == 0) { ShowToast("\uE783", "Esta lista no tiene canciones disponibles"); return; }
            Play(songs[0], songs);
        }
        catch (Exception ex) { App.LogOnce("Abrir lista oficial", ex); ShowToast("\uE783", "No se pudo abrir la lista"); }
    }

    // ===================== Pantalla grande del vídeo =====================

    private bool _bigVideo;

    /// <summary>Pantalla grande: la ventana pasa a pantalla completa y se esconden la barra de arriba, el menú y la barra del reproductor.</summary>
    private void SetBigVideo(bool on)
    {
        if (_bigVideo == on) return;
        _bigVideo = on;
        try { AppWindow.SetPresenter(on ? Microsoft.UI.Windowing.AppWindowPresenterKind.FullScreen : Microsoft.UI.Windowing.AppWindowPresenterKind.Overlapped); }
        catch (Exception ex) { App.LogOnce("Pantalla grande", ex); }
        TitleBar.Visibility = Vis(!on);
        Bar.Visibility = Vis(!on);
        Nav.IsPaneVisible = !on;
    }

    private void BigVideo_Click(object sender, RoutedEventArgs e) => SetBigVideo(!_bigVideo);

    // ===================== Tu semana =====================

    private static readonly string[] DayNames = ["domingo", "lunes", "martes", "miércoles", "jueves", "viernes", "sábado"];

    private static Brush Ink(string key) => (Brush)Application.Current.Resources[key];

    /// <summary>Resumen de los últimos 7 días: cifras, artista de la semana, ranking de artistas y canciones, y minutos por día.</summary>
    private void BuildWeek()
    {
        WeekSection.Children.Clear();
        var w = WeekSummary.Build(MusicEntries, DateTime.Now);
        var accent = (SolidColorBrush)Application.Current.Resources["NsAccentBrush"];
        if (w.IsEmpty)
        {
            WeekSection.Children.Add(new TextBlock
            {
                Text = "Aún no hay escuchas esta semana. Pon música (cuenta a partir de 30 segundos por canción) y vuelve por aquí.",
                Opacity = 0.7, TextWrapping = TextWrapping.Wrap, FontSize = 16,
            });
            return;
        }

        MediaCard Card(SavedItem s) => new(s, _catalog.Items.FirstOrDefault(i => i.Id == s.Id));
        var topCards = w.TopSongs.Select(s => Card(s.Song)).Where(c => c.IsPlayable).ToList();

        // Cifras principales
        var tiles = new StackPanel { Orientation = Orientation.Horizontal, Spacing = 12 };
        Border Tile(string value, string label, string? note = null)
        {
            var p = new StackPanel { Spacing = 2 };
            p.Children.Add(new TextBlock { Text = value, FontSize = 34, FontWeight = Microsoft.UI.Text.FontWeights.Bold });
            p.Children.Add(new TextBlock { Text = label, Opacity = 0.7 });
            if (note is not null) p.Children.Add(new TextBlock { Text = note, FontSize = 12, Opacity = 0.6 });
            return new Border { Child = p, Padding = new Thickness(20, 14, 28, 16), CornerRadius = new CornerRadius(16), Background = Ink("NsPanelBrush"), BorderBrush = Ink("NsLineBrush"), BorderThickness = new Thickness(1) };
        }
        var change = w.Change is { } ch ? (ch >= 0 ? $"+{ch:P0}" : $"{ch:P0}").Replace(" ", "") + " que la semana anterior" : null;
        tiles.Children.Add(Tile($"≈ {Math.Round(w.Minutes):0}", "minutos escuchados", change));
        tiles.Children.Add(Tile(w.Songs.ToString(CultureInfo.CurrentCulture), w.Songs == 1 ? "canción distinta" : "canciones distintas"));
        tiles.Children.Add(Tile(w.Artists.ToString(CultureInfo.CurrentCulture), w.Artists == 1 ? "artista" : "artistas"));
        WeekSection.Children.Add(tiles);

        // Tu artista de la semana
        if (w.TopArtists.FirstOrDefault() is { } star)
        {
            var hue = Math.Abs(star.Artist.Aggregate(17, (a, c) => a * 31 + c)) % 360;
            var tint = HsvToColor(hue, 0.65, 0.7);
            var banner = new Grid { Height = 190, CornerRadius = new CornerRadius(22), Background = new SolidColorBrush(HsvToColor(hue, 0.55, 0.3)) };
            var starCard = Card(star.TopSong);
            if (starCard.Artwork is { } art)
                banner.Children.Add(new Image { Source = art, Stretch = Stretch.UniformToFill, Opacity = 0.55, HorizontalAlignment = HorizontalAlignment.Right, Width = 420 });
            banner.Children.Add(new Border
            {
                Background = new LinearGradientBrush
                {
                    StartPoint = new Windows.Foundation.Point(0, 0.5), EndPoint = new Windows.Foundation.Point(1, 0.5),
                    GradientStops =
                    {
                        new GradientStop { Color = Windows.UI.Color.FromArgb(0xF2, (byte)(tint.R * 0.35), (byte)(tint.G * 0.35), (byte)(tint.B * 0.35)), Offset = 0.35 },
                        new GradientStop { Color = Windows.UI.Color.FromArgb(0x20, tint.R, tint.G, tint.B), Offset = 1 },
                    },
                },
            });
            var text = new StackPanel { VerticalAlignment = VerticalAlignment.Center, Margin = new Thickness(28, 0, 0, 0), Spacing = 4 };
            var white = new SolidColorBrush(Microsoft.UI.Colors.White);
            text.Children.Add(new TextBlock { Text = "TU ARTISTA DE LA SEMANA", FontSize = 12, CharacterSpacing = 140, Opacity = 0.85, Foreground = white });
            text.Children.Add(new TextBlock { Text = star.Artist, FontSize = 40, FontWeight = Microsoft.UI.Text.FontWeights.Bold, Foreground = white, TextTrimming = TextTrimming.CharacterEllipsis });
            text.Children.Add(new TextBlock { Text = $"{star.Plays} {(star.Plays == 1 ? "escucha" : "escuchas")} · lo que más sonó: «{star.TopSong.Title}»", Foreground = white, Opacity = 0.85, TextTrimming = TextTrimming.CharacterEllipsis });
            var go = new Button { Margin = new Thickness(0, 10, 0, 0), Style = (Style)Application.Current.Resources["AccentButtonStyle"], Padding = new Thickness(18, 7, 18, 7) };
            go.Content = new StackPanel { Orientation = Orientation.Horizontal, Spacing = 8, Children = { new FontIcon { Glyph = "\uE768", FontSize = 14 }, new TextBlock { Text = "Escuchar", FontWeight = Microsoft.UI.Text.FontWeights.SemiBold } } };
            go.Click += (_, _) => { if (starCard.IsPlayable) Play(starCard, [starCard]); };
            text.Children.Add(go);
            banner.Children.Add(text);
            WeekSection.Children.Add(banner);
        }

        // Rankings: artistas y canciones, uno al lado del otro
        var lists = new Grid { ColumnSpacing = 28 };
        lists.ColumnDefinitions.Add(new ColumnDefinition()); lists.ColumnDefinitions.Add(new ColumnDefinition());

        FrameworkElement Row(int rank, ImageSource? art, Brush tile, string title, string sub, double size, bool round)
        {
            var g = new Grid { ColumnSpacing = 14, Padding = new Thickness(6) };
            g.ColumnDefinitions.Add(new ColumnDefinition { Width = new GridLength(26) });
            g.ColumnDefinitions.Add(new ColumnDefinition { Width = GridLength.Auto });
            g.ColumnDefinitions.Add(new ColumnDefinition());
            g.Children.Add(new TextBlock { Text = rank.ToString(CultureInfo.InvariantCulture), FontSize = 18, FontWeight = Microsoft.UI.Text.FontWeights.Bold, Opacity = 0.55, VerticalAlignment = VerticalAlignment.Center, HorizontalAlignment = HorizontalAlignment.Right });
            var pic = new Grid { Width = size, Height = size, CornerRadius = new CornerRadius(round ? size / 2 : 10), Background = tile };
            if (art is not null) pic.Children.Add(new Image { Source = art, Stretch = Stretch.UniformToFill });
            Grid.SetColumn(pic, 1); g.Children.Add(pic);
            var t = new StackPanel { VerticalAlignment = VerticalAlignment.Center, Spacing = 2 };
            t.Children.Add(new TextBlock { Text = title, FontWeight = Microsoft.UI.Text.FontWeights.SemiBold, TextTrimming = TextTrimming.CharacterEllipsis });
            t.Children.Add(new TextBlock { Text = sub, FontSize = 12, Opacity = 0.65, TextTrimming = TextTrimming.CharacterEllipsis });
            Grid.SetColumn(t, 2); g.Children.Add(t);
            return g;
        }

        var artistsPanel = new StackPanel { Spacing = 2 };
        artistsPanel.Children.Add(new TextBlock { Text = "Artistas más escuchados", Style = (Style)Root.Resources["SectionTitle"], Margin = new Thickness(0, 0, 0, 6) });
        var rank = 0;
        foreach (var a in w.TopArtists)
        {
            var c = Card(a.TopSong);
            var row = Row(++rank, c.Artwork, c.Tile, a.Artist, $"{a.Plays} {(a.Plays == 1 ? "escucha" : "escuchas")}", 52, true);
            var b = new Button { Content = row, Tag = a.Artist, Style = (Style)Root.Resources["CardButton"], HorizontalAlignment = HorizontalAlignment.Stretch, HorizontalContentAlignment = HorizontalAlignment.Stretch, Padding = new Thickness(0) };
            ToolTipService.SetToolTip(b, $"Ver canciones y discografía de {a.Artist}");
            b.Click += Artist_Click;
            artistsPanel.Children.Add(b);
        }
        lists.Children.Add(artistsPanel);

        var songsPanel = new StackPanel { Spacing = 2 };
        var songsHead = new Grid { ColumnSpacing = 12 };
        songsHead.ColumnDefinitions.Add(new ColumnDefinition());
        songsHead.ColumnDefinitions.Add(new ColumnDefinition { Width = GridLength.Auto });
        songsHead.Children.Add(new TextBlock { Text = "Canciones más escuchadas", Style = (Style)Root.Resources["SectionTitle"], Margin = new Thickness(0, 0, 0, 6), TextTrimming = TextTrimming.CharacterEllipsis });
        if (topCards.Count > 0)
        {
            var all = new Button { HorizontalAlignment = HorizontalAlignment.Right, VerticalAlignment = VerticalAlignment.Center, Content = new StackPanel { Orientation = Orientation.Horizontal, Spacing = 6, Children = { new FontIcon { Glyph = "\uE768", FontSize = 12 }, new TextBlock { Text = "Reproducir todas" } } } };
            all.Click += (_, _) => Play(topCards[0], topCards);
            Grid.SetColumn(all, 1);
            songsHead.Children.Add(all);
        }
        songsPanel.Children.Add(songsHead);
        rank = 0;
        foreach (var s in w.TopSongs)
        {
            var c = Card(s.Song);
            var row = Row(++rank, c.Artwork, c.Tile, s.Song.Title, $"{s.Artist} · {s.Plays} {(s.Plays == 1 ? "vez" : "veces")}", 52, false);
            var b = new Button { Content = row, Tag = c, Style = (Style)Root.Resources["CardButton"], HorizontalAlignment = HorizontalAlignment.Stretch, HorizontalContentAlignment = HorizontalAlignment.Stretch, Padding = new Thickness(0) };
            b.Click += (_, _) => { if (c.IsPlayable) Play(c, topCards.Contains(c) ? topCards : [c]); };
            songsPanel.Children.Add(b);
        }
        Grid.SetColumn(songsPanel, 1);
        lists.Children.Add(songsPanel);
        WeekSection.Children.Add(lists);

        // Día a día: una barra por día (un solo color), hoy marcado; el valor de cada día en su etiqueta emergente
        var chart = new StackPanel { Spacing = 8 };
        chart.Children.Add(new TextBlock { Text = "Día a día", Style = (Style)Root.Resources["SectionTitle"], Margin = new Thickness(0) });
        var max = Math.Max(1, w.MinutesByDay.Max());
        var bars = new Grid { Height = 170, ColumnSpacing = 2, MaxWidth = 640, HorizontalAlignment = HorizontalAlignment.Left };
        for (var i = 0; i < 7; i++)
        {
            bars.ColumnDefinitions.Add(new ColumnDefinition { Width = new GridLength(80) });
            var day = w.Days[i];
            var minutes = w.MinutesByDay[i];
            var isToday = day == DateTime.Now.Date;
            var col = new Grid { Background = new SolidColorBrush(Microsoft.UI.Colors.Transparent) };   // zona de ratón más grande que la barra
            col.RowDefinitions.Add(new RowDefinition());
            col.RowDefinitions.Add(new RowDefinition { Height = GridLength.Auto });
            var barHeight = minutes <= 0 ? 3 : Math.Max(6, 130 * minutes / max);
            var bar = new Border
            {
                Width = 34, Height = barHeight, VerticalAlignment = VerticalAlignment.Bottom, CornerRadius = new CornerRadius(4, 4, 0, 0),
                Background = minutes <= 0 ? Ink("NsLineBrush") : accent, Opacity = isToday || minutes <= 0 ? 1 : 0.55,
            };
            col.Children.Add(bar);
            if (minutes > 0 && (minutes >= max || isToday))   // solo se rotulan el día más alto y hoy
                col.Children.Add(new TextBlock { Text = $"{Math.Round(minutes):0} min", FontSize = 11, Opacity = 0.75, HorizontalAlignment = HorizontalAlignment.Center, VerticalAlignment = VerticalAlignment.Bottom, Margin = new Thickness(0, 0, 0, barHeight + 4) });
            var label = new TextBlock
            {
                Text = isToday ? "hoy" : DayNames[(int)day.DayOfWeek][..3], FontSize = 12, HorizontalAlignment = HorizontalAlignment.Center, Margin = new Thickness(0, 6, 0, 0),
                FontWeight = isToday ? Microsoft.UI.Text.FontWeights.Bold : Microsoft.UI.Text.FontWeights.Normal, Opacity = isToday ? 1 : 0.65,
            };
            Grid.SetRow(label, 1);
            col.Children.Add(label);
            ToolTipService.SetToolTip(col, $"{(isToday ? "Hoy" : char.ToUpper(DayNames[(int)day.DayOfWeek][0]) + DayNames[(int)day.DayOfWeek][1..])} {day:d MMM}: {(minutes <= 0 ? "nada" : $"≈ {Math.Round(minutes):0} min")}");
            Grid.SetColumn(col, i);
            bars.Children.Add(col);
        }
        chart.Children.Add(bars);
        chart.Children.Add(new TextBlock { Text = "Minutos aproximados: cada escucha cuenta la duración de la canción.", FontSize = 12, Opacity = 0.5 });
        WeekSection.Children.Add(chart);
    }

    private readonly Dictionary<string, (List<YouTubeVideo> Songs, string Title)> _genreCache = [];
    private readonly Dictionary<string, string> _genreTitles = [];   // género → nombre de su lista oficial (para el título)

    /// <summary>Lista oficial del género, guardada una hora (las listas de YouTube Music cambian como mucho a diario).</summary>
    private async Task<(List<YouTubeVideo> Songs, string Title)> GenreSongsAsync(string genre, CancellationToken ct)
    {
        var key = $"{genre}|{DateTime.UtcNow:yyyyMMddHH}";
        if (_genreCache.TryGetValue(key, out var cached)) return cached;
        var res = await YouTubeMusic.GenreSongsAsync(_http, genre, ct);
        // las listas de género de YouTube son iguales en todos los países: primero van los artistas que más suenan en el tuyo
        try { res = (YouTubeMusic.BoostByArtists(res.Songs, (await CountryArtistsAsync(ct)).Select(a => a.Name).ToList()), res.ListTitle); }
        catch (Exception ex) when (ex is not OperationCanceledException) { App.LogOnce("Ranking del país para el género", ex); }
        if (res.Songs.Count > 0) _genreCache[key] = res;
        return res;
    }

    private (string Key, List<MusicArtist> Artists)? _countryArtists;

    /// <summary>Ranking oficial de artistas de tu país (YouTube Music), guardado una hora.</summary>
    private async Task<List<MusicArtist>> CountryArtistsAsync(CancellationToken ct)
    {
        var key = $"{Country}|{DateTime.UtcNow:yyyyMMddHH}";
        if (_countryArtists is { } c && c.Key == key) return c.Artists;
        var list = await YouTubeMusic.ChartArtistsAsync(_http, Country, ct);
        if (list.Count > 0) _countryArtists = (key, list);
        return list;
    }

    // ===================== Búsqueda en YouTube =====================

    private async Task SearchYouTubeAsync(string? text)
    {
        var typed = (text ?? "").Trim();
        var kind = _kind;
        var scope = Scope;
        if (kind is "library" or "settings" or "downloads" or "week" || kind.StartsWith("pl:", StringComparison.Ordinal) || typed.Length == 1) return;
        if (kind == "video" && typed.Length == 0) { _ = LoadShelvesAsync(); return; }
        if (kind == "track" && _artist is not null) return;   // página de artista abierta: sus canciones ya están
        if (kind == "track" && typed.Length > 1 && _musicFilter != "songs") { _ = LoadEntriesAsync(typed); return; }
        if (kind == "track" && typed.Length > 1) _ = LoadDiscographyAsync(typed);
        else if (kind == "track" && typed.Length == 0) { _albumsArtist = ""; AlbumsRow.Children.Clear(); AlbumsSection.Visibility = Visibility.Collapsed; }

        // Sin texto: Música muestra el género elegido e Inicio los éxitos del momento
        var hits = $"official music video {DateTime.Now.Year}";
        var query = typed.Length > 0 ? (scope == "track" ? typed + " audio" : typed)
            : kind == "track" && _genre != "Éxitos" ? $"{_genre} official music video"
            : hits;
        var key = $"{kind}|{scope}|{query}";
        if (key == _youtubeQuery) return;

        _searchCts?.Cancel();
        var cts = _searchCts = new CancellationTokenSource();
        YouTubeBusy.IsActive = true;
        YouTubeInfo.Text = "";
        try
        {
            List<YouTubeVideo>? results = null;
            // Sin búsqueda, «Éxitos»: el top oficial del país (YouTube Music). Los demás géneros: la lista oficial de YouTube Music
            // de ese género («Éxitos actuales del dance», «Hot Reggaeton»…), que YouTube renueva cada semana.
            var fromHits = false;
            string? curatedTitle = null;
            if (typed.Length == 0 && kind == "track" && _genre != GenreNames[0])
            {
                try
                {
                    var (songs, title) = await GenreSongsAsync(_genre, cts.Token);
                    var list = songs.Where(v => v.DurationSec == 0 || ContentFilter.IsSong(v)).ToList();
                    if (list.Count >= 10) { results = list.Take(80).ToList(); fromHits = true; curatedTitle = title; }
                }
                catch (Exception ex) when (ex is not OperationCanceledException) { App.LogOnce("Lista del género", ex); }
            }
            if (typed.Length == 0 && (kind == "track" ? _genre == GenreNames[0] : kind == "all"))
            {
                try
                {
                    var hitsList = (await CountryHitsAsync(cts.Token)).Where(v => v.DurationSec == 0 || ContentFilter.IsSong(v)).ToList();
                    if (hitsList.Count >= 10) { results = hitsList.Take(60).ToList(); fromHits = true; }
                }
                catch (Exception ex) when (ex is not OperationCanceledException) { App.LogOnce("Éxitos del país", ex); }
            }
            if (!fromHits)
            {
            if (scope == "track")
            {
                // Música: solo canciones de YouTube Music (versiones de audio: sin intros ni charla)
                var musicQuery = typed.Length > 0 ? typed : YouTubeMusic.GenreQuery(kind == "track" ? _genre : "Éxitos", DateTime.Now.Year) + (kind == "track" && _genre != GenreNames[0] ? "" : " " + CountryLabel);   // el país solo para «Éxitos»: con los géneros desviaba la búsqueda
                try { results = (await YouTubeMusic.SearchSongsAsync(_http, musicQuery, cts.Token)).Where(ContentFilter.IsSong).ToList(); }
                catch (Exception ex) when (ex is not OperationCanceledException) { App.LogOnce("YouTube Music", ex); }
                if (results is { Count: 0 }) results = null;   // si YouTube Music no da nada, se usa la búsqueda normal
            }
            results ??= await YouTubeSearch.SearchAsync(_http, query, cts.Token, videosOnly: true);
            if (typed.Length == 0 && scope != "video")
            {
                // Sin búsqueda: primero lo publicado esta semana del género (se actualiza solo), después el fondo de catálogo
                try
                {
                    var fresh = (await YouTubeSearch.SearchAsync(_http, YouTubeMusic.RecentQuery(kind == "track" ? _genre : "Éxitos", DateTime.Now.Year) + (kind == "track" && _genre != GenreNames[0] ? "" : " " + CountryLabel), cts.Token, thisWeek: true))
                        .Where(v => ContentFilter.IsSong(v) && !v.IsLive && v.DurationSec <= 480).Take(8).ToList();
                    var seen = fresh.Select(v => v.Id).ToHashSet();
                    results = fresh.Concat(results.Where(v => !seen.Contains(v.Id))).ToList();
                }
                catch (Exception ex) when (ex is not OperationCanceledException) { App.LogOnce("Novedades del género", ex); }
            }
            }
            results ??= [];
            if (cts.IsCancellationRequested || kind != _kind || scope != Scope) return;
            results = fromHits ? results
                : scope == "track" ? results.Where(ContentFilter.IsSong).ToList()
                : scope == "video" ? results.Where(ContentFilter.IsVideo).ToList()
                : typed.Length == 0 ? results.Where(ContentFilter.IsSong).ToList()
                : results.Where(v => !v.IsLive).ToList();
            _youtubeQuery = key;
            _youtube = results.Select(v => new MediaCard(v)).ToList();
            YouTubeRepeater.ItemsSource = _youtube;
            YouTubeInfo.Text = _youtube.Count == 0 ? "Sin resultados en YouTube." : "";
            if (curatedTitle is { Length: > 0 }) { _genreTitles[_genre] = curatedTitle; YouTubeTitle.Text = $"{_genre} · {curatedTitle}"; }
        }
        catch (OperationCanceledException) { }
        catch (Exception ex)
        {
            YouTubeInfo.Text = $"No se pudo buscar en YouTube: {ex.Message}";
        }
        finally
        {
            if (_searchCts == cts) YouTubeBusy.IsActive = false;
        }
    }

    // ===================== Álbumes y artistas de YouTube Music =====================

    /// <summary>Cierra la página de artista (si estaba abierta) y deja que la búsqueda vuelva a llenar los resultados.</summary>
    private void CloseArtist()
    {
        if (_artist is null) return;
        _artist = null;
        _entries = [];
        _entriesKey = "";
        _youtube = [];
        _youtubeQuery = "";
    }

    private async Task LoadEntriesAsync(string typed)
    {
        var filter = _musicFilter;
        var key = $"{filter}|{typed}";
        if (key == _entriesKey) return;
        _entriesCts?.Cancel();
        var cts = _entriesCts = new CancellationTokenSource();
        _entries = [];
        EntriesRepeater.ItemsSource = _entries;
        EntriesInfo.Text = "";
        EntriesBusy.IsActive = true;
        try
        {
            var list = filter == "albums"
                ? (await YouTubeMusic.SearchAlbumsAsync(_http, typed, cts.Token)).Select(a => new MusicEntry(a)).ToList()
                : (await YouTubeMusic.SearchArtistsAsync(_http, typed, cts.Token)).Select(a => new MusicEntry(a)).ToList();
            if (cts.IsCancellationRequested || filter != _musicFilter || _kind != "track" || _artist is not null) return;
            _entriesKey = key;
            _entries = list;
            EntriesRepeater.ItemsSource = _entries;
            EntriesInfo.Text = list.Count == 0 ? "Sin resultados en YouTube Music." : "";
        }
        catch (OperationCanceledException) { }
        catch (Exception ex)
        {
            App.LogOnce("Álbumes y artistas", ex);
            if (_entriesCts == cts) EntriesInfo.Text = $"No se pudo buscar en YouTube Music: {ex.Message}";
        }
        finally
        {
            if (_entriesCts == cts) EntriesBusy.IsActive = false;
        }
    }

    private void Entry_Click(object sender, RoutedEventArgs e)
    {
        if ((sender as FrameworkElement)?.Tag is not MusicEntry entry) return;
        RememberSearch();
        if (entry.Album is { } album) _ = PlayAlbumAsync(album, _artist?.Name ?? "");
        else if (entry.Artist is { } artist) _ = OpenArtistAsync(artist);
    }

    /// <summary>Un álbum suena entero: todas sus canciones quedan en la cola.</summary>
    private async Task PlayAlbumAsync(MusicAlbum album, string artist)
    {
        try
        {
            ShowStatus(null);
            var who = album.Artist.Length > 0 ? album.Artist : artist;
            var tracks = (await YouTubeMusic.BrowseTracksAsync(_http, album.Id, who, album.Title, album.Art))
                .Where(v => v.DurationSec == 0 || ContentFilter.IsSong(v)).ToList();
            if (tracks.Count == 0) { ShowStatus($"No se encontraron canciones de «{album.Title}»."); return; }
            var cards = tracks.Select(v => new MediaCard(v)).ToList();
            Play(cards[0], cards);
        }
        catch (Exception ex)
        {
            App.LogOnce("Álbum", ex);
            ShowStatus($"No se pudo abrir el álbum: {ex.Message}");
        }
    }

    /// <summary>La página de un artista: sus canciones (todas, si YouTube Music las ofrece) y su discografía.</summary>
    private async Task OpenArtistAsync(MusicArtist artist)
    {
        _entriesCts?.Cancel();
        _artist = artist;
        _entries = [];
        _youtube = [];
        _youtubeQuery = $"track|track|artist:{artist.Id}";
        EntriesInfo.Text = "";
        YouTubeInfo.Text = "";
        YouTubeBusy.IsActive = true;
        ApplyFilter();
        Browse.ChangeView(null, 0, null, true);
        try
        {
            var page = await YouTubeMusic.BrowseArtistAsync(_http, artist.Id, artist.Name);
            if (_artist == artist) { _artistPage = page; _artistPageArtist = artist.Id; }
            var songs = page.Songs;
            if (page.AllSongsId.Length > 0)
            {
                try
                {
                    var all = await YouTubeMusic.BrowseTracksAsync(_http, page.AllSongsId, artist.Name);
                    if (all.Count > songs.Count) songs = all;
                }
                catch (Exception ex) { App.LogOnce("Todas las canciones del artista", ex); }   // se quedan las más escuchadas
            }
            if (_artist != artist) return;
            _youtube = songs.Where(ContentFilter.IsSong).Select(v => new MediaCard(v)).ToList();
            _entries = page.Releases.Select(r => new MusicEntry(r, artist.Name)).ToList();
            YouTubeInfo.Text = _youtube.Count == 0 ? "Sin canciones en YouTube Music." : "";
            ApplyFilter();
        }
        catch (Exception ex)
        {
            App.LogOnce("Artista", ex);
            if (_artist == artist) YouTubeInfo.Text = $"No se pudo abrir la página del artista: {ex.Message}";
        }
        finally
        {
            if (_artist == artist) YouTubeBusy.IsActive = false;
        }
    }

    private MusicArtistPage? _artistPage;
    private string? _artistHeroFor;

    /// <summary>Cabecera de la página de artista (foto ancha, oyentes, biografía) y la fila de artistas parecidos.</summary>
    private void ShowArtistHero(bool artistView)
    {
        ArtistHero.Visibility = Vis(artistView);
        var page = artistView && _artistPageArtist == _artist?.Id ? _artistPage : null;
        ArtistBio.Visibility = Vis(page is { Description.Length: > 0 });
        RelatedSection.Visibility = Vis(page is { Related.Count: > 0 });
        if (!artistView || _artist is not { } artist) return;
        ArtistName.Text = artist.Name;
        ArtistListeners.Text = page?.Listeners ?? "";
        var key = $"{artist.Id}|{page is not null}";
        if (_artistHeroFor == key) return;
        _artistHeroFor = key;
        var hue = Math.Abs(artist.Name.Aggregate(17, (a, c) => a * 31 + c)) % 360;
        ArtistHeroTile.Background = new LinearGradientBrush
        {
            StartPoint = new Windows.Foundation.Point(0, 0), EndPoint = new Windows.Foundation.Point(1, 1),
            GradientStops = { new GradientStop { Color = HsvToColor(hue, 0.6, 0.55), Offset = 0 }, new GradientStop { Color = HsvToColor((hue + 40) % 360, 0.7, 0.2), Offset = 1 } },
        };
        // foto ancha si la hay; si no, su foto cuadrada (a la derecha) sobre el degradado
        var url = page?.Banner ?? artist.Art;
        ArtistBanner.HorizontalAlignment = page?.Banner is null ? HorizontalAlignment.Right : HorizontalAlignment.Stretch;
        ArtistBanner.Width = page?.Banner is null ? 320 : double.NaN;
        ArtistBanner.Opacity = 0;
        ArtistBanner.Source = url is null ? null : new BitmapImage(new Uri(url));
        if (url is not null) DispatcherQueue.TryEnqueue(Microsoft.UI.Dispatching.DispatcherQueuePriority.Low, () => ArtistBanner.Opacity = 1);
        ArtistBio.Text = page?.Description ?? "";
        ArtistBio.MaxLines = 3;
        RelatedRow.Children.Clear();
        foreach (var r in page?.Related ?? [])
        {
            var rel = r;
            AddArtistButton(r.Name, r.Art, null, RelatedRow, (_, _) => _ = OpenArtistAsync(rel));
        }
    }

    private string? _artistPageArtist;

    private void ArtistBio_Tapped(object sender, TappedRoutedEventArgs e) => ArtistBio.MaxLines = ArtistBio.MaxLines == 3 ? 0 : 3;

    /// <summary>Radio del artista: su canción más escuchada y la radio de YouTube Music a partir de ella.</summary>
    private async void ArtistRadio_Click(object sender, RoutedEventArgs e)
    {
        if (_youtube.FirstOrDefault() is not { } seed) return;
        ShowToast("\uE93E", $"Radio de {_artist?.Name ?? seed.Subtitle}");
        var radio = await FetchRadioAsync(seed);
        var list = new List<MediaCard> { seed };
        list.AddRange(YouTubeMusic.PickRadio(radio, [seed.Id], 40).Select(v => new MediaCard(v)));
        Play(seed, list);
    }

    private void ArtistBack_Click(object sender, RoutedEventArgs e)
    {
        CloseArtist();
        ApplyFilter();
        _ = SearchYouTubeAsync(Search.Text);
    }

    private void ArtistPlay_Click(object sender, RoutedEventArgs e)
    {
        if (_youtube.Count > 0) Play(_youtube[0], _youtube);
    }

    // ===================== Artistas de la semana y discografía =====================

    private string _albumsArtist = "";          // artista (sin tildes ni mayúsculas) cuya discografía se muestra
    private bool _artistsBuilt, _keepAlbums;
    private CancellationTokenSource? _albumsCts;

    private bool AlbumsVisible(string raw)
    {
        var f = ArtistCatalog.Fold(raw);
        return _kind == "track" && _albumsArtist.Length > 0 && f.StartsWith(_albumsArtist, StringComparison.Ordinal) && AlbumsRow.Children.Count > 0;
    }

    private void BuildArtistsRow()
    {
        if (_artistsBuilt) return;
        _artistsBuilt = true;
        var circles = new Dictionary<string, Border>();
        foreach (var name in ArtistCatalog.WeeklyArtists(DateTime.UtcNow))
        {
            var circle = AddArtistButton(name, null, null);
            if (ArtistCatalog.KnownCovers.TryGetValue(name, out var rg))
            {
                circle.Background = new ImageBrush { ImageSource = new BitmapImage(new Uri(ArtistCatalog.CoverUrl(rg))), Stretch = Stretch.UniformToFill };
                circle.Child = null;
            }
            else circles[name] = circle;   // los que no están resueltos se buscan después
        }
        _ = LoadArtistCoversAsync(circles);
        _ = LoadTopArtistsAsync();
    }

    /// <summary>Un artista de la fila: círculo con su foto (o la inicial) y su nombre; pulsarlo abre sus canciones y discos.</summary>
    private Border AddArtistButton(string name, string? photo, int? rank, Panel? host = null, RoutedEventHandler? click = null)
    {
        var h = Math.Abs(name.Aggregate(17, (a, c) => a * 31 + c)) % 360;
        var circle = new Border
        {
            Width = 84, Height = 84, CornerRadius = new CornerRadius(42),
            Background = new SolidColorBrush(HsvToColor(h, 0.62, 0.78)),
            Child = new TextBlock { Text = name[..1], FontSize = 32, FontWeight = Microsoft.UI.Text.FontWeights.Bold, Foreground = new SolidColorBrush(Microsoft.UI.Colors.White), HorizontalAlignment = HorizontalAlignment.Center, VerticalAlignment = VerticalAlignment.Center },
        };
        if (photo is not null)
        {
            circle.Background = new ImageBrush { ImageSource = new BitmapImage(new Uri(photo)), Stretch = Stretch.UniformToFill };
            circle.Child = null;
        }
        var label = new TextBlock { Text = name, TextAlignment = TextAlignment.Center, TextWrapping = TextWrapping.Wrap, MaxWidth = 96, FontSize = 12, HorizontalAlignment = HorizontalAlignment.Center };
        var button = new Button
        {
            Tag = name, Padding = new Thickness(6), Background = new SolidColorBrush(Microsoft.UI.Colors.Transparent), BorderThickness = new Thickness(0),
            Content = new StackPanel { Spacing = 6, Children = { circle, label } },
        };
        Microsoft.UI.Xaml.Automation.AutomationProperties.SetName(button, (rank is { } r ? $"Puesto {r}: " : "Artista ") + $"{name}: ver canciones y discografía");
        button.Click += click ?? Artist_Click;
        (host ?? ArtistsRow).Children.Add(button);
        return circle;
    }

    /// <summary>«Artistas más escuchados»: el ranking real de YouTube Music del país (se actualiza solo). Si no está disponible se queda la lista de la semana.</summary>
    private async Task LoadTopArtistsAsync()
    {
        try
        {
            var list = await CountryArtistsAsync(default);
            if (list.Count < 6) return;
            ArtistsRow.Children.Clear();
            var rank = 0;
            foreach (var a in list.Take(14)) AddArtistButton(a.Name, a.Art, ++rank);
            ArtistsTitle.Text = "Artistas más escuchados";
        }
        catch (Exception ex) { App.LogOnce("Ranking de artistas", ex); }   // sin ranking: se queda la lista de la semana
    }

    /// <summary>La foto de cada artista es la portada de uno de sus discos; mientras llega se ve la inicial.</summary>
    private async Task LoadArtistCoversAsync(Dictionary<string, Border> circles)
    {
        foreach (var (name, circle) in circles)
        {
            try
            {
                var albums = await ArtistCatalog.FetchDiscographyAsync(_http, name, default);
                foreach (var album in albums.Take(4))
                {
                    using var probe = await _http.GetAsync(album.CoverUrl, HttpCompletionOption.ResponseHeadersRead);
                    if (!probe.IsSuccessStatusCode) continue;   // ese disco no tiene portada: se prueba el siguiente
                    circle.Background = new ImageBrush { ImageSource = new BitmapImage(new Uri(album.CoverUrl)), Stretch = Stretch.UniformToFill };
                    circle.Child = null;
                    break;
                }
            }
            catch (Exception ex) { App.LogOnce("Foto de artista", ex); }   // sin ficha o sin conexión: se queda la inicial
        }
    }

    private static Windows.UI.Color HsvToColor(double hue, double s, double v)
    {
        var c = v * s; var x = c * (1 - Math.Abs(hue / 60 % 2 - 1)); var m = v - c;
        var (r, g, b) = hue < 60 ? (c, x, 0d) : hue < 120 ? (x, c, 0d) : hue < 180 ? (0d, c, x) : hue < 240 ? (0d, x, c) : hue < 300 ? (x, 0d, c) : (c, 0d, x);
        return Windows.UI.Color.FromArgb(255, (byte)((r + m) * 255), (byte)((g + m) * 255), (byte)((b + m) * 255));
    }

    /// <summary>Pulsar un artista lleva a Música con sus canciones y su discografía.</summary>
    private void Artist_Click(object sender, RoutedEventArgs e)
    {
        if ((sender as FrameworkElement)?.Tag is not string name) return;
        Search.Text = name;
        var music = Nav.MenuItems.OfType<NavigationViewItem>().FirstOrDefault(i => (i.Tag as string) == "track");
        if (music is not null) Nav.SelectedItem = music;
    }

    /// <summary>Un disco de la discografía: se buscan sus canciones (el artista sigue en la búsqueda, así la discografía no cambia).</summary>
    private void Album_Click(object sender, RoutedEventArgs e)
    {
        if ((sender as FrameworkElement)?.Tag is not string query) return;
        _keepAlbums = true;
        Search.Text = query;
        _searchDelay.Stop();
        _ = SearchYouTubeAsync(query);
    }

    private async Task LoadDiscographyAsync(string typed)
    {
        var folded = ArtistCatalog.Fold(typed);
        if (folded.Length < 2) return;
        if (folded == _albumsArtist) return;
        if (_keepAlbums && _albumsArtist.Length > 0 && folded.StartsWith(_albumsArtist, StringComparison.Ordinal)) return;   // «artista disco»: se mantiene la discografía
        _keepAlbums = false;
        _albumsCts?.Cancel();
        var cts = _albumsCts = new CancellationTokenSource();
        _albumsArtist = folded;
        AlbumsRow.Children.Clear();
        AlbumsTitle.Text = $"Discografía de {typed}";
        AlbumsInfo.Text = "Buscando discos…";
        AlbumsSection.Visibility = Visibility.Visible;
        try
        {
            var albums = await ArtistCatalog.FetchDiscographyAsync(_http, typed, cts.Token);
            if (cts.IsCancellationRequested) return;
            foreach (var album in albums)
            {
                var image = new Image { Width = 140, Height = 140, Stretch = Stretch.UniformToFill };
                var bitmap = new BitmapImage(new Uri(album.CoverUrl));
                bitmap.ImageFailed += (_, _) => image.Source = null;   // sin portada: queda el fondo de color
                image.Source = bitmap;
                var tile = new Border
                {
                    Width = 140, Height = 140, CornerRadius = new CornerRadius(10), Child = image,
                    Background = new SolidColorBrush(HsvToColor(Math.Abs(album.Id.GetHashCode()) % 360, 0.45, 0.5)),
                };
                var details = string.Join(" · ", new[] { album.Year, album.Type == "EP" ? "EP" : "Álbum" }.Where(x => x.Length > 0));
                var button = new Button
                {
                    Tag = $"{typed} {album.Title}", Padding = new Thickness(4), Background = new SolidColorBrush(Microsoft.UI.Colors.Transparent), BorderThickness = new Thickness(0),
                    Content = new StackPanel
                    {
                        Spacing = 4, Width = 140,
                        Children =
                        {
                            tile,
                            new TextBlock { Text = album.Title, MaxLines = 2, TextWrapping = TextWrapping.Wrap, TextTrimming = TextTrimming.CharacterEllipsis, FontWeight = Microsoft.UI.Text.FontWeights.SemiBold },
                            new TextBlock { Text = details, Opacity = 0.7, FontSize = 12 },
                        },
                    },
                };
                Microsoft.UI.Xaml.Automation.AutomationProperties.SetName(button, $"{album.Title}, {details}: buscar canciones");
                button.Click += Album_Click;
                AlbumsRow.Children.Add(button);
            }
            AlbumsInfo.Text = albums.Count == 0 ? "Sin ficha en MusicBrainz (artista pequeño o nuevo): aquí solo se muestran sus canciones." : "";
            AlbumsSection.Visibility = Vis(_musicFilter == "songs" && _artist is null && (AlbumsVisible(Search.Text ?? "") || albums.Count == 0 && _kind == "track"));
        }
        catch (OperationCanceledException) { }
        catch (Exception ex)
        {
            App.LogOnce("Discografía", ex);
            if (_albumsCts == cts) AlbumsInfo.Text = "No se pudo cargar la discografía (sin conexión con MusicBrainz).";
        }
    }

    // ===================== Estanterías de Vídeos =====================

    private async Task LoadShelvesAsync()
    {
        if (_shelvesLoaded) { BuildShelves(); return; }
        if (_shelvesLoading) return;
        _shelvesLoading = true;
        ShelvesBusy.IsActive = true;
        ShelvesInfo.Text = "Cargando vídeos…";
        try
        {
            using var gate = new SemaphoreSlim(2); // como mucho 2 búsquedas a la vez: muchas seguidas hacen que YouTube nos limite y devuelva páginas vacías
            async Task<IReadOnlyList<YouTubeVideo>> One(ShelfQuery query)
            {
                await gate.WaitAsync();
                try { return await YouTubeSearch.SearchAsync(_http, query.Q.Trim(), default, videosOnly: true, thisWeek: query.Week); }
                catch (Exception ex) { App.LogOnce("Estantería " + query.Q, ex); return []; }
                finally { gate.Release(); }
            }

            // Si YouTube nos limita devuelve páginas sin resultados (sin error): se reintenta con esperas crecientes antes de rendirse
            for (var attempt = 0; attempt < 3; attempt++)
            {
                if (attempt > 0) { ShelvesInfo.Text = "Cargando vídeos… (reintentando)"; await Task.Delay(3000 * attempt); }
                var built = await Task.WhenAll(YouTubeMusic.ShelvesFor(Country, CountryLabel).Select(async shelf =>
                {
                    var results = await Task.WhenAll(shelf.Queries.Select(One));
                    return new Shelf(shelf.Title, VideoShelves.Merge(results, 10).Select(v => new MediaCard(v)).ToList());
                }));
                _shelves = built.Where(s => s.Cards.Count > 0).ToList();
                if (_shelves.Count > 0) break;
            }
            _shelvesLoaded = _shelves.Count > 0;
            ShelvesInfo.Text = _shelves.Count == 0 ? "YouTube no devolvió vídeos ahora mismo (puede estar limitando las búsquedas) o no hay conexión. Vuelve a entrar en Vídeos en un momento." : "";
        }
        finally
        {
            _shelvesLoading = false;
            ShelvesBusy.IsActive = false;
        }
        BuildShelves();
    }

    private void BuildShelves()
    {
        while (ShelvesHost.Children.Count > 2) ShelvesHost.Children.RemoveAt(2);
        var template = (DataTemplate)Root.Resources["VideoCard"];
        foreach (var shelf in _shelves)
        {
            var row = new ItemsRepeater
            {
                ItemTemplate = template,
                ItemsSource = shelf.Cards,
                Layout = new StackLayout { Orientation = Orientation.Horizontal, Spacing = 8 },
            };
            var scroller = new ScrollViewer
            {
                Content = row,
                HorizontalScrollMode = ScrollMode.Enabled, HorizontalScrollBarVisibility = ScrollBarVisibility.Auto,
                VerticalScrollMode = ScrollMode.Disabled, VerticalScrollBarVisibility = ScrollBarVisibility.Disabled,
            };
            var panel = new StackPanel { Spacing = 6 };
            panel.Children.Add(new TextBlock { Text = shelf.Title, Style = (Style)Application.Current.Resources["SubtitleTextBlockStyle"], Margin = new Thickness(8, 8, 0, 0) });
            panel.Children.Add(scroller);
            ShelvesHost.Children.Add(panel);
        }
    }


    // ===================== Cola de reproducción =====================

    private static bool SameCard(MediaCard a, MediaCard b) => a.Source == b.Source && a.Id == b.Id;

    private void QueueCard(MediaCard card, bool next)
    {
        if (!card.IsPlayable) return;
        if (_now is null || _queue.Count == 0) { Play(card, [card]); ShowStatus(null); return; }
        if (_mode != Mode.YouTube || card.YouTubeId is null)
        {
            ShowStatus("La cola solo admite canciones y vídeos de YouTube mientras suena YouTube.");
            return;
        }
        QueueOps.Add(_queue, ref _index, card, next, SameCard);
        ShowStatus(next ? $"Sonará a continuación: {card.Title}" : $"Añadida a la cola: {card.Title}");
    }

    private void Card_RightTapped(object sender, RightTappedRoutedEventArgs e)
    {
        if ((sender as FrameworkElement)?.Tag is not MediaCard card) return;
        var menu = new MenuFlyout();
        var next = new MenuFlyoutItem { Text = "Reproducir a continuación", Icon = new SymbolIcon(Symbol.Play) };
        next.Click += (_, _) => QueueCard(card, true);
        var end = new MenuFlyoutItem { Text = "Añadir al final de la cola", Icon = new SymbolIcon(Symbol.Add) };
        end.Click += (_, _) => QueueCard(card, false);
        menu.Items.Add(next);
        menu.Items.Add(end);
        AddRemoveFromListItem(menu, card);
        menu.ShowAt((FrameworkElement)sender, e.GetPosition((FrameworkElement)sender));
        e.Handled = true;
    }

    private Flyout? _queueFlyout;

    private void Queue_Click(object sender, RoutedEventArgs e)
    {
        _queueFlyout = new Flyout();
        BuildQueueFlyout();
        _queueFlyout.ShowAt((FrameworkElement)sender);
    }

    private void BuildQueueFlyout()
    {
        if (_queueFlyout is null) return;
        var panel = new StackPanel { Spacing = 6, MinWidth = 340, MaxWidth = 420 };
        panel.Children.Add(new TextBlock
        {
            Text = _index >= 0 && _index < _queue.Count ? $"Suena ahora: {_queue[_index].Title}" : "No hay nada sonando.",
            FontWeight = Microsoft.UI.Text.FontWeights.SemiBold, TextTrimming = TextTrimming.CharacterEllipsis,
        });
        if (_index >= 0 && _index < _queue.Count)
        {
            var dropNow = new Button { Content = "Quitar la que suena de la cola", HorizontalAlignment = HorizontalAlignment.Left };
            dropNow.Click += (_, _) => { RemoveCurrentFromQueue(); BuildQueueFlyout(); };
            panel.Children.Add(dropNow);
        }
        var list = new StackPanel { Spacing = 2 };
        for (var i = _index + 1; i < _queue.Count; i++)
        {
            var pos = i;
            var row = new Grid { ColumnSpacing = 4 };
            row.ColumnDefinitions.Add(new ColumnDefinition { Width = new GridLength(1, GridUnitType.Star) });
            for (var c = 0; c < 3; c++) row.ColumnDefinitions.Add(new ColumnDefinition { Width = GridLength.Auto });
            var jump = new Button { HorizontalAlignment = HorizontalAlignment.Stretch, HorizontalContentAlignment = HorizontalAlignment.Left, Background = new SolidColorBrush(Microsoft.UI.Colors.Transparent), BorderThickness = new Thickness(0) };
            jump.Content = new StackPanel
            {
                Children =
                {
                    new TextBlock { Text = _queue[pos].Title, TextTrimming = TextTrimming.CharacterEllipsis },
                    new TextBlock { Text = _queue[pos].Subtitle, FontSize = 12, Opacity = 0.6, TextTrimming = TextTrimming.CharacterEllipsis },
                },
            };
            jump.Click += (_, _) => { _index = pos; StartCurrent(); BuildQueueFlyout(); };
            Button Small(string glyph, string name, bool enabled, Action act)
            {
                var b = new Button { Content = glyph, MinWidth = 36, Padding = new Thickness(4), IsEnabled = enabled };
                Microsoft.UI.Xaml.Automation.AutomationProperties.SetName(b, name);
                b.Click += (_, _) => { act(); BuildQueueFlyout(); };
                return b;
            }
            var up = Small("▲", "Subir", pos > _index + 1, () => QueueOps.Move(_queue, _index, pos, -1));
            var down = Small("▼", "Bajar", pos < _queue.Count - 1, () => QueueOps.Move(_queue, _index, pos, 1));
            var del = Small("✕", "Quitar", true, () => QueueOps.Remove(_queue, ref _index, pos));
            Grid.SetColumn(jump, 0); Grid.SetColumn(up, 1); Grid.SetColumn(down, 2); Grid.SetColumn(del, 3);
            row.Children.Add(jump); row.Children.Add(up); row.Children.Add(down); row.Children.Add(del);
            list.Children.Add(row);
        }
        if (list.Children.Count == 0)
            panel.Children.Add(new TextBlock { Text = "No hay más canciones en la cola. Clic derecho en una tarjeta para añadirla.", TextWrapping = TextWrapping.Wrap, Opacity = 0.65 });
        else
        {
            panel.Children.Add(new ScrollViewer { MaxHeight = 320, Content = list });
            var clear = new Button { Content = "Vaciar" };
            clear.Click += (_, _) => { QueueOps.ClearUpcoming(_queue, _index); BuildQueueFlyout(); };
            panel.Children.Add(clear);
        }
        _queueFlyout.Content = panel;
    }

    // ===================== Reproducción (cola unificada) =====================

    private void Play(MediaCard card, List<MediaCard> list)
    {
        if (!card.IsPlayable) return;
        _audioOnly = Scope == "track" || (card.YouTubeId is not null && CoverArt.IsSquare(card.ArtworkUrl?.AbsoluteUri));   // canciones de YouTube Music (importadas o guardadas): solo sonido
        _errorStreak = 0;
        _queue = list.Where(c => c.IsPlayable).ToList();
        _index = _queue.FindIndex(c => c.Source == card.Source && c.Id == card.Id);
        if (_index < 0) { _queue = [card]; _index = 0; }
        _seen = []; _hist.Clear();
        StartCurrent();
    }

    /// <summary>Si el elemento del catálogo está descargado, se reproduce desde el disco.</summary>
    private CatalogItem Resolve(CatalogItem item) =>
        _downloads.Find(item.Id) is { } d && File.Exists(d.FilePath) && item.Sources.Count > 0
            ? item with { Sources = [item.Sources[0] with { Url = new Uri(d.FilePath), Provider = Provider.Direct }] }
            : item;

    private void StartCurrent()
    {
        if (_index < 0 || _index >= _queue.Count) return;
        var card = _queue[_index];
        _countedKey = null;
        _now = card;
        ShowStatus(null);

        if (card.YouTubeId is { } id)
        {
            _mode = Mode.YouTube;
            _player.Player.Pause();
            VideoLayer.Visibility = Visibility.Collapsed;
            _ytTime = 0; _ytDuration = card.DurationSec; _ytPlaying = true;
            if (_ytReady) RunPlayerScript($"load({System.Text.Json.JsonSerializer.Serialize(id)})"); else _ytPending = id;
            ShowYouTubeLayer(!_audioOnly);
        }
        else
        {
            _mode = Mode.Native;
            RunPlayerScript("cmd('stop')");
            ShowYouTubeLayer(false);
            // Cola solo de archivos: MediaPlaybackList repite y mezcla. Si hay vídeos de YouTube en la cola, decide la app y el reproductor nativo toca de uno en uno.
            var natives = AppDriven ? [card] : _queue.Where(c => c.Item is not null).ToList();
            ApplyNativeModes();
            _player.Play(natives.Select(c => Resolve(c.Item!)), Math.Max(0, natives.IndexOf(card)));
        }
        UpdateNowPlayingBar();
        if (RadioWanted && !_shuffle && _index == _queue.Count - 1) PrefetchRadio(card);   // última de la cola: la radio se pide ya
    }

    private static string Key(MediaCard c) => $"{c.Source}:{c.Id}";

    /// <summary>Cola con algún vídeo de YouTube: la siguiente canción la elige la app (repetir/aleatorio con QueueOps) en vez del reproductor nativo.</summary>
    private bool AppDriven => _mode == Mode.YouTube || _queue.Any(c => c.YouTubeId is not null);

    private void ApplyNativeModes() => _player.SetModes(AppDriven ? QueueOps.RepeatOff : _repeat, !AppDriven && _shuffle);

    /// <summary>Pasa a la siguiente canción según repetir/aleatorio; false si se acabó la lista.</summary>
    private bool AdvanceAuto()
    {
        var r = QueueOps.PickNextIndex(_queue, _index, _repeat, _shuffle, _seen, Key);
        if (r.Index < 0) return false;
        if (_index >= 0 && _index < _queue.Count) { _hist.Add(Key(_queue[_index])); if (_hist.Count > 50) _hist.RemoveAt(0); }
        _seen = r.Seen; _index = r.Index;
        StartCurrent();
        return true;
    }

    private void Next()
    {
        var atEnd = !_shuffle && _index >= _queue.Count - 1;
        if (!AppDriven && !(atEnd && RadioWanted)) { _player.Next(); return; }
        if (AppDriven && AdvanceAuto()) return;
        _ = EndOfQueueAsync();
    }

    // ----- Radio automática: al acabarse la cola, canciones parecidas -----

    /// <summary>Lo que suena es un vídeo, no una canción: vive en su apartado, no genera radio y no cuenta para tus gustos.</summary>
    private bool VideoNow => _now is { } c && !(c.YouTubeId is null ? c.IsTrack : _audioOnly || IsMusic(c.ToSaved()));

    private bool RadioWanted => _settings.Current.Radio && Feature("radio") && _repeat != QueueOps.RepeatAll && !VideoNow;
    private Task<List<YouTubeVideo>>? _radioPrefetch;
    private string? _radioSeed;
    private bool _radioBusy;

    private async Task EndOfQueueAsync()
    {
        if (await ContinueWithRadioAsync()) return;
        if (_mode == Mode.YouTube) RunPlayerScript("cmd('pause')");
    }

    /// <summary>La radio de YouTube Music de esa canción; si es un archivo, la de la misma canción encontrada en YouTube Music.</summary>
    private async Task<List<YouTubeVideo>> FetchRadioAsync(MediaCard seed)
    {
        try
        {
            var id = seed.YouTubeId;
            if (id is null)
            {
                var query = seed.Item is { } item ? $"{item.Artist} {item.Title}" : CoverArt.Query(seed.Title, seed.Subtitle);
                id = (await YouTubeMusic.SearchSongsAsync(_http, query)).FirstOrDefault()?.Id;
            }
            return id is null ? [] : await YouTubeMusic.RadioAsync(_http, id);
        }
        catch (Exception ex) { App.LogOnce("Radio automática", ex); return []; }
    }

    private void PrefetchRadio(MediaCard seed)
    {
        if (_radioSeed == Key(seed)) return;
        _radioSeed = Key(seed);
        _radioPrefetch = FetchRadioAsync(seed);
    }

    /// <summary>Añade a la cola canciones parecidas a la última y sigue sonando. False si está desactivada o no hay nada que añadir.</summary>
    private async Task<bool> ContinueWithRadioAsync()
    {
        if (!RadioWanted || _radioBusy || _now is not { } seed) return false;
        _radioBusy = true;
        try
        {
            var radio = _radioSeed == Key(seed) && _radioPrefetch is { } pending ? await pending : await FetchRadioAsync(seed);
            if (!ReferenceEquals(_now, seed)) return false;   // mientras tanto se eligió otra canción
            var played = _hist.Select(k => k[(k.IndexOf(':') + 1)..]);
            var add = YouTubeMusic.PickRadio(radio, _queue.Select(c => c.Id).Concat(played));
            if (add.Count == 0) return false;
            _queue.AddRange(add.Select(v => new MediaCard(v)));
            var (artist, title) = seed.Item is { } it ? (it.Artist, it.Title) : LyricsService.GuessTrack(seed.Title, seed.Subtitle.Split(" · ")[0]);
            ShowToast("\uE93E", $"Radio: canciones parecidas a «{title}»" + (artist.Length > 0 ? $" de {artist}" : ""));
            return AdvanceAuto();
        }
        finally { _radioBusy = false; }
    }

    // ----- Avisos breves -----

    private readonly DispatcherTimer _toastTimer = new() { Interval = TimeSpan.FromSeconds(3.2) };
    private bool _toastHooked;

    /// <summary>Aviso que aparece un momento encima de la barra y se va solo.</summary>
    private void ShowToast(string glyph, string text)
    {
        if (!_toastHooked)
        {
            _toastHooked = true;
            _toastTimer.Tick += (_, _) => { _toastTimer.Stop(); Toast.Opacity = 0; Toast.Translation = new Vector3(0, 10, 0); };
        }
        ToastIcon.Glyph = glyph;
        ToastText.Text = text;
        Toast.Translation = new Vector3(0, 10, 0);
        DispatcherQueue.TryEnqueue(Microsoft.UI.Dispatching.DispatcherQueuePriority.Low, () => { Toast.Opacity = 1; Toast.Translation = Vector3.Zero; });
        _toastTimer.Stop(); _toastTimer.Start();
    }

    private void Radio_Toggled(object sender, RoutedEventArgs e)
    {
        if (_settings.Current.Radio == RadioToggle.IsOn) return;
        _settings.Current.Radio = RadioToggle.IsOn;
        ScheduleSave();
        ShowToast("\uE93E", RadioToggle.IsOn ? "Radio automática activada" : "Radio automática desactivada");
    }

    private void Previous()
    {
        if (!AppDriven) { _player.Previous(); return; }
        var time = _mode == Mode.YouTube ? _ytTime : _player.Position.TotalSeconds;
        void Restart() { if (_mode == Mode.YouTube) RunPlayerScript("cmd('seek', 0)"); else _player.Seek(TimeSpan.Zero); }
        if (time > 3) { Restart(); return; }
        if (_shuffle && _hist.Count > 0)     // en aleatorio «anterior» vuelve a la que sonó antes
        {
            var key = _hist[^1];
            _hist.RemoveAt(_hist.Count - 1);
            var i = _queue.FindIndex(c => Key(c) == key);
            if (i >= 0) { _index = i; StartCurrent(); return; }
        }
        if (_index <= 0) Restart(); else { _index--; StartCurrent(); }
    }

    /// <summary>Acaba una canción (YouTube, o nativa en una cola mixta): repetir la canción vuelve a empezar la misma.</summary>
    private void OnEnded()
    {
        if (_repeat == QueueOps.RepeatOne && _now is not null) { StartCurrent(); return; }
        Next();
    }

    private void OnNativeQueueEnded()
    {
        if (_mode != Mode.Native) return;
        if (AppDriven) OnEnded();
        else if (RadioWanted) _ = EndOfQueueAsync();   // cola solo de archivos terminada: sigue la radio
    }

    private static readonly string[] RepeatLabels = ["Repetir: desactivado", "Repetir: la lista", "Repetir: la canción"];

    private void PaintModes()
    {
        var idx = _repeat == QueueOps.RepeatAll ? 1 : _repeat == QueueOps.RepeatOne ? 2 : 0;
        var shuffleLabel = _shuffle ? "Aleatorio: activado" : "Aleatorio: desactivado";
        void Mark(Button b, bool on, string label)
        {
            if (b.Content is FontIcon fi) { if (on) fi.Foreground = (Brush)Application.Current.Resources["NsAccentBrush"]; else fi.ClearValue(IconElement.ForegroundProperty); }
            Microsoft.UI.Xaml.Automation.AutomationProperties.SetName(b, label);
            ToolTipService.SetToolTip(b, label);
        }
        foreach (var b in new[] { ShuffleBtn, NpShuffleBtn }) Mark(b, _shuffle, shuffleLabel);
        foreach (var b in new[] { RepeatBtn, NpRepeatBtn }) Mark(b, idx != 0, RepeatLabels[idx]);
        foreach (var icon in new[] { RepeatIcon, NpRepeatIcon }) icon.Glyph = idx == 2 ? "" : "";   // repetir una / repetir
    }

    private void Repeat_Click(object sender, RoutedEventArgs e)
    {
        _repeat = QueueOps.NextRepeat(_repeat);
        _settings.Current.Repeat = _repeat; ScheduleSave();
        ApplyNativeModes(); PaintModes();
        ShowToast(_repeat == QueueOps.RepeatOne ? "\uE8ED" : "\uE8EE", _repeat == QueueOps.RepeatAll ? "Repetir la lista" : _repeat == QueueOps.RepeatOne ? "Repetir la canción" : "Repetición desactivada");
    }

    private void Shuffle_Click(object sender, RoutedEventArgs e)
    {
        _shuffle = !_shuffle;
        _seen = _now is not null ? [Key(_now)] : []; _hist.Clear();
        _settings.Current.Shuffle = _shuffle; ScheduleSave();
        ApplyNativeModes(); PaintModes();
        ShowToast("\uE8B1", _shuffle ? "Aleatorio activado" : "Aleatorio desactivado");
    }

    private void OnNativeStateChanged()
    {
        if (_mode != Mode.Native) return;
        if (_player.Current is { } item)
        {
            var i = _queue.FindIndex(c => c.Item?.Id == item.Id);
            if (i >= 0) { _index = i; _now = _queue[i]; }
            if (item.Kind == ItemKind.Track) VideoLayer.Visibility = Visibility.Collapsed;
            else if (_player.IsPlaying && _now?.Item?.Id == item.Id) VideoLayer.Visibility = Visibility.Visible;
        }
        UpdateNowPlayingBar();
    }

    private ThumbBar? _thumb;

    // ===================== Mini reproductor =====================

    private MiniPlayerWindow? _mini;

    private void Mini_Click(object sender, RoutedEventArgs e)
    {
        if (_mini is not null) { _mini.Activate(); return; }
        _mini = new MiniPlayerWindow(
            () => Safe("Mini: anterior", Previous),
            () => Safe("Mini: reproducir", () => Play_Click(this, null!)),
            () => Safe("Mini: siguiente", Next),
            () => Safe("Mini: volver", ShowMainFromMini),
            seconds => Safe("Mini: saltar", () => Progress.Value = Math.Clamp(seconds, 0, Progress.Maximum)),   // reutiliza el salto de la barra principal
            () => Safe("Mini: guardar", () => Save_Click(this, null!)),
            Root.RequestedTheme, _analyzer.Running);
        _mini.Closed += (_, _) => _mini = null;
        _mini.VolumeChanged += v => Safe("Mini: volumen", () => Volume.Value = v);   // reutiliza el control de volumen de la ventana principal
        _mini.SetVolume(Volume.Value);
        SyncMini();
        _mini.SetProgress(TimeSpan.FromSeconds(Math.Max(0, Progress.Value)), TimeSpan.FromSeconds(Math.Max(1, Progress.Maximum)));
        _mini.Activate();
    }

    private readonly LoopbackAnalyzer _analyzer = new();
    private string _keyBpm = "";
    private string? _analyzedId;

    /// <summary>Pone «La menor · 128 BPM» en la barra y en la tarjeta mini.</summary>
    private void ShowKeyBpm()
    {
        if (_now is not null)
            NowArtist.Text = (_now.YouTubeId is null ? _now.Subtitle : $"{_now.Subtitle} · YouTube") + (_keyBpm.Length > 0 ? " · " + _keyBpm : "");
        _mini?.SetKeyBpm(_keyBpm);
    }

    private void SyncMini()
    {
        if (_mini is null) return;
        _mini.SetTrack(_now?.Id ?? "", _now?.Title ?? "", _now is null ? "" : _now.YouTubeId is null ? _now.Subtitle : $"{_now.Subtitle} · YouTube", _now is null ? null : BestArt(_now), _now?.Tile, _now is null ? null : Backdrop(_now), IsPlaying);
        _mini.SetGlow(_songColor);
        _mini.SetSaved(_now is not null && _library.Contains(_now.Source, _now.Id));
    }

    /// <summary>«Volver a Nsound» desde el mini reproductor: restaura la ventana principal y cierra la pequeña.</summary>
    private void ShowMainFromMini()
    {
        ShowMainWindow();
        _mini?.Close();
    }

    private bool IsPlaying => _mode == Mode.YouTube ? _ytPlaying : _player.IsPlaying;

    // ===================== Teclas multimedia (SMTC) =====================

    private Windows.Media.SystemMediaTransportControls? _smtc;
    private string? _smtcTrack;

    /// <summary>Reproducir/Pausa, Siguiente y Anterior de teclados, auriculares y volantes (G HUB manda la tecla multimedia de Windows).</summary>
    private void SetupSmtc()
    {
        try
        {
            var s = _smtc = _player.Player.SystemMediaTransportControls;
            s.IsEnabled = true;
            s.IsPlayEnabled = s.IsPauseEnabled = s.IsNextEnabled = s.IsPreviousEnabled = true;
            s.ButtonPressed += (_, e) => DispatcherQueue.TryEnqueue(() => Safe("Tecla multimedia", () =>
            {
                // Play solo si está parado y Pause solo si suena: Play_Click alterna y, sin comprobarlo, una tecla repetida haría lo contrario
                switch (e.Button)
                {
                    case Windows.Media.SystemMediaTransportControlsButton.Play: if (!IsPlaying) Play_Click(this, null!); break;
                    case Windows.Media.SystemMediaTransportControlsButton.Pause:
                    case Windows.Media.SystemMediaTransportControlsButton.Stop: if (IsPlaying) Play_Click(this, null!); break;
                    case Windows.Media.SystemMediaTransportControlsButton.Next: Next(); break;
                    case Windows.Media.SystemMediaTransportControlsButton.Previous: Previous(); break;
                }
            }));
        }
        catch (Exception ex) { App.Log("Teclas multimedia", ex); }
    }

    /// <summary>Dice a Windows qué suena y si está en pausa (también con YouTube, que suena en el WebView2).</summary>
    private void SyncSmtc()
    {
        if (_smtc is not { } s) return;
        try
        {
            s.PlaybackStatus = _now is null ? Windows.Media.MediaPlaybackStatus.Closed
                : IsPlaying ? Windows.Media.MediaPlaybackStatus.Playing : Windows.Media.MediaPlaybackStatus.Paused;
            if (_now is null) { _smtcTrack = null; s.DisplayUpdater.ClearAll(); s.DisplayUpdater.Update(); return; }
            var key = $"{_now.Source}:{_now.Id}";
            if (_smtcTrack == key) return;
            _smtcTrack = key;
            var u = s.DisplayUpdater;
            u.Type = Windows.Media.MediaPlaybackType.Music;
            u.MusicProperties.Title = _now.Title;
            u.MusicProperties.Artist = _now.Subtitle;
            u.Thumbnail = _now.ArtworkUrl is { } art ? Windows.Storage.Streams.RandomAccessStreamReference.CreateFromUri(art) : null;
            u.Update();
        }
        catch (Exception ex) { App.LogOnce("Teclas multimedia (estado)", ex); }
    }

    private void UpdateNowPlayingBar()
    {
        PlayIcon.Symbol = IsPlaying ? Symbol.Pause : Symbol.Play;
        SyncSmtc();
        _thumb?.Update(IsPlaying, _now is not null, _now is not null && _library.Contains(_now.Source, _now.Id));
        SyncMini();
        _tray?.Update(IsPlaying, _now is not null, _now?.Title);
        if (_now is null) return;
        if (_analyzedId != _now.Id) { _analyzedId = _now.Id; _keyBpm = ""; _analyzer.Reset(); }
        var changed = _barTrackId != _now.Id;
        _barTrackId = _now.Id;
        NowTitle.Text = _now.Title;
        NowArtist.Text = _now.YouTubeId is null ? _now.Subtitle : $"{_now.Subtitle} · YouTube";
        ShowKeyBpm();
        NowTile.Background = _now.Tile;
        NowImage.Source = BestArt(_now);
        if (changed && _palette.Id != "clasico") AnimateTrackChange();
        SaveIcon.Glyph = _library.Contains(_now.Source, _now.Id) ? "" : "";
        if (LyricsPanel.Visibility == Visibility.Visible || KaraokeOn) _ = LoadLyricsAsync();
        UpdateAmbient();
        UpdateNowSheet();
    }

    // ===================== Letra sincronizada =====================

    private async Task LoadLyricsAsync()
    {
        if (_now is not { } card) return;
        var key = $"{card.Source}:{card.Id}";
        if (key == _lyricsFor) return;
        _lyricsFor = key;
        _lyricsCts?.Cancel();
        var cts = _lyricsCts = new CancellationTokenSource();
        _lyrics = null; _lyricIndex = -1;
        LyricsList.ItemsSource = null;
        LyricsInfo.Text = "Buscando la letra…";
        BuildKaraoke("Buscando la letra…");

        var (artist, title) = card.Item is { } item
            ? (item.Artist, item.Title)
            : LyricsService.GuessTrack(card.Title, card.Subtitle.Split(" · ")[0]);
        try
        {
            var found = await LyricsService.FindAsync(_http, artist, title, card.DurationSec, cts.Token);
            if (cts.IsCancellationRequested) return;
            _lyrics = found;
            LyricsList.ItemsSource = found?.Lines;
            LyricsInfo.Text = found is null ? $"No hay letra para «{title}»."
                : found.Synced ? $"{artist} — {title}" : $"{artist} — {title} (sin sincronizar)";
            BuildKaraoke(found is null ? $"No hay letra para «{title}»." : null);
        }
        catch (OperationCanceledException) { }
        catch (Exception ex)
        {
            LyricsInfo.Text = $"No se pudo cargar la letra: {ex.Message}";
            BuildKaraoke("No se pudo cargar la letra.");
        }
    }

    private void FollowLyrics(double position)
    {
        if (_lyrics is not { Synced: true } lyrics || (LyricsPanel.Visibility != Visibility.Visible && !KaraokeOn)) return;
        var index = LyricsService.IndexAt(lyrics.Lines, position + 0.3);
        if (index == _lyricIndex) return;
        _lyricIndex = index;
        if (LyricsPanel.Visibility == Visibility.Visible)
        {
            LyricsList.SelectedIndex = index;
            if (index >= 0) LyricsList.ScrollIntoView(lyrics.Lines[Math.Min(index + 3, lyrics.Lines.Count - 1)]);
        }
        if (KaraokeOn) HighlightKaraoke(index);
    }

    // ----- Letra a pantalla completa en «Reproduciendo» -----

    private bool KaraokeOn => NowSheet.Visibility == Visibility.Visible && NpLyricsHost.Visibility == Visibility.Visible;

    private void SetKaraoke(bool on)
    {
        NpLyricsToggle.IsChecked = on;
        NpLyricsHost.Visibility = Vis(on);
        BuildNowQueue();
        if (!on) return;
        if (_now is null) { BuildKaraoke("Reproduce una canción para ver su letra."); return; }
        _lyricIndex = -1;
        if (_lyricsFor == $"{_now.Source}:{_now.Id}") BuildKaraoke(_lyrics is null ? LyricsInfo.Text : null);
        else _ = LoadLyricsAsync();
    }

    /// <summary>Una línea por renglón, grande; la que suena se enciende. Sin letra sincronizada se ve entera y fija.</summary>
    private void BuildKaraoke(string? message)
    {
        NpLyricsLines.Children.Clear();
        NpLyricsInfo.Text = message ?? "";
        NpLyricsInfo.Visibility = Vis(message is not null);
        if (message is not null || _lyrics is not { } lyrics) return;
        foreach (var line in lyrics.Lines)
        {
            var tb = new TextBlock
            {
                Text = line.Text.Length == 0 ? "♪" : line.Text, FontSize = 30, FontWeight = Microsoft.UI.Text.FontWeights.Bold,
                TextWrapping = TextWrapping.Wrap, Opacity = lyrics.Synced ? 0.32 : 0.9, Tag = line,
                OpacityTransition = new ScalarTransition { Duration = TimeSpan.FromMilliseconds(280) },
                ScaleTransition = new Vector3Transition { Duration = TimeSpan.FromMilliseconds(280) },
            };
            if (lyrics.Synced && line.Time >= 0)
            {
                tb.Tapped += (_, _) => SeekTo(line.Time);
                ToolTipService.SetToolTip(tb, "Saltar a esta línea");
            }
            NpLyricsLines.Children.Add(tb);
        }
        NpLyricsScroll.ChangeView(null, 0, null, true);
        _lyricIndex = -2;   // en la siguiente actualización (≈0,5 s, ya colocadas las líneas) se enciende la que suena
    }

    private void HighlightKaraoke(int index)
    {
        for (var i = 0; i < NpLyricsLines.Children.Count; i++)
        {
            if (NpLyricsLines.Children[i] is not TextBlock tb) continue;
            var on = i == index;
            tb.Opacity = on ? 1 : i < index ? 0.22 : 0.38;
            tb.CenterPoint = new Vector3(0, (float)tb.ActualHeight / 2, 0);
            tb.Scale = on ? new Vector3(1.06f, 1.06f, 1) : Vector3.One;
        }
        if (index < 0 || index >= NpLyricsLines.Children.Count) return;
        var target = (FrameworkElement)NpLyricsLines.Children[index];
        var y = target.TransformToVisual(NpLyricsLines).TransformPoint(new Windows.Foundation.Point(0, 0)).Y;
        NpLyricsScroll.ChangeView(null, Math.Max(0, y - NpLyricsScroll.ViewportHeight * 0.38), null, false);   // la línea queda algo por encima del centro
    }

    private void SeekTo(double seconds)
    {
        if (_mode == Mode.YouTube)
        {
            _ytTime = seconds;
            RunPlayerScript($"cmd('seek', {seconds.ToString("0.##", CultureInfo.InvariantCulture)})");
        }
        else if (_mode == Mode.Native) _player.Seek(TimeSpan.FromSeconds(seconds));
    }

    private void Lyrics_Click(object sender, RoutedEventArgs e)
    {
        LyricsPanel.Visibility = Vis(LyricsPanel.Visibility != Visibility.Visible);
        if (LyricsPanel.Visibility != Visibility.Visible) return;
        if (_now is null) LyricsInfo.Text = "Reproduce una canción para ver su letra.";
        else _ = LoadLyricsAsync();
    }

    private void Lyrics_ItemClick(object sender, ItemClickEventArgs e)
    {
        if (e.ClickedItem is not LyricLine { Time: >= 0 } line) return;
        if (_mode == Mode.YouTube)
        {
            _ytTime = line.Time;
            RunPlayerScript($"cmd('seek', {line.Time.ToString("0.##", CultureInfo.InvariantCulture)})");
        }
        else if (_mode == Mode.Native) _player.Seek(TimeSpan.FromSeconds(line.Time));
    }

    // ===================== Listas de reproducción =====================

    private void RebuildPlaylistNav()
    {
        foreach (var old in Nav.MenuItems.OfType<NavigationViewItem>()
                     .Where(i => (i.Tag as string)?.StartsWith("pl:", StringComparison.Ordinal) == true).ToList())
            Nav.MenuItems.Remove(old);
        var at = Nav.MenuItems.IndexOf(NewListItem);
        foreach (var list in _playlists.All)
            Nav.MenuItems.Insert(at++, new NavigationViewItem { Content = list.Name, Tag = "pl:" + list.Id, Icon = new SymbolIcon(Symbol.MusicInfo) });
    }

    private void SelectNav(string tag)
    {
        var item = Nav.MenuItems.Concat(Nav.FooterMenuItems).OfType<NavigationViewItem>().FirstOrDefault(i => (i.Tag as string) == tag);
        if (item is not null) Nav.SelectedItem = item;
    }

    private async Task CreatePlaylistAsync(bool addCurrent)
    {
        var box = new TextBox { PlaceholderText = "Nombre de la lista", MaxLength = 60 };
        var dialog = new ContentDialog
        {
            XamlRoot = Root.XamlRoot, Title = "Nueva lista", Content = box,
            PrimaryButtonText = "Crear", CloseButtonText = "Cancelar", DefaultButton = ContentDialogButton.Primary,
            RequestedTheme = ElementTheme.Dark,
        };
        if (await dialog.ShowAsync() != ContentDialogResult.Primary || string.IsNullOrWhiteSpace(box.Text)) return;
        var list = _playlists.Create(box.Text);
        if (addCurrent && _now is not null) _playlists.Toggle(list.Id, _now.ToSaved());
        RebuildPlaylistNav();
        SelectNav("pl:" + list.Id);
    }

    private void Nav_ItemInvoked(NavigationView sender, NavigationViewItemInvokedEventArgs e)
    {
        var tag = e.InvokedItemContainer?.Tag as string;
        if (tag == "newlist") _ = CreatePlaylistAsync(addCurrent: false);
        else if (tag == "now" && _now is not null) OpenNowSheet();   // «Ahora suena»: la pantalla grande de la canción
    }

    private void PlaylistMenu_Opening(object? sender, object e)
    {
        var menu = sender as MenuFlyout ?? PlaylistMenu;
        menu.Items.Clear();
        if (_now is not { } card)
        {
            menu.Items.Add(new MenuFlyoutItem { Text = "Reproduce algo para añadirlo a una lista", IsEnabled = false });
            return;
        }
        var saved = card.ToSaved();
        foreach (var list in _playlists.All)
        {
            var entry = new ToggleMenuFlyoutItem { Text = list.Name, IsChecked = _playlists.Contains(list.Id, saved) };
            var id = list.Id;
            entry.Click += (_, _) =>
            {
                _playlists.Toggle(id, saved);
                if (_kind == "pl:" + id) ApplyFilter();
            };
            menu.Items.Add(entry);
        }
        if (_playlists.All.Count > 0) menu.Items.Add(new MenuFlyoutSeparator());
        var create = new MenuFlyoutItem { Text = "Nueva lista con esta canción…", Icon = new SymbolIcon(Symbol.Add) };
        create.Click += (_, _) => _ = CreatePlaylistAsync(addCurrent: true);
        menu.Items.Add(create);
    }

    private void PlayAll_Click(object sender, RoutedEventArgs e)
    {
        if (_saved.Count > 0) Play(_saved[0], _saved);
    }

    private async void DeleteList_Click(object sender, RoutedEventArgs e)
    {
        if (!_kind.StartsWith("pl:", StringComparison.Ordinal) || _playlists.Find(_kind[3..]) is not { } list) return;
        var dialog = new ContentDialog
        {
            XamlRoot = Root.XamlRoot, Title = $"¿Eliminar «{list.Name}»?",
            Content = "Se borra la lista, no las canciones guardadas en Mi biblioteca.",
            PrimaryButtonText = "Eliminar", CloseButtonText = "Cancelar", RequestedTheme = ElementTheme.Dark,
        };
        if (await dialog.ShowAsync() != ContentDialogResult.Primary) return;
        _playlists.Delete(list.Id);
        RebuildPlaylistNav();
        DeleteCoverFile(list.Cover);
        SelectNav("library");
    }

    private void Genre_Click(object sender, RoutedEventArgs e)
    {
        CloseArtist();
        _genre = (string)((Button)sender).Tag;
        if (_genre != GenreNames[0]) GenreBump(_genre);
        ApplyFilter();
        _ = SearchYouTubeAsync(Search.Text);
    }

    private void MusicFilter_Click(object sender, RoutedEventArgs e)
    {
        _musicFilter = (string)((Button)sender).Tag;
        ApplyFilter();
        _ = SearchYouTubeAsync(Search.Text);
    }

    private void Scope_Click(object sender, RoutedEventArgs e)
    {
        var tag = (string)((Button)sender).Tag;
        // En Inicio, «Música» y «Vídeos» llevan directamente a su apartado
        if (_kind == "all" && tag is "track" or "video"
            && Nav.MenuItems.OfType<NavigationViewItem>().FirstOrDefault(i => i.Tag as string == tag) is { } target)
        {
            Nav.SelectedItem = target;
            return;
        }
        _scope = tag;
        ApplyFilter();
        _ = SearchYouTubeAsync(Search.Text);
    }

    private void UpdateProgress()
    {
        TimeSpan pos, total;
        if (_mode == Mode.YouTube)
        {
            pos = TimeSpan.FromSeconds(Clean(_ytTime));
            total = TimeSpan.FromSeconds(Clean(_ytDuration));
        }
        else
        {
            pos = _player.Position;
            total = _player.Duration;
            if (total <= TimeSpan.Zero && _now is not null) total = TimeSpan.FromSeconds(Clean(_now.DurationSec));
        }

        _updatingProgress = true;
        Progress.Maximum = Math.Max(1, total.TotalSeconds);
        Progress.Value = Math.Min(pos.TotalSeconds, Progress.Maximum);
        _updatingProgress = false;

        FollowLyrics(pos.TotalSeconds);
        RecordListen(pos.TotalSeconds);
        SyncSheetAndBars(pos, total);
        _mini?.SetProgress(pos, total);
        Elapsed.Text = MediaCard.Format(pos);
        Total.Text = MediaCard.Format(total);

        static double Clean(double seconds) => double.IsFinite(seconds) ? Math.Clamp(seconds, 0, 360_000) : 0;
    }

    // ===================== Reproductor de YouTube embebido =====================

    private async Task InitYouTubePlayerAsync()
    {
        try
        {
            _eqScript = File.ReadAllText(Path.Combine(AppContext.BaseDirectory, "Assets", "eq.js"));
            await YouTubePlayer.EnsureCoreWebView2Async();
            var core = YouTubePlayer.CoreWebView2;
            core.SetVirtualHostNameToFolderMapping(PlayerHost, Path.Combine(AppContext.BaseDirectory, "Assets"),
                CoreWebView2HostResourceAccessKind.Allow);
            core.Settings.AreDefaultContextMenusEnabled = false;
            core.Settings.AreDevToolsEnabled = false;
            core.WebMessageReceived += OnPlayerMessage;
            // Bloqueo de anuncios y rastreadores a nivel de red (lista en Core/Services/Privacy/AdBlock.cs)
            core.AddWebResourceRequestedFilter("*", CoreWebView2WebResourceContext.All);
            core.WebResourceRequested += (_, e) => Safe("Bloqueo de anuncios", () =>
            {
                if (AdBlock.IsBlocked(e.Request.Uri))
                    e.Response = core.Environment.CreateWebResourceResponse(null, 403, "Blocked", "");
            });
            core.NewWindowRequested += (_, e) => e.Handled = true; // sin ventanas emergentes
            core.ProcessFailed += (_, e) => Safe("WebView2", () => OnPlayerProcessFailed(e));
            // Ecualizador: se inyecta en el marco (iframe) del reproductor de YouTube
            core.FrameCreated += (_, e) => Safe("Marco", () =>
            {
                var frame = e.Frame;
                _ytFrames.Add(frame);
                frame.Destroyed += (_, _) => _ytFrames.Remove(frame);
                frame.NavigationCompleted += async (_, _) =>
                {
                    try { await frame.ExecuteScriptAsync(_eqScript); PushEq(); }
                    catch (Exception ex) { App.LogOnce("Ecualizador (marco)", ex); }
                };
            });
            YouTubePlayer.Source = new Uri($"https://{PlayerHost}/player.html");
        }
        catch (Exception ex)
        {
            App.Log("Reproductor de YouTube", ex);
            ShowStatus($"No se pudo iniciar el reproductor de YouTube (¿falta WebView2 Runtime?): {ex.Message}");
        }
    }

    private void OnPlayerProcessFailed(CoreWebView2ProcessFailedEventArgs e)
    {
        App.Log("WebView2 " + e.ProcessFailedKind, null);
        _ytReady = false;
        _ytFrames.Clear();
        if (e.ProcessFailedKind is CoreWebView2ProcessFailedKind.RenderProcessExited or CoreWebView2ProcessFailedKind.RenderProcessUnresponsive)
        {
            if (_mode == Mode.YouTube && _now?.YouTubeId is { } id) _ytPending = id; // al reiniciarse, retoma lo que sonaba
            YouTubePlayer.CoreWebView2?.Reload();
        }
        else ShowStatus("El reproductor de YouTube se detuvo. Reinicia la aplicación para recuperarlo.");
    }

    /// <summary>
    /// Muestra u oculta el vídeo de YouTube. Al ocultarlo NO se colapsa (WebView2 suspendería la
    /// reproducción): se deja vivo en 2×2 px y transparente para que el sonido siga o pueda empezar.
    /// </summary>
    private void ShowYouTubeLayer(bool show)
    {
        _ytLayerShown = show;
        YouTubeLayer.Width = show ? double.NaN : 2;
        YouTubeLayer.Height = show ? double.NaN : 2;
        YouTubeLayer.Opacity = show ? 1 : 0;
        YouTubeLayer.IsHitTestVisible = show;
    }

    private void RunPlayerScript(string script)
    {
        try
        {
            if (_ytReady && YouTubePlayer.CoreWebView2 is not null) _ = YouTubePlayer.ExecuteScriptAsync(script);
        }
        catch (Exception ex) { App.LogOnce("Script del reproductor", ex); }
    }

    private void OnPlayerMessage(CoreWebView2 sender, CoreWebView2WebMessageReceivedEventArgs e)
    {
        try
        {
            using var doc = JsonDocument.Parse(e.TryGetWebMessageAsString());
            var root = doc.RootElement;
            switch (root.GetProperty("type").GetString())
            {
                case "ready":
                    _ytReady = true;
                    RunPlayerScript($"cmd('volume', {Volume.Value.ToString("0", CultureInfo.InvariantCulture)})");
                    if (_ytPending is { } id) { _ytPending = null; RunPlayerScript($"load({System.Text.Json.JsonSerializer.Serialize(id)})"); }
                    break;
                case "state" when _mode == Mode.YouTube:
                    var state = root.GetProperty("state").GetInt32(); // 1 = reproduciendo, 3 = cargando
                    _ytPlaying = state is 1 or 3;
                    _ytTime = root.GetProperty("time").GetDouble();
                    var d = root.GetProperty("duration").GetDouble();
                    if (d > 0) _ytDuration = d;
                    PlayIcon.Symbol = _ytPlaying ? Symbol.Pause : Symbol.Play;
                    _mini?.SetPlaying(_ytPlaying);
                    SyncSmtc();
                    if (_ytPlaying && _ytTime > 1) _errorStreak = 0;   // ya suena: se acaba la racha de errores
                    break;
                case "ended" when _mode == Mode.YouTube:
                    OnEnded();
                    break;
                case "error" when _mode == Mode.YouTube:
                    var code = root.GetProperty("code").GetInt32();
                    ShowStatus(code is 101 or 150
                        ? $"«{_now?.Title}» no permite reproducirse fuera de youtube.com (lo decide quien lo subió)."
                        : $"YouTube no pudo reproducir «{_now?.Title}» (error {code}).");
                    ShowYouTubeLayer(false);
                    _ytPlaying = false;
                    _errorStreak++;
                    if (_errorStreak <= 3 && AdvanceAuto()) { }
                    else
                    {
                        if (_errorStreak > 3) ShowStatus("YouTube no deja reproducir estos vídeos ahora mismo. Prueba con otro o inténtalo más tarde.");
                        UpdateNowPlayingBar();
                    }
                    break;
            }
        }
        catch (Exception ex)
        {
            App.LogOnce("Mensaje del reproductor", ex); // mensaje con formato inesperado: se ignora
        }
    }

    // ===================== Ecualizador =====================

    private void BuildEqUi()
    {
        EqPresetBox.ItemsSource = EqPresets.All.Keys.Append(EqPresets.Custom).ToList();
        for (var i = 0; i < AppSettings.BandCount; i++)
        {
            var slider = new Slider
            {
                Orientation = Orientation.Vertical, Height = 150, Minimum = -AppSettings.MaxGainDb, Maximum = AppSettings.MaxGainDb,
                StepFrequency = 1, Tag = i, HorizontalAlignment = HorizontalAlignment.Center, IsThumbToolTipEnabled = false,
            };
            slider.ValueChanged += EqBand_Changed;
            var value = new TextBlock { Text = "0", FontSize = 12, HorizontalAlignment = HorizontalAlignment.Center, Opacity = 0.8 };
            var label = new TextBlock { Text = EqPresets.BandLabels[i], FontSize = 12, HorizontalAlignment = HorizontalAlignment.Center, Opacity = 0.65 };
            var column = new StackPanel { Spacing = 6, Width = 44 };
            column.Children.Add(value);
            column.Children.Add(slider);
            column.Children.Add(label);
            EqBandsHost.Children.Add(column);
        }
    }

    private Slider EqSlider(int i) => (Slider)((StackPanel)EqBandsHost.Children[i]).Children[1];
    private TextBlock EqValue(int i) => (TextBlock)((StackPanel)EqBandsHost.Children[i]).Children[0];

    private void RefreshSettingsUi()
    {
        _loadingUi = true;
        var s = _settings.Current;
        EqToggle.IsOn = s.EqEnabled;
        EqPresetBox.SelectedItem = s.EqPreset;
        for (var i = 0; i < AppSettings.BandCount; i++)
        {
            EqSlider(i).Value = s.EqBands[i];
            EqValue(i).Text = s.EqBands[i].ToString("+0;-0;0", CultureInfo.InvariantCulture);
        }
        DownloadFolderText.Text = "Carpeta: " + _settings.DownloadFolder;
        AdBlockToggle.IsOn = s.AdBlock;
        VisualBox.SelectedIndex = s.Visual switch { "espectro" => 1, "ninguno" => 2, "colombia" => 3, _ => 0 };
        LookBox.SelectedIndex = s.Look == Themes.CustomId ? Themes.All.Length : Math.Max(0, Array.FindIndex(Themes.All, t => t.Id == s.Look));
        ShowCustomSwatch(s.CustomAccent);
        // en pausa desde el panel: se ve, pero no se puede tocar hasta que vuelva
        var radioOn = Feature("radio");
        RadioToggle.IsEnabled = radioOn;
        RadioPaused.Visibility = Vis(!radioOn);
        var eqOn = Feature("eq");
        EqToggle.IsEnabled = EqPresetBox.IsEnabled = EqBandsHost.IsHitTestVisible = eqOn;
        EqBandsHost.Opacity = eqOn ? 1 : 0.5;
        _loadingUi = false;
        _ = RefreshEqStatusAsync();
    }

    private void EqToggle_Toggled(object sender, RoutedEventArgs e)
    {
        if (_loadingUi) return;
        _settings.Current.EqEnabled = EqToggle.IsOn;
        ScheduleSave();
        PushEq();
        _ = RefreshEqStatusAsync();
    }

    private void EqPreset_Changed(object sender, SelectionChangedEventArgs e)
    {
        if (_loadingUi || EqPresetBox.SelectedItem is not string name) return;
        _settings.Current.EqPreset = name;
        if (EqPresets.All.TryGetValue(name, out var bands)) _settings.Current.EqBands = (double[])bands.Clone();
        ScheduleSave();
        RefreshSettingsUi();
        PushEq();
    }

    private void EqBand_Changed(object sender, RangeBaseValueChangedEventArgs e)
    {
        if (_loadingUi || sender is not Slider { Tag: int i }) return;
        _settings.Current.EqBands[i] = e.NewValue;
        _settings.Current.EqPreset = EqPresets.Match(_settings.Current.EqBands);
        EqValue(i).Text = e.NewValue.ToString("+0;-0;0", CultureInfo.InvariantCulture);
        _loadingUi = true;
        EqPresetBox.SelectedItem = _settings.Current.EqPreset;
        _loadingUi = false;
        ScheduleSave();
        PushEq();
    }

    /// <summary>Envía las ganancias actuales a todos los marcos de YouTube abiertos.</summary>
    private void PushEq()
    {
        var s = _settings.Current;
        const bool EqEnMantenimiento = false;   // prueba reparada: con el ecualizador apagado el sonido va directo (ver app/src/eq.js)
        var script = $"window.__lsEq && window.__lsEq({JsonSerializer.Serialize(s.EqBands)}, {(s.EqEnabled && !EqEnMantenimiento && Feature("eq") ? "true" : "false")})";
        foreach (var frame in _ytFrames.ToList())
        {
            try { _ = frame.ExecuteScriptAsync(script); }
            catch (Exception ex) { App.LogOnce("Ecualizador", ex); }
        }
    }

    private async Task RefreshEqStatusAsync()
    {
        if (_kind != "settings") return;
        if (!Feature("eq")) { EqStatus.Text = "En pausa un momento: se está arreglando. Mientras tanto el sonido va directo."; return; }
        if (!_settings.Current.EqEnabled) { EqStatus.Text = "Ecualizador desactivado."; return; }
        if (_settings.Current.EqBands.All(b => b == 0)) { EqStatus.Text = "En «Plano» el sonido no se procesa: elige un ajuste o mueve una banda."; return; }
        var frames = _ytFrames.ToList();
        if (frames.Count == 0) { EqStatus.Text = "Se aplicará cuando reproduzcas algo de YouTube."; return; }
        foreach (var frame in frames)
        {
            try
            {
                var raw = await frame.ExecuteScriptAsync("window.__lsEqStatus ? window.__lsEqStatus() : null");
                if (raw is null or "null") continue;
                using var doc = JsonDocument.Parse(JsonSerializer.Deserialize<string>(raw)!);
                var r = doc.RootElement;
                var level = r.GetProperty("level").GetDouble();
                if (r.GetProperty("attached").GetBoolean())
                    EqStatus.Text = level > 0 ? $"Activo: el sonido de YouTube pasa por el ecualizador (nivel {level:0})."
                        : "Conectado al reproductor; esperando sonido.";
                else
                    EqStatus.Text = r.TryGetProperty("error", out var err) && err.ValueKind == JsonValueKind.String
                        ? $"No se pudo conectar: {err.GetString()}" : "Esperando a que empiece el sonido de YouTube…";
                return;
            }
            catch (Exception ex) { App.LogOnce("Estado del ecualizador", ex); }
        }
        EqStatus.Text = "Esperando a que empiece el sonido de YouTube…";
    }

    // ===================== Ajustes de descargas y privacidad =====================

    private async void ChangeFolder_Click(object sender, RoutedEventArgs e)
    {
        try
        {
            var picker = new Windows.Storage.Pickers.FolderPicker { SuggestedStartLocation = Windows.Storage.Pickers.PickerLocationId.VideosLibrary };
            picker.FileTypeFilter.Add("*");
            WinRT.Interop.InitializeWithWindow.Initialize(picker, WinRT.Interop.WindowNative.GetWindowHandle(this));
            var folder = await picker.PickSingleFolderAsync();
            if (folder is null) return;
            _settings.Current.DownloadFolder = folder.Path;
            _settings.Save();
            RefreshSettingsUi();
        }
        catch (Exception ex) { App.Log("Carpeta de descargas", ex); }
    }

    private void OpenFolder_Click(object sender, RoutedEventArgs e)
    {
        try
        {
            Directory.CreateDirectory(_settings.DownloadFolder);
            Process.Start(new ProcessStartInfo { FileName = _settings.DownloadFolder, UseShellExecute = true });
        }
        catch (Exception ex) { App.Log("Abrir carpeta", ex); }
    }

    private void AdBlock_Toggled(object sender, RoutedEventArgs e)
    {
        if (_loadingUi) return;
        _settings.Current.AdBlock = AdBlockToggle.IsOn;
        AdBlock.Enabled = AdBlockToggle.IsOn;
        ScheduleSave();
    }

    // ===================== Descargas =====================

    /// <summary>Añade MP3 (u otros) que el usuario ya tiene: se leen sus etiquetas (título, artista, álbum, duración y portada) y suenan sin conexión.</summary>
    private async void AddMusicFiles_Click(object sender, RoutedEventArgs e)
    {
        if (!Feature("downloads")) { ShowStatus("Las descargas están en pausa un momento. Vuelve a intentarlo más tarde."); return; }
        try
        {
            var picker = new Windows.Storage.Pickers.FileOpenPicker { SuggestedStartLocation = Windows.Storage.Pickers.PickerLocationId.MusicLibrary };
            foreach (var ext in LocalMusic.Extensions) picker.FileTypeFilter.Add(ext);
            WinRT.Interop.InitializeWithWindow.Initialize(picker, WinRT.Interop.WindowNative.GetWindowHandle(this));
            var files = await picker.PickMultipleFilesAsync();
            if (files is null || files.Count == 0) return;
            var covers = Path.Combine(DataDir, "covers");
            Directory.CreateDirectory(covers);
            int added = 0, noTags = 0;
            foreach (var file in files)
            {
                var id = LocalMusic.IdFor(file.Path);
                var music = await file.Properties.GetMusicPropertiesAsync();
                var title = System.Text.RegularExpressions.Regex.Replace(music.Title ?? "", @"\s+", " ").Trim();
                var artist = System.Text.RegularExpressions.Regex.Replace(music.Artist ?? "", @"\s+", " ").Trim();
                if (title.Length == 0) { title = LocalMusic.TitleFromFileName(file.Path); noTags++; }
                string? art = null;
                try
                {
                    using var thumb = await file.GetThumbnailAsync(Windows.Storage.FileProperties.ThumbnailMode.MusicView, 300);
                    if (thumb is { Type: Windows.Storage.FileProperties.ThumbnailType.Image, Size: > 0 })
                    {
                        var png = Path.Combine(covers, id[6..] + ".img");
                        using (var input = thumb.AsStreamForRead()) using (var output = File.Create(png)) await input.CopyToAsync(output);
                        art = new Uri(png).AbsoluteUri;
                    }
                }
                catch (Exception ex) { App.LogOnce("Portada del archivo", ex); }   // sin portada: se ve el color
                var size = (long)(await file.GetBasicPropertiesAsync()).Size;
                _downloads.Add(new DownloadedItem(id, title, artist, "track", file.Path, size, music.Duration.TotalSeconds, art));
                added++;
            }
            LocalMusicInfo.Text = $"{added} archivo{(added == 1 ? "" : "s")} añadido{(added == 1 ? "" : "s")}."
                + (noTags > 0 ? $" {noTags} sin etiquetas: se usa el nombre del archivo." : "") + " Suenan sin conexión; «Quitar de la lista» no borra el archivo.";
            BuildDownloads();
        }
        catch (Exception ex)
        {
            App.LogOnce("Añadir música propia", ex);
            LocalMusicInfo.Text = "No se pudieron añadir los archivos.";
        }
    }

    private static string FormatBytes(long bytes) =>
        bytes >= 1_000_000_000 ? $"{bytes / 1e9:0.0} GB" : bytes >= 1_000_000 ? $"{bytes / 1e6:0} MB" : $"{bytes / 1e3:0} KB";

    private static Grid MakeRow(string title, string detail, string? image, out StackPanel actions)
    {
        var row = new Grid
        {
            ColumnSpacing = 12, Padding = new Thickness(8), CornerRadius = new CornerRadius(8),
            Background = new SolidColorBrush(Windows.UI.Color.FromArgb(24, 255, 255, 255)),
        };
        row.ColumnDefinitions.Add(new ColumnDefinition { Width = new GridLength(96) });
        row.ColumnDefinitions.Add(new ColumnDefinition { Width = new GridLength(1, GridUnitType.Star) });
        row.ColumnDefinitions.Add(new ColumnDefinition { Width = GridLength.Auto });
        var picture = new Image { Width = 96, Height = 54, Stretch = Stretch.UniformToFill };
        if (Uri.TryCreate(image, UriKind.Absolute, out var uri)) picture.Source = new BitmapImage(uri);
        row.Children.Add(picture);
        var text = new StackPanel { VerticalAlignment = VerticalAlignment.Center };
        text.Children.Add(new TextBlock { Text = title, FontWeight = Microsoft.UI.Text.FontWeights.SemiBold, TextTrimming = TextTrimming.CharacterEllipsis });
        text.Children.Add(new TextBlock { Text = detail, FontSize = 12, Opacity = 0.65, TextTrimming = TextTrimming.CharacterEllipsis });
        Grid.SetColumn(text, 1);
        row.Children.Add(text);
        actions = new StackPanel { Orientation = Orientation.Horizontal, Spacing = 8, VerticalAlignment = VerticalAlignment.Center };
        Grid.SetColumn(actions, 2);
        row.Children.Add(actions);
        return row;
    }

    private void BuildDownloads()
    {
        // en pausa desde el panel: se avisa y no se añade nada nuevo; lo ya descargado se sigue escuchando
        DownloadsPaused.Visibility = Vis(!Feature("downloads"));
        AddMusicButton.IsEnabled = Feature("downloads");
        DownloadedHost.Children.Clear();
        foreach (var d in _downloads.Items)
        {
            var row = MakeRow(d.Title, $"{d.Artist} · {MediaCard.Format(TimeSpan.FromSeconds(d.DurationSec))} · {FormatBytes(d.Bytes)}", d.ArtworkUrl, out var actions);
            var play = new Button { Content = "Reproducir" };
            var done = d;
            play.Click += (_, _) =>
            {
                if (LocalMusic.IsLocal(done.Id)) { var local = new MediaCard(LocalMusic.ToCatalogItem(done)); _scope = "track"; Play(local, [local]); }
                else if (_catalog.Items.FirstOrDefault(i => i.Id == done.Id) is { } item) { var card = new MediaCard(item); _scope = "video"; Play(card, [card]); }
            };
            var remove = new Button { Content = "Eliminar" };
            remove.Click += (_, _) => { if (LocalMusic.IsLocal(done.Id)) _downloads.Forget(done.Id); else _downloads.Remove(done.Id); BuildDownloads(); };   // la música propia solo se quita de la lista: el archivo no se borra
            if (LocalMusic.IsLocal(done.Id)) remove.Content = "Quitar de la lista";
            actions.Children.Add(play);
            actions.Children.Add(remove);
            DownloadedHost.Children.Add(row);
        }
        DownloadsEmpty.Visibility = Vis(_downloads.Items.Count == 0);

    }

    private async Task DownloadAsync(CatalogItem item, Button button, ProgressBar bar)
    {
        if (!Feature("downloads")) { ShowStatus("Las descargas están en pausa un momento. Vuelve a intentarlo más tarde."); return; }
        var source = item.Sources.FirstOrDefault(s => s.IsDirectlyPlayable);
        if (source is null) return;
        button.IsEnabled = false;
        bar.Value = 0;
        bar.Visibility = Visibility.Visible;
        try
        {
            var ext = Path.GetExtension(source.Url.AbsolutePath);
            var destination = Path.Combine(_settings.DownloadFolder, FileDownloader.SafeFileName($"{item.Artist} - {item.Title}", string.IsNullOrEmpty(ext) ? ".mp4" : ext));
            var bytes = await FileDownloader.DownloadAsync(_dl, source.Url, destination, new Progress<double>(p => bar.Value = p * 100));
            _downloads.Add(new DownloadedItem(item.Id, item.Title, item.Artist, item.Kind.ToString().ToLowerInvariant(), destination, bytes, item.DurationSec, item.ArtworkUrl?.AbsoluteUri));
            if (_kind == "downloads") BuildDownloads();
            ShowStatus(null);
        }
        catch (Exception ex)
        {
            App.Log("Descarga " + item.Title, ex);
            button.IsEnabled = true;
            bar.Visibility = Visibility.Collapsed;
            button.Content = "Reintentar";
            ShowStatus($"No se pudo descargar «{item.Title}»: {ex.Message}");
        }
    }

    private void Download_Click(object sender, RoutedEventArgs e)
    {
        SelectNav("downloads");
        ShowStatus(_now?.YouTubeId is not null
            ? "YouTube no permite descargar sus vídeos. En Descargas solo hay contenido libre (Creative Commons)."
            : null);
    }

    // ===================== Estilo: paleta, brillo ambiental y movimiento =====================

    private ThemePalette _palette = Themes.Find(null);
    private Storyboard? _bars;
    private bool _barsOn;

    private static Windows.UI.Color Hex(string hex, byte alpha = 255)
    {
        var v = Convert.ToUInt32(hex.TrimStart('#'), 16);
        return Windows.UI.Color.FromArgb(alpha, (byte)(v >> 16), (byte)(v >> 8), (byte)v);
    }

    private static void SetBrush(string key, Windows.UI.Color color)
    {
        if (Application.Current.Resources[key] is SolidColorBrush brush) brush.Color = color;
    }

    /// <summary>Aplica un estilo: cambia los pinceles compartidos en caliente (todo lo que los usa se actualiza).</summary>
    private void ApplyLook(string id)
    {
        var t = _palette = Themes.Resolve(id, _settings.Current.CustomAccent);
        var classic = t.Id == "clasico";
        // Los botones de acento de Fluent toman su color de SystemAccentColor*: se cambian y se fuerza a releer el tema
        var res = Application.Current.Resources;
        res["SystemAccentColor"] = Hex(t.Accent);
        res["SystemAccentColorLight1"] = Hex(t.Accent);
        res["SystemAccentColorLight2"] = Hex(t.Accent);
        res["SystemAccentColorLight3"] = Hex(t.Accent);
        res["SystemAccentColorDark1"] = Hex(t.Accent2);
        res["SystemAccentColorDark2"] = Hex(t.Accent2);
        res["SystemAccentColorDark3"] = Hex(t.Accent2);
        var wanted = t.Dark ? ElementTheme.Dark : ElementTheme.Light;
        Root.RequestedTheme = wanted == ElementTheme.Dark ? ElementTheme.Light : ElementTheme.Dark;
        Root.RequestedTheme = wanted;
        _mini?.SetTheme(wanted);
        SetBrush("AccentFillColorDefaultBrush", Hex(t.Accent));
        SetBrush("AccentFillColorSecondaryBrush", Hex(t.Accent, 0xE6));
        SetBrush("AccentFillColorTertiaryBrush", Hex(t.Accent, 0xCC));
        SetBrush("TextOnAccentFillColorPrimaryBrush", Hex(t.On));
        SetBrush("NsAccentBrush", Hex(t.Accent));
        SetBrush("NsBgBrush", Hex(t.Bg));
        var pane = t.Dark ? Hex("#FFFFFF", 0x0A) : Hex("#000000", 0x08);
        SetBrush("NsPaneBrush", pane);
        SetBrush("NavigationViewDefaultPaneBackground", pane);       // fondo del menú lateral
        SetBrush("NavigationViewExpandedPaneBackground", pane);
        SetBrush("NsBarBrush", Hex(t.Surface, 0xF2));
        SetBrush("NsLineBrush", t.Dark ? Hex("#FFFFFF", 0x16) : Hex("#000000", 0x1A));
        SetBrush("NsPanelBrush", t.Dark ? Hex("#000000", 0x33) : Hex("#000000", 0x0D));

        Ambient.Visibility = AmbientBlue.Visibility = Vis(!classic);
        AmbientBlueStop.Color = Hex(t.Blue, t.Dark ? (byte)0x33 : (byte)0x22);
        AmbientBlueEnd.Color = Hex(t.Blue, 0);
        SlashA.Color = Hex(t.Accent, 0); SlashB.Color = Hex(t.Accent, 0x66); SlashC.Color = Hex(t.Accent, 0);
        HeroSlash.Visibility = Vis(!classic);
        BarTint.Visibility = BarLine.Visibility = NowGlow.Visibility = Vis(!classic);
        NpShadeTop.Color = Hex(t.Bg, 0x66);
        NpShadeBottom.Color = Hex(t.Bg, 0xF2);
        Hero.CornerRadius = new CornerRadius(classic ? 14 : 26);
        Bar.Margin = classic ? new Thickness(0) : new Thickness(12, 4, 12, 12);
        Bar.CornerRadius = new CornerRadius(classic ? 0 : 24);
        Bar.BorderThickness = classic ? new Thickness(0, 1, 0, 0) : new Thickness(1);
        UpdateAmbient();
        if (_featured is not null) UpdateHero();
        if (classic) CloseNowSheet();
        SetBars(IsPlaying);
    }

    private Windows.UI.Color _songColor = Windows.UI.Color.FromArgb(255, 0xFF, 0x4D, 0x62);
    private readonly SolidColorBrush _songBrush = new(Windows.UI.Color.FromArgb(255, 0xFF, 0x4D, 0x62));
    private readonly Dictionary<string, Windows.UI.Color> _artColors = [];
    private readonly HashSet<string> _artColorTried = [];
    private string? _barTrackId;

    /// <summary>
    /// El color de la canción tiñe el brillo de fondo, la barra inferior, la pantalla «Reproduciendo» y el mini reproductor. Mientras se
    /// lee la portada se usa el tono estable de la tarjeta; en cuanto se sabe el color de la portada, se pasa a él con una transición.
    /// </summary>
    private void UpdateAmbient()
    {
        if (_now is not { } n) { ApplySongColor(Hex(_palette.Accent)); return; }
        ApplySongColor(_artColors.TryGetValue(n.Id, out var known) ? known : MediaCard.Hsl(MediaCard.HueOf(n.Id), 0.75, 0.52));
        if (_artColors.ContainsKey(n.Id) || !_artColorTried.Add(n.Id)) return;
        _ = EnrichAsync(n);
    }

    private void ApplySongColor(Windows.UI.Color c)
    {
        _songColor = c;
        if (_fxInit) FxApplyColors();   // el ecualizador también se tiñe con la canción
        var dark = _palette.Dark;
        Windows.UI.Color A(byte alpha) => Windows.UI.Color.FromArgb(alpha, c.R, c.G, c.B);
        AnimateColor(AmbientStop, A(dark ? (byte)0x5A : (byte)0x38));
        AnimateColor(AmbientEnd, A(0));
        AnimateColor(NpGlowStop, A(0x80));
        AnimateColor(NpGlowEnd, A(0));
        AnimateColor(NpArtGlowStop, A(0x99));
        AnimateColor(NpArtGlowEnd, A(0));
        AnimateColor(BarTintStop, A(dark ? (byte)0x40 : (byte)0x26));
        AnimateColor(BarTintEnd, A(0));
        AnimateColor(BarLineA, A(0));
        AnimateColor(BarLineB, A(0xCC));
        AnimateColor(BarLineC, A(0));
        AnimateColor(NowGlowStop, A(0xB0));
        AnimateColor(NowGlowEnd, A(0));
        AnimateColor(_songBrush, A(0xFF));
        _mini?.SetGlow(c);
    }

    /// <summary>Cambia un color poco a poco (≈0,9 s) en vez de saltar.</summary>
    private static void AnimateColor(DependencyObject target, Windows.UI.Color to)
    {
        var a = new ColorAnimation
        {
            To = to, Duration = TimeSpan.FromMilliseconds(900), EnableDependentAnimation = true,
            EasingFunction = new CubicEase { EasingMode = EasingMode.EaseInOut },
        };
        Storyboard.SetTarget(a, target);
        Storyboard.SetTargetProperty(a, "Color");
        var sb = new Storyboard();
        sb.Children.Add(a);
        sb.Begin();
    }

    private readonly Dictionary<string, string?> _covers = [];          // id → portada cuadrada de YouTube Music (null: no hay)
    private readonly Dictionary<string, ImageSource> _coverImages = [];

    /// <summary>Portada cuadrada de la canción, si se conoce: la propia (YouTube Music) o la encontrada para el vídeo.</summary>
    private string? CoverUrl(MediaCard card)
        => CoverArt.IsSquare(card.ArtworkUrl?.AbsoluteUri) ? card.ArtworkUrl!.AbsoluteUri : _covers.GetValueOrDefault(card.Id);

    private ImageSource? CoverImage(MediaCard card)
    {
        if (CoverUrl(card) is not { } url) return null;
        if (!_coverImages.TryGetValue(url, out var img)) _coverImages[url] = img = new BitmapImage(new Uri(url));
        return img;
    }

    /// <summary>Portada para la barra, «Reproduciendo» y el mini: la cuadrada oficial si la hay; si no, la de la tarjeta.</summary>
    private ImageSource? BestArt(MediaCard card) => CoverImage(card) ?? card.Artwork;

    /// <summary>Al empezar una canción: busca su portada cuadrada (si el vídeo no la trae) y después lee su color.</summary>
    private async Task EnrichAsync(MediaCard card)
    {
        if (card.YouTubeId is { } vid && CoverUrl(card) is null && !_covers.ContainsKey(card.Id))
        {
            try
            {
                var songs = await YouTubeMusic.SearchSongsAsync(_http, CoverArt.Query(card.Title, card.Subtitle.Split(" · ")[0]));
                _covers[card.Id] = CoverArt.PickSong(songs, vid, card.Title, card.Subtitle.Split(" · ")[0])?.Art;
                if (_covers[card.Id] is not null && _now?.Id == card.Id) ShowCover(card);
            }
            catch (Exception ex) { App.LogOnce("Portada cuadrada", ex); }   // sin conexión: se queda el fotograma del vídeo
        }
        await LoadArtColorAsync(card);
    }

    /// <summary>Cambia a la portada cuadrada en la barra, «Reproduciendo» y el mini (con un fundido).</summary>
    private void ShowCover(MediaCard card)
    {
        if (CoverImage(card) is not { } img) return;
        NowImage.Opacity = 0;
        NowImage.Source = img;
        DispatcherQueue.TryEnqueue(Microsoft.UI.Dispatching.DispatcherQueuePriority.Low, () => NowImage.Opacity = 1);
        NpImage.Source = img;
        NpBackdrop.Source = Backdrop(card);
        _mini?.SetCover(img, Backdrop(card));
    }

    /// <summary>Lee el color dominante de la portada (reducida a 24×24): la cuadrada si se encontró; si no, la miniatura del vídeo.</summary>
    private async Task LoadArtColorAsync(MediaCard card)
    {
        try
        {
            var uri = CoverUrl(card) is { } cover ? new Uri(cover)
                : card.YouTubeId is { } y ? new Uri($"https://i.ytimg.com/vi/{y}/mqdefault.jpg") : card.ArtworkUrl;
            if (uri is null) return;
            var bytes = uri.IsFile ? await File.ReadAllBytesAsync(uri.LocalPath) : await _http.GetByteArrayAsync(uri);
            using var stream = new Windows.Storage.Streams.InMemoryRandomAccessStream();
            await stream.WriteAsync(System.Runtime.InteropServices.WindowsRuntime.WindowsRuntimeBufferExtensions.AsBuffer(bytes));
            stream.Seek(0);
            var decoder = await Windows.Graphics.Imaging.BitmapDecoder.CreateAsync(stream);
            var data = await decoder.GetPixelDataAsync(Windows.Graphics.Imaging.BitmapPixelFormat.Bgra8, Windows.Graphics.Imaging.BitmapAlphaMode.Straight,
                new Windows.Graphics.Imaging.BitmapTransform { ScaledWidth = 24, ScaledHeight = 24, InterpolationMode = Windows.Graphics.Imaging.BitmapInterpolationMode.Linear },
                Windows.Graphics.Imaging.ExifOrientationMode.IgnoreExifOrientation, Windows.Graphics.Imaging.ColorManagementMode.DoNotColorManage);
            if (ArtPalette.Vibrant(data.DetachPixelData()) is not { } vivid) return;
            var g = ArtPalette.Glow(vivid);
            var color = Windows.UI.Color.FromArgb(255, g.R, g.G, g.B);
            _artColors[card.Id] = color;
            if (_now?.Id == card.Id) ApplySongColor(color);
        }
        catch (Exception ex) { App.LogOnce("Color de la portada", ex); }   // sin portada o sin conexión: se queda el tono de la tarjeta
    }

    private readonly Dictionary<string, ImageSource> _backdrops = [];

    /// <summary>Fondo desenfocado: la portada en su versión más pequeña, ampliada (para YouTube, la miniatura de 120×90).</summary>
    private ImageSource? Backdrop(MediaCard card)
    {
        var tiny = CoverArt.Tiny(CoverUrl(card));
        var key = tiny ?? card.Id;
        if (_backdrops.TryGetValue(key, out var cached)) return cached;
        ImageSource? img = tiny is not null ? new BitmapImage(new Uri(tiny))
            : card.YouTubeId is { } y ? new BitmapImage(new Uri($"https://i.ytimg.com/vi/{y}/default.jpg")) : card.Artwork;
        if (img is not null) _backdrops[key] = img;
        return img;
    }

    /// <summary>Al cambiar de canción, la portada y el título de la barra entran con un pequeño desliz.</summary>
    private void AnimateTrackChange()
    {
        NowImage.Opacity = 0;
        NowText.Opacity = 0;
        NowText.Translation = new Vector3(0, 8, 0);
        DispatcherQueue.TryEnqueue(Microsoft.UI.Dispatching.DispatcherQueuePriority.Low, () =>
        {
            NowImage.Opacity = 1;
            NowText.Opacity = 1;
            NowText.Translation = Vector3.Zero;
        });
    }

    private void StartKenBurns()
    {
        var sb = new Storyboard();
        foreach (var prop in new[] { "ScaleX", "ScaleY" })
        {
            var a = new DoubleAnimation
            {
                From = 1.02, To = 1.13, Duration = TimeSpan.FromSeconds(26), AutoReverse = true,
                RepeatBehavior = RepeatBehavior.Forever, EnableDependentAnimation = true,
            };
            Storyboard.SetTarget(a, HeroScale);
            Storyboard.SetTargetProperty(a, prop);
            sb.Children.Add(a);
        }
        sb.Begin();
    }

    private void FadeIn()
    {
        Browse.OpacityTransition ??= new ScalarTransition { Duration = TimeSpan.FromMilliseconds(260) };
        Browse.Opacity = 0;
        DispatcherQueue.TryEnqueue(() => Browse.Opacity = 1);
    }

    /// <summary>
    /// Mientras suena: barras del ecualizador, la portada «respira», el botón de reproducir lanza ondas, el brillo de fondo late
    /// despacio y la portada grande de «Reproduciendo» se mueve un poco. En pausa todo vuelve a su sitio. «Clásico» no anima nada.
    /// </summary>
    private readonly DispatcherTimer _vizTimer = new() { Interval = TimeSpan.FromMilliseconds(33) };
    private readonly double[] _levels = new double[BandMeter.Count];
    private bool _live;   // con el analizador en marcha, barras, portada y brillo siguen al sonido real

    /// <summary>Unas 30 veces por segundo: lleva los niveles del sonido a las barras, la portada, el brillo y el mini.</summary>
    private void VizTick()
    {
        if (AppWindow is null || (!AppWindow.IsVisible && _mini is null)) return;   // cerrándose, o escondida junto al reloj: nada que animar
        _analyzer.Meter.Read(_levels);
        double bass = _levels[0], body = Math.Max(_levels[0], _levels[1]);
        var bars = new[] { Bar1, Bar2, Bar3, Bar4 };
        for (var i = 0; i < bars.Length; i++) bars[i].ScaleY = 0.15 + 0.85 * _levels[i];
        NowArtScale.ScaleX = NowArtScale.ScaleY = 1 + 0.07 * bass;
        NpArtScale.ScaleX = NpArtScale.ScaleY = 1 + 0.035 * bass;
        NowGlow.Opacity = 0.2 + 0.75 * body;
        Ambient.Opacity = 0.55 + 0.45 * bass;
        _mini?.SetLevels(_levels);
    }

    private void StopViz()
    {
        _vizTimer.Stop();
        NowArtScale.ScaleX = NowArtScale.ScaleY = NpArtScale.ScaleX = NpArtScale.ScaleY = 1;
        NowGlow.Opacity = 0;
        Ambient.Opacity = 1;
        _mini?.SetLevels(null);
    }

    private void SetBars(bool playing)
    {
        var show = playing && _palette.Id != "clasico";
        PlayingBars.Visibility = Vis(show);
        if (show == _barsOn) return;
        _barsOn = show;
        NowGlow.Opacity = show ? 0.55 : 0;
        if (!show) { _bars?.Stop(); StopViz(); FxUpdate(); return; }
        if (_bars is null)
        {
            _live = _analyzer.Running;
            if (_live) _vizTimer.Tick += (_, _) => Safe("Visualizador", VizTick);
            _bars = new Storyboard();
            void Add(DependencyObject target, string prop, double from, double to, double secs, bool reverse = true, double begin = 0)
            {
                var a = new DoubleAnimation
                {
                    From = from, To = to, Duration = TimeSpan.FromSeconds(secs), AutoReverse = reverse, BeginTime = TimeSpan.FromSeconds(begin),
                    RepeatBehavior = RepeatBehavior.Forever, EnableDependentAnimation = true,
                    EasingFunction = new SineEase { EasingMode = EasingMode.EaseInOut },
                };
                Storyboard.SetTarget(a, target);
                Storyboard.SetTargetProperty(a, prop);
                _bars.Children.Add(a);
            }
            foreach (var prop in new[] { "ScaleX", "ScaleY" }) Add(PlayHaloScale, prop, 1, 1.45, 1.8, reverse: false);
            Add(PlayHalo, "Opacity", 0.45, 0, 1.8, reverse: false);
            if (!_live)   // sin acceso al sonido del PC: animación fija
            {
                foreach (var (scale, secs) in new[] { (Bar1, 0.45), (Bar2, 0.62), (Bar3, 0.38), (Bar4, 0.53) })
                    Add(scale, "ScaleY", 0.2, 1, secs);
                foreach (var prop in new[] { "ScaleX", "ScaleY" })
                {
                    Add(NowArtScale, prop, 1, 1.05, 1.4);
                    Add(NpArtScale, prop, 1, 1.025, 2.6);
                }
                Add(Ambient, "Opacity", 0.65, 1, 4.5);
                Add(NowGlow, "Opacity", 0.3, 0.8, 1.4);
            }
        }
        _bars.Begin();
        if (_live) _vizTimer.Start();
        FxUpdate();
    }

    private void SyncSheetAndBars(TimeSpan pos, TimeSpan total)
    {
        SetBars(IsPlaying);
        if (NowSheet.Visibility != Visibility.Visible) return;
        _updatingProgress = true;
        NpProgress.Maximum = Math.Max(1, total.TotalSeconds);
        NpProgress.Value = Math.Min(pos.TotalSeconds, NpProgress.Maximum);
        _updatingProgress = false;
        NpElapsed.Text = MediaCard.Format(pos);
        NpTotal.Text = MediaCard.Format(total);
        NpPlayIcon.Symbol = IsPlaying ? Symbol.Pause : Symbol.Play;
    }

    // Pantalla «Reproduciendo»
    private void Now_Tapped(object sender, TappedRoutedEventArgs e)
    {
        if (_now is not null && _palette.Id != "clasico") OpenNowSheet();
    }

    private void OpenNowSheet()
    {
        UpdateNowSheet();
        ShowYouTubeLayer(false);
        VideoLayer.Visibility = Visibility.Collapsed;
        NowSheet.Visibility = Visibility.Visible;
        SetKaraoke(_settings.Current.LyricsBeside);   // la letra al lado de la portada si el usuario la tiene puesta; «Letra» la quita o la pone
        FxUpdate();
    }

    private void CloseNowSheet()
    {
        NowSheet.Visibility = Visibility.Collapsed;
        FxUpdate();
        if (NpLyricsHost.Visibility == Visibility.Visible) SetKaraoke(false);
    }

    private void NowSheetClose_Click(object sender, RoutedEventArgs e) => CloseNowSheet();

    private void NowSheetLyrics_Click(object sender, RoutedEventArgs e)
    {
        var on = NpLyricsToggle.IsChecked == true;
        _settings.Current.LyricsBeside = on;   // se recuerda para la próxima vez
        ScheduleSave();
        SetKaraoke(on);
    }

    private void NowSheetVideo_Click(object sender, RoutedEventArgs e)
    {
        CloseNowSheet();
        if (_mode == Mode.YouTube) ShowYouTubeLayer(true);
        else if (_mode == Mode.Native && _now is { IsTrack: false }) VideoLayer.Visibility = Visibility.Visible;
    }

    private void UpdateNowSheet()
    {
        if (_now is not { } card) return;
        NpTitle.Text = card.Title;
        NpArtist.Text = card.YouTubeId is null ? card.Subtitle : $"{card.Subtitle} · YouTube";
        NpImage.Source = CoverImage(card) ?? (card.YouTubeId is { } id ? new BitmapImage(new Uri($"https://i.ytimg.com/vi/{id}/hq720.jpg")) : card.Artwork);
        NpBackdrop.Source = Backdrop(card);
        NpHeartIcon.Glyph = _library.Contains(card.Source, card.Id) ? "\uEB52" : "\uEB51";
        BuildNowQueue();
    }

    private static FrameworkElement? FindNamed(DependencyObject root, string name)
    {
        for (var k = 0; k < VisualTreeHelper.GetChildrenCount(root); k++)
        {
            var child = VisualTreeHelper.GetChild(root, k);
            if (child is FrameworkElement fe && fe.Name == name) return fe;
            if (FindNamed(child, name) is { } found) return found;
        }
        return null;
    }

    /// <summary>Al pasar el ratón por una tarjeta: sube un poco, crece y muestra el botón de reproducir.</summary>
    private void Card_PointerEntered(object sender, PointerRoutedEventArgs e)
    {
        if (_palette.Id == "clasico" || sender is not FrameworkElement ui) return;
        ui.TranslationTransition ??= new Vector3Transition { Duration = TimeSpan.FromMilliseconds(220) };
        ui.ScaleTransition ??= new Vector3Transition { Duration = TimeSpan.FromMilliseconds(220) };
        ui.CenterPoint = new Vector3((float)ui.ActualWidth / 2, (float)ui.ActualHeight / 2, 0);
        ui.Translation = new Vector3(0, -6, 0);
        ui.Scale = new Vector3(1.03f, 1.03f, 1);
        if (FindNamed(ui, "HoverPlay") is { } hover) hover.Opacity = 1;
    }

    private void Card_PointerExited(object sender, PointerRoutedEventArgs e)
    {
        if (sender is not FrameworkElement ui) return;
        ui.Translation = Vector3.Zero;
        ui.Scale = Vector3.One;
        if (FindNamed(ui, "HoverPlay") is { } hover) hover.Opacity = 0;
    }

    // ===================== Importar una lista desde un enlace =====================

    /// <summary>Pide un enlace (YouTube, Spotify, Deezer, Apple Music o SoundCloud) y crea una lista con esas canciones buscadas en YouTube Music.</summary>
    private async void ImportLink_Click(object sender, RoutedEventArgs e)
    {
        var url = new TextBox { PlaceholderText = LinkImport.Hint + "…" };
        var note = new TextBlock
        {
            Text = LinkImport.Notice + " Por enlace, Spotify solo entrega las primeras canciones (unas 50–100).",
            TextWrapping = TextWrapping.Wrap, Opacity = 0.65, FontSize = 12,
        };
        var status = new TextBlock { TextWrapping = TextWrapping.Wrap, MinHeight = 22 };
        var bar = new ProgressBar { Visibility = Visibility.Collapsed, Minimum = 0, Maximum = 1 };
        var pickFile = new Button { Content = "o elegir un archivo (CSV de Exportify, JSON de Spotify o TXT)…" };
        var panel = new StackPanel { Spacing = 10, Width = 460, Children = { url, pickFile, note, bar, status } };
        var dialog = new ContentDialog
        {
            XamlRoot = Root.XamlRoot, Title = "Importar lista de reproducción", Content = panel,
            PrimaryButtonText = "Importar", CloseButtonText = "Cancelar", DefaultButton = ContentDialogButton.Primary,
            RequestedTheme = ElementTheme.Dark,
        };
        var cts = new CancellationTokenSource();
        string? openListId = null;
        dialog.PrimaryButtonClick += async (_, args) =>
        {
            args.Cancel = true;                                         // el diálogo sigue abierto mientras se importa
            var (link, error) = LinkImport.ParseLink(url.Text);
            if (link is null) { status.Text = error ?? "Enlace no válido."; return; }
            dialog.IsPrimaryButtonEnabled = false; url.IsEnabled = false; bar.Visibility = Visibility.Visible;
            try { openListId = await RunImportAsync(link, status, bar, cts.Token); }
            catch (OperationCanceledException) { /* cerrado a mitad: lo ya importado queda en la lista */ }
            catch (Exception ex) { App.LogOnce("Importar lista", ex); status.Text = "No se pudo importar la lista."; }
            finally { dialog.CloseButtonText = "Cerrar"; bar.Visibility = Visibility.Collapsed; }
        };
        pickFile.Click += async (_, _) =>
        {
            try
            {
                var picker = new Windows.Storage.Pickers.FileOpenPicker { SuggestedStartLocation = Windows.Storage.Pickers.PickerLocationId.DocumentsLibrary };
                foreach (var ext in new[] { ".csv", ".json", ".txt" }) picker.FileTypeFilter.Add(ext);
                WinRT.Interop.InitializeWithWindow.Initialize(picker, WinRT.Interop.WindowNative.GetWindowHandle(this));
                var file = await picker.PickSingleFileAsync();
                if (file is null) return;
                var (lists, error) = FileImport.Parse(file.Name, await Windows.Storage.FileIO.ReadTextAsync(file));
                if (lists is null) { status.Text = error ?? "No se pudo leer el archivo."; return; }
                dialog.IsPrimaryButtonEnabled = false; url.IsEnabled = false; pickFile.IsEnabled = false; bar.Visibility = Visibility.Visible;
                try
                {
                    foreach (var info in lists) openListId = await ImportTracksAsync(info, status, bar, cts.Token) ?? openListId;
                }
                catch (OperationCanceledException) { /* cerrado a mitad: lo ya importado queda en la lista */ }
                catch (Exception ex) { App.LogOnce("Importar archivo", ex); status.Text = "No se pudo importar la lista."; }
                finally { dialog.CloseButtonText = "Cerrar"; bar.Visibility = Visibility.Collapsed; }
            }
            catch (Exception ex) { App.LogOnce("Elegir archivo", ex); status.Text = "No se pudo abrir el archivo."; }
        };
        dialog.Closing += (_, _) => cts.Cancel();
        await dialog.ShowAsync();
        RebuildPlaylistNav();
        if (openListId is not null) SelectNav("pl:" + openListId);
    }

    /// <summary>Lee el enlace, crea la lista y busca cada canción en YouTube Music por lotes de 24 (3 a la vez). Devuelve el id de la lista creada.</summary>
    private async Task<string?> RunImportAsync(ImportLink link, TextBlock status, ProgressBar bar, CancellationToken ct)
    {
        status.Text = "Leyendo el enlace…";
        string body;
        try { body = await LinkImport.FetchAsync(_http, link.FetchUrl, ct); }
        catch (Exception ex) when (ex is HttpRequestException or TaskCanceledException && !ct.IsCancellationRequested)
        {
            status.Text = "No se pudo abrir el enlace (¿es público? ¿hay conexión?).";
            return null;
        }
        var info = LinkImport.Parse(link, body);
        if (info.Tracks.Count == 0)
        {
            status.Text = "No se encontraron canciones. La lista debe ser pública, y el servicio puede haber cambiado su página.";
            return null;
        }
        return await ImportTracksAsync(info, status, bar, ct);
    }

    /// <summary>Crea una lista con esas canciones y busca cada una en YouTube Music por lotes de 24 (3 a la vez). Devuelve el id de la lista creada.</summary>
    private async Task<string?> ImportTracksAsync(ImportInfo info, TextBlock status, ProgressBar bar, CancellationToken ct)
    {
        var list = _playlists.Create(string.IsNullOrWhiteSpace(info.Name) ? "Lista importada" : info.Name);
        var total = info.Tracks.Count;
        int done = 0, found = 0;
        var missing = new List<string>();
        for (var start = 0; start < total; start += 24)
        {
            ct.ThrowIfCancellationRequested();
            var chunk = info.Tracks.Skip(start).Take(24).ToList();
            var results = new SavedItem?[chunk.Count];
            var failed = new bool[chunk.Count];
            using var gate = new SemaphoreSlim(3);
            await Task.WhenAll(chunk.Select(async (t, i) =>
            {
                await gate.WaitAsync(ct);
                try { (results[i], failed[i]) = await SearchSongAsync(t, ct); }
                finally
                {
                    gate.Release();
                    done++;
                    bar.Value = (double)done / total;
                    status.Text = $"Buscando en YouTube Music… {done} de {total}";
                }
            }));
            found += _playlists.AddMany(list.Id, results.OfType<SavedItem>());
            for (var i = 0; i < chunk.Count; i++)
                if (results[i] is null) missing.Add((chunk[i].Artist.Length > 0 ? chunk[i].Artist + " — " : "") + chunk[i].Title + (failed[i] ? " (YouTube no respondió)" : ""));
        }
        if (found == 0) { _playlists.Delete(list.Id); status.Text = "No se encontró ninguna de las canciones en YouTube Music."; return null; }
        status.Text = $"{found} de {total} canciones añadidas a «{list.Name}»."
            + (missing.Count > 0 ? $" {missing.Count} sin encontrar (por ejemplo: {string.Join("; ", missing.Take(3))})." : "");
        return list.Id;
    }

    /// <summary>Busca una canción; si YouTube pide calma (error de red o límite) espera y reintenta una vez.</summary>
    private async Task<(SavedItem? Item, bool Failed)> SearchSongAsync(ImportTrack t, CancellationToken ct)
    {
        for (var attempt = 0; attempt < 2; attempt++)
        {
            try
            {
                var results = (await YouTubeMusic.SearchSongsAsync(_http, $"{t.Artist} {t.Title}".Trim(), ct)).Where(ContentFilter.IsSong);
                var m = LinkImport.PickMatch(t, results);
                return (m is null ? null : new SavedItem("youtube", m.Id, m.Title, m.Channel, m.DurationSec, m.Thumbnail.AbsoluteUri), false);
            }
            catch (Exception ex) when (ex is HttpRequestException or TaskCanceledException && !ct.IsCancellationRequested)
            {
                await Task.Delay(8000 * (attempt + 1), ct);
            }
        }
        return (null, true);
    }

    /// <summary>Guarda la biblioteca y las listas en un archivo (el mismo formato que la web y el móvil) donde elija el usuario.</summary>
    private async void ExportLibrary_Click(object sender, RoutedEventArgs e)
    {
        try
        {
            if (_library.Items.Count == 0 && _playlists.All.Count == 0)
            {
                ShowStatus("Aún no hay nada que exportar: guarda canciones o crea listas.");
                return;
            }
            var picker = new Windows.Storage.Pickers.FileSavePicker
            {
                SuggestedStartLocation = Windows.Storage.Pickers.PickerLocationId.DocumentsLibrary,
                SuggestedFileName = Path.GetFileNameWithoutExtension(LibraryBackup.FileName(DateTimeOffset.Now)),
            };
            picker.FileTypeChoices.Add("Copia de Nsound", [".json"]);
            WinRT.Interop.InitializeWithWindow.Initialize(picker, WinRT.Interop.WindowNative.GetWindowHandle(this));
            var file = await picker.PickSaveFileAsync();
            if (file is null) return;                                   // cancelado
            await Windows.Storage.FileIO.WriteTextAsync(file, LibraryBackup.Build(_library.Items, _playlists.All, DateTimeOffset.Now));
            ShowStatus($"Biblioteca exportada: {_library.Items.Count} guardadas y {_playlists.All.Count} listas.");
        }
        catch (Exception ex)
        {
            App.LogOnce("Exportar biblioteca", ex);
            ShowStatus("No se pudo guardar el archivo.");
        }
    }

    private void Look_Changed(object sender, SelectionChangedEventArgs e)
    {
        if (_loadingUi || LookBox.SelectedIndex < 0) return;
        var custom = LookBox.SelectedIndex >= Themes.All.Length;
        if (custom && _settings.Current.CustomAccent is null) _settings.Current.CustomAccent = Themes.NormalizeHex(_palette.Accent);   // sin color elegido aún: parte del acento actual
        var id = custom ? Themes.CustomId : Themes.All[LookBox.SelectedIndex].Id;
        _settings.Current.Look = id;
        ShowCustomSwatch(_settings.Current.CustomAccent);
        ScheduleSave();
        ApplyLook(id);
    }

    private readonly DispatcherTimer _colorDelay = new() { Interval = TimeSpan.FromMilliseconds(180) };
    private string? _pendingAccent;

    private void ShowCustomSwatch(string? hex)
    {
        var ok = Themes.TryParseHex(hex, out var c) && _settings.Current.Look == Themes.CustomId;
        CustomSwatch.Visibility = Vis(ok);
        if (!ok) return;
        var color = Windows.UI.Color.FromArgb(255, c.R, c.G, c.B);
        CustomSwatch.Background = new SolidColorBrush(color);
        var was = _loadingUi;
        _loadingUi = true;                       // el selector parte del color actual, sin que eso cuente como un cambio
        AccentPicker.Color = color;
        _loadingUi = was;
    }

    /// <summary>El usuario mueve el selector de color: se aplica al momento (agrupando los cambios rápidos para no repintar de más).</summary>
    private void AccentPicker_ColorChanged(ColorPicker sender, ColorChangedEventArgs args)
    {
        if (_loadingUi) return;
        var c = args.NewColor;
        _pendingAccent = Themes.ToHex((c.R, c.G, c.B));
        _colorDelay.Stop();
        _colorDelay.Start();
    }

    private void ApplyPendingAccent()
    {
        _colorDelay.Stop();
        if (_pendingAccent is null) return;
        _settings.Current.CustomAccent = _pendingAccent;
        _settings.Current.Look = Themes.CustomId;
        _pendingAccent = null;
        _loadingUi = true;
        LookBox.SelectedIndex = Themes.All.Length;
        _loadingUi = false;
        ShowCustomSwatch(_settings.Current.CustomAccent);
        ScheduleSave();
        ApplyLook(Themes.CustomId);
    }

    // ===================== Eventos de la interfaz =====================

    private void Nav_SelectionChanged(NavigationView sender, NavigationViewSelectionChangedEventArgs e)
    {
        _kind = (e.SelectedItem as NavigationViewItem)?.Tag as string ?? "all";
        _listArtist = _listType = null;
        ListSearch.Text = "";
        CloseArtist();
        VideoLayer.Visibility = Visibility.Collapsed;
        ShowYouTubeLayer(false);
        FadeIn();
        if (_catalog is null) return;
        ApplyFilter();
        _ = SearchYouTubeAsync(Search.Text);
        DispatcherQueue.TryEnqueue(Microsoft.UI.Dispatching.DispatcherQueuePriority.Low, () => Browse.ChangeView(null, 0, null, true));
    }

    private void Search_TextChanged(AutoSuggestBox s, AutoSuggestBoxTextChangedEventArgs e)
    {
        CloseArtist();
        VideoLayer.Visibility = Visibility.Collapsed;
        ShowYouTubeLayer(false);
        ApplyFilter();
        _searchDelay.Stop();
        _searchDelay.Start();
        if (e.Reason == AutoSuggestionBoxTextChangeReason.UserInput)
        {
            _typedQuery = s.Text;
            Safe("Búsquedas recientes", () => ShowRecentSearches(s.Text));
        }
    }

    private void Search_QuerySubmitted(AutoSuggestBox s, AutoSuggestBoxQuerySubmittedEventArgs e)
    {
        _searchDelay.Stop();
        if (e.ChosenSuggestion is string chosen)
        {
            s.IsSuggestionListOpen = false;
            if (chosen == ClearSearches) { _searches.Clear(); s.ItemsSource = null; return; }
            s.Text = _typedQuery = chosen;
        }
        else _typedQuery = s.Text;
        s.IsSuggestionListOpen = false;
        RememberSearch();
        _ = SearchYouTubeAsync(s.Text);
    }

    private void Card_Click(object sender, RoutedEventArgs e)
    {
        if ((sender as FrameworkElement)?.Tag is not MediaCard card) return;
        RememberSearch();
        var list = _saved.Contains(card) ? _saved
            : _recent.Contains(card) ? _recent
            : _youtube.Contains(card) ? _youtube
            : _shelves.FirstOrDefault(s => s.Cards.Contains(card))?.Cards ?? [card];
        Play(card, list);
    }

    private void Hero_Click(object sender, RoutedEventArgs e)
    {
        if (_featured is not null) Play(_featured, _releases);
    }

    private void CloseLayer_Click(object sender, RoutedEventArgs e)
    {
        // Oculta el vídeo; el sonido sigue (modo música)
        SetBigVideo(false);
        VideoLayer.Visibility = Visibility.Collapsed;
        ShowYouTubeLayer(false);
    }

    private void ShowVideo_Click(object sender, RoutedEventArgs e)
    {
        if (_mode == Mode.YouTube) ShowYouTubeLayer(!_ytLayerShown);
        else if (_mode == Mode.Native && _now is { IsTrack: false }) VideoLayer.Visibility = Vis(VideoLayer.Visibility != Visibility.Visible);
    }

    private void Save_Click(object sender, RoutedEventArgs e)
    {
        if (_now is null) return;
        _library.Toggle(_now.ToSaved());
        UpdateNowPlayingBar();
        if (_kind is "library" or "fav") ApplyFilter();
    }

    private void Play_Click(object sender, RoutedEventArgs e)
    {
        if (_mode == Mode.None)
        {
            if ((_featured ?? _youtube.FirstOrDefault() ?? _saved.FirstOrDefault()) is { } first)
                Play(first, first == _featured ? _releases : _youtube.Contains(first) ? _youtube : _saved);
        }
        else if (_mode == Mode.YouTube)
        {
            RunPlayerScript(_ytPlaying ? "cmd('pause')" : "cmd('play')");
        }
        else _player.TogglePlayPause();
    }

    private void Prev_Click(object sender, RoutedEventArgs e) => Previous();
    private void Next_Click(object sender, RoutedEventArgs e) => Next();

    private void Progress_ValueChanged(object sender, RangeBaseValueChangedEventArgs e)
    {
        if (_updatingProgress || _now is null) return;
        if (_mode == Mode.YouTube)
        {
            _ytTime = e.NewValue;
            RunPlayerScript($"cmd('seek', {e.NewValue.ToString("0.##", CultureInfo.InvariantCulture)})");
        }
        else _player.Seek(TimeSpan.FromSeconds(e.NewValue));
    }

    private void Volume_ValueChanged(object sender, RangeBaseValueChangedEventArgs e)
    {
        if (_player is null) return;
        _player.Volume = e.NewValue / 100;
        _mini?.SetVolume(e.NewValue);
        RunPlayerScript($"cmd('volume', {e.NewValue.ToString("0", CultureInfo.InvariantCulture)})");
        _settings.Current.Volume = e.NewValue;
        ScheduleSave();
    }
}
