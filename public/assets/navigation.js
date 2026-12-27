const menu=document.querySelector('.mobile-menu');
document.addEventListener('keydown',event=>{
  if(event.key==='Escape' && menu.open){
    menu.open=false;
    menu.querySelector('summary').focus();
  }
});
for (const event of ['pointerdown','focusin']) {
  document.addEventListener(event,e=>{
    if(menu.open && !menu.contains(e.target)) menu.open=false;
  });
}
menu.addEventListener('click',e=>{if(e.target.closest('a'))menu.open=false});
