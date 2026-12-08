/* Anti-clickjacking: el panel no se muestra dentro de un iframe. */
if (window.top !== window.self) { document.documentElement.textContent = ''; } else { document.documentElement.style.visibility = 'visible'; }
