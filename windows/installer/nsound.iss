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
spanish.WelcomeLabel2=Se instalará [name/ver] en tu equipo.%n%nMúsica y vídeos sin cuentas ni suscripciones, con el ecualizador y la reproducción en segundo plano.%n%nNo hace falta ser administrador y tu biblioteca no se borra al actualizar. Pulsa Siguiente para continuar.
spanish.ClickNext=Pulsa Siguiente para continuar o Cancelar para salir de la instalación.
spanish.ClickInstall=Pulsa Instalar para continuar, o Atrás si quieres revisar o cambiar algo.
spanish.FinishedHeadingLabel=Nsound está listo
spanish.FinishedLabel=Ya puedes abrir Nsound. Se actualizará solo cuando haya una versión nueva.
english.WelcomeLabel1=Welcome to Nsound
english.WelcomeLabel2=This will install [name/ver] on your computer.%n%nMusic and videos with no accounts or subscriptions, with the equalizer and background playback.%n%nNo administrator rights needed, and your library is kept when you update. Click Next to continue.
english.FinishedHeadingLabel=Nsound is ready
english.FinishedLabel=You can open Nsound now. It will update itself when a new version is out.

[CustomMessages]
spanish.WebView2Installing=Instalando Microsoft Edge WebView2 (lo necesita Nsound)…
english.WebView2Installing=Installing Microsoft Edge WebView2 (required by Nsound)…
spanish.WebView2Missing=Nsound necesita el componente gratuito «Microsoft Edge WebView2 Runtime» y no se ha podido instalar.%n%nDescárgalo en https://developer.microsoft.com/microsoft-edge/webview2/ (Evergreen Bootstrapper), instálalo y vuelve a abrir Nsound.
english.WebView2Missing=Nsound needs the free "Microsoft Edge WebView2 Runtime" and it could not be installed.%n%nGet it at https://developer.microsoft.com/microsoft-edge/webview2/ (Evergreen Bootstrapper), install it and open Nsound again.
spanish.NewsTitle=Novedades de Nsound
spanish.NewsDesc=Lo más nuevo, antes de instalar
spanish.News1H=Estilos que se adaptan
spanish.News1=Colores claros u oscuros según tu equipo, con el nuevo estilo Azul, y el logo que cambia con ellos.
spanish.News2H=Álbumes y radios con lista
spanish.News2=Abre un álbum o una radio y elige tú la canción, o ponlo todo en aleatorio.
spanish.News3H=Cola con fotos y menú
spanish.News3=Cada canción con su portada y opciones: reproducir ahora, a continuación, subir, bajar o quitar.
spanish.News4H=Y como siempre
spanish.News4=Sin cuentas ni suscripciones, con ecualizador, letras sincronizadas y reproducción en segundo plano.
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
english.News3=Every song with its cover and options: play now, play next, move up, move down or remove.
english.News4H=And as always
english.News4=No accounts or subscriptions, with equalizer, synced lyrics and background playback.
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

const
  NeonFondo = $1C1014;     // #14101C (los colores van en orden BGR)
  NeonTexto = $F5F0EE;
  NeonSuave = $D6C4BC;
  NeonRojo = $4D2AFF;      // #FF2A4D
  NeonAzul = $F6823B;      // #3B82F6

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
  WizardForm.DirEdit.Color := $301A22;
  WizardForm.DirEdit.Font.Color := NeonTexto;
  WizardForm.TasksList.Color := NeonFondo;
  WizardForm.TasksList.Font.Color := NeonTexto;
  WizardForm.RunList.Color := NeonFondo;
  WizardForm.RunList.Font.Color := NeonTexto;
  WizardForm.ReadyMemo.Color := $301A22;
  WizardForm.ReadyMemo.Font.Color := NeonTexto;
end;

var
  AdHead, AdBody: TNewStaticText;
  AdShown: Integer;

procedure Etiqueta(Page: TWizardPage; Top: Integer; const Head, Body: String);
var
  H, B: TNewStaticText;
begin
  H := TNewStaticText.Create(Page);
  H.Parent := Page.Surface;
  H.Left := 0; H.Top := Top; H.Width := Page.SurfaceWidth;
  H.Caption := Head;
  H.Font.Style := [fsBold]; H.Font.Size := 11; H.Font.Color := NeonRojo;
  B := TNewStaticText.Create(Page);
  B.Parent := Page.Surface;
  B.Left := 0; B.Top := Top + 22; B.Width := Page.SurfaceWidth;
  B.AutoSize := False; B.WordWrap := True; B.Height := 34;
  B.Caption := Body;
  B.Font.Color := NeonSuave;
end;

procedure CrearNovedades;
var
  Page: TWizardPage;
begin
  Page := CreateCustomPage(wpWelcome, CustomMessage('NewsTitle'), CustomMessage('NewsDesc'));
  Page.Surface.Color := NeonFondo;
  Etiqueta(Page, 0, CustomMessage('News1H'), CustomMessage('News1'));
  Etiqueta(Page, 70, CustomMessage('News2H'), CustomMessage('News2'));
  Etiqueta(Page, 140, CustomMessage('News3H'), CustomMessage('News3'));
  Etiqueta(Page, 210, CustomMessage('News4H'), CustomMessage('News4'));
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
  TemaNeon;
  CrearNovedades;
  CrearAnuncios;
  DownloadPage := CreateDownloadPage(SetupMessage(msgWizardPreparing), SetupMessage(msgPreparingDesc), nil);
end;

// Si falta WebView2 se descarga al pulsar «Instalar» (en una instalación silenciosa también se pasa por aquí)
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
