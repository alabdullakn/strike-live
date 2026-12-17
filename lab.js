(()=>{
  const page=document.currentScript.dataset.page;
  const base=page==='impact'?'../':'';
  const paths={
    practice:'M12 2v5m0 10v5M2 12h5m10 0h5 M20 12a8 8 0 1 1-16 0 8 8 0 1 1 16 0 M13 12a1 1 0 1 1-2 0 1 1 0 1 1 2 0',
    impact:'M5 3H3v5m16-5h2v5M3 16v5h5m13-5v5h-5 M3 3h5m8 0h5 M17 12a5 5 0 1 1-10 0 5 5 0 1 1 10 0',
    review:'M3 6q0-2 2-2h14q2 0 2 2v12q0 2-2 2H5q-2 0-2-2z M10 9v6l5-3z',
    install:'M4 15v5h16v-5 M12 3v12m-5-5 5 5 5-5'
  };
  const icon=name=>`<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="${paths[name]}"/></svg>`;
  const links=[['practice','Practice','index.html'],['impact','Impact studio','studio/index.html'],['review','Video review','review.html']];
  const bar=document.createElement('div');
  bar.className='lab-bar';
  bar.innerHTML=`<div class="lab-inner">
    <a class="lab-logo" aria-label="Strike Lab home" href="${base}index.html"><img src="${base}icon.svg" alt="">STRIKE<span>LAB</span></a>
    <nav aria-label="Strike Lab">${links.map(([id,title,url])=>`<a ${page===id?'aria-current="page"':''} href="${base+url}">${icon(id)}${title}</a>`).join('')}</nav>
    <button id="installLab">${icon('install')}Install app</button>
  </div>`;
  document.body.prepend(bar);
  bar.querySelector('[aria-current]').addEventListener('click',event=>{event.preventDefault();window.scrollTo(0,0)});
  const install=bar.querySelector('button');
  const help=document.createElement('dialog');
  help.id='labHelp';
  help.innerHTML='<form method="dialog"><button aria-label="Close install help">×</button></form><h2>Install Strike Lab</h2><p>Open the app from your home screen or desktop.</p><div id="labSteps"></div>';
  document.body.append(help);
  const installed=()=>matchMedia('(display-mode: standalone)').matches||navigator.standalone;
  install.hidden=!!installed();
  let prompt;
  window.addEventListener('beforeinstallprompt',e=>{e.preventDefault();prompt=e});
  window.addEventListener('appinstalled',()=>{install.hidden=true;help.close()});
  install.onclick=async()=>{
    if(prompt){const event=prompt;prompt=null;await event.prompt();return}
    const local=location.protocol==='file:';
    help.querySelector('#labSteps').innerHTML=local?
    '<b>Windows</b><p>Keep the extracted folder together. Right-click the Strike Lab launcher and choose Show more options → Send to → Desktop (create shortcut).</p>':
    '<b>iPhone or iPad</b><p>Open this page in Safari. Tap Share, then Add to Home Screen and Add.</p><b>Android</b><p>In Chrome, open the menu and choose Add to Home screen.</p><b>Windows</b><p>In Edge, open the menu and choose Apps → Install this site as an app. In Chrome, look for the install icon in the address bar.</p>';
    help.showModal();
  };
  if('serviceWorker' in navigator&&/^https?:$/.test(location.protocol)){
    navigator.serviceWorker.register(base+'sw.js').catch(()=>{});
  }
})();
