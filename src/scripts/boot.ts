// Runs inline in <head>, before the page paints: marks that JavaScript runs,
// and applies the accessibility choices saved by the panel (prefs.ts), so a
// dark or high-contrast page never flashes light first. The docs' framework
// writes data-theme="dark" on <html>; with no saved theme that's taken off, so
// the system's theme applies. The CSP allows this script by its hash
// (src/plugins/swa-config.mjs). Keep it in one place: the docs use it too.
export const bootScript =
  "(function(){var d=document.documentElement,p={};d.classList.add('js');try{p=JSON.parse(localStorage.getItem('cm-prefs')||'{}')||{}}catch(e){}if(!p.theme)d.removeAttribute('data-theme');for(var k in p){if(/^(size|theme|contrast|spacing|font|motion)$/.test(k)&&/^[a-z0-9.]+$/.test(p[k]))d.setAttribute('data-'+k,p[k])}})()";
