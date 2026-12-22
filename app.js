const photos = ["images/item0.webp", "images/item1.webp", "images/item2.webp", "images/item3.webp", "images/item4.webp", "images/item5.webp", "images/item6.webp", "images/item7.webp", "images/item8.webp"]
const $ = s => document.querySelector(s), modal = $('dialog'), data = [
  ['Круассан', 'Сливочное масло, тонкая хрустящая корочка · 75 г', 190],
  ['Булочка с корицей', 'Тростниковый сахар, корица и глазурь · 120 г', 220],
  ['Миндальный круассан', 'Миндальный крем и обжаренные лепестки · 110 г', 290],
  ['Капучино', 'Эспрессо и нежная молочная пена · 250 мл', 210],
  ['Американо', 'Двойной эспрессо и горячая вода · 200 мл', 160],
  ['Айс-латте', 'Эспрессо, холодное молоко и лёд · 350 мл', 260],
  ['Баскский чизкейк', 'Сливочная середина и карамельная корочка · 140 г', 320],
  ['Тарт с малиной', 'Песочная основа, ванильный крем и малина · 100 г', 340],
  ['Брауни', 'Тёмный шоколад и какао · 90 г', 230]]
let cart = data.map(() => 0), tab = 0, timer, selected = ''
const money = n => n + ' ₽', seq = n => Array.from({ length: n }, (_, i) => i)
$('#edge').setAttribute('d', 'M' + seq(480).map(i => { let a = i * Math.PI / 240, r = 76 + 2 * Math.cos(20 * a); return [80 + r * Math.cos(a), 80 + r * Math.sin(a)] }).join('L') + 'Z')
$('#rays').innerHTML = seq(14).map(i => '<path transform="rotate(' + i * 360 / 14 + ' 80 80)" d="M80 47v-8"/>').join('')
function controls(i) {
  let name = data[i][0]
  return cart[i] ? '<div class="qty"><button data-minus="' + i + '" aria-label="Уменьшить количество — ' + name + '">−</button>' + cart[i] + '<button data-plus="' + i + '" aria-label="Увеличить количество — ' + name + '">+</button></div>' : '<button class="add" data-plus="' + i + '" aria-label="Добавить в корзину — ' + name + '">+</button>'
}
let renderedTab
let filterAnimations = []
function render(changed) {
  const count = $('#count'), next = String(cart.reduce((a, b) => a + b, 0))
  if (count.textContent !== next) {
    count.textContent = next
    if (!reduced.matches) count.animate([{ transform: 'scale(1)' }, { transform: 'scale(1.24)' }, { transform: 'scale(1)' }], { duration: 320, easing: 'ease-in-out' })
  }
  // Build the menu once; cart edits never replace product cards.
  if (renderedTab !== undefined) {
    for (const button of grid.querySelectorAll('[data-plus]')) {
      const i = Number(button.dataset.plus)
      if (changed == null || i === changed) (button.closest('.qty') || button).outerHTML = controls(i)
    }
    return
  }
  renderedTab = tab
  $('#tabs').innerHTML = ['Всё', 'Выпечка', 'Кофе', 'Десерты'].map((t, i) => '<button data-tab="' + i + '" aria-pressed="' + (tab === i) + '">' + t + '</button>').join('')
  $('#grid').innerHTML = data.map(([name, desc, price], i) => '<article data-product="' + i + '"><div class="pic"><img loading="lazy" decoding="async" fetchpriority="low" width="406" height="406" sizes="(max-width:540px) 90vw, (max-width:780px) calc(45vw - 8px), (max-width:1000px) 29.2vw, min(27.8vw, 406px)" srcset="images/item' + i + '-288.webp 288w, ' + photos[i] + ' 406w" src="' + photos[i] + '" alt=""></div><h3>' + name + '</h3><p>' + desc.replace(/ (г|мл)$/, ' $1').replace(' · ', ' · ') + '</p><div class="row"><strong>' + money(price) + '</strong>' + controls(i) + '</div></article>').join('')
  trackEntries()
}
const mobile = matchMedia('(max-width:780px)')
function placeTabs() {
  const tabs = $('#tabs')
  if (mobile.matches) $('.heading').after(tabs)
  else { $('.heading').append(tabs); navigation(false) }
}
mobile.addEventListener('change', placeTabs)
function navigation(open) {
  $('#nav').classList.toggle('open', open)
  $('#burger').setAttribute('aria-expanded', open)
  document.body.classList.toggle('navigating', open)
}
function category(t) {
  if (t === tab) return
  const cards = [...grid.querySelectorAll('article[data-product]')]
  const old = new Map(cards.filter(card => !card.hidden).map(card => [card, card.getBoundingClientRect()]))
  const from = grid.getBoundingClientRect()
  const target = card => !t || Math.floor(Number(card.dataset.product) / 3) === t - 1
  const motion = !reduced.matches && !!Element.prototype.animate
  // Capture current geometry before cancelling animations from any previous filter.
  filterAnimations.forEach(animation => animation.cancel())
  filterAnimations = []
  grid.classList.remove('filtering')
  grid.querySelectorAll('.filter-exit').forEach(card => card.remove())
  cards.forEach(showNow)
  tab = t
  $('#tabs').querySelectorAll('button').forEach((button,i) => button.setAttribute('aria-pressed', String(i === tab)))
  const shelf = $('#tabs').getBoundingClientRect().bottom
  const ghosts = []
  for (const card of cards) {
    const rect = old.get(card)
    if (motion && rect && !target(card) && rect.bottom > 0 && rect.top < innerHeight) {
      const ghost = card.cloneNode(true)
      ghost.removeAttribute('data-product')
      ghost.classList.add('filter-exit')
      ghost.setAttribute('aria-hidden', 'true')
      ghost.inert = true
      Object.assign(ghost.style, { left: (rect.left - from.left) + 'px', top: (rect.top - from.top) + 'px', width: rect.width + 'px', height: rect.height + 'px' })
      ghosts.push(ghost)
    }
    card.hidden = !target(card)
  }
  const to = grid.getBoundingClientRect()
  const visible = cards.filter(target)
  if (motion) {
    const options = { duration: 380, easing: 'cubic-bezier(.3,.65,.3,1)' }
    for (const card of visible) {
      const before = old.get(card), after = card.getBoundingClientRect()
      const frames = before ? [{ transform: 'translate(' + (before.left-after.left) + 'px,' + (before.top-after.top) + 'px)' }, { transform:'none' }] : [{ opacity:0, transform:'translateY(12px)' }, { opacity:1, transform:'none' }]
      filterAnimations.push(card.animate(frames, options))
    }
    for (const ghost of ghosts) {
      grid.append(ghost)
      const animation = ghost.animate([{ opacity:1 },{ opacity:0 }], { duration:190, easing:'ease-out' })
      animation.onfinish = () => ghost.remove()
      filterAnimations.push(animation)
    }
    if (Math.abs(from.height - to.height) > 1) {
      grid.classList.add('filtering')
      const animation = grid.animate([{ height:from.height+'px' },{ height:to.height+'px' }], options)
      animation.onfinish = () => grid.classList.remove('filtering')
      filterAnimations.push(animation)
    }
  }
  targets = targets.filter(el => !el.matches('article[data-product]') || !el.hidden)
  visible.forEach((card,i) => {card.dataset.columnIndex=i;if(!targets.includes(card))targets.push(card)})
  // Only scroll when the new category would otherwise be completely above the sticky shelf.
  if (mobile.matches && to.bottom <= shelf + 24) {
    window.scrollTo({ top: Math.max(0, to.top + scrollY - $('header').offsetHeight - $('#tabs').offsetHeight - 12), behavior: motion ? 'smooth' : 'instant' })
  }
}

