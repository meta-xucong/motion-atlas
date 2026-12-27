// These package demos share the same slides. Pressing Next in every variant
// can give two different components identical frames in the duplicate check.
const gestures=new Set(['wheel-gestures','drag-free','drag-free-snap','infinite-scroll','accessibility','scroll-bar','progress']);
export const carouselGesture=id=>id.startsWith('embla-')&&gestures.has(id.slice(6))?id.slice(6):undefined;

export async function exerciseCarousel(page,frame,gesture,sample){
  const slides=frame.locator('section[aria-label="Slides"] > div:first-child > div');
  const next=frame.locator('button[aria-label="Next"]');
  const offset=()=>slides.evaluate(el=>el.getBoundingClientRect().x);
  const start=await offset();
  if(gesture==='wheel-gestures'){
    await slides.locator('> div').first().hover();
    for(let i=0;i<6;i++){
      await page.mouse.wheel(70,0);
      await page.waitForTimeout(30);
    }
  }else if(gesture==='drag-free'||gesture==='drag-free-snap'){
    const b=await slides.boundingBox();
    const x=b.x+b.width*.64,y=b.y+b.height*.5;
    await page.mouse.move(x,y);
    await page.mouse.down();
    try{
      await page.mouse.move(x-b.width*(gesture==='drag-free'?.34:.57),y,{steps:10});
      await sample();
    }finally{await page.mouse.up()}
  }else if(gesture==='infinite-scroll'){
    const count=()=>slides.evaluate(el=>el.childElementCount);
    const n=await count();
    for(let i=0;i<n&&await count()===n;i++){
      await next.click();
      await page.waitForTimeout(65);
    }
    if(await count()<=n)throw Error('滚动到末尾后未追加轮播项');
  }else if(gesture==='accessibility'){
    await next.focus();
    await next.press('Enter');
  }else if(gesture==='scroll-bar'||gesture==='progress'){
    const range=frame.locator('input[type=range]');
    const value=Number(await range.inputValue());
    if(gesture==='scroll-bar')await range.press('End');
    else await next.click();
    await page.waitForTimeout(260);
    if(Number(await range.inputValue())<=value)throw Error('轮播进度没有变化');
  }else throw Error('未知轮播动作');
  await page.waitForTimeout(165);
  await sample();
  await page.waitForTimeout(450);
  await sample();
  if(Math.abs(await offset()-start)<24)throw Error('轮播未响应 '+gesture);
}
