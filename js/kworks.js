(function(){
  const LS={KW:'kw_kworks', CATS:'kw_categories', ORDERS_PREFIX:'kw_orders_', FAVS_PREFIX:'kw_favs_', MSG:'kw_messages'};
  function uid(p='k_'){return p+Math.random().toString(36).slice(2,8)+Date.now().toString(36)}
  function read(key, fallback){try{const v=localStorage.getItem(key);return v?JSON.parse(v):fallback}catch(e){return fallback}}
  function write(key, val){localStorage.setItem(key, JSON.stringify(val))}

  function categories(){return read(LS.CATS, [])}
  function setCategories(v){write(LS.CATS, v)}
  function getAll(){return read(LS.KW, [])}
  function saveAll(v){write(LS.KW, v)}

  function ensureSeed(){
    if(categories().length===0){
      setCategories(['Дизайн','Разработка','Тексты','Маркетинг','Аудио','SEO']);
    }
    const all=getAll(); if(all.length>0) return;
    const users = (window.Auth && Auth.getUsers? Auth.getUsers(): []);
    const seller = users[0] || {id:'u_seed', name:'Seller', avatar:'img/avatar-placeholder.svg'};
    const demo = [
      {title:'Сделаю логотип для вашего бренда', price:2000, category:'Дизайн', description:'Профессиональный логотип в 3х вариантах, исходники и гайдлайн.', image:'img/kwork-placeholder.svg'},
      {title:'Вёрстка адаптивного лендинга', price:8000, category:'Разработка', description:'Чистая семантическая вёрстка, скорость 90+ по PageSpeed.', image:'img/kwork-placeholder.svg'},
      {title:'Статьи под SEO на русском', price:1200, category:'Тексты', description:'Уникальные тексты, LSI, структура H1-H3.', image:'img/kwork-placeholder.svg'},
      {title:'Настройка таргетированной рекламы', price:5000, category:'Маркетинг', description:'Запуск, тесты, оптимизация кампаний.', image:'img/kwork-placeholder.svg'},
      {title:'Сведение и мастеринг трека', price:3000, category:'Аудио', description:'Профессиональная обработка звука, форматы WAV/MP3.', image:'img/kwork-placeholder.svg'},
      {title:'Аудит SEO вашего сайта', price:4500, category:'SEO', description:'Технический аудит, семантика, рекомендации.', image:'img/kwork-placeholder.svg'}
    ];
    const seeded = demo.map(d=>({id:uid(), sellerId:seller.id, sellerName:seller.name, sellerAvatar:seller.avatar, rating:(4+Math.random()).toFixed(1), ...d}));
    saveAll(seeded);
  }

  function list({search='', category='', sellerId='', favoriteOf='' }={}){
    let arr=getAll();
    if(category) arr=arr.filter(k=>k.category===category);
    if(search){const s=search.toLowerCase(); arr=arr.filter(k=>k.title.toLowerCase().includes(s)||k.description.toLowerCase().includes(s))}
    if(sellerId) arr=arr.filter(k=>k.sellerId===sellerId);
    if(favoriteOf){ const favs = read(LS.FAVS_PREFIX+favoriteOf, []); arr=arr.filter(k=>favs.includes(k.id)); }
    return arr;
  }

  function getById(id){return getAll().find(k=>k.id===id)||null}

  function create(data){
    const me = window.Auth && Auth.getCurrentUser? Auth.getCurrentUser(): null;
    if(!me) throw new Error('Необходимо войти');
    const k={id:uid(), sellerId:me.id, sellerName:me.name, sellerAvatar:me.avatar||'img/avatar-placeholder.svg', rating:'5.0', title:data.title.trim(), price: Number(data.price)||0, category:data.category, description:data.description||'', image:data.image||'img/kwork-placeholder.svg', createdAt:Date.now()};
    const all=getAll(); all.push(k); saveAll(all); return k;
  }

  function update(id, patch){
    const me = window.Auth && Auth.getCurrentUser? Auth.getCurrentUser(): null;
    const all=getAll(); const i=all.findIndex(x=>x.id===id); if(i===-1) throw new Error('Кворк не найден');
    if(!me || all[i].sellerId!==me.id) throw new Error('Недостаточно прав');
    all[i]={...all[i], ...patch}; saveAll(all); return all[i];
  }

  function toggleFavorite(userId, kworkId){
    const key=LS.FAVS_PREFIX+userId; const list=read(key, []);
    const idx=list.indexOf(kworkId); if(idx===-1) list.push(kworkId); else list.splice(idx,1);
    write(key, list); return list.includes(kworkId);
  }
  function isFavorite(userId, kworkId){const key=LS.FAVS_PREFIX+userId; const list=read(key, []); return list.includes(kworkId)}

  function addOrder(userId, kworkId){
    const key=LS.ORDERS_PREFIX+userId; const list=read(key, []);
    const k=getById(kworkId); if(!k) throw new Error('Кворк не найден');
    list.push({id:uid('o_'), kworkId, title:k.title, price:k.price, sellerId:k.sellerId, sellerName:k.sellerName, createdAt:Date.now(), status:'created'});
    write(key, list); return true;
  }
  function getOrders(userId){return read(LS.ORDERS_PREFIX+userId, [])}

  // Messages
  function getThreads(){return read(LS.MSG, [])}
  function saveThreads(v){write(LS.MSG, v)}
  function openThread(userA, userB){
    let th=getThreads();
    let t=th.find(x=> (x.a===userA && x.b===userB) || (x.a===userB && x.b===userA));
    if(!t){ t={id:uid('t_'), a:userA, b:userB, messages:[]}; th.push(t); saveThreads(th);} return t;
  }
  function sendMessage(threadId, fromUser, text){
    let th=getThreads(); const i=th.findIndex(t=>t.id===threadId); if(i===-1) throw new Error('Диалог не найден');
    th[i].messages.push({id:uid('m_'), from:fromUser, text, at:Date.now()}); saveThreads(th); return th[i];
  }

  function renderCards(container, items, currentUser){
    if(!container) return; container.innerHTML = items.map(k=>`
      <div class="card" data-id="${k.id}">
        <a class="thumb" href="kwork.html?id=${k.id}"><img src="${k.image}" alt="${k.title}"></a>
        <div class="content">
          <div class="title">${k.title}</div>
          <div class="seller">
            <a href="seller.html?id=${k.sellerId}" style="display:flex;align-items:center;gap:8px;text-decoration:none;color:inherit">
              <img src="${k.sellerAvatar||'img/avatar-placeholder.svg'}" alt="${k.sellerName}">
              <span>${k.sellerName}</span>
            </a>
            <span class="star">★ ${k.rating}</span>
          </div>
          <div class="meta">
            <span class="price">от ${k.price.toLocaleString('ru-RU')} ₽</span>
            <span class="fav ${currentUser&&isFavorite(currentUser.id,k.id)?'active':''}" data-action="fav" title="В избранное">❤</span>
          </div>
          <div class="mt-8">
            <button class="btn btn-primary" data-action="buy">Купить</button>
            <button class="btn btn-outline" data-action="msg">Написать</button>
          </div>
        </div>
      </div>
    `).join('');

    container.onclick = (e)=>{
      const card = e.target.closest('.card'); if(!card) return; const id = card.getAttribute('data-id');
      const act = e.target.getAttribute('data-action'); const me = window.Auth && Auth.getCurrentUser? Auth.getCurrentUser(): null;
      if(act==='fav'){
        if(!me) return window.dispatchEvent(new CustomEvent('need-login'));
        const on = toggleFavorite(me.id, id); e.target.classList.toggle('active', on);
      }
      if(act==='buy'){
        if(!me) return window.dispatchEvent(new CustomEvent('need-login'));
        addOrder(me.id, id); alert('Заказ создан. Посмотреть в Заказах.');
      }
      if(act==='msg'){
        if(!me) return window.dispatchEvent(new CustomEvent('need-login'));
        const k=getById(id); const th=openThread(me.id, k.sellerId);
        window.dispatchEvent(new CustomEvent('open-thread', {detail:{threadId:th.id, withUser:k.sellerName}}));
      }
    };
  }

  window.Kworks={ensureSeed, categories, list, getById, create, update, toggleFavorite, isFavorite, addOrder, getOrders, openThread, sendMessage, renderCards};
})();
