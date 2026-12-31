(function(){
  var MAX=3;
  var busy=false, again=false, durCache={};
  var delBusy=false;
  var TRASH='<svg viewBox="0 0 24 24" fill="currentColor" aria-hidden="true"><path d="M9.5 3h5a1 1 0 0 1 1 1v1H19a1 1 0 1 1 0 2h-.58l-.84 11.9A2.5 2.5 0 0 1 15.09 21H8.91a2.5 2.5 0 0 1-2.49-2.1L5.58 7H5a1 1 0 0 1 0-2h3.5V4a1 1 0 0 1 1-1Zm1.25 5.5a1 1 0 0 0-1 1v6a1 1 0 1 0 2 0v-6a1 1 0 0 0-1-1Zm3.5 0a1 1 0 0 0-1 1v6a1 1 0 1 0 2 0v-6a1 1 0 0 0-1-1Z"/></svg>';
  function pad2(n){ return n<10?'0'+n:''+n; }
  function fmtDur(sec){ sec=Math.max(0,Math.round(sec)); return pad2(Math.floor(sec/60))+':'+pad2(sec%60); }
  function fmtCn(sec){ sec=Math.max(0,Math.round(sec)); if(sec<60)return sec+' 秒'; return Math.floor(sec/60)+' 分 '+pad2(sec%60)+' 秒'; }
  function clockOf(ts){ var d=new Date(ts); return pad2(d.getHours())+':'+pad2(d.getMinutes()); }
  function esc(v){ return String(v==null?'':v).replace(/[&<>"']/g,function(c){ return {'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]; }); }

  function rowHtml(r){
    return '<div class="next-item'+(r.first?' is-first':'')+'" data-id="'+esc(r.id)+'">'
      +'<div class="ni-head"><span class="ni-idx">'+r.no+'</span>'
      +'<span class="ni-title"><span class="ni-name" title="'+esc(r.name)+'">'+esc(r.name)+'</span>'
      +'<button type="button" class="next-del" data-id="'+esc(r.id)+'" aria-label="删除此任务" title="删除此任务">'+TRASH+'</button></span>'
      +'<span class="ni-tags">'+(r.dur>0?'<span class="tag meta">'+fmtDur(r.dur)+'</span>':'')+'<span class="tag meta">间隔 '+(r.interval||0)+' 秒</span></span></div>'
      +'<div class="ni-foot">'+esc(r.when)+'</div>'
      +'</div>';
  }

  function syncRows(listBox, rows){
    var kids=listBox.children;
    var same=kids.length===rows.length;
    if(same){
      for(var i=0;i<rows.length;i++){
        var el=kids[i];
        if(el.dataset.id!==rows[i].id || el.classList.contains('is-first')!==!!rows[i].first){ same=false; break; }
      }
    }
    if(!same){
      listBox.innerHTML=rows.map(rowHtml).join('');
      return;
    }
    for(var j=0;j<rows.length;j++){
      var r=rows[j], old=kids[j];
      var idx=old.querySelector('.ni-idx'), name=old.querySelector('.ni-name'), tags=old.querySelector('.ni-tags'), foot=old.querySelector('.ni-foot'), del=old.querySelector('.next-del');
      if(idx&&idx.textContent!==r.no) idx.textContent=r.no;
      if(name){ if(name.textContent!==r.name){ name.textContent=r.name; name.title=r.name; } }
      if(tags){
        var th=(r.dur>0?'<span class="tag meta">'+fmtDur(r.dur)+'</span>':'')+'<span class="tag meta">间隔 '+(r.interval||0)+' 秒</span>';
        if(tags._h!==th){ tags.innerHTML=th; tags._h=th; }
      }
      if(foot&&foot.textContent!==r.when) foot.textContent=r.when;
      if(del) del.dataset.id=r.id;
    }
  }

  async function run(){
    var card=document.getElementById('nextTaskCard');
    if(!card||typeof Scheduler==='undefined')return;
    var listBox=document.getElementById('nextTaskList');
    var emptyBox=document.getElementById('nextTaskEmpty');
    var emptySub=document.getElementById('nextTaskEmptySub');
    var countEl=document.getElementById('nextTaskCount');
    if(!listBox||!emptyBox||!countEl)return;

    var list=await dbAll('playlist');
    list.sort(function(a,b){ return (a.order||0)-(b.order||0); });
    var total=list.length, now=new Date();
    var running=Scheduler.isRunning(), st=Scheduler.state, cur=Scheduler.currentIndex||0;
    function activeAt(i){ return !!(list[i]&&isItemActive(list[i],now)); }
    function collectCyclic(start){
      if(!total)return;
      var s=((start%total)+total)%total;
      for(var i=0;i<total&&idxs.length<MAX;i++){
        var ix=(s+i)%total;
        if(activeAt(ix))idxs.push(ix);
      }
    }
    function collectLinear(start){
      for(var i=start;i<total&&idxs.length<MAX;i++){
        if(activeAt(i))idxs.push(i);
      }
    }

    var curItem=list[cur]||null, idxs=[];
    if(!running){
      collectCyclic(cur);
    }else if(st==='playing'){
      if(curItem&&curItem.loop&&activeAt(cur)) idxs.push(cur);
      else if(appState.playlistLoop) collectCyclic(cur+1);
      else collectLinear(cur+1);
    }else{
      collectCyclic(cur);
    }

    if(!idxs.length){
      var hasEnabled=list.some(function(it){ return !!it.enabled; });
      card.classList.add('is-empty');
      card.dataset.state=running?'last':'idle';
      countEl.textContent='—';
      if(listBox.innerHTML!=='') listBox.innerHTML='';
      listBox.hidden=true;
      emptyBox.hidden=false;
      emptySub.textContent=!total?'播放列表为空':(!hasEnabled?'播放列表中没有启用的项目':'已是列表最后一项，开启「整体循环」后回到第 1 项');
      return;
    }

    card.classList.remove('is-empty');
    card.dataset.state=running?'running':'idle';
    listBox.hidden=false;
    emptyBox.hidden=true;
    countEl.textContent=(idxs[0]+1)+' / '+total;

    var firstDelay=null;
    if(running){
      if(st==='playing'){
        if(curItem&&curItem.loop&&idxs[0]===cur){
          firstDelay=0;
        }else{
          var el=typeof AudioEngine!=='undefined'&&AudioEngine?AudioEngine.el:null;
          var d=el&&isFinite(el.duration)&&el.duration>0?el.duration:0;
          var pos=el&&el.currentTime?el.currentTime:0;
          if(curItem&&curItem.type==='audio'&&d>0){
            firstDelay=Math.max(0,d-pos)+(curItem.interval||0);
          }
        }
      }else if(st==='waiting'){
        firstDelay=Math.max(0,((Scheduler.waitEndAt||0)-Date.now())/1000);
      }
    }

    async function durationOf(it){
      if(!it||it.type!=='audio'||!it.refId)return 0;
      if(durCache[it.refId]!==undefined)return durCache[it.refId];
      var dur=0;
      try{ var f=await dbGet('audioFiles',it.refId); dur=(f&&f.duration)||0; }catch(e){ dur=0; }
      durCache[it.refId]=dur;
      return dur;
    }

    var rows=[], delay=firstDelay, prevDur=0;
    for(var n=0;n<idxs.length;n++){
      var idx=idxs[n], item=list[idx];
      var dur=await durationOf(item);
      var when='';
      if(n===0){
        if(!running){
          when='调度未启动 · 启动后自动顺延';
        }else if(st==='playing'){
          if(curItem&&curItem.loop&&idx===cur){
            when='单项循环中 · 间隔 '+(item.interval||0)+' 秒';
          }else if(firstDelay!=null){
            when='预计 '+clockOf(Date.now()+delay*1000)+' 开始 · '+fmtCn(delay)+'后';
          }else if(curItem&&curItem.type==='tts'){
            when='当前播完后开始 · 间隔 '+(curItem.interval||0)+' 秒';
          }else{
            when='即将开始 · 等待调度';
          }
        }else if(st==='waiting'){
          when='预计 '+clockOf(Date.now()+delay*1000)+' 开始 · '+fmtCn(delay)+'后';
        }else if(st==='interleaving'){
          when='音乐间奏结束后开始 · 间隔 '+(item.interval||0)+' 秒';
        }else{
          when='即将开始 · 等待调度';
        }
      }else{
        if(!running) when='启动后依次播放';
        else if(delay!=null&&prevDur>0) when='预计 '+clockOf(Date.now()+delay*1000)+' 开始 · '+fmtCn(delay)+'后';
        else when='随后播放';
      }
      rows.push({ id:item.id, no:pad2(idx+1), name:item.name||'', dur:dur, interval:item.interval||0, when:when, first:n===0 });
      if(delay!=null) delay=dur>0?delay+dur+(item.interval||0):null;
      prevDur=dur;
    }
    syncRows(listBox, rows);
  }

  async function refresh(){
    if(busy){ again=true; return; }
    busy=true;
    try{
      do{ again=false; await run(); }while(again);
    }catch(e){
    }finally{
      busy=false;
    }
  }

  async function removeItem(id){
    var item=await dbGet('playlist',id);
    if(!item) return;
    if(!confirm('确定删除 ['+item.name+'] 吗？')) return;
    delBusy=true;
    try{
      var sched=typeof Scheduler!=='undefined'?Scheduler:null;
      var oldList=sched&&sched.playlist?sched.playlist.slice():[];
      var oldIdx=sched?(sched.currentIndex||0):0;
      var anchor=oldList[oldIdx]||null;
      await dbDel('playlist',id);
      if(sched){
        try{ await sched.loadPlaylist(); }catch(e){}
        if(anchor){
          var ni=sched.playlist.findIndex(function(it){ return it&&it.id===anchor.id; });
          if(ni>=0){
            sched.currentIndex=ni;
          }else if(sched.state!=='playing'){
            var oldPos=oldList.indexOf(anchor), oldLen=oldList.length, target=-1;
            for(var k=1;k<oldLen&&target<0;k++){
              var cand=oldList[(oldPos+k)%oldLen];
              if(!cand||cand.id===id) continue;
              var j=sched.playlist.findIndex(function(it){ return it&&it.id===cand.id; });
              if(j>=0) target=j;
            }
            sched.currentIndex=target>=0?target:0;
          }
        }
      }
      if(typeof ttsEditingId!=='undefined'&&ttsEditingId===id&&typeof resetTTSEditor==='function') resetTTSEditor();
      if(typeof Logs!=='undefined') Logs.info('已删除播放项 '+item.name);
      if(typeof renderPlaylist==='function') await renderPlaylist();
      if(typeof toast==='function') toast('已删除','success');
      if(typeof updateStateUI==='function') updateStateUI();
      refresh();
    }finally{
      delBusy=false;
    }
  }

  var listEl=document.getElementById('nextTaskList');
  if(listEl){
    listEl.addEventListener('click',function(e){
      var btn=e.target&&e.target.closest?e.target.closest('.next-del'):null;
      if(!btn) return;
      e.preventDefault();
      if(delBusy) return;
      var id=btn.dataset.id||(btn.closest('.next-item')&&btn.closest('.next-item').dataset.id);
      if(id) removeItem(id);
    });
  }

  window.NextTask={ refresh:refresh };
})();
