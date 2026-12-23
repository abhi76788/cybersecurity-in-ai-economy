const one = (selector, root = document) => root.querySelector(selector)
const all = (selector, root = document) => Array.from(root.querySelectorAll(selector))
const menu = one('.menuBtn')
const nav = one('nav')
const dropdown = one('.drop button')
function expand(button, state) {
  button.setAttribute('aria-expanded', String(state))
  if (button === menu) nav.classList.toggle('open', state)
  else one('#subnav').hidden = !state
}
function closeMenus() {
  expand(menu, false)
  expand(dropdown, false)
}
for (const button of [menu, dropdown]) {
  button.addEventListener('click', () => {
    const open = button.getAttribute('aria-expanded') === 'true'
    expand(button, !open)
    if (button === menu && open) expand(dropdown, false)
    if (button === menu && !open) one('a', nav).focus()
  })
}
document.addEventListener('click', e => {
  if (!e.target.closest('header') || e.target.closest('a')) closeMenus()
  else if (!e.target.closest('.drop')) expand(dropdown, false)
})
document.addEventListener('focusin', e => {
  if (!e.target.closest('header')) closeMenus()
  if (!e.target.closest('.drop')) expand(dropdown, false)
})
document.addEventListener('keydown', e => {
  if (e.key !== 'Escape') return
  if (!one('#subnav').hidden) {
    expand(dropdown, false)
    dropdown.focus()
  } else if (nav.classList.contains('open')) {
    closeMenus()
    menu.focus()
  }
})
matchMedia('(max-width:1020px)').addEventListener('change',closeMenus)

const tablist = one('.experience-tabs')
if (tablist) {
  const tabs = all('a',tablist)
  const panels = tabs.map(tab => document.getElementById('panel-'+tab.id))
  tablist.setAttribute('role','tablist')
  function showArea(index, focus = false) {
    tabs.forEach((tab,n) => {
      tab.setAttribute('aria-selected',String(n === index))
      tab.tabIndex = n === index ? 0 : -1
      panels[n].hidden = n !== index
    })
    if (focus) {
      tabs[index].focus({preventScroll:true})
      const hash = '#'+tabs[index].id
      if (location.hash !== hash) history.pushState(null,'',hash)
    }
  }
  function syncArea() {
    const id = location.hash.slice(1).replace(/^panel-/,'')
    showArea(Math.max(0,tabs.findIndex(tab => tab.id === id)))
  }
  tabs.forEach((tab,index) => {
    tab.setAttribute('role','tab')
    tab.setAttribute('aria-controls',panels[index].id)
    panels[index].setAttribute('role','tabpanel')
    panels[index].tabIndex = 0
    tab.addEventListener('click', event => {
      event.preventDefault()
      showArea(index,true)
    })
    tab.addEventListener('keydown',event=>{
      const destinations = {ArrowRight:(index+1)%tabs.length, ArrowLeft:(index+tabs.length-1)%tabs.length,
        Home:0, End:tabs.length-1, ' ':index}
      if (Object.hasOwn(destinations,event.key)) {
        event.preventDefault()
        showArea(destinations[event.key],true)
      }
    })
  })
  syncArea()
  window.addEventListener('hashchange',syncArea)
}

if (one('.hero')) {
  function syncNav() {
    const atFAQ = one('#faqs').getBoundingClientRect().top <= one('header').offsetHeight+30
    const items = all('nav > a')
    items.forEach(item=>item.removeAttribute('aria-current'))
    if (atFAQ) items.at(-1).setAttribute('aria-current','location')
    else items[0].setAttribute('aria-current','page')
  }
  window.addEventListener('scroll',syncNav,{passive:true})
  syncNav()
}

all('[data-filter]').forEach(button => button.onclick = () => {
  all('[data-filter]').forEach(b => b.setAttribute('aria-pressed', String(b === button)))
  all('[data-category]').forEach(item => item.hidden = Boolean(button.dataset.filter) && item.dataset.category !== button.dataset.filter)
})

const dialog = one('dialog')
const viewer = one('.viewer')
let group, selected
function showItem(index) {
  selected = (index + group.length) % group.length
  const {title,src,type} = group[selected].dataset
  const media = document.createElement(type === 'video' ? 'video' : 'img')
  one('#media-title').textContent = title
  one('.media-nav span').textContent = `${selected+1} / ${group.length}`
  if (type === 'video') {
    media.controls = media.playsInline = media.autoplay = true
    media.poster = one('img', group[selected]).src
    media.setAttribute('aria-label',title)
  } else {
    media.alt = title
  }
  media.src = src
  viewer.replaceChildren(media)
  if (type === 'video') {
    const direct = document.createElement('a')
    direct.href = group[selected].dataset.original || src
    direct.className = 'video-original'
    direct.textContent = 'Open original video ↗'
    direct.target = '_blank'
    direct.rel = 'noopener'
    viewer.append(direct)
    media.play().catch(() => { /* Native playback controls remain available. */ })
  }
}
function openMedia(button) {
  group = all('[data-type]').filter(item => item.dataset.type === button.dataset.type && !item.hidden)
  showItem(group.indexOf(button))
  dialog.showModal()
  one('.closeBtn').focus()
}
all('[data-type]').forEach(button => button.onclick = () => openMedia(button))
all('[data-watch]').forEach(button => button.onclick = () => openMedia(document.getElementById(button.dataset.watch+'-testimonial')))
one('.closeBtn').onclick = () => dialog.close()
one('.next',dialog).onclick = () => showItem(selected + 1)
one('.prev',dialog).onclick = () => showItem(selected - 1)
dialog.addEventListener('keydown', e => {
  if (e.target.tagName === 'VIDEO') return
  if (e.key === 'ArrowLeft') showItem(selected - 1)
  if (e.key === 'ArrowRight') showItem(selected + 1)
})
dialog.addEventListener('click', e => {
  if (e.target !== dialog) return
  const box = dialog.getBoundingClientRect()
  if (e.clientX < box.left || e.clientX > box.right || e.clientY < box.top || e.clientY > box.bottom) dialog.close()
})
dialog.addEventListener('close', () => viewer.replaceChildren())
