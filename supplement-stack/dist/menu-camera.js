// Small optical pass for menu boards. Work on detached copies. A contrast
// pass is useful for bright type on dark panels. These strings are used
// for dish names only and never for reading nutrition quantities.
import {withReader} from './recognition.js?v=21u';
import {menuReview} from './order-review.js?v=21s';
import {mentionedChains} from './restaurants.js?v=18';
function sample(src,width,fraction=1,bright=false){
  const c=document.createElement('canvas');
  c.width=width;c.height=Math.min(2100,Math.max(1,Math.round(width*src.height*fraction/src.width)));
  const ctx=c.getContext('2d',{willReadFrequently:bright});
  ctx.drawImage(src,0,0,src.width,src.height*fraction,0,0,c.width,c.height);
  if(bright){
    const buffer=ctx.getImageData(0,0,c.width,c.height),pixels=buffer.data;
    for(let i=0;i<pixels.length;i+=4){
      const foreground=pixels[i+1]>174&&pixels[i]>168;
      pixels[i]=pixels[i+1]=pixels[i+2]=foreground?0:255;
    }
    ctx.putImageData(buffer,0,0);
  }
  return c;
}
async function scan(worker,src){
  await worker.setParameters({tessedit_pageseg_mode:'11'});
  return (await worker.recognize(src))?.data?.text?.slice(0,6000)||'';
}
const hint=/\b(?:menu|order(?:ed|ing)?|here|restaurant|this place|at this|please)\b|メニュー|注文/i;
export async function readMenu(photos,description='',signal){
  const src=photos?.[0];
  if(photos?.length!==1||typeof src?.getContext!=='function'||Math.max(src.width,src.height)<650||
     typeof window==='undefined'||!globalThis.navigator?.onLine)return;
  const ratio=src.width/src.height;
  if(!hint.test(description)&&!(ratio>1.12||ratio<.58)&&!mentionedChains(description).length)return;
  signal?.throwIfAborted();
  let title='',detail='';
  try{
    // On a cold start the reader downloads its language data before it
    // can inspect a heading. Allow enough time for that first load. A
    // cancelled editor still terminates the worker immediately.
    await withReader('eng',signal,17600,async(worker,running)=>{
      title=await scan(worker,sample(src,ratio>1.1?1920:960,Math.min(.28,.62*ratio)));
      if(!running()||!/menu|drink\s*men[uy]|order|taco|burrito|restaurant|cheeseburger|drinks|rice bowl|フード/i.test(title))return;
      if(/drink\s*men[uy]/i.test(title)&&(/food\s*menu/i.test(title)||/[¥￥]/.test(title)))return;
      if(!hint.test(description)&&!mentionedChains(title).length)return;
      detail=await scan(worker,sample(src,Math.round(Math.min(1,ratio)*1350)));
    });
    if(/drink\s*men[uy]/i.test(title)&&(/food\s*menu/i.test(title)||/[¥￥]/.test(title))){
      detail=await withReader('jpn',signal,9400,worker=>scan(worker,sample(src,1550,1,true)));
    }
  }catch{if(signal?.aborted)throw signal.reason}
  const text=title+'\n'+detail;
  const detected=/menu|drink\s*men[uy]|メニュー|\bburrito\b.*\btacos\b/i.test(text);
  if(!detected)return;
  const compact=text.replace(/\s+/g,'');
  if(/ビッグマック|フィレオフィッシュ|チキンマックナゲット|マックフライポテト/.test(compact)&&
     /マック|マクドナルド/.test(compact))title+=" McDonald's Japan";
  const meal={items:[],review:{},name:title};
  const board=menuReview({description,panels:[text],photos:1,meal});
  // A question alone is not enough to skip image analysis.
  if(board?.items?.length||board?.review?.question?.startsWith('Which country')&&mentionedChains(text).length===1&&!description.trim())return board;
}
