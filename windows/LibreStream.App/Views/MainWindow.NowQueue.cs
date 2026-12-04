using Microsoft.UI.Xaml;
using Microsoft.UI.Xaml.Automation;
using Microsoft.UI.Xaml.Controls;
using Microsoft.UI.Xaml.Media;

namespace LibreStream.App;

/// <summary>
/// «A continuación» en la pantalla de la canción: las siguientes de la cola en una tarjeta de cristal a la derecha, como en el diseño C.
/// Pulsar una salta a ella. Convive con la letra; se esconde en ventanas estrechas y cuando no queda nada por sonar.
/// </summary>
public sealed partial class MainWindow
{
    private const int NowQueueMax = 8;
    private const double NowQueueMinWidth = 1180;   // con la letra al lado, la cola solo cabe en ventanas anchas

    private void NpLayout_SizeChanged(object sender, SizeChangedEventArgs e) => BuildNowQueue();

    private void BuildNowQueue()
    {
        NpQueueList.Children.Clear();
        var upcoming = _index >= 0 && _index < _queue.Count ? _queue.Count - _index - 1 : 0;
        NpQueueCard.Visibility = upcoming > 0 && NpLayout.ActualWidth >= NowQueueMinWidth ? Visibility.Visible : Visibility.Collapsed;
        if (upcoming == 0) return;
        for (var i = _index + 1; i < _queue.Count && i <= _index + NowQueueMax; i++)
        {
            var pos = i;
            var card = _queue[pos];
            var row = new Grid { ColumnSpacing = 10 };
            row.ColumnDefinitions.Add(new ColumnDefinition { Width = GridLength.Auto });
            row.ColumnDefinitions.Add(new ColumnDefinition { Width = new GridLength(1, GridUnitType.Star) });
            var art = new Border { Width = 40, Height = 40, CornerRadius = new CornerRadius(8), Background = (Brush)Application.Current.Resources["NsPanelBrush"] };
            if (BestArt(card) is { } src) art.Child = new Image { Source = src, Stretch = Stretch.UniformToFill };
            Grid.SetColumn(art, 0);
            var text = new StackPanel { VerticalAlignment = VerticalAlignment.Center };
            text.Children.Add(new TextBlock { Text = card.Title, TextTrimming = TextTrimming.CharacterEllipsis });
            text.Children.Add(new TextBlock { Text = card.Subtitle, FontSize = 12, Opacity = 0.6, TextTrimming = TextTrimming.CharacterEllipsis });
            Grid.SetColumn(text, 1);
            row.Children.Add(art);
            row.Children.Add(text);
            var jump = new Button
            {
                Content = row, HorizontalAlignment = HorizontalAlignment.Stretch, HorizontalContentAlignment = HorizontalAlignment.Left,
                Background = new SolidColorBrush(Microsoft.UI.Colors.Transparent), BorderThickness = new Thickness(0), Padding = new Thickness(6),
            };
            AutomationProperties.SetName(jump, $"Reproducir {card.Title}");
            jump.Click += (_, _) => Safe("A continuación: saltar", () => { _index = pos; StartCurrent(); });
            NpQueueList.Children.Add(jump);
        }
    }
}
