; Instalador de Nsound para Windows (Inno Setup 6). Lo compila .github/workflows/build-windows.yml:
;   ISCC /DAppVersion=0.8.0-beta.12 /DArch=x64 /DSourceDir=out\pkg\app /DOutDir=out nsound.iss
; Instala solo para el usuario actual (no pide permisos de administrador), crea el acceso del menú Inicio y, si quieres, el del escritorio.
; La app instalada se actualiza sola: descarga el instalador nuevo y lo lanza con /SILENT /CLOSEAPPLICATIONS /RELAUNCH=1 /NORESTART.
; Arch: x64, arm64 o x86. Este archivo se guarda en UTF-8 CON BOM para que los acentos de los mensajes salgan bien.
; Los datos de la app (biblioteca, listas, ajustes) viven en %LOCALAPPDATA%\LibreStream y NO se borran al desinstalar ni al actualizar.

#ifndef AppVersion
  #define AppVersion "0.0.0-dev"
#endif
#ifndef Arch
  #define Arch "x64"
#endif
#ifndef SourceDir
  #define SourceDir "..\..\out\pkg\app"
#endif
#ifndef OutDir
  #define OutDir "..\..\out"
#endif

[Setup]
; Identificador fijo: una versión nueva se instala ENCIMA de la anterior (no queda duplicada)
AppId={{7E1B6F52-3C0A-4D6B-9A41-5F0E2B8C7D13}
AppName=Nsound
AppVersion={#AppVersion}
AppVerName=Nsound {#AppVersion}
AppPublisher=Nsound
AppPublisherURL=https://n1x0321.github.io/Nsound/
AppSupportURL=https://github.com/N1x0321/Nsound/issues
AppUpdatesURL=https://github.com/N1x0321/Nsound/releases
VersionInfoVersion=0.8.0.0
DefaultDirName={autopf}\Nsound
DefaultGroupName=Nsound
DisableProgramGroupPage=yes
; Siempre para el usuario actual: así las actualizaciones nunca piden permisos de administrador
PrivilegesRequired=lowest
; Windows 10 1809 o posterior
MinVersion=10.0.17763
OutputDir={#OutDir}
OutputBaseFilename=Nsound-{#AppVersion}-windows-{#Arch}-setup
SetupIconFile=..\LibreStream.App\Assets\icon.ico
UninstallDisplayIcon={app}\Nsound.exe
Compression=lzma2/max
SolidCompression=yes
WizardStyle=modern
; Imagen lateral y logo de la cabecera (a 100 %, 150 % y 200 % de escala de pantalla), con la bienvenida visible
WizardImageFile=img\lado-100.bmp,img\lado-150.bmp,img\lado-200.bmp
WizardSmallImageFile=img\pequena-100.bmp,img\pequena-150.bmp,img\pequena-200.bmp
DisableWelcomePage=no
; Si Nsound sigue abierto al actualizar, se cierra (a la fuerza si no responde)
CloseApplications=force
RestartApplications=no
#if Arch == "arm64"
ArchitecturesAllowed=arm64
ArchitecturesInstallIn64BitMode=arm64
#elif Arch == "x86"
; 32 bits: para Windows 10 de 32 bits (en equipos de 64 bits también vale, en modo de 32)
ArchitecturesAllowed=x86compatible
#else
ArchitecturesAllowed=x64compatible
ArchitecturesInstallIn64BitMode=x64compatible
#endif

[Languages]
Name: "spanish"; MessagesFile: "compiler:Languages\Spanish.isl"
Name: "english"; MessagesFile: "compiler:Default.isl"

[Messages]
spanish.WelcomeLabel1=Te damos la bienvenida a Nsound
spanish.WelcomeLabel2=Música y vídeos gratis, sin cuentas ni suscripciones.%n%n•  Ecualizador y reproducción en segundo plano%n•  Sin permisos de administrador%n•  Tu biblioteca se conserva al actualizar%n%nVersión [ver]. Pulsa Siguiente para continuar.
spanish.ClickNext=Pulsa Siguiente para continuar o Cancelar para salir de la instalación.
spanish.ClickInstall=Pulsa Instalar para continuar, o Atrás si quieres revisar o cambiar algo.
spanish.FinishedHeadingLabel=Nsound está instalada
spanish.FinishedLabel=Ya puedes empezar a escuchar. Se actualizará sola cuando haya una versión nueva.
spanish.ButtonFinish=Abrir Nsound
english.WelcomeLabel1=Welcome to Nsound
english.WelcomeLabel2=Free music and videos, no accounts or subscriptions.%n%n•  Equalizer and background playback%n•  No administrator rights needed%n•  Your library is kept when you update%n%nVersion [ver]. Click Next to continue.
english.FinishedHeadingLabel=Nsound is installed
english.FinishedLabel=You can start listening now. It will update itself when a new version is out.
english.ButtonFinish=Open Nsound

[CustomMessages]
spanish.WebView2Installing=Instalando Microsoft Edge WebView2 (lo necesita Nsound)…
english.WebView2Installing=Installing Microsoft Edge WebView2 (required by Nsound)…
spanish.WebView2Missing=Nsound necesita el componente gratuito «Microsoft Edge WebView2 Runtime» y no se ha podido instalar.%n%nDescárgalo en https://developer.microsoft.com/microsoft-edge/webview2/ (Evergreen Bootstrapper), instálalo y vuelve a abrir Nsound.
english.WebView2Missing=Nsound needs the free "Microsoft Edge WebView2 Runtime" and it could not be installed.%n%nGet it at https://developer.microsoft.com/microsoft-edge/webview2/ (Evergreen Bootstrapper), install it and open Nsound again.
spanish.NewsTitle=Novedades de Nsound
spanish.NewsDesc=Lo más nuevo, antes de instalar
spanish.News1H=Estilos que se adaptan
spanish.News1=Colores claros u oscuros según tu equipo, con el nuevo estilo Azul y el logo que cambia con ellos.
spanish.News2H=Álbumes y radios con lista
spanish.News2=Abre un álbum o una radio y elige tú la canción, o ponlo todo en aleatorio.
spanish.News3H=Cola con fotos y menú
spanish.News3=Cada canción con su portada y opciones: ahora, a continuación, subir, bajar o quitar.
spanish.News4H=Letras y ecualizador
spanish.News4=Sigue la letra sincronizada y ajusta los graves y los agudos a tu gusto.
spanish.News5H=Se actualiza sola
spanish.News5=Cuando haya una versión nueva se instala encima, sin tocar tu biblioteca.
spanish.News6H=Sin cuentas ni suscripciones
spanish.News6=Música y vídeos gratis, con reproducción en segundo plano.
spanish.Ad1H=Ecualizador a tu gusto
spanish.Ad1=Ajusta los graves y los agudos o elige uno de los ajustes listos.
spanish.Ad2H=Letras sincronizadas
spanish.Ad2=Sigue la letra mientras suena la canción.
spanish.Ad3H=Tu biblioteca, a salvo
spanish.Ad3=Al actualizar no se borra nada: tus listas y ajustes siguen donde estaban.
english.NewsTitle=What's new in Nsound
english.NewsDesc=The latest, before you install
english.News1H=Styles that adapt
english.News1=Light or dark colors to match your device, with the new Blue style and a logo that follows it.
english.News2H=Albums and radios with a list
english.News2=Open an album or a radio and pick the song yourself, or shuffle it all.
english.News3H=Queue with covers and a menu
english.News3=Every song with its cover and options: play now, next, move up, move down or remove.
english.News4H=Lyrics and equalizer
english.News4=Follow the synced lyrics and tune the bass and treble your way.
english.News5H=Updates itself
english.News5=A new version installs over the old one and never touches your library.
english.News6H=No accounts or subscriptions
english.News6=Free music and videos, with background playback.
english.Ad1H=Equalizer your way
english.Ad1=Tune the bass and treble or pick a ready-made preset.
english.Ad2H=Synced lyrics
english.Ad2=Follow the lyrics while the song plays.
english.Ad3H=Your library is safe
english.Ad3=Nothing is deleted when you update: your playlists and settings stay where they were.

[Tasks]
Name: "desktopicon"; Description: "{cm:CreateDesktopIcon}"; GroupDescription: "{cm:AdditionalIcons}"

[Files]
Source: "{#SourceDir}\*"; DestDir: "{app}"; Flags: ignoreversion recursesubdirs createallsubdirs
Source: "img\lado-claro.bmp"; Flags: dontcopy
Source: "img\pequena-claro.bmp"; Flags: dontcopy

[Icons]
Name: "{autoprograms}\Nsound"; Filename: "{app}\Nsound.exe"
Name: "{autodesktop}\Nsound"; Filename: "{app}\Nsound.exe"; Tasks: desktopicon

[Run]
Filename: "{app}\Nsound.exe"; Description: "{cm:LaunchProgram,Nsound}"; Flags: nowait postinstall skipifsilent
; «Actualizar ahora» desde la app: tras instalar en silencio se vuelve a abrir
Filename: "{app}\Nsound.exe"; Flags: nowait runasoriginaluser skipifnotsilent; Check: RelaunchRequested

[Code]
const
  WebView2Client = 'Microsoft\EdgeUpdate\Clients\{F3017226-FE2A-4295-8BDF-00C3A9A7E4C5}';
  WebView2Url = 'https://go.microsoft.com/fwlink/p/?LinkId=2124703';   // instalador oficial de Microsoft
  WebView2File = 'MicrosoftEdgeWebview2Setup.exe';

var
  DownloadPage: TDownloadWizardPage;
  WebView2Downloaded: Boolean;

function RelaunchRequested: Boolean;
begin
  Result := ExpandConstant('{param:relaunch|0}') = '1';
end;

function HasWebView2Version(RootKey: Integer; SubKey: String): Boolean;
var
  Version: String;
begin
  Result := RegQueryStringValue(RootKey, SubKey, 'pv', Version) and (Version <> '') and (Version <> '0.0.0.0');
  if Result then Log('WebView2 Runtime ' + Version);
end;

// Instalado para todo el equipo (en 64 bits queda en la vista de 32 bits) o solo para este usuario
function WebView2Installed: Boolean;
begin
  Result := HasWebView2Version(HKLM32, 'SOFTWARE\' + WebView2Client) or HasWebView2Version(HKCU, 'Software\' + WebView2Client);
end;

var
  NeonFondo, NeonTexto, NeonSuave, NeonRojo, NeonPanel, NeonCampo: TColor;
  ModoClaro: Boolean;
  AdHead, AdBody: TNewStaticText;
  AdShown: Integer;

// El instalador sigue el modo de Windows: claro u oscuro (los colores van en orden BGR)
procedure Paleta;
var
  V: Cardinal;
begin
  ModoClaro := RegQueryDWordValue(HKCU, 'Software\Microsoft\Windows\CurrentVersion\Themes\Personalize', 'AppsUseLightTheme', V) and (V = 1);
  if ModoClaro then
  begin
    NeonFondo := $FAF6F5;   // #F5F6FA
    NeonTexto := $26180F;   // #0F1826
    NeonSuave := $64504A;   // #4A5064
    NeonRojo := $EB6325;    // #2563EB (azul de la app en modo claro)
    NeonPanel := $F2E8E4;   // #E4E8F2
    NeonCampo := $FFFFFF;
  end else
  begin
    NeonFondo := $1C1A16;   // #161A1C gris grafito
    NeonTexto := $F5F0EE;
    NeonSuave := $D6C4BC;
    NeonRojo := $4D2AFF;    // #FF2A4D (rojo de la app)
    NeonPanel := $2E2A26;   // #262A2E
    NeonCampo := $38322C;
  end;
end;

procedure Pintar(L: TNewStaticText; C: TColor);
begin
  L.Font.Color := C;
end;

procedure TemaNeon;
begin
  WizardForm.Color := NeonFondo;
  WizardForm.MainPanel.Color := NeonFondo;
  WizardForm.InnerPage.Color := NeonFondo;
  WizardForm.WelcomePage.Color := NeonFondo;
  WizardForm.FinishedPage.Color := NeonFondo;
  WizardForm.SelectDirPage.Color := NeonFondo;
  WizardForm.SelectTasksPage.Color := NeonFondo;
  WizardForm.ReadyPage.Color := NeonFondo;
  WizardForm.InstallingPage.Color := NeonFondo;
  WizardForm.Bevel.Visible := False;
  WizardForm.Bevel1.Visible := False;
  WizardForm.BeveledLabel.Font.Color := NeonSuave;
  Pintar(WizardForm.WelcomeLabel1, NeonTexto);
  Pintar(WizardForm.WelcomeLabel2, NeonSuave);
  Pintar(WizardForm.PageNameLabel, NeonTexto);
  Pintar(WizardForm.PageDescriptionLabel, NeonSuave);
  Pintar(WizardForm.SelectDirLabel, NeonSuave);
  Pintar(WizardForm.SelectDirBrowseLabel, NeonSuave);
  Pintar(WizardForm.DiskSpaceLabel, NeonSuave);
  Pintar(WizardForm.SelectTasksLabel, NeonSuave);
  Pintar(WizardForm.ReadyLabel, NeonSuave);
  Pintar(WizardForm.StatusLabel, NeonTexto);
  Pintar(WizardForm.FilenameLabel, NeonSuave);
  Pintar(WizardForm.FinishedHeadingLabel, NeonTexto);
  Pintar(WizardForm.FinishedLabel, NeonSuave);
  WizardForm.WelcomeLabel1.Font.Size := 18;
  WizardForm.FinishedHeadingLabel.Font.Size := 18;
  WizardForm.DirEdit.Color := NeonCampo;
  WizardForm.DirEdit.Font.Color := NeonTexto;
  WizardForm.TasksList.Color := NeonFondo;
  WizardForm.TasksList.Font.Color := NeonTexto;
  WizardForm.RunList.Color := NeonFondo;
  WizardForm.RunList.Font.Color := NeonTexto;
  WizardForm.ReadyMemo.Color := NeonCampo;
  WizardForm.ReadyMemo.Font.Color := NeonTexto;
end;

function PostMessage(hWnd: HWND; Msg: UINT; wParam: Longint; lParam: Longint): BOOL;
  external 'PostMessageW@user32.dll stdcall';

var
  BtnSiguiente, BtnAtras, BtnCancelar: TPanel;

// Los botones del asistente son del sistema y no se pueden recolorear: se dibujan encima otros propios
// y, al pulsarlos, se pulsa el botón de verdad (así sigue funcionando todo igual).
procedure ClicSiguiente(Sender: TObject);
begin
  if WizardForm.NextButton.Enabled then PostMessage(WizardForm.NextButton.Handle, $00F5, 0, 0);
end;

procedure ClicAtras(Sender: TObject);
begin
  if WizardForm.BackButton.Enabled then PostMessage(WizardForm.BackButton.Handle, $00F5, 0, 0);
end;

procedure ClicCancelar(Sender: TObject);
begin
  if WizardForm.CancelButton.Enabled then PostMessage(WizardForm.CancelButton.Handle, $00F5, 0, 0);
end;

function CrearBoton(Origen: TNewButton; Principal: Boolean; Clic: TNotifyEvent): TPanel;
begin
  Result := TPanel.Create(WizardForm);
  Result.Parent := WizardForm;
  Result.BevelOuter := bvNone;
  Result.ParentBackground := False;
  Result.Cursor := crHand;
  Result.Font.Size := 9;
  Result.Font.Style := [fsBold];
  Result.OnClick := Clic;
  if Principal then Result.Color := NeonRojo else Result.Color := NeonPanel;
  if Principal then Result.Font.Color := $FFFFFF else Result.Font.Color := NeonTexto;
  Result.SetBounds(Origen.Left, Origen.Top, Origen.Width, Origen.Height);
  Result.BringToFront;
end;

procedure Sincronizar(B: TPanel; Origen: TNewButton);
var
  T: String;
begin
  T := Origen.Caption;
  StringChange(T, '&', '');
  StringChange(T, '<', '');
  StringChange(T, '>', '');
  B.Caption := Trim(T);
  B.Visible := Origen.Visible;
  B.SetBounds(Origen.Left, Origen.Top, Origen.Width, Origen.Height);
  if Origen.Enabled then B.Cursor := crHand else B.Cursor := crDefault;
end;

procedure SincronizarBotones;
begin
  Sincronizar(BtnSiguiente, WizardForm.NextButton);
  Sincronizar(BtnAtras, WizardForm.BackButton);
  Sincronizar(BtnCancelar, WizardForm.CancelButton);
end;

// En modo claro se cambian las imágenes por las claras
procedure ImagenesClaras;
begin
  if not ModoClaro then Exit;
  ExtractTemporaryFile('lado-claro.bmp');
  ExtractTemporaryFile('pequena-claro.bmp');
  WizardForm.WizardBitmapImage.Stretch := True;
  WizardForm.WizardBitmapImage.Bitmap.LoadFromFile(ExpandConstant('{tmp}\lado-claro.bmp'));
  WizardForm.WizardBitmapImage2.Stretch := True;
  WizardForm.WizardBitmapImage2.Bitmap.LoadFromFile(ExpandConstant('{tmp}\lado-claro.bmp'));
  WizardForm.WizardSmallBitmapImage.Stretch := True;
  WizardForm.WizardSmallBitmapImage.Bitmap.LoadFromFile(ExpandConstant('{tmp}\pequena-claro.bmp'));
end;

// Tarjeta de novedad: una franja de color, un título y un texto corto
procedure Tarjeta(Page: TWizardPage; Col, Fila: Integer; const Head, Body: String);
var
  P, Barra: TPanel;
  H, B: TNewStaticText;
  Ancho, Alto, Hueco, X, Y: Integer;
begin
  Hueco := ScaleX(8);
  Ancho := (Page.SurfaceWidth - Hueco) div 2;
  Alto := (Page.SurfaceHeight - 2 * Hueco) div 3;
  X := Col * (Ancho + Hueco);
  Y := Fila * (Alto + Hueco);
  P := TPanel.Create(Page);
  P.Parent := Page.Surface;
  P.BevelOuter := bvNone;
  P.ParentBackground := False;
  P.Color := NeonPanel;
  P.SetBounds(X, Y, Ancho, Alto);
  Barra := TPanel.Create(Page);
  Barra.Parent := P;
  Barra.BevelOuter := bvNone;
  Barra.ParentBackground := False;
  Barra.Color := NeonRojo;
  Barra.SetBounds(0, 0, ScaleX(4), Alto);
  H := TNewStaticText.Create(Page);
  H.Parent := P;
  H.SetBounds(ScaleX(14), ScaleY(5), Ancho - ScaleX(22), ScaleY(18));
  H.Caption := Head;
  H.Font.Style := [fsBold];
  H.Font.Color := NeonTexto;
  B := TNewStaticText.Create(Page);
  B.Parent := P;
  B.AutoSize := False;
  B.WordWrap := True;
  B.SetBounds(ScaleX(14), ScaleY(24), Ancho - ScaleX(22), Alto - ScaleY(28));
  B.Caption := Body;
  B.Font.Color := NeonSuave;
end;

procedure CrearNovedades;
var
  Page: TWizardPage;
begin
  Page := CreateCustomPage(wpWelcome, CustomMessage('NewsTitle'), CustomMessage('NewsDesc'));
  Page.Surface.Color := NeonFondo;
  Tarjeta(Page, 0, 0, CustomMessage('News1H'), CustomMessage('News1'));
  Tarjeta(Page, 1, 0, CustomMessage('News2H'), CustomMessage('News2'));
  Tarjeta(Page, 0, 1, CustomMessage('News3H'), CustomMessage('News3'));
  Tarjeta(Page, 1, 1, CustomMessage('News4H'), CustomMessage('News4'));
  Tarjeta(Page, 0, 2, CustomMessage('News5H'), CustomMessage('News5'));
  Tarjeta(Page, 1, 2, CustomMessage('News6H'), CustomMessage('News6'));
end;

// Anuncios mientras se instala: cambian según avanza la barra
procedure CrearAnuncios;
begin
  AdHead := TNewStaticText.Create(WizardForm);
  AdHead.Parent := WizardForm.InstallingPage;
  AdHead.Left := 0; AdHead.Top := WizardForm.ProgressGauge.Top + 70;
  AdHead.Width := WizardForm.ProgressGauge.Width;
  AdHead.Font.Style := [fsBold]; AdHead.Font.Size := 12; AdHead.Font.Color := NeonRojo;
  AdBody := TNewStaticText.Create(WizardForm);
  AdBody.Parent := WizardForm.InstallingPage;
  AdBody.Left := 0; AdBody.Top := AdHead.Top + 26;
  AdBody.Width := WizardForm.ProgressGauge.Width;
  AdBody.AutoSize := False; AdBody.WordWrap := True; AdBody.Height := 40;
  AdBody.Font.Color := NeonSuave;
  AdShown := 0;
  AdHead.Caption := CustomMessage('Ad1H');
  AdBody.Caption := CustomMessage('Ad1');
end;

procedure CurInstallProgressChanged(CurProgress, MaxProgress: Integer);
var
  N: Integer;
begin
  if MaxProgress <= 0 then Exit;
  N := (CurProgress * 3) div (MaxProgress + 1) + 1;
  if (N = AdShown) or (N < 1) or (N > 3) then Exit;
  AdShown := N;
  AdHead.Caption := CustomMessage('Ad' + IntToStr(N) + 'H');
  AdBody.Caption := CustomMessage('Ad' + IntToStr(N));
end;

procedure InitializeWizard;
begin
  Paleta;
  TemaNeon;
  ImagenesClaras;
  BtnSiguiente := CrearBoton(WizardForm.NextButton, True, @ClicSiguiente);
  BtnAtras := CrearBoton(WizardForm.BackButton, False, @ClicAtras);
  BtnCancelar := CrearBoton(WizardForm.CancelButton, False, @ClicCancelar);
  SincronizarBotones;
  CrearNovedades;
  CrearAnuncios;
  WizardForm.RunList.Visible := False;
  DownloadPage := CreateDownloadPage(SetupMessage(msgWizardPreparing), SetupMessage(msgPreparingDesc), nil);
end;

// Si falta WebView2 se descarga al pulsar «Instalar» (en una instalación silenciosa también se pasa por aquí)
procedure CurPageChanged(CurPageID: Integer);
begin
  SincronizarBotones;
  if CurPageID = wpFinished then
  begin
    BtnSiguiente.Width := Round(Round(WizardForm.NextButton.Width) * 1.5);
    BtnSiguiente.Left := WizardForm.NextButton.Left + WizardForm.NextButton.Width - BtnSiguiente.Width;
  end;
end;

function NextButtonClick(CurPageID: Integer): Boolean;
begin
  Result := True;
  if (CurPageID <> wpReady) or WebView2Installed then Exit;
  Log('Falta WebView2 Runtime: se descarga');
  DownloadPage.Clear;
  DownloadPage.Add(WebView2Url, WebView2File, '');
  DownloadPage.Show;
  try
    try
      DownloadPage.Download;
      WebView2Downloaded := True;
    except
      Log('No se pudo descargar WebView2: ' + GetExceptionMessage);   // se explica al instalar
    end;
  finally
    DownloadPage.Hide;
  end;
end;

procedure CurStepChanged(CurStep: TSetupStep);
var
  ResultCode: Integer;
begin
  if (CurStep <> ssInstall) or WebView2Installed then Exit;
  if WebView2Downloaded then
  begin
    WizardForm.StatusLabel.Caption := CustomMessage('WebView2Installing');
    // Sin permisos de administrador se instala solo para este usuario
    if Exec(ExpandConstant('{tmp}\') + WebView2File, '/silent /install', '', SW_HIDE, ewWaitUntilTerminated, ResultCode) then
      Log('Instalador de WebView2: código ' + IntToStr(ResultCode))
    else
      Log('No se pudo ejecutar el instalador de WebView2: ' + SysErrorMessage(ResultCode));
  end;
  // Nsound se instala igualmente; se explica cómo conseguir lo que falta
  if not WebView2Installed then
    SuppressibleMsgBox(CustomMessage('WebView2Missing'), mbInformation, MB_OK, IDOK);
end;