const zone = 'Asia/Yekaterinburg'
const clock = new Intl.DateTimeFormat('sv-SE', { timeZone: zone, year: 'numeric', month: '2-digit', day: '2-digit', hour: '2-digit', minute: '2-digit', second: '2-digit', hourCycle: 'h23' })
const pad = n => String(n).padStart(2, '0')
function slots(now = new Date()) {
  const parts = Object.fromEntries(clock.formatToParts(now).map(p => [p.type, Number(p.value)]))
  const first = parts.hour * 60 + parts.minute + 15 + (parts.second || now.getMilliseconds() ? 1 : 0)
  return [0, 1].map(offset => {
    const day = new Date(Date.UTC(parts.year, parts.month - 1, parts.day + offset))
    const key = day.toISOString().slice(0, 10)
    const times = seq(52).map(i => 480 + 15 * i).filter(m => offset || m >= first).map(m => pad(Math.floor(m / 60)) + ':' + pad(m % 60))
    return { key, label: offset ? 'Завтра' : 'Сегодня', date: day.toLocaleDateString('ru-RU', { day: 'numeric', month: 'long', timeZone: 'UTC' }), times }
  })
}
function available(days) { return days.some(d => selected.startsWith(d.key + 'T') && d.times.includes(selected.slice(11))) }
let expanded = false, closing = false
const back = '<button class="cta" id="back">Перейти к меню</button>'
const icon = id => '<svg aria-hidden="true"><use href="#' + id + '"/></svg>'
const total = () => cart.reduce((s, n, i) => s + n * data[i][2], 0)
function show(title, html, keep = false) {
  const body = $('#content'), scroll = keep ? body.scrollTop : 0
  $('#title').textContent = title
  body.innerHTML = html
  if (!modal.open) {
    clearTimeout(timer); $('#notice').textContent = ''
    modal.showModal()
  }
  body.scrollTop = scroll
}
function dismiss(menu = false) {
  if (closing || !modal.open) return
  closing = true
  modal.classList.add('leaving')
  const finish = () => {
    modal.close(); modal.classList.remove('leaving'); closing = false
    if (menu) {
      if (location.hash !== '#menu') location.hash = 'menu'
      $('#menu').scrollIntoView({ block: 'start', behavior: reduced.matches ? 'instant' : 'smooth' })
    }
  }
  if (reduced.matches) finish()
  else setTimeout(finish, 205)
}
function picker(days, warning = false) {
  if (!available(days)) {
    const day = days.find(d => d.times.length)
    selected = day.key + 'T' + day.times[0]
  }
  const day = days.find(d => selected.startsWith(d.key)), time = selected.slice(11), hour = time.slice(0, 2)
  const hours = [...new Set(day.times.map(t => t.slice(0, 2)))]
  return `<div class="pickup">
  <h3>Самовывоз</h3><p>${icon('pin')}Екатеринбург, ул. Тихая, 12</p>
  ${warning ? '<p role="alert">Это время уже недоступно. Проверьте новый вариант.</p>' : ''}
  <div class="days" role="group" aria-label="День самовывоза">${days.map(d => `<button data-day="${d.key}" aria-pressed="${day === d}" ${d.times.length ? '' : 'disabled'}>${d.label}</button>`).join('')}</div>
  <button id="when" aria-expanded="${expanded}" aria-controls="times">${icon('clock')}<span>${day.date}, <b>${time}</b></span><i></i></button>
  <div id="times" ${expanded ? '' : 'hidden'}>
   <div class="hours" role="group" aria-label="Час">${hours.map(h => `<button data-hour="${h}" aria-label="${h} часов" aria-pressed="${h === hour}">${h}</button>`).join('')}</div>
   <div class="minutes" role="group" aria-label="Время получения">${seq(4).map(i => hour + ':' + pad(i * 15)).map(t => `<button data-time="${t}" aria-pressed="${time === t}" ${day.times.includes(t) ? '' : 'disabled'}>${t}</button>`).join('')}</div>
  </div>
 </div>`
}
function basket(keep = false, warning = false) {
  if (!total()) return show('Корзина пуста', '<div class="empty">' + icon('bag') + '<p>Выберите кофе или что-нибудь из свежей выпечки.</p></div>' + back)
  show('Ваш заказ', cart.map((n, i) => n ? `<div class="row"><span>${data[i][0]}</span>${controls(i)}<b>${money(n * data[i][2])}</b></div>` : '').join('') +
    `<div class="row sum"><strong>Итого</strong><strong>${money(total())}</strong></div>${picker(slots(), warning)}
 <p class="sub">Демозаказ без оплаты. В кофейню ничего не отправится.</p><button id="finish" class="cta">Оформить демозаказ</button>`, keep)
}
function choose(b) {
  const days = slots()
  if (!available(days)) { expanded = true; basket(true, true); $('#when').scrollIntoView({ block: 'nearest' }); return }
  const { day, hour, time } = b.dataset
  const d = days.find(x => x.key === (day || selected.slice(0, 10)))
  if (!d || !d.times.length) return
  let focus = '#when'
  if (day) {
    selected = d.key + 'T' + (d.times.includes(selected.slice(11)) ? selected.slice(11) : d.times[0])
    focus = '[data-day="' + day + '"]'
  } else if (hour) {
    selected = d.key + 'T' + d.times.find(t => t.startsWith(hour))
    focus = '[data-hour="' + hour + '"]'
  } else if (time) {
    if (d.times.includes(time)) selected = d.key + 'T' + time
    expanded = false
  } else expanded = !expanded
  $('.pickup').outerHTML = picker(days)
  $(focus).focus({ preventScroll: true })
  $(expanded ? '#times' : '#when').scrollIntoView({ block: 'nearest', behavior: reduced.matches ? 'instant' : 'smooth' })
}
function confirmOrder() {
  const days = slots()
  if (!available(days)) {
    expanded = true; basket(true, true); $('#when').focus({ preventScroll: true })
    $('.pickup').scrollIntoView({ block: 'nearest' }); return
  }
  const day = days.find(d => selected.startsWith(d.key))
  const rows = cart.map((n, i) => n ? `<div class="line"><span>${data[i][0]} × ${n}</span><b>${money(n * data[i][2])}</b></div>` : '').join('')
  show('Заказ оформлен', `<div class="receipt"><div class="ticket">${icon('sun')}<span>Заказ № ${Math.floor(1000 + Math.random() * 9000)}</span></div>
 ${rows}<div class="row sum"><strong>Итого</strong><strong>${money(total())}</strong></div>
 <div class="collect"><p>${icon('clock')}${day.date} в ${selected.slice(11)}</p><p>${icon('pin')}Екатеринбург, ул. Тихая, 12</p></div>
 <p class="sub">Демонстрационный заказ. Деньги не списаны, в кофейню ничего не отправлено.</p>${back}</div>`)
  cart.fill(0); selected = ''; expanded = false; render(); $('.close').focus({ preventScroll: true })
}
modal.addEventListener('cancel', e => { e.preventDefault(); dismiss() })
document.addEventListener('keydown', e => {
  if (e.key === 'Escape' && $('#nav').classList.contains('open')) { navigation(false); $('#burger').focus() }
})
document.addEventListener('click', e => {
  const b = e.target.closest('button')
  if (closing) return
  if (b?.id === 'burger') { navigation(!$('#nav').classList.contains('open')); return }
  navigation(false)
  if (e.target === modal) {
    const r = modal.getBoundingClientRect()
    if (e.clientX < r.left || e.clientX > r.right || e.clientY < r.top || e.clientY > r.bottom) dismiss()
  }
  if (!b) return
  if (b.id === 'basket') { expanded = false; basket(); return }
  if (b.matches('.close,#back')) return dismiss(b.id === 'back')
  if (b.id === 'finish') return confirmOrder()
  if (b.closest('.pickup')) return choose(b)
  const { tab: t, plus, minus } = b.dataset
  if (t != null) return category(+t)
  if (plus != null || minus != null) {
    const i = +(plus ?? minus), inside = modal.open
    cart[i] += plus != null ? 1 : -1
    render(i)
    if (inside) basket(true)
    else { clearTimeout(timer); $('#notice').textContent = data[i][0] + (cart[i] ? ' · в корзине: ' + cart[i] : ' · удалено'); timer = setTimeout(() => $('#notice').textContent = '', 1300) }
    const root = inside ? modal : grid
      ; (root.querySelector('[data-' + (minus != null && cart[i] ? 'minus' : 'plus') + '="' + i + '"]') || $('.close')).focus({ preventScroll: true })
  }
})

