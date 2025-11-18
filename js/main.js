(function(){
  function qs(s,root=document){return root.querySelector(s)}
  function qsa(s,root=document){return Array.from(root.querySelectorAll(s))}
  function on(el,ev,cb){el&&el.addEventListener(ev,cb)}
  function getParam(name){return new URLSearchParams(location.search).get(name)}

  function buildHeader(){
    const me = Auth.getCurrentUser();
    const authBox = qs('#auth-box'); if(!authBox) return;
    if(me){
      authBox.innerHTML = `
        <img class="user-avatar" src="${me.avatar||'img/avatar-placeholder.svg'}" alt="${me.name}">
        <span>${me.name}</span>
        <a class="btn" href="create-kwork.html">Создать кворк</a>
        <a class="btn" href="orders.html">Заказы</a>
        <a class="btn" href="messages.html">Сообщения</a>
        <button class="btn" id="logout-btn">Выйти</button>
      `;
      on(qs('#logout-btn'), 'click', ()=>{ Auth.logout(); location.href='index.html' })
    }else{
      authBox.innerHTML = `
        <a class="btn" href="login.html">Войти</a>
        <a class="btn btn-primary" href="register.html">Регистрация</a>
      `;
    }
  }

  function renderCategories(active=''){
    const wrap=qs('#categories'); if(!wrap) return;
    const cats = Kworks.categories();
    wrap.innerHTML = cats.map(c=>`<button class="tab ${c===active?'active':''}" data-cat="${c}">${c}</button>`).join('');
    wrap.onclick=(e)=>{const b=e.target.closest('.tab'); if(!b) return; const cat=b.getAttribute('data-cat'); renderFeed({category:cat})};
  }

  function renderFeed({category='', search=''}={}){
    const me=Auth.getCurrentUser();
    const items = Kworks.list({category, search});
    const grid = qs('#kwork-list'); if(grid){Kworks.renderCards(grid, items, me)}
  }

  function initIndex(){
    const sForm=qs('#search-form'); if(sForm){
      sForm.addEventListener('submit',(e)=>{e.preventDefault(); const q=qs('input[name="q"]', sForm).value.trim(); if(location.pathname.includes('search.html')){ renderFeed({search:q}); } else { location.href='search.html?q='+encodeURIComponent(q) } });
    }
    renderCategories('');
    renderFeed({});
  }

  function initSearch(){
    const q=getParam('q')||''; const input=qs('#search-input'); if(input) input.value=q; renderFeed({search:q});
  }

  function initKworkPage(){
    const id=getParam('id'); const k=Kworks.getById(id); const me=Auth.getCurrentUser(); if(!k) { qs('#kwork-root').innerHTML='<div class="section">Кворк не найден</div>'; return; }
    const root=qs('#kwork-root');
    root.innerHTML=`
      <div class="kwork-layout">
        <div class="section">
          <img src="${k.image}" alt="${k.title}" style="border-radius:10px;">
          <h1 class="mt-16">${k.title}</h1>
          <div class="seller mt-8">
            <img src="${k.sellerAvatar}" alt="${k.sellerName}">
            <strong><a href="seller.html?id=${k.sellerId}">${k.sellerName}</a></strong>
            <span class="star">★ ${k.rating}</span>
            <span class="badge">${k.category}</span>
          </div>
          <p class="mt-12">${k.description}</p>
        </div>
        <div class="section">
          <div class="price">Цена: ${k.price.toLocaleString('ru-RU')} ₽</div>
          <div class="mt-12">
            <button class="btn btn-primary" id="buy-btn">Купить</button>
            <button class="btn" id="fav-btn">❤ В избранное</button>
            <button class="btn" id="msg-btn">Написать продавцу</button>
          </div>
          ${(me && me.id===k.sellerId)?`<div class="mt-16"><a class="btn" href="create-kwork.html?id=${k.id}">Редактировать</a></div>`:''}
        </div>
      </div>`;
    on(qs('#buy-btn'),'click',()=>{if(!me) return needLogin(); Kworks.addOrder(me.id, k.id); alert('Заказ создан');});
    on(qs('#fav-btn'),'click',()=>{if(!me) return needLogin(); const on=Kworks.toggleFavorite(me.id,k.id); qs('#fav-btn').classList.toggle('btn-primary', on)});
    on(qs('#msg-btn'),'click',()=>{if(!me) return needLogin(); const th=Kworks.openThread(me.id, k.sellerId); openMessagesModal(th.id, k.sellerName)});
  }

  function initCreateKwork(){
    const form=qs('#kwork-form'); if(!form) return;
    const cats=Kworks.categories(); const sel=qs('select[name="category"]', form); sel.innerHTML=cats.map(c=>`<option value="${c}">${c}</option>`).join('');
    const id=getParam('id'); if(id){ const k=Kworks.getById(id); if(k){ form.title.value=k.title; form.price.value=k.price; sel.value=k.category; form.image.value=k.image; form.description.value=k.description; qs('#form-title').textContent='Редактировать кворк'; }}
    form.addEventListener('submit',(e)=>{e.preventDefault(); try{
      const data={title:form.title.value, price:form.price.value, category:sel.value, image:form.image.value, description:form.description.value};
      if(id){ Kworks.update(id, data); alert('Кворк обновлён'); location.href='kwork.html?id='+id; }
      else { const k=Kworks.create(data); alert('Кворк создан'); location.href='kwork.html?id='+k.id; }
    }catch(err){alert(err.message)}});
  }

  function initOrders(){
    const me=Auth.getCurrentUser(); if(!me){location.href='login.html'; return}
    const list=Kworks.getOrders(me.id); const wrap=qs('#orders');
    wrap.innerHTML = list.map(o=>`<div class="row"><div>${o.title}</div><div>${o.price.toLocaleString('ru-RU')} ₽</div><div class="note">${new Date(o.createdAt).toLocaleString('ru-RU')}</div></div>`).join('');
  }

  function initMessages(){
    const me=Auth.getCurrentUser(); if(!me){location.href='login.html'; return}
    const threads=Kworks.getThreads();
    const myThreads = threads.filter(t=>t.a===me.id||t.b===me.id);
    const list=qs('#thread-list'); const chat=qs('#chat');
    list.innerHTML=myThreads.map(t=>{
      const otherId = t.a===me.id? t.b : t.a; const other = Auth.getUsers().find(u=>u.id===otherId);
      return `<div class="thread" data-id="${t.id}"><img class="user-avatar" src="${(other&&other.avatar)||'img/avatar-placeholder.svg'}"><div><div>${(other&&other.name)||'Пользователь'}</div><div class="note">${t.messages.at(-1)?.text||'Диалог'}</div></div></div>`
    }).join('');

    function open(tid){
      qsa('.thread', list).forEach(el=>el.classList.toggle('active', el.getAttribute('data-id')===tid));
      const t = Kworks.getThreads().find(x=>x.id===tid); if(!t){chat.innerHTML='<div class="center note">Диалог не найден</div>'; return}
      const otherId = t.a===me.id? t.b : t.a; const other = Auth.getUsers().find(u=>u.id===otherId);
      chat.innerHTML=`
        <header><strong>${other?other.name:'Пользователь'}</strong></header>
        <div class="history">${t.messages.map(m=>`<div class="msg ${m.from===me.id?'me':'other'}">${m.text}</div>`).join('')}</div>
        <div class="composer"><input type="text" id="msg-text" placeholder="Сообщение..."><button class="btn btn-primary" id="send-msg">Отправить</button></div>`;
      on(qs('#send-msg'), 'click', ()=>{ const text=qs('#msg-text').value.trim(); if(!text) return; Kworks.sendMessage(tid, me.id, text); open(tid); });
    }

    list.onclick=(e)=>{const el=e.target.closest('.thread'); if(!el) return; open(el.getAttribute('data-id'))};

    const openId = getParam('thread'); if(openId) open(openId); else if(myThreads[0]) open(myThreads[0].id);
  }

  function initSeller(){
    const id = getParam('id');
    const me = Auth.getCurrentUser();
    const users = Auth.getUsers();
    const user = users.find(u=>u.id===id) || null;
    const card = qs('#seller-card');
    const grid = qs('#seller-kworks');
    if(!card){ return; }
    if(!user){ card.innerHTML = '<div class="note">Пользователь не найден</div>'; return; }
    card.innerHTML = `
      <div style="display:flex;align-items:center;gap:12px">
        <img class="user-avatar" src="${user.avatar||'img/avatar-placeholder.svg'}" alt="${user.name}" style="width:56px;height:56px">
        <div>
          <div style="font-weight:700">${user.name}</div>
          <div class="note">★ ${user.rating||'5.0'}</div>
        </div>
      </div>
      <p class="mt-12">${user.bio||''}</p>
      <div class="mt-12"><button class="btn btn-primary" id="seller-msg">Написать</button></div>
    `;
    on(qs('#seller-msg'), 'click', ()=>{ if(!me) return needLogin(); const th=Kworks.openThread(me.id, user.id); openMessagesModal(th.id, user.name); });
    if(grid){ const items = Kworks.list({sellerId:id}); Kworks.renderCards(grid, items, me); }
  }

  // Modal for quick login and for messages
  function ensureModal(){
    if(qs('#global-modal')) return;
    const m=document.createElement('div'); m.className='modal'; m.id='global-modal'; m.innerHTML=`
      <div class="dialog">
        <header><strong id="modal-title">Вход</strong><button class="btn btn-icon" id="modal-close">✕</button></header>
        <div class="body" id="modal-body"></div>
      </div>`; document.body.appendChild(m);
    on(qs('#modal-close'), 'click', closeModal);
  }
  function openModal(title, bodyHtml){ ensureModal(); qs('#modal-title').textContent=title; qs('#modal-body').innerHTML=bodyHtml; qs('#global-modal').classList.add('open') }
  function closeModal(){ qs('#global-modal')?.classList.remove('open') }

  function needLogin(){
    openModal('Вход', `
      <form id="login-modal" class="form">
        <input type="email" name="email" placeholder="Email">
        <input type="password" name="password" placeholder="Пароль">
        <div class="actions"><button class="btn btn-primary" type="submit">Войти</button><a class="btn" href="register.html">Регистрация</a></div>
      </form>`);
    on(qs('#login-modal'), 'submit', (e)=>{e.preventDefault(); try{ Auth.login(e.target.email.value, e.target.password.value); closeModal(); buildHeader(); }catch(err){alert(err.message)}});
  }

  function openMessagesModal(threadId, withName){
    const me=Auth.getCurrentUser(); if(!me) return needLogin();
    openModal('Диалог: '+(withName||''), `<div id="modal-chat" class="chat" style="max-height:70vh"></div>`);
    const box=qs('#modal-chat');
    function paint(){
      const t=Kworks.getThreads().find(x=>x.id===threadId); if(!t){box.innerHTML='<div class="center note">Диалог не найден</div>'; return}
      const otherId = t.a===me.id? t.b : t.a; const other = Auth.getUsers().find(u=>u.id===otherId);
      box.innerHTML=`
        <header><strong>${other?other.name:'Пользователь'}</strong></header>
        <div class="history">${t.messages.map(m=>`<div class="msg ${m.from===me.id?'me':'other'}">${m.text}</div>`).join('')}</div>
        <div class="composer"><input type="text" id="m-msg" placeholder="Сообщение..."><button class="btn btn-primary" id="m-send">Отправить</button></div>`;
      on(qs('#m-send'), 'click', ()=>{ const text=qs('#m-msg').value.trim(); if(!text) return; Kworks.sendMessage(threadId, me.id, text); paint(); });
    }
    paint();
  }

  function route(){
    const page = document.body.getAttribute('data-page')||'';
    if(page==='index') initIndex();
    if(page==='search') initSearch();
    if(page==='kwork') initKworkPage();
    if(page==='create-kwork') initCreateKwork();
    if(page==='orders') initOrders();
    if(page==='messages') initMessages();
    if(page==='seller') initSeller();
    if(page==='profile') window.Profile && Profile.initProfilePage();
  }

  window.addEventListener('need-login', needLogin);
  window.addEventListener('open-thread', (e)=>{ openMessagesModal(e.detail.threadId, e.detail.withUser) });

  document.addEventListener('DOMContentLoaded', ()=>{
    Auth.ensureSeed(); Kworks.ensureSeed(); buildHeader(); route();
  });
})();
