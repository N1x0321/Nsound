using System.Text.Json;

namespace LibreStream.Core;

/// <summary>Una escucha: la canción (lo mismo que se guarda en la biblioteca), su artista y cuándo sonó.</summary>
public sealed record PlayRecord(SavedItem Item, string Artist, DateTime PlayedAt);

/// <summary>
/// Una mezcla de «Hecho para ti»: por un artista («Mezcla de…»), por una canción («Porque escuchaste…») o por un género
/// («Radio …», sin canción semilla: <see cref="Seed"/> es null y <see cref="Genre"/> dice cuál).
/// </summary>
public sealed record MixSeed(string Kind, string Title, string Artist, SavedItem? Seed, string? Genre = null);

/// <summary>
/// Historial de escucha, solo en este PC (history.json): para «Seguir escuchando» y las mezclas de Inicio. No sale del equipo.
/// Cuenta como escucha una canción que ha sonado al menos 30 s (o la mitad, si es más corta).
/// </summary>
public sealed class ListenHistory
{
    public const int Max = 1000;
    private static readonly JsonSerializerOptions Json = new(JsonSerializerDefaults.Web);
    private readonly string? _file;
    private readonly List<PlayRecord> _entries;
    private readonly int _max;

    public ListenHistory(string? dir, int max = Max)
    {
        _max = max;
        if (dir is null) { _entries = []; return; }
        Directory.CreateDirectory(dir);
        _file = Path.Combine(dir, "history.json");
        try
        {
            _entries = File.Exists(_file) ? JsonSerializer.Deserialize<List<PlayRecord>>(File.ReadAllText(_file), Json) ?? [] : [];
            _entries.RemoveAll(e => e?.Item is null);
        }
        catch (Exception e) when (e is JsonException or IOException) { _entries = []; }
    }

    /// <summary>De la más reciente a la más antigua.</summary>
    public IReadOnlyList<PlayRecord> Entries => _entries;

    /// <summary>Segundos que tiene que sonar una canción para contar como escuchada.</summary>
    public static double CountsAfter(double durationSec) => durationSec > 0 ? Math.Min(30, durationSec / 2) : 30;

    public void Add(PlayRecord record)
    {
        _entries.Insert(0, record);
        if (_entries.Count > _max) _entries.RemoveRange(_max, _entries.Count - _max);
        if (_file is null) return;
        try { File.WriteAllText(_file, JsonSerializer.Serialize(_entries, Json)); } catch (IOException) { /* se guarda en la siguiente */ }
    }

    private static string Key(SavedItem i) => $"{i.Source}:{i.Id}";

    /// <summary>«Seguir escuchando»: lo último que sonó, sin repetir.</summary>
    public static List<SavedItem> RecentDistinct(IEnumerable<PlayRecord> entries, int n)
        => entries.DistinctBy(e => Key(e.Item)).Take(n).Select(e => e.Item).ToList();

    /// <summary>Artistas más escuchados desde <paramref name="since"/> (nombre tal cual se ve, nº de escuchas), de más a menos.</summary>
    public static List<(string Artist, int Plays)> TopArtists(IEnumerable<PlayRecord> entries, DateTime since, int n)
        => entries.Where(e => e.PlayedAt >= since && MetadataMatcher.Fold(e.Artist).Length > 0)
            .GroupBy(e => MetadataMatcher.Fold(e.Artist))
            .Select(g => (Artist: g.First().Artist, Plays: g.Count(), Last: g.Max(x => x.PlayedAt)))
            .OrderByDescending(x => x.Plays).ThenByDescending(x => x.Last)
            .Take(n).Select(x => (x.Artist, x.Plays)).ToList();

    /// <summary>
    /// Mezclas de «Hecho para ti»: «Mezcla de…» para los artistas que más suenan en 30 días (hasta 2, con 2 escuchas o más; si aún
    /// no hay ninguno, el más escuchado aunque solo tenga 1), «Porque escuchaste…» con las últimas canciones de otros artistas (hasta 2)
    /// y, si se indica <paramref name="genre"/>, una «Radio …» al final. Así hay radios desde la primera canción.
    /// La semilla de «Mezcla de…» es la canción más escuchada del artista. Mismas reglas que la interfaz compartida (LS.mixesFrom).
    /// </summary>
    public static List<MixSeed> Mixes(IReadOnlyList<PlayRecord> entries, DateTime now, string? genre = null)
    {
        var res = new List<MixSeed>();
        var recent = entries.Where(e => e.PlayedAt >= now.AddDays(-30)).ToList();
        var used = new HashSet<string>();
        var top = TopArtists(recent, DateTime.MinValue, 2);
        for (var i = 0; i < top.Count; i++)
        {
            var (artist, plays) = top[i];
            if (plays < 2 && (res.Count > 0 || i > 0)) break;
            var folded = MetadataMatcher.Fold(artist);
            var seed = recent.Where(e => MetadataMatcher.Fold(e.Artist) == folded)
                .GroupBy(e => Key(e.Item)).OrderByDescending(g => g.Count()).First().First().Item;
            res.Add(new MixSeed("artist", $"Mezcla de {artist}", artist, seed));
            used.Add(folded);
            if (plays < 2) break;
        }
        foreach (var e in entries.DistinctBy(e => Key(e.Item)))
        {
            if (res.Count >= 4) break;
            var folded = MetadataMatcher.Fold(e.Artist);
            if (!used.Add(folded.Length > 0 ? folded : Key(e.Item))) continue;
            res.Add(new MixSeed("because", $"Porque escuchaste «{e.Item.Title}»", e.Artist, e.Item));
            if (res.Count(m => m.Kind == "because") >= 2) break;
        }
        if (!string.IsNullOrEmpty(genre)) res.Add(new MixSeed("genre", $"Radio {genre}", "", null, genre));
        return res;
    }

    /// <summary>
    /// Señales para «Hecho para ti»: el historial y, detrás, lo guardado en la biblioteca que aún no se ha escuchado 30 s,
    /// para que las radios salgan sin esperar a juntar escuchas.
    /// </summary>
    public static List<PlayRecord> MixSignals(IReadOnlyList<PlayRecord> history, IEnumerable<SavedItem> saved, DateTime now, Func<SavedItem, string> artistOf)
    {
        var res = history.ToList();
        var seen = new HashSet<string>(res.Select(e => Key(e.Item)));
        var i = 0;
        foreach (var s in saved)
            if (seen.Add(Key(s))) res.Add(new PlayRecord(s, artistOf(s), now.AddMinutes(-(++i))));
        return res;
    }

    /// <summary>Género favorito según las veces que se abrió cada uno; sin datos, el primero (Éxitos).</summary>
    public static string FavoriteGenre(IReadOnlyDictionary<string, int>? counts, IReadOnlyList<string> genres)
    {
        var best = genres[0];
        var n = 0;
        foreach (var g in genres)
            if (counts is not null && counts.TryGetValue(g, out var c) && c > n) { n = c; best = g; }
        return best;
    }

    /// <summary>Mezcla varias listas alternándolas (A1, B1, A2, B2…), sin repetir ni incluir <paramref name="exclude"/>.</summary>
    public static List<T> Interleave<T>(IReadOnlyList<IReadOnlyList<T>> lists, Func<T, string> key, IEnumerable<string> exclude, int max)
    {
        var seen = new HashSet<string>(exclude);
        var res = new List<T>();
        for (var i = 0; res.Count < max && lists.Any(l => i < l.Count); i++)
            foreach (var l in lists)
                if (i < l.Count && res.Count < max && seen.Add(key(l[i]))) res.Add(l[i]);
        return res;
    }
}