const reduced = matchMedia('(prefers-reduced-motion: reduce)')
const grid = $('#grid')
let targets = [], lastY = scrollY, frame = 0
const pending = new Set(), playing = new Map()

function reveal(el, delay) {
  pending.delete(el)
  el.classList.remove('await-entry')
  const photo = el.matches('.frame')
  const animation = el.animate([
    { opacity: 0, transform: photo ? 'scale(.985)' : 'translateY(14px)' },
    { opacity: 1, transform: 'none' }
  ], { duration: photo ? 1100 : 800, delay, easing: 'cubic-bezier(.37,.04,.22,1)', fill: 'backwards' })
  playing.set(el, animation)
  animation.onfinish = () => playing.delete(el)
}

function showNow(el) {
  playing.get(el)?.cancel()
  playing.delete(el)
  pending.delete(el)
  el.classList.remove('await-entry')
}

function updateEntries(refresh = false) {
  const y = scrollY, h = innerHeight, up = y < lastY
  lastY = y
  const columns = matchMedia('(max-width:540px)').matches ? 1 : mobile.matches ? 2 : 3
  const boxes = targets.map(el => el.getBoundingClientRect())
  targets.forEach((el, i) => {
    const { top, height, bottom } = boxes[i]
    if (reduced.matches || bottom <= 0) {
      if (pending.has(el) || playing.has(el)) showNow(el)
      return
    }
    // Rearm only after the entire element has cleared the lower edge.
    if ((up || refresh) && top >= h * 1.1 && !pending.has(el)) {
      showNow(el)
      pending.add(el)
      el.classList.add('await-entry')
    }
    if (!pending.has(el)) return
    if (top > h - .18 * Math.min(height, h)) return
    if (up || top < 0) { showNow(el); return }
    const col = el.matches('article') ? Number(el.dataset.columnIndex) % columns : 0
    reveal(el, col * 120)
  })
}

function trackEntries() {
  if (!Element.prototype.animate) return
  for (const el of targets) if (!el.isConnected) showNow(el)
  const previous = new Set(targets)
  targets = [...document.querySelectorAll('.heading,article:not([hidden]):not(.filter-exit),.copy,.frame,#visit h2,.details')]
    ;[...grid.children].forEach((el, i) => el.dataset.columnIndex = i)
  for (const el of targets) if (!previous.has(el) && !reduced.matches) {
    pending.add(el)
    el.classList.add('await-entry')
  }
  lastY = scrollY
  updateEntries(true)
}
function schedule() {
  if (frame) return
  frame = requestAnimationFrame(() => { frame = 0; updateEntries() })
}
addEventListener('scroll', schedule, { passive: true })
addEventListener('resize', schedule)
document.addEventListener('focusin', e => {
  for (const el of pending) if (el.contains(e.target)) showNow(el)
})
reduced.addEventListener('change', () => {filterAnimations.forEach(animation => animation.cancel());filterAnimations=[];grid.classList.remove('filtering');grid.querySelectorAll('.filter-exit').forEach(card => card.remove());updateEntries(true)})
placeTabs()
render()
