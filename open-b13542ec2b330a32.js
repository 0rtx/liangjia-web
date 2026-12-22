'use strict';
(() => {
  const form=document.querySelector('form'),input=form.elements.code;
  const status=document.querySelector('[role=status]'),button=form.querySelector('button');
  const base=new URL('./',location.href);
  const pending=new URLSearchParams(location.hash.slice(1)).get('join');
  if(pending) history.replaceState(null,'',base.pathname);
  if(window.top!==window.self || !crypto.subtle || typeof DecompressionStream==='undefined') {
    form.hidden=true;
    document.querySelector('footer').textContent='请在新版 Safari、Chrome 或 Edge 浏览器中直接打开网站。';
    return;
  }
  const id='lq-tab:'+base.pathname;
  const forget=()=>{try {sessionStorage.removeItem(id);} catch {}};
  window.lockWorkspace=()=>{
    forget();
    location.replace(new URL('?login',base).href);
  };
  const startPath=['#board','#limitup','#cases','#watchlist','#validation','#demo'].includes(location.hash)?location.hash:'#board';
  let download;
  async function readPackage() {
    const url=new URL(document.querySelector('meta[name=release]').content,base);
    const response=await fetch(url,{credentials:'omit',signal:AbortSignal.timeout(45000)});
    if(!response.ok) throw Error('download');
    const bytes=new Uint8Array(await response.arrayBuffer());
    if(bytes.length<1000 || new TextDecoder().decode(bytes.subarray(0,4))!=='LQ01') throw Error('download');
    return bytes;
  }
  async function run(data) {
    const {body,css,script,images,db}=data;
    const icon=document.createElement('link');
    icon.rel='icon';icon.href=images['./public/strategy.png'];
    const styles=document.createElement('style');
    styles.textContent=css;
    document.head.querySelector('style')?.remove();
    document.head.append(icon,styles);
    const template=document.createElement('template');
    template.innerHTML=body;
    for (const el of template.content.querySelectorAll('img[src]')) {
      const src=images[el.getAttribute('src')];
      if(src) el.src=src;
    }
    window.exampleImages=images;
    Object.assign(window,db);
    for(const name of ['taiji-v-reversal.png','hainan-base.png']) {
      images['./public/cases/'+name]=images['./public/cases/demo-'+name];
    }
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
      if(!document.querySelector('.remote-exit')) throw Error('init');
    } finally { URL.revokeObjectURL(src); }
  }
  async function open(code,saved) {
    if(button.disabled) return;
    if (!saved && !/^\d{16}$/.test(code)) {
      status.textContent='请输入完整的 16 位访问码。';
      return;
    }
    button.disabled=true;
    status.textContent='正在加载行情工作区…';
    let phase='download';
    try {
      const bytes=await (download ||= readPackage());
      phase='key';
      const salt=bytes.subarray(4,20),iv=bytes.subarray(20,32);
      let raw;
      if(saved) raw=Uint8Array.from(atob(saved),c=>c.charCodeAt(0));
      else {
        const password=await crypto.subtle.importKey('raw',new TextEncoder().encode(code),'PBKDF2',false,['deriveBits']);
        raw=new Uint8Array(await crypto.subtle.deriveBits({name:'PBKDF2',salt,iterations:600000,hash:'SHA-256'},password,256));
      }
      const key=await crypto.subtle.importKey('raw',raw,'AES-GCM',false,['decrypt']);
      const clear=await crypto.subtle.decrypt({name:'AES-GCM',iv},key,bytes.subarray(32));
      input.value='';
      phase='unpack';
      status.textContent='正在打开盘中盯板…';
      const stream=new Blob([clear]).stream().pipeThrough(new DecompressionStream('gzip'));
      const pack=await new Response(stream).json();
      try {sessionStorage.setItem(id,JSON.stringify({key:btoa(String.fromCharCode(...raw)),expire:Date.now()+12*3600000}));}catch{}
      raw.fill(0);
      await run(pack);
    } catch {
      forget();
      if(phase==='download') download=null;
      if(!status.isConnected) {
        document.body.textContent='工作区未能正常启动，请刷新页面重试。';
        return;
      }
      status.textContent=phase==='key'?(saved?'请重新输入访问码。':'访问码有误，请核对后重试。'):
        phase==='download'?'工作区下载失败，请检查网络后重试。':'加载失败，请在新版浏览器中重试。';
      button.disabled=false;
    }
  }
  form.addEventListener('submit',e=>{e.preventDefault();open(input.value.replace(/\s/g,''));});
  if (pending) open(pending);
  else if (location.search==='?login') {forget();history.replaceState(null,'',base.pathname);}
  else {
    try {
      const saved=JSON.parse(sessionStorage.getItem(id));
      if(saved?.expire>Date.now()) open('',saved.key);
    } catch {}
  }
})();
