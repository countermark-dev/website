// Runs inline in <head>, before the page paints: marks that JavaScript runs,
// and applies the settings saved by the accessibility panel (prefs.ts), so a
// page never flashes the wrong theme or size first. The site opens light,
// whatever the system's setting: the docs' framework writes data-theme="dark"
// on <html>, and that's replaced with "light" unless the visitor chose Dark or
// "Match my system" in the panel. The CSP allows this script by its hash
// (src/plugins/swa-config.mjs). Keep it in one place: the docs use it too.
// The key list must match KEYS in prefs.ts.
export const bootScript =
  "(function(){var d=document.documentElement,p={};d.classList.add('js');try{p=JSON.parse(localStorage.getItem('cm-prefs')||'{}')||{}}catch(e){}d.setAttribute('data-theme','light');for(var k in p){if(/^(theme|contrast|size|mono|sat|leading|tracking|words|font|align|guide|links|focus|cursor|outline|motion)$/.test(k)&&/^[a-z0-9.]+$/.test(p[k]))d.setAttribute('data-'+k,p[k])}})()";
