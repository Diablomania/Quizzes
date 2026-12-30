export const THEME_KEY = "theme";

/**
 * Runs in <head> before anything is painted, so a dark page never flashes white.
 * Without a saved choice the site follows the system setting.
 */
export const EARLY_SCRIPT = `(function(d,t,m){
try{t=localStorage.getItem("${THEME_KEY}")}catch(e){}
if(t!=="dark"&&t!=="light")t=matchMedia("(prefers-color-scheme: dark)").matches?"dark":"light";
d.dataset.theme=t;
if(m=document.cookie.match(/(?:^|; )lang=(\\w+)/))d.lang=m[1];
})(document.documentElement)`;
