/* Canvas raster drawing: no CSS mask, clip-path, or overflow clipping. */
(function(root){
  const SIZE=488, TOP=48, BOTTOM=440;
  const fraction=(total,goal)=>goal>0?Math.min(1,Math.max(0,total/goal)):0;
  const waterline=f=>BOTTOM-(BOTTOM-TOP)*Math.min(1,Math.max(0,f));
  function create(canvas,complete){
    const ctx=canvas.getContext('2d');
    let pair=null,character=-1,loadId=0,frame=0,shown=0,target=0,done=false;
    function draw(f){
      if(!ctx||!pair)return;
      ctx.clearRect(0,0,SIZE,SIZE);
      ctx.drawImage(pair.base,0,0,SIZE,SIZE);
      if(f>0){
        const y=waterline(f);
        // Crop the *source* PNG itself, so no pixels above the waterline are ever drawn.
        ctx.drawImage(pair.fill,0,y,SIZE,SIZE-y,0,y,SIZE,SIZE-y);
      }
    }
    function finish(){shown=target;draw(shown);done=target>=1;complete(done);}
    function setCharacter(id){
      id=Number(id);if(!Number.isInteger(id)||id<0||id>3)id=0;
      if(character===id)return;
      character=id;pair=null;const token=++loadId;
      const base=new Image(),fill=new Image();
      const ready=()=>{if(token!==loadId||!base.complete||!fill.complete||!base.naturalWidth||!fill.naturalWidth)return;pair={base,fill};draw(shown);};
      base.onload=fill.onload=ready;
      base.src='water-base-'+id+'.png';fill.src='water-fill-'+id+'.png';ready();
    }
    function update(total,goal,immediate){
      const next=fraction(total,goal);
      if(next===target&&!immediate)return;
      target=next;
      cancelAnimationFrame(frame);
      if(done&&target<1){done=false;complete(false);}
      if(immediate||Math.abs(shown-target)<.00001||(typeof matchMedia==='function'&&matchMedia('(prefers-reduced-motion: reduce)').matches)){finish();return;}
      const from=shown,start=performance.now();
      function tick(now){
        const p=Math.min(1,(now-start)/650);
        shown=from+(target-from)*(1-Math.pow(1-p,3));draw(shown);
        if(p<1)frame=requestAnimationFrame(tick);else finish();
      }
      frame=requestAnimationFrame(tick);
    }
    return {setCharacter,update};
  }
  const api={create,fraction,waterline};
  if(typeof module!=='undefined'&&module.exports)module.exports=api;else root.WaterMeter=api;
})(typeof window!=='undefined'?window:globalThis);
