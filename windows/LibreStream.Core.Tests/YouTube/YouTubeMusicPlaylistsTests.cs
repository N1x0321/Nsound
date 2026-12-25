using System.Text.Json;
using LibreStream.Core;
using Xunit;

namespace LibreStream.Core.Tests;

public class YouTubeMusicPlaylistsTests
{
    // Misma forma que la respuesta real de YouTube Music al buscar «listas destacadas»
    private static string Row(string id, string title, string author, int n, string art = "https://yt3.example/big")
        => "{\"musicResponsiveListItemRenderer\":{\"navigationEndpoint\":{\"browseEndpoint\":{\"browseId\":\"" + id + "\"}},"
           + "\"flexColumns\":[{\"musicResponsiveListItemFlexColumnRenderer\":{\"text\":{\"runs\":[{\"text\":" + JsonSerializer.Serialize(title) + "}]}}},"
           + "{\"musicResponsiveListItemFlexColumnRenderer\":{\"text\":{\"runs\":[{\"text\":" + JsonSerializer.Serialize(author) + "},{\"text\":\" • \"},{\"text\":\"" + n + " canciones\"}]}}}],"
           + "\"thumbnail\":{\"musicThumbnailRenderer\":{\"thumbnail\":{\"thumbnails\":[{\"url\":\"https://yt3.example/small\"},{\"url\":\"" + art + "\"}]}}}}}";

    private static string Response(params string[] rows) => "{\"contents\":[" + string.Join(",", rows) + "]}";

    [Fact]
    public void ParsesTitleCountCoverAndOfficial()
    {
        var r = YouTubeMusic.ParsePlaylists(Response(
            Row("VLRDCLAK5uy_aaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaa", "Éxitos de Reggaeton 2026", "YouTube Music", 50),
            Row("VLPLbbbbbbbbbbbbbbbbbb", "Mi lista", "Pepe", 12)));
        Assert.Equal(2, r.Count);
        Assert.Equal("Éxitos de Reggaeton 2026", r[0].Title);
        Assert.Equal(50, r[0].Count);
        Assert.True(r[0].Official);
        Assert.NotNull(r[0].Art);
        Assert.False(r[1].Official);
    }

    [Fact]
    public void IgnoresRepeatsAndIdsThatAreNotPlaylists()
    {
        var dup = Row("VLRDCLAK5uy_cccccccccccccc", "A", "YouTube Music", 5);
        Assert.Single(YouTubeMusic.ParsePlaylists(Response(dup, dup)));
        Assert.Empty(YouTubeMusic.ParsePlaylists(Response(Row("UCxxxxxxxxxxxxxxxxxxxxxxxxx", "Artista", "YouTube Music", 1))));
        Assert.Empty(YouTubeMusic.ParsePlaylists("no es json"));
    }

    [Fact]
    public void PicksOnlyOfficialOnesWithoutRepeatsSpreadAcrossSearches()
    {
        static MusicPlaylist P(string id, bool official) => new(id, id, 10, null, official);
        var picked = YouTubeMusic.PickOfficialPlaylists(
            [[P("x", false), P("a1", true), P("a2", true), P("a3", true)], [P("b1", true), P("a1", true)], []], 4);
        Assert.Equal(["a1", "b1", "a2", "a3"], picked.Select(p => p.Id).ToArray());
        Assert.Empty(YouTubeMusic.PickOfficialPlaylists([[P("x", false)]], 3));
    }

    [Fact]
    public void PlaylistsFilterIsTheFeaturedPlaylistsOne()
        => Assert.Equal("EgeKAQQoADgBagwQDhAKEAMQBRAJEAQ=", YouTubeMusic.PlaylistsFilter);
}
