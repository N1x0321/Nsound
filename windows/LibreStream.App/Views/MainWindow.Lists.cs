using LibreStream.Core;
using Microsoft.UI.Xaml;
using Microsoft.UI.Xaml.Automation;
using Microsoft.UI.Xaml.Controls;
using Microsoft.UI.Xaml.Media;
using Microsoft.UI.Xaml.Media.Imaging;

namespace LibreStream.App;

/// <summary>
/// Listas dentro de Mi biblioteca: «Favoritas» (los corazones) y las listas del usuario, con portada propia y filtro por artista,
/// quitar canciones de una lista o de la cola, y el botón de Radio del reproductor.
/// </summary>
public sealed partial class MainWindow
{
    private static string CoversDir => Path.Combine(DataDir, "covers");

    /// <summary>Ruta de la portada de una lista; solo el nombre de archivo, nunca una ruta del JSON.</summary>
    private static string? CoverPath(string? name) =>
        string.IsNullOrEmpty(name) ? null : Path.Combine(CoversDir, Path.GetFileName(name));

    private static void DeleteCoverFile(string? name)
    {
        try { if (CoverPath(name) is { } p && File.Exists(p)) File.Delete(p); }
        catch (Exception ex) { App.LogOnce("Borrar portada", ex); }
    }

    private Playlist? CurrentPlaylist => _kind.StartsWith("pl:", StringComparison.Ordinal) ? _playlists.Find(_kind[3..]) : null;

    private static string InitialsOf(string name) =>
        string.Concat(name.Split(' ', StringSplitOptions.RemoveEmptyEntries).Where(w => char.IsLetterOrDigit(w[0])).Take(2).Select(w => char.ToUpperInvariant(w[0])));

    /// <summary>Imagen de portada: la foto elegida o, si no hay, la carátula de la primera canción.</summary>
    private static ImageSource? CoverSource(string? coverFile, IEnumerable<SavedItem> items)
    {
        if (CoverPath(coverFile) is { } path && File.Exists(path))
            return new BitmapImage(new Uri(path)) { DecodePixelWidth = 400 };
        var first = items.FirstOrDefault(i => Uri.TryCreate(i.ArtworkUrl, UriKind.Absolute, out _));
        return first is null ? null : new BitmapImage(new Uri(first.ArtworkUrl!)) { DecodePixelWidth = 400 };
    }

    private void ShowListCover(Playlist? playlist, bool fav)
    {
        var on = playlist is not null || fav;
        ListCoverBtn.Visibility = Vis(on);
        ListCoverBtn.IsHitTestVisible = playlist is not null;   // Favoritas no cambia de foto
        if (!on) return;
        var items = playlist?.Items ?? _library.Items.ToList();
        ListCover.Background = new MediaCard(new SavedItem("youtube", playlist?.Id ?? "favoritas", "", "", 0, null), null).Tile;
        ListCoverText.Text = fav ? "♥" : InitialsOf(playlist!.Name);
        ListCoverImage.Source = CoverSource(playlist?.Cover, items);
    }

    // ----- Filtro por artista -----

    /// <summary>Música y vídeo son cosas aparte: canción = carátula cuadrada de YouTube Music o archivo del catálogo.</summary>
    private static bool IsMusic(SavedItem s) => s.Source == "catalog" || CoverArt.IsSquare(s.ArtworkUrl);

    private static bool KindMatches(SavedItem s, string? kind) => kind is null || IsMusic(s) == (kind == "music");

    private bool _buildingTools;

    private void ListTool_TextChanged(object sender, TextChangedEventArgs e) { if (!_buildingTools && ListTools.IsLoaded) ApplyFilter(); }

    private void ListTool_Changed(object sender, SelectionChangedEventArgs e)
    {
        if (_buildingTools || !ListTools.IsLoaded) return;
        if (ReferenceEquals(sender, ListTypeBox)) _listType = ListTypeBox.SelectedIndex switch { 1 => "music", 2 => "video", _ => null };
        else if (ReferenceEquals(sender, ListArtistBox)) _listArtist = ListArtistBox.SelectedIndex > 0 ? ListArtistBox.SelectedItem as string : null;
        ApplyFilter();
    }

    /// <summary>Orden como en Spotify. Las listas guardan lo nuevo al final y Favoritas al principio; aquí se unifica «más nuevas primero».</summary>
    private IEnumerable<SavedItem> SortList(IEnumerable<SavedItem> items, bool newestLast) => ListSort.SelectedIndex switch
    {
        1 => newestLast ? items : items.Reverse(),
        2 => items.OrderBy(i => i.Title, StringComparer.CurrentCultureIgnoreCase),
        3 => items.OrderBy(ListArtists.Of, StringComparer.CurrentCultureIgnoreCase).ThenBy(i => i.Title, StringComparer.CurrentCultureIgnoreCase),
        _ => newestLast ? items.Reverse() : items,
    };

