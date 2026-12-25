using System.Text.Json;
using System.Text.RegularExpressions;

namespace LibreStream.Core;

/// <summary>Una lista de YouTube Music. <paramref name="Official"/>: la crea YouTube Music, no un usuario.</summary>
public sealed record MusicPlaylist(string Id, string Title, int Count, string? Art, bool Official);

public static partial class YouTubeMusic
{
    /// <summary>Filtro «Listas destacadas» de la búsqueda (los mismos <c>params</c> que la versión web y móvil).</summary>
    public const string PlaylistsFilter = "EgeKAQQoADgBagwQDhAKEAMQBRAJEAQ=";

    [GeneratedRegex(@"^(\d[\d.,]*)\s+(canciones|songs)", RegexOptions.IgnoreCase)]
    private static partial Regex SongCount();

    public static async Task<List<MusicPlaylist>> SearchPlaylistsAsync(HttpClient http, string query, CancellationToken ct = default)
        => ParsePlaylists(await PostAsync(http, SearchUrl, SearchBody(query, PlaylistsFilter), ct));

    /// <summary>Resultado de buscar listas → título, nº de canciones, portada y si es oficial («YouTube Music» como autor).</summary>
    public static List<MusicPlaylist> ParsePlaylists(string json)
    {
        var res = new List<MusicPlaylist>();
        using var doc = Open(json);
        if (doc is null) return res;
        var seen = new HashSet<string>();
        WalkNodes(doc.RootElement, (k, v) =>
        {
            if (k != "musicResponsiveListItemRenderer") return false;
            if (v.ValueKind != JsonValueKind.Object || BrowseIdOf(v) is not { } id || !id.StartsWith("VL", StringComparison.Ordinal) || !seen.Add(id)) return true;
            if (!v.TryGetProperty("flexColumns", out var cols) || cols.ValueKind != JsonValueKind.Array) return true;
            var title = string.Concat(Runs(cols, 0)).Trim();
            if (title.Length == 0) { seen.Remove(id); return true; }
            var meta = Runs(cols, 1).Select(t => t.Trim()).Where(t => !IsDot(t)).ToList();   // «YouTube Music • 50 canciones»
            var count = 0;
            foreach (var part in meta)
            {
                var m = SongCount().Match(part);
                if (m.Success) { int.TryParse(m.Groups[1].Value.Replace(".", "").Replace(",", ""), out count); break; }
            }
            var official = meta.Count > 0 && string.Equals(meta[0], "YouTube Music", StringComparison.OrdinalIgnoreCase);
            res.Add(new MusicPlaylist(id, title, count, RowArt(v), official));
            return true;
        });
        return res;
    }

    /// <summary>De varias búsquedas: solo las oficiales, sin repetir, hasta <paramref name="n"/>, repartidas entre las búsquedas (la primera pesa más).</summary>
    public static List<MusicPlaylist> PickOfficialPlaylists(IEnumerable<IReadOnlyList<MusicPlaylist>> results, int n)
    {
        var lists = results.ToList();
        var picked = new List<MusicPlaylist>();
        var seen = new HashSet<string>();
        while (picked.Count < n)
        {
            var any = false;
            foreach (var list in lists)
            {
                var next = list.FirstOrDefault(p => p.Official && !seen.Contains(p.Id));
                if (next is null) continue;
                any = true; seen.Add(next.Id); picked.Add(next);
                if (picked.Count >= n) break;
            }
            if (!any) break;
        }
        return picked;
    }
}
