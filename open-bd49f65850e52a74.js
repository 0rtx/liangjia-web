'use strict';
(() => {
  const base=new URL('./',location.href);
  const status=document.querySelector('[role=status]');
  const retry=document.querySelector('.retry');
  const startPath=['#board','#limitup','#support','#cases','#watchlist','#validation','#demo']
    .includes(location.hash)?location.hash:'#board';
  async function open() {
    retry.hidden=true;
    status.textContent='正在打开行情工作区…';
    const asset=new URL(document.querySelector('meta[name=release]').content,base);
    const response=await fetch(asset,{credentials:'omit',cache:'no-store',signal:AbortSignal.timeout(45000)});
    if(!response.ok) throw Error('download');
    const pack=await new Response(response.body.pipeThrough(new DecompressionStream('gzip'))).json();
    const {body,css,script,images,db}=pack;
    const icon=document.createElement('link');
    icon.rel='icon';
    icon.href=images['./public/strategy.png'];
    const styles=document.createElement('style');
    styles.textContent=css;
    document.head.querySelector('style')?.remove();
    document.head.append(icon,styles);
    const template=document.createElement('template');
    template.innerHTML=body;
    for(const image of template.content.querySelectorAll('img[src]')) {
      const src=images[image.getAttribute('src')];
      if(src) image.src=src;
    }
    window.exampleImages=images;
    Object.assign(window,db);
    for(const name of ['taiji-v-reversal.png','hainan-base.png'])
      images['./public/cases/'+name]=images['./public/cases/demo-'+name];
    history.replaceState(null,'',base.pathname+startPath);
    document.body.replaceChildren(template.content);
    const src=URL.createObjectURL(new Blob([script],{type:'text/javascript'}));
    try {
      await new Promise((resolve,reject)=>{
        const app=document.createElement('script');
        app.onload=resolve;
        app.onerror=reject;
        app.src=src;
        document.body.append(app);
      });
      if(!document.querySelector('#view-board')) throw Error('init');
    } finally {URL.revokeObjectURL(src);}
  }
  open().catch(()=>{
    status.textContent='行情工作区暂时无法打开。';
    retry.hidden=false;
    retry.querySelector?.('button')?.addEventListener('click',open);
    if(!retry.querySelector('button')) {
      const button=document.createElement('button');
      button.textContent='重新连接';
      button.addEventListener('click',open);
      retry.append(button);
    }
  });
})();
