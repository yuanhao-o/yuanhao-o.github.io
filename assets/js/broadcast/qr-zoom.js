(function(){
  var pop=null,img=null,curImg=null;
  function ensure(){
    if(pop)return pop;
    pop=document.createElement('div');
    pop.id='qrZoomPop';pop.className='qr-zoom-pop';pop.setAttribute('aria-hidden','true');
    pop.innerHTML='<div class="qr-zoom-pop-in"><img alt="广播控制小程序码"></div>';
    document.body.appendChild(pop);
    img=pop.querySelector('img');
    return pop;
  }
  function place(){
    if(!curImg||!pop||!img)return;
    var r=curImg.getBoundingClientRect();
    if(!r.width)return;
    var cw=Math.round(r.width*2),ch=Math.round(r.height*2),pad=10,w=cw+pad*2,h=ch+pad*2;
    var vw=window.innerWidth,vh=window.innerHeight,gap=14;
    var left=r.left-gap-w,isRight=false;
    if(left<8){left=r.right+gap;isRight=true;}
    if(left+w>vw-8)left=Math.max(8,Math.min(vw-w-8,(vw-w)/2));
    var host=curImg.closest('.modal'),centerY=r.top+r.height/2;
    if(host){var hr=host.getBoundingClientRect();centerY=hr.top+hr.height/2;}
    var top=Math.max(8,Math.min(vh-h-8,Math.round(centerY-h/2)));
    img.style.width=cw+'px';img.style.height=ch+'px';
    pop.classList.toggle('is-right',isRight);
    pop.style.left=Math.round(left)+'px';pop.style.top=Math.round(top)+'px';
  }
  function show(im){
    if(!im)return;
    ensure();
    var src=im.currentSrc||im.src;
    if(curImg!==im||img.getAttribute('src')!==src){curImg=im;img.src=src;}
    place();
    pop.classList.add('show');pop.setAttribute('aria-hidden','false');
  }
  function hide(){
    if(!pop)return;
    pop.classList.remove('show');pop.setAttribute('aria-hidden','true');
  }
  function qrOf(t){return t&&t.closest?t.closest('.cloud-qr img'):null;}
  document.addEventListener('mouseover',function(e){
    var im=qrOf(e.target);
    if(im)show(im);
  });
  document.addEventListener('mouseout',function(e){
    var im=qrOf(e.target);
    if(!im)return;
    var to=e.relatedTarget;
    if(to&&im.contains(to))return;
    hide();
  });
  window.addEventListener('resize',function(){if(pop&&pop.classList.contains('show'))place();});
  window.addEventListener('scroll',function(){if(pop&&pop.classList.contains('show'))place();},true);
  var mask=document.getElementById('modalMask');
  if(mask&&window.MutationObserver){
    new MutationObserver(function(){
      if(!mask.classList.contains('show'))hide();
    }).observe(mask,{attributes:true,attributeFilter:['class','style']});
  }
})();
