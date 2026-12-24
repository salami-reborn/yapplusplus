(() => {
  'use strict';
  const KEY = 'yapplus.quickreply.templates.v1';
  const SELECTOR = '.composer textarea, .composer-box textarea, textarea.msg-input';
  const defaults = [
    {name:'Welcome', category:'General', text:'Welcome to the server!'},
    {name:'Reminder', category:'Moderation', text:'Please keep the conversation respectful and follow the community guidelines.'},
    {name:'Report response', category:'Moderation', text:'Thanks for reporting this. We will look into it.'}
  ];
  const el = (tag, text) => { const n = document.createElement(tag); if (text !== undefined) n.textContent = text; return n; };
  const button = (text, action) => { const n = el('button', text); n.type = 'button'; n.addEventListener('click', action); return n; };
  const field = (tag, label, value = '') => { const n = el(tag); n.setAttribute('aria-label', label); n.placeholder = label; n.value = value; return n; };
  const plugin = {
    id:'quickreply', name:'Quick Reply', description:'Save, search and insert reusable replies. Alt+Shift+R opens your templates.',
    start(ctx) {
      if (this.root) return;
      let templates;
      try { const raw = localStorage.getItem(KEY); templates = raw === null ? defaults.map(x=>({...x})) : JSON.parse(raw); if (!Array.isArray(templates)) throw Error(); templates = templates.filter(x=>x && typeof x.name==='string' && typeof x.category==='string' && typeof x.text==='string'); } catch { templates = defaults.map(x=>({...x})); }
      const root = this.root = el('div'); root.id='yp-quickreply';
      const style = this.style = el('style'); style.textContent = `
      #yp-quickreply{position:fixed;right:18px;bottom:90px;z-index:10000;color:var(--text-normal,#dbdee1);font:14px system-ui;}
      #yp-quickreply button,#yp-quickreply input,#yp-quickreply textarea,#yp-quickreply select{font:inherit;color:inherit;background:var(--background-secondary,#2b2d31);border:1px solid var(--background-modifier-accent,#555);border-radius:7px;padding:8px;box-sizing:border-box;}
      #yp-quickreply button{cursor:pointer} #yp-quickreply button:hover{background:var(--bg-modifier-hover,#45474f)}
      #yp-quickreply button:focus-visible,#yp-quickreply input:focus-visible,#yp-quickreply textarea:focus-visible{outline:2px solid #a99afc;outline-offset:2px}
      #yp-quickreply .qr-panel{width:min(340px,calc(100vw - 36px));max-height:65vh;overflow:auto;background:var(--background-primary,#313338);border:1px solid #555;border-radius:12px;padding:12px;box-shadow:0 8px 30px #0006;}
      #yp-quickreply .qr-row{display:flex;gap:6px;align-items:center;flex-wrap:wrap;margin:6px 0} #yp-quickreply .qr-item{border-bottom:1px solid #7774;padding:8px 0;overflow-wrap:anywhere} #yp-quickreply input,#yp-quickreply textarea,#yp-quickreply select{width:100%;margin:4px 0} #yp-quickreply textarea{min-height:90px;resize:vertical} #yp-quickreply p{margin:4px 0;white-space:pre-wrap} #yp-quickreply [hidden]{display:none!important}`;
      document.head.append(style); document.body.append(root);
      const panel = el('section'); panel.className='qr-panel'; panel.hidden=true; panel.setAttribute('aria-label','Quick Reply templates');
      const launcher = button('Quick Reply',()=>toggle()); launcher.setAttribute('aria-expanded','false'); root.append(launcher,panel);
      const heading=el('div'); heading.className='qr-row'; heading.append(el('strong','Quick Reply'),button('Close',()=>toggle(false))); panel.append(heading);
      const search=field('input','Search replies'); search.type='search'; const category=field('select','Filter category'); const list=el('div'); const status=el('p'); status.setAttribute('role','status');
      const editor=el('div'); editor.hidden=true; const name=field('input','Template name'), group=field('input','Category'), body=field('textarea','Reply text'); name.maxLength=80; group.maxLength=60; body.maxLength=4000;
      let editing=-1;
      const save = next => { try {localStorage.setItem(KEY,JSON.stringify(next)); templates=next; return true;} catch {status.textContent='Could not save templates. Local storage may be full.';return false;} };
      const openEditor=i=>{editing=i; const t=templates[i]||{name:'',category:'General',text:''}; name.value=t.name;group.value=t.category;body.value=t.text;editor.hidden=false;name.focus();};
      const insert=text=>{
        const composer=[...document.querySelectorAll(SELECTOR)].find(n=>n.getClientRects().length && !n.disabled && !n.readOnly);
        if(!composer){status.textContent='Open a chat before inserting a reply.';return;}
        const start=composer.selectionStart??composer.value.length,end=composer.selectionEnd??start;
        const value=composer.value.slice(0,start)+text+composer.value.slice(end);
        if(composer.maxLength>=0 && value.length>composer.maxLength){status.textContent='Reply would exceed the message length limit.';return;}
        Object.getOwnPropertyDescriptor(HTMLTextAreaElement.prototype,'value').set.call(composer,value);
        composer.dispatchEvent(new Event('input',{bubbles:true})); toggle(false,false);composer.focus();composer.setSelectionRange(start+text.length,start+text.length);
      };
      const render=()=>{
        const selected=category.value;category.replaceChildren();for(const c of ['',...new Set(templates.map(t=>t.category))]){const o=el('option',c||'All categories');o.value=c;category.append(o);}category.value=[...category.options].some(o=>o.value===selected)?selected:'';
        list.replaceChildren();const q=search.value.toLowerCase();
        templates.forEach((t,i)=>{if(category.value&&t.category!==category.value)return;if(![t.name,t.category,t.text].some(s=>s.toLowerCase().includes(q)))return;const item=el('div');item.className='qr-item';item.append(el('strong',t.name),el('p',t.category),el('p',t.text));const actions=el('div');actions.className='qr-row';actions.append(button('Insert',()=>insert(t.text)),button('Copy',async()=>{try{await navigator.clipboard.writeText(t.text);status.textContent='Copied.';}catch{status.textContent='Clipboard unavailable; use Insert instead.';}}),button('Edit',()=>openEditor(i)),button('Delete',()=>{if(!confirm('Delete this template?'))return;if(save(templates.filter((_,j)=>j!==i))){editor.hidden=true;render();}}));item.append(actions);list.append(item);});
        if(!list.children.length)list.append(el('p','No matching replies.'));
      };
      editor.append(name,group,body,button('Save',()=>{const t={name:name.value.trim(),category:group.value.trim()||'General',text:body.value};if(!t.name||!t.text.trim()){status.textContent='Enter a name and reply.';return;}const next=templates.slice();if(editing<0)next.push(t);else next[editing]=t;if(save(next)){editor.hidden=true;status.textContent='Saved.';render();}}),button('Cancel',()=>{editor.hidden=true;}));
      panel.append(search,category,button('+ New reply',()=>openEditor(-1)),editor,list,status);
      search.addEventListener('input',render);category.addEventListener('change',render);
      function toggle(open=panel.hidden,restore=true){panel.hidden=!open;launcher.setAttribute('aria-expanded',String(open));if(open){render();search.focus();}else if(restore)launcher.focus();}
      this.keyHandler=e=>{if(e.altKey&&e.shiftKey&&e.code==='KeyR'&&!e.repeat){e.preventDefault();toggle();}else if(e.key==='Escape'&&!panel.hidden&&root.contains(document.activeElement)){e.preventDefault();toggle(false);}};
      document.addEventListener('keydown',this.keyHandler);render();
      ctx?.onCleanup(()=>this.stop());
    },
    stop(){if(this.keyHandler)document.removeEventListener('keydown',this.keyHandler);this.keyHandler=null;this.root?.remove();this.style?.remove();this.root=null;this.style=null;}
  };
  window.PluginHost.register(plugin);
})();
