;(()=>{
  const track=document.querySelector('.news-track')
  if(track){
    const tools=document.querySelector('.news-controls')
    const [prev,next]=tools.querySelectorAll('button')
    const step=()=>track.children[0].offsetWidth+parseFloat(getComputedStyle(track).columnGap)
    const update=()=>{
      const max=track.scrollWidth-track.clientWidth
      tools.hidden=max<2
      track.tabIndex=tools.hidden?-1:0
      track.toggleAttribute('data-controls',!tools.hidden)
      prev.disabled=track.scrollLeft<=1
      next.disabled=track.scrollLeft>=max-1
      const first=Math.round(track.scrollLeft/step())+1
      const visible=track.children.length-Math.round(max/step())
      const end=Math.min(first+visible-1,track.children.length)
      const label=(end>first?first+'–'+end:first)+' of '+track.children.length
      const count=tools.querySelector('span')
      if(count.textContent!==label)count.textContent=label
    }
    const go=dir=>track.scrollBy({left:dir*step(),behavior:matchMedia('(prefers-reduced-motion: reduce)').matches?'instant':'smooth'})
    prev.onclick=()=>go(-1)
    next.onclick=()=>go(1)
    track.addEventListener('scroll',update,{passive:true})
    window.addEventListener('resize',update)
    update()
  }
  if(document.body.classList.contains('news-page')){
    const nav=document.querySelector('#navigation'),button=document.querySelector('.toggle')
    const menu=open=>{
      button.setAttribute('aria-expanded',String(open))
      button.setAttribute('aria-label',open?'Close menu':'Open menu')
      nav.classList.toggle('open',open)
    }
    button.onclick=()=>menu(!nav.classList.contains('open'))
    document.addEventListener('click',e=>{if(!button.contains(e.target))menu(false)})
    document.addEventListener('focusin',e=>{if(!e.target.closest('header'))menu(false)})
    document.addEventListener('keydown',e=>{if(e.key==='Escape'&&nav.classList.contains('open')){menu(false);button.focus()}})
  }
  function trackPress(event){
    const a=event.target.closest('a[data-press]')
    if(!a||event.button>1||typeof window.gtag!=='function')return
    window.gtag('event','press_link_click',{link_type:a.dataset.press,release_slug:a.dataset.release||'index',page_path:location.pathname})
  }
  document.addEventListener('click',trackPress)
  document.addEventListener('auxclick',trackPress)
})()
