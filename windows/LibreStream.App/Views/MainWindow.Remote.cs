using System.Net.Http.Headers;
using LibreStream.Core;
using Microsoft.UI.Xaml;

namespace LibreStream.App;

/// <summary>
/// «Apps en vivo»: lee site/config.json al abrirse y cada 15 minutos (aviso del creador, funciones en pausa y versión mínima).
/// Es una descarga de un fichero estático, sin datos de nadie. Lo cambia el creador desde n1x0321.github.io/Nsound/admin/.
/// </summary>
public sealed partial class MainWindow
{
    private RemoteConfig? _remote;
    private RemoteSettings _remoteSettings = RemoteConfig.Parse((System.Text.Json.JsonElement?)null);
    private RemoteBanner? _banner;
    private readonly DispatcherTimer _remoteTimer = new() { Interval = TimeSpan.FromMinutes(15) };

    /// <summary>Si el creador no la ha puesto en pausa. Sin config.json, todo encendido.</summary>
    private bool Feature(string name) => _remoteSettings.IsOn(name);

    private void StartRemoteConfig()
    {
        try { _remote = new RemoteConfig(DataDir, FetchRemoteAsync); }
        catch (Exception ex) { App.Log("Apps en vivo", ex); return; }
        ApplyRemote(_remote.Current);
        _remoteTimer.Tick += (_, _) => _ = RefreshRemoteAsync();
        _remoteTimer.Start();
        Closed += (_, _) => _remoteTimer.Stop();
        _ = RefreshRemoteAsync();
    }

    private async Task<string> FetchRemoteAsync(string url)
    {
        using var request = new HttpRequestMessage(HttpMethod.Get, url);
        request.Headers.UserAgent.Add(new ProductInfoHeaderValue("Nsound", null));
        request.Headers.CacheControl = new CacheControlHeaderValue { NoCache = true };
        using var response = await _http.SendAsync(request);
        response.EnsureSuccessStatusCode();
        return await response.Content.ReadAsStringAsync();
    }

    private async Task RefreshRemoteAsync()
    {
        if (_remote is null) return;
        try { ApplyRemote(await _remote.RefreshAsync()); }
        catch (Exception ex) { App.LogOnce("Apps en vivo", ex); }
    }

    private void ApplyRemote(RemoteSettings cfg)
    {
        var changed = RemoteConfig.Features.Any(f => cfg.IsOn(f) != _remoteSettings.IsOn(f));
        _remoteSettings = cfg;
        PaintRemoteBanner();
        if (!changed) return;
        PushEq();
        if (!Feature("mixes")) MixesSection.Visibility = Visibility.Collapsed;
        if (_kind == "settings") RefreshSettingsUi();
        if (_kind == "downloads") BuildDownloads();
    }

    private void PaintRemoteBanner()
    {
        _banner = RemoteConfig.Banner(_remoteSettings, InstalledVersion, _remote?.Dismissed);
        RemoteNotice.Visibility = Vis(_banner is not null);
        if (_banner is null) return;
        RemoteTitle.Text = _banner.Title;
        RemoteText.Text = _banner.Text;
        RemoteLink.Visibility = Vis(_banner.Url.Length > 0);
        RemoteLink.Content = _banner.Kind == "outdated" ? "Descargar" : "Ver más";
        RemoteClose.Visibility = Vis(_banner.Closable);
        _remoteLine ??= RemoteNotice.BorderBrush;
        RemoteNotice.BorderBrush = _banner.Warning && Application.Current.Resources.TryGetValue("AccentFillColorDefaultBrush", out var accent)
            ? (Microsoft.UI.Xaml.Media.Brush)accent : _remoteLine;
    }

    private Microsoft.UI.Xaml.Media.Brush? _remoteLine;

    private async void RemoteLink_Click(object sender, RoutedEventArgs e)
    {
        if (_banner is not { Url.Length: > 0 } b) return;
        try { await Windows.System.Launcher.LaunchUriAsync(new Uri(b.Url)); }
        catch (Exception ex) { App.Log("Apps en vivo", ex); }
    }

    private void RemoteClose_Click(object sender, RoutedEventArgs e)
    {
        if (_banner is { Closable: true } b) _remote?.Dismiss(b.Id);
        PaintRemoteBanner();
    }
}
