(function(){
  const LS = {USERS:'kw_users', CURRENT:'kw_current_user'};
  function uid(p='u_'){return p+Math.random().toString(36).slice(2,8)+Date.now().toString(36)}
  function read(key, fallback){try{const v=localStorage.getItem(key);return v?JSON.parse(v):fallback}catch(e){return fallback}}
  function write(key, val){localStorage.setItem(key, JSON.stringify(val))}

  function getUsers(){return read(LS.USERS, [])}
  function saveUsers(list){write(LS.USERS, list)}
  function getCurrentUser(){const id = read(LS.CURRENT, null); if(!id) return null; return getUsers().find(u=>u.id===id)||null}
  function setCurrentUser(id){write(LS.CURRENT, id)}
  function clearCurrentUser(){localStorage.removeItem(LS.CURRENT)}

  function register({name,email,password}){
    email=(email||'').trim().toLowerCase();
    if(!name||!email||!password) throw new Error('Заполните все поля');
    const users = getUsers();
    if(users.some(u=>u.email===email)) throw new Error('Пользователь с таким email уже существует');
    const user={id:uid(), name:name.trim(), email, password, avatar:'img/avatar-placeholder.svg', bio:'', rating:5, createdAt:Date.now()};
    users.push(user); saveUsers(users); setCurrentUser(user.id); return user;
  }

  function login(email,password){
    email=(email||'').trim().toLowerCase();
    const user=getUsers().find(u=>u.email===email && u.password===password);
    if(!user) throw new Error('Неверный email или пароль');
    setCurrentUser(user.id); return user;
  }

  function logout(){clearCurrentUser()}

  function updateProfile(patch){
    const users=getUsers();
    const me=getCurrentUser(); if(!me) throw new Error('Необходимо войти');
    const idx=users.findIndex(u=>u.id===me.id); if(idx===-1) throw new Error('Профиль не найден');
    const updated={...users[idx], ...patch}; users[idx]=updated; saveUsers(users); setCurrentUser(updated.id); return updated;
  }

  function resetPassword(email,newPassword){
    email=(email||'').trim().toLowerCase();
    const users=getUsers(); const i=users.findIndex(u=>u.email===email);
    if(i===-1) throw new Error('Пользователь не найден');
    users[i].password=newPassword; saveUsers(users); return true;
  }

  function ensureSeed(){
    const users=getUsers();
    if(users.length>0) return;
    const seller={id:uid(), name:'Иван Петров', email:'seller@demo.test', password:'123456', avatar:'img/avatar-placeholder.svg', bio:'Фрилансер: дизайн и разработка', rating:4.9};
    const buyer={id:uid(), name:'Demo User', email:'demo@demo.test', password:'123456', avatar:'img/avatar-placeholder.svg', bio:'Покупатель', rating:5};
    saveUsers([seller,buyer]);
  }

  window.Auth={getUsers, saveUsers, getCurrentUser, register, login, logout, updateProfile, resetPassword, ensureSeed};
})();
