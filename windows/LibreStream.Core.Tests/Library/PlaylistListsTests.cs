using LibreStream.Core;
using Xunit;

namespace LibreStream.Core.Tests;

public class PlaylistListsTests
{
    private static SavedItem Song(string id, string artist) => new("youtube", id, "T" + id, artist + " · Álbum", 100, null);

    private static string TempDir() => Path.Combine(Path.GetTempPath(), "nsound-test-" + Guid.NewGuid().ToString("N"));

    [Fact]
    public void ArtistFilter_GroupsByArtistAndFilters()
    {
        var items = new[] { Song("1", "Ana"), Song("2", "Beto"), Song("3", "ana"), Song("4", "Ana") };
        Assert.Equal(["Ana", "Beto"], ListArtists.From(items));
        Assert.Equal(3, items.Count(i => ListArtists.Is(i, "ANA")));
        Assert.Equal(4, items.Count(i => ListArtists.Is(i, null)));
    }

    [Fact]
    public void RemoveAndCover_PersistAcrossReload()
    {
        var dir = TempDir();
        var store = new PlaylistStore(dir);
        var list = store.Create("Mis cosas");
        store.AddMany(list.Id, [Song("1", "Ana"), Song("2", "Beto")]);
        store.SetCover(list.Id, "portada.png");
        Assert.True(store.Remove(list.Id, Song("1", "Ana")));
        Assert.False(store.Remove(list.Id, Song("9", "Nadie")));

        var again = new PlaylistStore(dir).Find(list.Id)!;
        Assert.Equal("portada.png", again.Cover);
        Assert.Single(again.Items);
        Directory.Delete(dir, true);
    }
}
