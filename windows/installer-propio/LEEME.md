# Instalador propio de Nsound

Alternativa al instalador de Inno Setup (`windows/installer/`). Un solo `.exe` con el paquete de la app dentro:
ventana redonda y animada, un botón, modo claro/oscuro según Windows y textos en español e inglés.

- Se instala para el usuario actual (sin administrador) en `%LOCALAPPDATA%\Programs\Nsound`, la misma carpeta que usa el de Inno,
  así que uno se puede instalar encima del otro. Usa la misma entrada de «Aplicaciones instaladas».
- Si falta Microsoft Edge WebView2 lo descarga e instala; si no puede, lo avisa al terminar.
- Primera vez: accesos en el menú Inicio y en el escritorio. Al actualizar, el del escritorio no se vuelve a crear.
- Desinstalar: `desinstalar.ps1` (queda en la carpeta de la app y lo llama «Aplicaciones instaladas»). No borra la biblioteca (`%LOCALAPPDATA%\LibreStream`).
- Opciones: `/SILENT` o `/VERYSILENT` (sin ventana), `/RELAUNCH=1` (abre Nsound al terminar), `/DEMO` (simula), `/DIR=carpeta`
  (solo copia los archivos a esa carpeta, sin accesos ni entrada de desinstalación; sirve para probar).
- Está hecho con .NET Framework 4.7.2, que ya viene con Windows 10 1809 o posterior: no hace falta instalar nada. Un mismo `.exe` vale para x64 y arm64
  (cambia el paquete de dentro).

## Compilar

```powershell
# paquete = zip con el contenido de la carpeta app\ del paquete de Windows
dotnet publish windows/installer-propio -c Release -p:Payload=C:\ruta\payload.zip -p:AppVersion=0.8.0-beta.20 -o out/propio
```

Sin `-p:Payload` sale una versión de demostración que no instala nada. En GitHub Actions lo genera el paso «Crear instalador propio»
de `build-windows.yml` (artefacto `Nsound-instalador-propio-<arch>`, no se sube a la Release y no puede romper la compilación).

## Pendiente

El instalador oficial sigue siendo el de Inno Setup (la actualización automática de la app busca `...-setup.exe`). Este no la sustituye hasta que se pruebe una
actualización real desde la app y en una máquina limpia.