    /// <summary>Barra de herramientas de la lista: búsqueda, orden, música/vídeo y artista (en vez de una fila de botones).</summary>
    private void BuildListTools(bool isList, List<string> artists, IReadOnlyCollection<SavedItem> all)
    {
        ListTools.Visibility = Vis(isList);
        if (!isList) { _listType = null; return; }
        _buildingTools = true;
        try
        {
            var both = all.Any(IsMusic) && all.Any(i => !IsMusic(i));
            if (!both) _listType = null;
            ListTypeBox.Visibility = Vis(both);
            ListTypeBox.SelectedIndex = _listType switch { "music" => 1, "video" => 2, _ => 0 };
            ListArtistBox.Visibility = Vis(artists.Count > 1);
            ListArtistBox.Items.Clear();
            ListArtistBox.Items.Add("Todos los artistas");
            foreach (var a in artists) ListArtistBox.Items.Add(a);
            var at = _listArtist is null ? 0 : artists.FindIndex(a => string.Equals(a, _listArtist, StringComparison.OrdinalIgnoreCase)) + 1;
            ListArtistBox.SelectedIndex = at;
        }
        finally { _buildingTools = false; }
    }

    // ----- Mi biblioteca: Favoritas + listas con portada -----

    private void BuildLibraryLists(string? q, Func<string, bool> match)
    {
        var show = q is not null;
        LibraryListsSection.Visibility = Vis(show);
        if (!show) { LibraryLists.ItemsSource = null; return; }
        var tiles = new List<UIElement>();
        UIElement Tile(string name, string count, ImageSource? image, string seed, string glyph, Action open)
        {
            var cover = new Grid { Width = 176, Height = 176, CornerRadius = new CornerRadius(14), Background = new MediaCard(new SavedItem("youtube", seed, "", "", 0, null), null).Tile };
            cover.Children.Add(new TextBlock { Text = glyph, FontSize = 44, FontWeight = Microsoft.UI.Text.FontWeights.Bold, Opacity = 0.85, HorizontalAlignment = HorizontalAlignment.Center, VerticalAlignment = VerticalAlignment.Center });
            if (image is not null) cover.Children.Add(new Image { Source = image, Stretch = Stretch.UniformToFill });
            var panel = new StackPanel { Width = 176, Spacing = 4 };
            panel.Children.Add(cover);
            panel.Children.Add(new TextBlock { Text = name, FontWeight = Microsoft.UI.Text.FontWeights.SemiBold, TextTrimming = TextTrimming.CharacterEllipsis, Margin = new Thickness(0, 4, 0, 0) });
            if (count.Length > 0) panel.Children.Add(new TextBlock { Text = count, FontSize = 12, Opacity = 0.65 });
            var b = new Button { Content = panel, Style = (Style)Root.Resources["CardButton"] };
            AutomationProperties.SetName(b, count.Length > 0 ? $"{name}. {count}" : name);
            b.Click += (_, _) => open();
            return b;
        }
        static string Count(int n) => n == 1 ? "1 canción" : $"{n} canciones";
        if (match("Favoritas"))
            tiles.Add(Tile("Favoritas", Count(_library.Items.Count), CoverSource(null, _library.Items), "favoritas", "♥", () => SelectNav("fav")));
        foreach (var list in _playlists.All.Where(l => match(l.Name)))
        {
            var id = list.Id;
            tiles.Add(Tile(list.Name, Count(list.Items.Count), CoverSource(list.Cover, list.Items), id, InitialsOf(list.Name), () => SelectNav("pl:" + id)));
        }
        if (q!.Length == 0)
            tiles.Add(Tile("Nueva lista", "", null, "nueva", "+", () => _ = CreatePlaylistAsync(addCurrent: false)));
        LibraryLists.ItemsSource = tiles;
    }

    // ----- Portada de la lista -----

