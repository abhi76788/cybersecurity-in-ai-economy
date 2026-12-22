const motion = matchMedia('(prefers-reduced-motion: reduce)')
function setupCarousel(root, interval) {
  const region=one('.slides',root)
  const slides=all('.slide',region)
  const dots=all('.pip',root)
  const toggle=one('.rotation',root)
  let paused=motion.matches, index=0, timer, onscreen=false
  let transitions=[]
  const schedule=()=>{
    clearTimeout(timer)
    const label=paused?'Play slideshow':'Pause slideshow'
    toggle.setAttribute('aria-label',label)
    toggle.title=label
    toggle.classList.toggle('paused',paused)
    region.setAttribute('aria-live',paused?'polite':'off')
    if (paused || !onscreen || document.hidden || dialog.open || region.matches(':focus-within')) return
    timer=setTimeout(()=>move(1),interval)
  }
  function move(distance) {
    const last=index
    index=(last+distance+slides.length)%slides.length
    if(index===last) return
    transitions.forEach(animation=>animation.cancel())
    slides[last].inert=true
    slides[index].inert=false
    dots[last].setAttribute('aria-current','false')
    dots[index].setAttribute('aria-current','true')
    if(!motion.matches){
      const direction=Math.sign(distance)
      const slide=(el,from,to)=>el.animate(
        [{transform:`translateX(${from}%)`,visibility:'visible'},{transform:`translateX(${to}%)`,visibility:'visible'}],
        {duration:600,easing:'ease-in-out'})
      transitions=[slide(slides[last],0,-100*direction),slide(slides[index],100*direction,0)]
    }
    schedule()
  }
  toggle.onclick=()=>{paused=!paused; schedule()}
  dots.forEach((dot,n)=>dot.onclick=()=>move(n-index))
  one('.next',root).onclick=()=>move(1)
  one('.prev',root).onclick=()=>move(-1)
  root.addEventListener('keydown',e=>{
    if(!['ArrowLeft','ArrowRight'].includes(e.key)) return
    e.preventDefault()
    move(e.key==='ArrowLeft'?-1:1)
    dots[index].focus({preventScroll:true})
  })
  let touch
  root.addEventListener('touchstart',e=>{touch=e.touches[0];clearTimeout(timer)},{passive:true})
  root.addEventListener('touchcancel',schedule)
  root.addEventListener('touchend',e=>{
    if(!touch) return
    const dx=e.changedTouches[0].clientX-touch.clientX
    if(Math.abs(dx)>55 && Math.abs(dx)>Math.abs(e.changedTouches[0].clientY-touch.clientY)) move(dx<0?1:-1)
    touch=null
    schedule()
  })
  motion.addEventListener('change',()=>{paused=motion.matches;schedule()})
  root.addEventListener('focusin',schedule)
  root.addEventListener('focusout',()=>queueMicrotask(schedule))
  document.addEventListener('visibilitychange',schedule)
  new MutationObserver(schedule).observe(dialog,{attributeFilter:['open']})
  new IntersectionObserver(([entry])=>{onscreen=entry.isIntersecting;schedule()}).observe(root)
  schedule()
}
if (one('.hero')) {
  setupCarousel(one('.hero'),5000)
  setupCarousel(one('.quoteBox'),6000)
}

function countUp(el) {
  const original=el.textContent
  const target=Number(original.replace(/[^0-9]/g,''))
  const start=performance.now()
  const frame=time=>{
    const t=Math.min(1,Math.max(0,(time-start)/1450))
    if (t===1 || motion.matches) {el.textContent=original;return}
    const value=Math.round(target*(1-(1-t)**3))
    el.textContent=original.replace(/[0-9,]+/,value.toLocaleString('en-IN'))
    requestAnimationFrame(frame)
  }
  requestAnimationFrame(frame)
}
const reveals=new IntersectionObserver(entries=>{
  for(const entry of entries) {
    if(!entry.isIntersecting) continue
    const el=entry.target
    reveals.unobserve(el)
    if(motion.matches) continue
    const delay=Number(el.dataset.stagger || 0)
    el.animate([{opacity:0,transform:'translateY(46px)'},{opacity:1,transform:'translateY(0)'}],
       {duration:800,delay,easing:'cubic-bezier(.25,.46,.45,.94)',fill:'backwards'})
    if(el.matches('.stat'))setTimeout(()=>countUp(one('strong',el)),delay)
  }
},{rootMargin:'0px 0px -30px'})
for (const selector of ['.partnerRow','.split > div','.split > figure','.centred','.grid3 > *','.stat','.journey li','.quoteBox','.sectionhead','.steps > div','.experience-link','.experience-group','.education-scale']) {
  for(const el of all(selector)) {
    const siblings=Array.from(el.parentElement.children).filter(s=>s.matches(selector))
    const row= siblings.filter(s=>s.offsetTop===el.offsetTop)
    el.dataset.stagger=90*Math.max(0,row.indexOf(el))
    reveals.observe(el)
  }
}
