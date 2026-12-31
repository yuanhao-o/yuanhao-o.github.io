(function(){
  var pop=null, card=null, btn=null, raf=0, show=false;
  var ax=0, ay=0, tx=0, ty=0, trot=0, cx=0, cy=0, crot=0;
  var reduce=window.matchMedia&&window.matchMedia('(prefers-reduced-motion:reduce)').matches;

  function ensurePop(){
    if(pop)return;
    pop=document.createElement('div');
    pop.id='syncQrPop';
    pop.className='sync-qr-pop';
    pop.innerHTML='<div class="sync-qr-pop-in"><img src="../assets/img/sync-qr.png" alt="微信小程序码" draggable="false"></div>';
    document.body.appendChild(pop);
    card=pop.firstChild;
  }
  function place(){
    if(!btn||!pop)return;
    var r=btn.getBoundingClientRect();
    var w=pop.offsetWidth||138;
    var center=r.left+r.width/2;
    ax=Math.max(10,Math.min(center-w/2,window.innerWidth-w-10));
    ay=r.bottom+10;
    pop.style.transform='translate3d('+ax+'px,'+ay+'px,0)';
  }
  function tick(){
    raf=0;
    if(!card)return;
    cx+=(tx-cx)*0.18; cy+=(ty-cy)*0.18; crot+=(trot-crot)*0.18;
    card.style.transform='translate3d('+cx.toFixed(2)+'px,'+cy.toFixed(2)+'px,0) rotate('+crot.toFixed(2)+'deg)';
    if(show||Math.abs(tx-cx)>0.05||Math.abs(ty-cy)>0.05||Math.abs(trot-crot)>0.05)raf=requestAnimationFrame(tick);
  }
  function kick(){ if(!raf)raf=requestAnimationFrame(tick); }
  function onMove(e){
    if(!btn)return;
    var r=btn.getBoundingClientRect();
    var dx=(e.clientX-(r.left+r.width/2))/(r.width/2);
    var dy=(e.clientY-(r.top+r.height/2))/(r.height/2);
    dx=Math.max(-1,Math.min(1,dx));
    dy=Math.max(-1,Math.min(1,dy));
    if(reduce){ tx=0; ty=0; trot=0; }
    else{ tx=dx*22; ty=12+dy*14; trot=dx*9; }
    kick();
  }
  function onEnter(e){
    ensurePop(); place();
    show=true; cx=0; cy=0; crot=0; tx=0; ty=0; trot=0;
    pop.classList.add('show');
    onMove(e);
  }
  function onLeave(){
    show=false; tx=0; ty=0; trot=0; kick();
    if(pop)pop.classList.remove('show');
  }
  function bind(el){
    if(!el||el.__syncQrBound)return;
    el.__syncQrBound=true; btn=el;
    el.addEventListener('mouseenter',onEnter);
    el.addEventListener('mousemove',onMove);
    el.addEventListener('mouseleave',onLeave);
    el.addEventListener('click',onLeave);
    el.addEventListener('blur',onLeave);
  }
  function init(){
    var el=document.getElementById('cloudSyncBtn');
    if(el){ bind(el); return; }
    var mo=new MutationObserver(function(){
      var b=document.getElementById('cloudSyncBtn');
      if(b){ bind(b); mo.disconnect(); }
    });
    mo.observe(document.body,{childList:true,subtree:true});
  }
  window.addEventListener('resize',function(){ if(show)place(); });
  window.addEventListener('scroll',function(){ if(show)place(); },true);
  if(document.readyState==='loading')document.addEventListener('DOMContentLoaded',init);else init();
})();
