using System.Text.Json;
using System.Text.RegularExpressions;

namespace LibreStream.Core;

/// <summary>Aviso del creador ya limpio.</summary>
public sealed record RemoteNotice(string Id, string Title, string Text, string Url, bool Warning);

/// <summary>Lo que dice config.json: funciones en pausa, aviso y versión mínima. Lo que falta o no se entiende deja todo encendido.</summary>
public sealed record RemoteSettings(IReadOnlyDictionary<string, bool> Features, RemoteNotice? Notice, string? MinVersion)
{
    public bool IsOn(string feature) => !Features.TryGetValue(feature, out var on) || on;
}

/// <summary>Franja de arriba: «Actualiza» (no se cierra) o el aviso del creador.</summary>
public sealed record RemoteBanner(string Kind, string Id, string Title, string Text, string Url, bool Warning, bool Closable);

/// <summary>
/// «Apps en vivo»: el config.json público que el creador cambia desde el panel /admin y que la app lee al abrirse y como mucho
/// cada 15 minutos. Es la descarga de un fichero estático, sin ningún dato del usuario. La última configuración buena se guarda
/// en remote.json para usarla sin conexión. Mismas reglas que app/src/js/00-remote.js.
/// </summary>
public sealed partial class RemoteConfig
{
    public const string Url = "https://n1x0321.github.io/Nsound/config.json";
    public static readonly string[] Features = ["mixes", "radio", "downloads", "eq"];
    private const string Releases = "https://github.com/N1x0321/Nsound/releases/latest";
    private static readonly TimeSpan Interval = TimeSpan.FromMinutes(15);

    private sealed class State
    {
        public DateTimeOffset? LastCheck { get; set; }
        public JsonElement? Config { get; set; }
        public string? Dismissed { get; set; }
    }

    private readonly string _file;
    private readonly Func<string, Task<string>> _fetch;
    private readonly Func<DateTimeOffset> _now;
    private readonly State _state;
    private bool _busy;

    /// <param name="fetch">Descarga el texto de la dirección que recibe.</param>
    public RemoteConfig(string dir, Func<string, Task<string>> fetch, Func<DateTimeOffset>? now = null)
    {
        Directory.CreateDirectory(dir);
        _file = Path.Combine(dir, "remote.json");
        _fetch = fetch;
        _now = now ?? (() => DateTimeOffset.UtcNow);
        try { _state = File.Exists(_file) ? JsonSerializer.Deserialize<State>(File.ReadAllText(_file)) ?? new State() : new State(); }
        catch (Exception e) when (e is JsonException or IOException or UnauthorizedAccessException) { _state = new State(); }
    }

    public RemoteSettings Current => Parse(_state.Config);
    public string? Dismissed => _state.Dismissed;

    public void Dismiss(string id) { _state.Dismissed = id; Save(); }

    /// <summary>Descarga si toca (o si <paramref name="force"/>). Un fallo de red o un fichero roto deja la última buena.</summary>
    public async Task<RemoteSettings> RefreshAsync(bool force = false)
    {
        var now = _now();
        if (_busy || (!force && _state.LastCheck is { } last && now >= last && now - last < Interval)) return Current;
        _busy = true;
        try
        {
            _state.LastCheck = now;
            Save();
            using var doc = JsonDocument.Parse(await _fetch($"{Url}?t={now.ToUnixTimeSeconds() / 60}"));
            if (doc.RootElement.ValueKind == JsonValueKind.Object) { _state.Config = doc.RootElement.Clone(); Save(); }
        }
        catch (Exception e) when (e is HttpRequestException or OperationCanceledException or JsonException or IOException or UnauthorizedAccessException) { }
        finally { _busy = false; }
        return Current;
    }

    public static RemoteSettings Parse(string json)
    {
        try { using var doc = JsonDocument.Parse(json); return Parse(doc.RootElement.Clone()); }
        catch (JsonException) { return Parse((JsonElement?)null); }
    }

    public static RemoteSettings Parse(JsonElement? raw)
    {
        var o = raw is { ValueKind: JsonValueKind.Object } r ? r : default;
        var hasObj = raw is { ValueKind: JsonValueKind.Object };
        var features = new Dictionary<string, bool>();
        JsonElement f = default;
        var hasF = hasObj && o.TryGetProperty("features", out f) && f.ValueKind == JsonValueKind.Object;
        foreach (var name in Features)
            features[name] = !(hasF && f.TryGetProperty(name, out var v) && v.ValueKind == JsonValueKind.False);

        RemoteNotice? notice = null;
        if (hasObj && o.TryGetProperty("notice", out var n) && n.ValueKind == JsonValueKind.Object
            && !(n.TryGetProperty("active", out var act) && act.ValueKind == JsonValueKind.False))
        {
            var title = Str(n, "title", 80);
            var text = Str(n, "text", 280);
            var id = Str(n, "id", 60);
            if (id.Length == 0) id = title + "|" + text;
            var url = Str(n, "url", 500);
            if (!SafeUrl().IsMatch(url)) url = "";
            if (title.Length > 0 || text.Length > 0)
                notice = new RemoteNotice(id, title, text, url, n.TryGetProperty("level", out var lv) && lv.ValueKind == JsonValueKind.String && lv.GetString() == "warning");
        }
        var min = hasObj ? ReleaseVersion.Parse(Str(o, "minVersion", 60)) : null;
        return new RemoteSettings(features, notice, min is { IsDevelopment: false } ? min.Text : null);
    }

    /// <summary>Qué franja enseñar: primero «Actualiza» si la instalada es más vieja que la mínima; si no, el aviso no cerrado.</summary>
    public static RemoteBanner? Banner(RemoteSettings cfg, string? installed, string? dismissedId)
    {
        var have = ReleaseVersion.Parse(installed);
        var min = ReleaseVersion.Parse(cfg.MinVersion);
        if (have is { IsDevelopment: false } && min is not null && have.CompareTo(min) < 0)
            return new RemoteBanner("outdated", "min:" + min.Text, "Actualiza Nsound", $"Esta versión ya no funciona bien. Instala la {min.Text} o una más nueva.", Releases, true, false);
        if (cfg.Notice is { } x && x.Id != dismissedId)
            return new RemoteBanner("notice", x.Id, x.Title, x.Text, x.Url, x.Warning, true);
        return null;
    }

    private static string Str(JsonElement e, string name, int max)
    {
        if (!e.TryGetProperty(name, out var v) || v.ValueKind != JsonValueKind.String) return "";
        var s = (v.GetString() ?? "").Trim();
        return s.Length > max ? s[..max] : s;
    }

    private void Save()
    {
        try { File.WriteAllText(_file, JsonSerializer.Serialize(_state)); }
        catch (Exception e) when (e is IOException or UnauthorizedAccessException) { /* se recordará hasta cerrar */ }
    }

    [GeneratedRegex("""^https://[^\s"'<>]+$""")]
    private static partial Regex SafeUrl();
}
