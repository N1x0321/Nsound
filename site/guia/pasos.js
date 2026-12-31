/* Pasos de instalación por aparato. Son los mismos que en la página de descargas (site/index.html): si cambian allí, cámbialos aquí.
   t = título · s = explicación · scr = lo que se ve en la pantalla · on = se hace en otro aparato (Sideloadly va en el ordenador) */

export const APARATOS = {
  ios: { n: 'iPhone', modelo: 'iphone', fondo: 'hq', color: '#ff4d62', que: 'Un ordenador con Windows o Mac, el cable y tu Apple ID.' },
  and: { n: 'Android', modelo: 'galaxy', fondo: 'medallo', color: '#35e07a', que: 'Android 7 o superior. Los nombres cambian un poco según la marca; aquí ves un Samsung.' },
  win: { n: 'Windows', modelo: 'nitro', fondo: 'tokyo', color: '#ff5fd2', que: 'Windows 10 u 11. No pide permisos de administrador.' },
  mac: { n: 'Mac', modelo: 'macbook', fondo: 'mansion', color: '#f3c04a', que: 'macOS 11 o superior.' },
};

const WEB = 'github.com/N1x0321/Nsound/releases';

/** `v` es la versión publicada, por ejemplo «0.8.0-beta.26». */
export function pasos(v) {
  const f = (fin) => `Nsound-${v}-${fin}`, h = `${v.replace('-', ' ')}|Última versión`;
  return {
    ios: [
      { on: 'win', t: 'Descarga el archivo .ipa', s: 'Hazlo en el ordenador. Es el que termina en «unsigned.ipa».', scr: { k: 'web', url: WEB, h, rows: [[f('unsigned.ipa'), 'iPhone', 1], [f('android.apk'), 'Android'], [f('windows-x64-setup.exe'), 'Windows']] } },
      { on: 'win', t: 'Instala Sideloadly', s: 'Está en sideloadly.io. En Windows necesita iTunes e iCloud descargados de la web de Apple, no de la Microsoft Store.', scr: { k: 'web', url: 'sideloadly.io', h: 'Sideloadly|Instala apps en tu iPhone desde el ordenador', rows: [['Sideloadly para Windows', 'Gratis', 1], ['Sideloadly para Mac', 'Gratis']] } },
      { t: 'Conecta el iPhone y pulsa «Confiar»', s: 'Usa el cable y desbloquea el iPhone para que salga el aviso.', scr: { k: 'dlg', b: '¿Confiar en este ordenador?', p: 'Tus ajustes y datos serán accesibles desde este ordenador cuando esté conectado.', bt: [['Confiar', 1], ['No confiar']] } },
      { t: 'Escribe el código del iPhone', s: 'Es el mismo con el que lo desbloqueas.', scr: { k: 'pin', b: 'Introduce el código', p: 'Para confiar en este ordenador' } },
      { on: 'win', t: 'Arrastra el .ipa y pulsa Start', s: 'Comprueba que arriba sale tu iPhone y escribe tu Apple ID. Te pedirá la contraseña.', scr: { k: 'sl', ipa: f('unsigned.ipa') } },
      { t: 'Permite el inicio de sesión', s: 'Apple avisa en el iPhone y te da un código de 6 números. Escríbelo en Sideloadly.', scr: { k: 'dlg', b: 'Inicio de sesión del ID de Apple solicitado', p: 'Se está usando tu ID de Apple para iniciar sesión en un dispositivo nuevo.', bt: [['No permitir'], ['Permitir', 1]] } },
      { t: 'Entra en tu perfil', s: 'Ajustes → General → VPN y gestión de dispositivos. Toca el que lleva tu Apple ID.', scr: { k: 'list', h: 'VPN y gestión de dispositivos', r: [['Apple Development: tu@correo.com', 'App del desarrollador', 1]] } },
      { t: 'Pulsa «Confiar»', s: 'Así el iPhone deja abrir la app.', scr: { k: 'dlg', b: '¿Confiar en las apps de «tu@correo.com»?', p: 'Las apps de este desarrollador se podrán usar en tu iPhone.', bt: [['Cancelar'], ['Confiar', 1]] } },
      { t: 'Activa el Modo desarrollador', s: 'Ajustes → Privacidad y seguridad, abajo del todo. Hace falta en iOS 16 o posterior.', scr: { k: 'list', h: 'Modo desarrollador', r: [['Modo desarrollador', '', 1, 1]], n: 'Al activarlo, el iPhone te pedirá reiniciar.' } },
      { t: 'Reinicia el iPhone', s: 'Al encenderse preguntará si quieres activarlo: pulsa «Activar» y escribe tu código.', scr: { k: 'dlg', b: '¿Reiniciar para activar el modo desarrollador?', p: 'Hace falta reiniciar para aplicar el cambio.', bt: [['Reiniciar', 1], ['Cancelar']] } },
      { t: 'Abre Nsound', s: 'Ya está en tu pantalla de inicio.', scr: { k: 'home' } },
      { fin: 1, t: 'Listo: dale al play', s: 'Busca una canción y a escuchar, sin cuenta. Con un Apple ID gratis la app caduca a los 7 días: repite los pasos o usa SideStore para que se renueve sola.', scr: { k: 'app' } },
    ],
    and: [
      { t: 'Descarga el archivo .apk', s: 'Ábrelo desde el navegador del móvil.', scr: { k: 'pweb', url: WEB, h: v.replace('-', ' '), rows: [[f('android.apk'), 'Android', 1], [f('unsigned.ipa'), 'iPhone'], [f('windows-x64-setup.exe'), 'Windows']] } },
      { t: 'Pulsa «Conservar»', s: 'Chrome avisa de esto con todos los .apk. Es normal.', scr: { k: 'dlg', b: 'Puede que este archivo dañe tu dispositivo', p: `¿Quieres conservar ${f('android.apk')} de todos modos?`, bt: [['Cancelar'], ['Conservar', 1]] } },
      { t: 'Abre la descarga', s: 'Toca el aviso. También está en Mis archivos → Descargas.', scr: { k: 'notif', app: 'Chrome', b: f('android.apk'), p: 'Descarga completada' } },
      { t: 'Pulsa «Ajustes»', s: 'La primera vez, el móvil no deja instalar desde el navegador.', scr: { k: 'dlg', b: 'Instalación bloqueada', p: 'Por seguridad, tu teléfono no puede instalar apps desconocidas de esta fuente.', bt: [['Cancelar'], ['Ajustes', 1]] } },
      { t: 'Activa «Permitir de esta fuente»', s: 'Solo para el navegador. Puedes quitarlo cuando termines.', scr: { k: 'list', h: 'Instalar apps desconocidas', r: [['Chrome', 'Navegador'], ['Permitir de esta fuente', '', 1, 1]] } },
      { t: 'Si tienes Auto Blocker, desactívalo', s: 'Solo en algunos Samsung: Ajustes → Seguridad y privacidad → Auto Blocker. Vuelve a activarlo al terminar. Si no lo tienes, pasa al siguiente.', scr: { k: 'list', h: 'Auto Blocker', r: [['Desactivar Auto Blocker', 'Bloquea las apps que no vienen de una tienda', 1, 1]] } },
      { t: 'Si avisa Play Protect, «Más detalles»', s: 'Sale porque la app no está en Play Store. Si no te aparece, sigue adelante.', scr: { k: 'dlg', b: 'App bloqueada por Play Protect', p: 'Play Protect no reconoce al desarrollador de esta app.', bt: [['Aceptar'], ['Más detalles', 1]] } },
      { t: 'Pulsa «Instalar de todos modos»', s: 'Algunos móviles te piden el PIN o la huella.', scr: { k: 'dlg', b: 'App bloqueada por Play Protect', p: 'Las apps de desarrolladores desconocidos a veces no son seguras.', bt: [['Aceptar'], ['Instalar de todos modos', 1]] } },
      { t: 'Pulsa «Instalar»', s: 'Si ya la tenías, se actualiza y conserva tu biblioteca.', scr: { k: 'dlg', b: 'Nsound', p: '¿Quieres instalar esta app?', bt: [['Cancelar'], ['Instalar', 1]] } },
      { t: 'Pulsa «Abrir»', s: 'Tarda unos segundos en instalarse.', scr: { k: 'dlg', b: 'Nsound', p: 'App instalada.', bt: [['Hecho'], ['Abrir', 1]] } },
      { t: 'Permite las notificaciones', s: 'Son el control de la música en la pantalla de bloqueo.', scr: { k: 'dlg', b: '¿Permitir que Nsound te envíe notificaciones?', p: 'Las usa para mostrar el reproductor con la pantalla apagada.', bt: [['No permitir'], ['Permitir', 1]] } },
      { t: 'Batería: «Sin restricciones»', s: 'Ajustes → Aplicaciones → Nsound → Batería. Así no se corta con la pantalla apagada.', scr: { k: 'list', h: 'Batería', r: [['Sin restricciones', 'Permite usar la batería en segundo plano', 1], ['Optimizada', 'Recomendado'], ['Restringida', '']] } },
      { fin: 1, t: 'Listo: dale al play', s: 'Busca una canción y a escuchar, sin cuenta. Cuando haya versión nueva, la app te avisa.', scr: { k: 'app' } },
    ],
    win: [
      { t: 'Descarga el instalador', s: 'El que termina en «windows-x64-setup.exe» sirve para casi todos los ordenadores.', scr: { k: 'web', url: WEB, h, rows: [[f('windows-x64-setup.exe'), 'Windows', 1], [f('android.apk'), 'Android'], [f('unsigned.ipa'), 'iPhone']] } },
      { t: 'Pulsa «Conservar»', s: 'Edge y Chrome avisan porque el archivo es nuevo y poca gente lo ha descargado.', scr: { k: 'baja', url: WEB, h, rows: [[f('windows-x64-setup.exe'), 'Windows']], p: `${f('windows-x64-setup.exe')} no se descarga habitualmente. Asegúrate de que confías en él antes de abrirlo.`, bt: ['Eliminar', 'Conservar'] } },
      { t: 'Pulsa «Más información»', s: 'Windows avisa porque la app no está firmada. Solo pasa la primera vez.', scr: { k: 'smart', p: 'SmartScreen de Microsoft Defender impidió el inicio de una aplicación desconocida. Si ejecuta esta aplicación, podría poner en riesgo su PC.' } },
      { t: 'Pulsa «Ejecutar de todas formas»', s: 'El botón aparece al abrir la información.', scr: { k: 'smart', fin: f('windows-x64-setup.exe'), p: 'SmartScreen de Microsoft Defender impidió el inicio de una aplicación desconocida. Si ejecuta esta aplicación, podría poner en riesgo su PC.' } },
      { t: 'Pulsa «Instalar»', s: 'Se instala solo para tu usuario.', scr: { k: 'inst', b: 'Instalar Nsound', p: 'Se instalará para tu usuario y se creará un acceso directo.', bt: 'Instalar' } },
      { t: 'Pulsa «Abrir Nsound»', s: 'Cuando termine de copiar los archivos.', scr: { k: 'inst', b: 'Nsound está listo', p: 'Ya puedes abrirlo desde aquí o desde el menú Inicio.', bt: 'Abrir Nsound' } },
      { t: 'Más adelante: «Actualizar ahora»', s: 'Cuando salga una versión nueva verás este aviso en la app. Tu biblioteca se conserva.', scr: { k: 'desk' } },
      { fin: 1, t: 'Listo: dale al play', s: 'Busca una canción o un vídeo. No hace falta cuenta.', scr: { k: 'play' } },
    ],
    mac: [
      { t: 'Mira qué chip tiene tu Mac', s: 'Menú Apple → Acerca de este Mac. Si pone «Chip Apple», necesitas el archivo arm64. Si pone «Intel», el x64.', scr: { k: 'dlg', b: 'Acerca de este Mac', p: 'Chip: Apple · Descarga el archivo arm64', bt: [['Entendido', 1]] } },
      { t: 'Descarga el archivo .dmg', s: 'Elige el de tu chip.', scr: { k: 'web', url: WEB, h, rows: [[f('macos-arm64.dmg'), 'Mac con chip Apple', 1], [f('macos-x64.dmg'), 'Mac con Intel']] } },
      { t: 'Arrastra Nsound a Aplicaciones', s: 'Abre el .dmg y mueve el icono a la carpeta.', scr: { k: 'dmg' } },
      { t: 'Ábrela y pulsa «Hecho»', s: 'macOS la bloquea la primera vez: la app no lleva el certificado de pago de Apple.', scr: { k: 'dlg', b: 'No se ha abierto «Nsound»', p: 'Apple no ha podido comprobar que «Nsound» esté libre de software malicioso.', bt: [['Hecho', 1], ['Mover a la papelera']] } },
      { t: 'Pulsa «Abrir igualmente»', s: 'Ajustes del Sistema → Privacidad y seguridad. En macOS 14 o anterior: clic derecho sobre Nsound → Abrir.', scr: { k: 'sys' } },
      { t: 'Confirma con «Abrir igualmente»', s: 'Te pedirá la contraseña o Touch ID. Solo pasa la primera vez.', scr: { k: 'dlg', b: '¿Abrir «Nsound»?', p: 'Apple no puede verificar que esta app esté libre de software malicioso.', bt: [['Abrir igualmente', 1], ['Cancelar']] } },
      { t: 'Solo si dice que «está dañado»', s: 'Abre Terminal y ejecuta: xattr -cr /Applications/Nsound.app. Si no te sale ese aviso, sigue adelante.', scr: { k: 'term' } },
      { fin: 1, t: 'Listo: dale al play', s: 'Busca una canción o un vídeo, sin cuenta. Cerrar la ventana no para la música: para salir, Cmd + Q.', scr: { k: 'play' } },
    ],
  };
}
