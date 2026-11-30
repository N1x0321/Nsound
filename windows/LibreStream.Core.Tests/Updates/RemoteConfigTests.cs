using LibreStream.Core;
using Xunit;

namespace LibreStream.Core.Tests;

// Mismos casos que app/test/remote.test.mjs
public class RemoteConfigTests
{
    [Theory]
    [InlineData("null")]
    [InlineData("5")]
    [InlineData("[]")]
    [InlineData("\"x\"")]
    [InlineData("{}")]
    [InlineData("esto no es json")]
    public void MissingOrOddConfigLeavesEverythingOn(string json)
    {
        var c = RemoteConfig.Parse(json);
        Assert.All(RemoteConfig.Features, f => Assert.True(c.IsOn(f)));
        Assert.Null(c.Notice);
        Assert.Null(c.MinVersion);
    }

    [Fact]
    public void ReadsFeaturesNoticeAndMinVersionSafely()
    {
        var c = RemoteConfig.Parse("""{"features":{"radio":false,"eq":"no","otra":false},"minVersion":"0.0.0-dev","notice":{"active":true,"id":"a1","title":" Hola ","text":"Texto","url":"javascript:alert(1)","level":"raro"}}""");
        Assert.False(c.IsOn("radio"));
        Assert.True(c.IsOn("eq"));
        Assert.True(c.IsOn("mixes"));
        Assert.Null(c.MinVersion);
        Assert.Equal(new RemoteNotice("a1", "Hola", "Texto", "", false), c.Notice);
        Assert.Null(RemoteConfig.Parse("""{"notice":{"active":false,"title":"x"}}""").Notice);
        Assert.Null(RemoteConfig.Parse("""{"notice":{"title":"","text":""}}""").Notice);
        Assert.Equal("https://n1x0321.github.io/Nsound/", RemoteConfig.Parse("""{"notice":{"title":"x","url":"https://n1x0321.github.io/Nsound/"}}""").Notice!.Url);
        Assert.Equal(280, RemoteConfig.Parse("{\"notice\":{\"title\":\"x\",\"text\":\"" + new string('y', 400) + "\"}}").Notice!.Text.Length);
    }

    [Fact]
    public void OutdatedGoesBeforeTheNoticeAndCannotBeClosed()
    {
        var cfg = RemoteConfig.Parse("""{"minVersion":"v0.8.0-beta.14","notice":{"id":"n1","title":"Aviso"}}""");
        var old = RemoteConfig.Banner(cfg, "0.8.0-beta.13", null)!;
        Assert.Equal("outdated", old.Kind);
        Assert.False(old.Closable);
        Assert.Contains("0.8.0-beta.14", old.Text);
        Assert.Equal("notice", RemoteConfig.Banner(cfg, "0.8.0-beta.14", null)!.Kind);
        Assert.Null(RemoteConfig.Banner(cfg, "0.8.0-beta.16", "n1"));
        Assert.Equal("notice", RemoteConfig.Banner(cfg, "0.0.0-dev+abc", null)!.Kind);
        Assert.Null(RemoteConfig.Banner(RemoteConfig.Parse("{}"), "0.8.0-beta.1", null));
    }

    [Fact]
    public async Task DownloadsAtMostEveryFifteenMinutesAndKeepsTheLastGoodOne()
    {
        var dir = Path.Combine(Path.GetTempPath(), "nsound-remote-" + Guid.NewGuid());
        try
        {
            var t = new DateTimeOffset(2026, 12, 1, 10, 0, 0, TimeSpan.Zero);
            var calls = 0;
            object reply = """{"features":{"mixes":false}}""";
            Task<string> Fetch(string url)
            {
                calls++;
                Assert.Matches(@"^https://n1x0321\.github\.io/Nsound/config\.json\?t=\d+$", url);
                return reply is Exception e ? Task.FromException<string>(e) : Task.FromResult((string)reply);
            }
            var r = new RemoteConfig(dir, Fetch, () => t);
            Assert.True(r.Current.IsOn("mixes"));
            Assert.False((await r.RefreshAsync()).IsOn("mixes"));
            await r.RefreshAsync();
            Assert.Equal(1, calls);
            t = t.AddMinutes(16);
            reply = "esto no es json";
            Assert.False((await r.RefreshAsync()).IsOn("mixes"));
            Assert.Equal(2, calls);
            reply = new HttpRequestException("sin red");
            await r.RefreshAsync(force: true);
            Assert.Equal(3, calls);
            Assert.False(new RemoteConfig(dir, Fetch, () => t).Current.IsOn("mixes"));
            r.Dismiss("n1");
            Assert.Equal("n1", new RemoteConfig(dir, Fetch, () => t).Dismissed);
        }
        finally { Directory.Delete(dir, true); }
    }
}
