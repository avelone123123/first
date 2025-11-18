(function(){
  function initProfilePage(){
    const form = document.querySelector('#profile-form'); if(!form) return;
    const me = Auth.getCurrentUser(); if(!me){ location.href='login.html'; return; }
    form.name.value = me.name||'';
    form.email.value = me.email||'';
    form.avatar.value = me.avatar||'';
    form.bio.value = me.bio||'';

    form.addEventListener('submit', (e)=>{
      e.preventDefault();
      try{
        Auth.updateProfile({
          name: form.name.value.trim(),
          avatar: form.avatar.value.trim()||'img/avatar-placeholder.svg',
          bio: form.bio.value.trim()
        });
        alert('Профиль обновлён');
        location.reload();
      }catch(err){alert(err.message)}
    });
  }

  window.Profile={initProfilePage};
})();