    private async void ListCover_Click(object sender, RoutedEventArgs e)
    {
        if (CurrentPlaylist is not { } list) return;
        try
        {
            var picker = new Windows.Storage.Pickers.FileOpenPicker { SuggestedStartLocation = Windows.Storage.Pickers.PickerLocationId.PicturesLibrary };
            foreach (var ext in new[] { ".jpg", ".jpeg", ".png", ".webp", ".bmp" }) picker.FileTypeFilter.Add(ext);
            WinRT.Interop.InitializeWithWindow.Initialize(picker, WinRT.Interop.WindowNative.GetWindowHandle(this));
            var file = await picker.PickSingleFileAsync();
            if (file is null) return;
            if (new FileInfo(file.Path).Length > 15 * 1024 * 1024) { ShowStatus("Esa foto pesa demasiado (máximo 15 MB)."); return; }
            Directory.CreateDirectory(CoversDir);
            var name = $"{list.Id}-{DateTime.Now.Ticks}{Path.GetExtension(file.Path).ToLowerInvariant()}";
            File.Copy(file.Path, Path.Combine(CoversDir, name), overwrite: true);
            var old = list.Cover;
            _playlists.SetCover(list.Id, name);
            DeleteCoverFile(old);
            ApplyFilter();
            ShowToast("\uE73E", "Portada actualizada");
        }
        catch (Exception ex)
        {
            App.LogOnce("Portada de la lista", ex);
            ShowStatus("No se pudo poner esa foto.");
        }
    }

    private void ListCoverClear_Click(object sender, RoutedEventArgs e)
    {
        if (CurrentPlaylist is not { } list) return;
        var old = list.Cover;
        _playlists.SetCover(list.Id, null);
        DeleteCoverFile(old);
        ApplyFilter();
    }

    // ----- Quitar de la lista -----

    private void AddRemoveFromListItem(MenuFlyout menu, MediaCard card)
    {
        var playlist = CurrentPlaylist;
        if ((playlist is null && _kind != "fav") || !_saved.Contains(card)) return;
        var item = new MenuFlyoutItem { Text = playlist is null ? "Quitar de Favoritas" : "Quitar de esta lista", Icon = new SymbolIcon(Symbol.Delete) };
        item.Click += (_, _) =>
        {
            var saved = card.ToSaved();
            if (playlist is null) _library.Toggle(saved); else _playlists.Remove(playlist.Id, saved);
            ApplyFilter();
            UpdateNowPlayingBar();
            ShowToast("\uE73E", playlist is null ? "Quitada de Favoritas" : $"Quitada de «{playlist.Name}»");
        };
        menu.Items.Add(new MenuFlyoutSeparator());
        menu.Items.Add(item);
    }

    // ----- Quitar de la cola -----

    /// <summary>Quita la que suena: pasa a la siguiente y borra esta de la cola. Sin siguiente no se puede (se pararía todo).</summary>
    private void RemoveCurrentFromQueue()
    {
        if (_index < 0 || _index >= _queue.Count) return;
        if (_index + 1 >= _queue.Count) { ShowToast("\uE73E", "No hay siguiente canción: añade otra antes de quitar esta"); return; }
        _queue.RemoveAt(_index);   // la siguiente ocupa ahora su sitio
        StartCurrent();
        BuildNowQueue();
    }

    // ----- Radio de la canción que suena -----

    private async void Radio_Click(object sender, RoutedEventArgs e)
    {
        if (_now is not { } seed) { ShowToast("\uE93E", "Reproduce una canción para iniciar su radio"); return; }
        if (!IsMusic(seed.ToSaved())) { ShowToast("\uE93E", "La radio es solo para música, no para vídeos"); return; }
        if (!Feature("radio")) { ShowToast("\uE93E", "La radio está desactivada por ahora"); return; }
        if (_radioBusy) return;
        _radioBusy = true;
        try
        {
            ShowToast("\uE93E", $"Radio de «{seed.Title}»");
            var radio = await FetchRadioAsync(seed);
            if (!ReferenceEquals(_now, seed)) return;   // mientras tanto cambió la canción
            var played = _hist.Select(k => k[(k.IndexOf(':') + 1)..]);
            var add = YouTubeMusic.PickRadio(radio, new[] { seed.Id }.Concat(played), 40);
            if (add.Count == 0) { ShowToast("\uE73E", "No se encontraron canciones parecidas"); return; }
            var cards = add.Select(v => new MediaCard(v)).ToList();
            if (_mode == Mode.YouTube && _index >= 0 && _index < _queue.Count)
            {
                QueueOps.ClearUpcoming(_queue, _index);   // la radio sustituye a lo que venía después
                _queue.AddRange(cards);
                BuildNowQueue();
            }
            else Play(seed, [seed, .. cards]);
            ShowToast("\uE93E", $"Radio: {cards.Count} canciones parecidas a «{seed.Title}»");
        }
        catch (Exception ex) { App.LogOnce("Radio de la canción", ex); }
        finally { _radioBusy = false; }
    }
}
