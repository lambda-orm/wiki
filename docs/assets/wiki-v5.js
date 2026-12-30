// A section that moved to another page keeps its id in the old one, on the link to the new place
// ([Entity](SchemaDefinition-Domain.md#entity){#entity .moved}): who comes with the old address goes on to the new one.
;(function () {
  const forward = () => {
    const link = location.hash.length > 1 && document.getElementById(decodeURIComponent(location.hash.slice(1)))
    if (link && link.matches('a.moved[href]')) location.replace(link.href)
  }
  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', forward)
  else forward()
})()

// The groups of the side menu fold: the one of the current page is open, and the others as they were left in this tab.
// Without JavaScript they are all open. It runs before the position of the menu is restored (below).
;(function () {
  const KEY = 'wiki-side-menu-open'
  let open = {}
  try { open = JSON.parse(sessionStorage.getItem(KEY) || '{}') } catch (e) { /* no storage: nothing kept */ }
  document.querySelectorAll('.wy-menu-vertical > p.caption').forEach((caption, index) => {
    const list = caption.nextElementSibling
    const text = caption.querySelector('.caption-text')
    if (!list || list.tagName !== 'UL' || !text) return
    const button = document.createElement('button')
    button.type = 'button'
    button.className = 'menu-group'
    button.append(...caption.childNodes)
    caption.append(button)
    const show = (value) => {
      list.hidden = !value
      button.setAttribute('aria-expanded', String(value))
    }
    show(list.classList.contains('current') || open[index] === true)
    button.addEventListener('click', () => {
      open[index] = list.hidden
      show(list.hidden)
      try { sessionStorage.setItem(KEY, JSON.stringify(open)) } catch (e) { /* no storage */ }
    })
  })
})()

// The sections of the current page are open: its link and every parent are marked current.
;(function () {
    const links = document.querySelectorAll('.wy-menu-vertical a.reference.internal, .wy-menu-vertical a');
    const here = location.pathname.replace(/\/index\.html?$/, '/');
    let activeLi = null;
  
    links.forEach(a => {
      const href = a.getAttribute('href') || '';
      // Normaliza comparando rutas "carpeta/" en vez de "carpeta/index.html"
      const norm = href.replace(/\/index\.html?$/, '/');
      if (norm && (norm === here || (norm !== '#' && here.endsWith(norm)))) {
        const li = a.closest('li');
        if (li) {
          li.classList.add('current');
          activeLi = li;
          // Sube marcando padres como current para que queden expandidos
          let p = li.parentElement;
          while (p) {
            const pli = p.closest('li');
            if (!pli) break;
            pli.classList.add('current');
            p = pli.parentElement;
          }
        }
      }
    });
})()

// The side menu stays where it was: the theme scrolled it on every page (scrollIntoView of the current link) and
// moved it with the page while reading (its "sticky" navigation). Its position is kept per tab, and the current page
// is brought into view only when it is out of sight.
;(function () {
  const KEY = 'wiki-side-menu-scroll'
  const nav = window.SphinxRtdTheme && window.SphinxRtdTheme.Navigation
  if (nav) {
    // the menu doesn't follow the scroll of the page
    nav.onScroll = function () { this.winScroll = false }
    // the current page is marked and its sections opened, without scrolling the menu
    const reset = nav.reset
    nav.reset = function () {
      const scrollIntoView = Element.prototype.scrollIntoView
      Element.prototype.scrollIntoView = function () {}
      try { return reset.apply(this, arguments) } finally { Element.prototype.scrollIntoView = scrollIntoView }
    }
  }
  const sidebar = () => document.querySelector('.wy-side-scroll')
  const save = () => {
    const el = sidebar()
    if (!el) return
    try { sessionStorage.setItem(KEY, String(el.scrollTop)) } catch (e) { /* no storage: nothing kept */ }
  }
  const restore = () => {
    const el = sidebar()
    if (!el) return
    let saved = null
    try { saved = sessionStorage.getItem(KEY) } catch (e) { /* no storage */ }
    if (saved !== null) el.scrollTop = +saved
    // the current page, in view only if it is out of sight
    // the link of the page itself: the deepest one marked current
    const marked = el.querySelectorAll('.wy-menu-vertical a.current, .wy-menu-vertical li.current > a:not([href^="#"])')
    const current = marked.length ? marked[marked.length - 1] : null
    if (current) {
      const box = el.getBoundingClientRect()
      const link = current.getBoundingClientRect()
      if (link.top < box.top || link.bottom > box.bottom) el.scrollTop += link.top - box.top - box.height / 3
    }
  }
  document.addEventListener('click', (event) => { if (event.target.closest && event.target.closest('.wy-menu-vertical a')) save() })
  window.addEventListener('pagehide', save)
  // after the theme has marked the current page (jQuery ready)
  if (document.readyState === 'complete') restore()
  else window.addEventListener('load', restore)
})()

// A 3xpr script written inside a template string (orm.executeScript(`…`)) is coloured as code, not as one string.
;(function () {
  if (!window.hljs) return
  const embedScripts = (el) => {
    el.querySelectorAll('.hljs-string').forEach(span => {
      const text = span.textContent
      if (text.length > 2 && text[0] === '`' && text.endsWith('`') && text.includes('\n')) {
        const code = hljs.highlight(text.slice(1, -1), { language: 'javascript', ignoreIllegals: true }).value
        span.className = 'embedded-script'
        span.innerHTML = '<span class="hljs-string">`</span>' + code + '<span class="hljs-string">`</span>'
      }
    })
  }
  const CONTROL = new Set(['if', 'else', 'for', 'in', 'of', 'while', 'do', 'switch', 'case', 'default', 'break',
    'continue', 'return', 'throw', 'try', 'catch', 'finally', 'await'])
  const markControl = (el) => {
    el.querySelectorAll('.hljs-keyword').forEach(k => { if (CONTROL.has(k.textContent)) k.classList.add('control') })
  }
  hljs.addPlugin({ 'after:highlightElement': ({ el }) => { embedScripts(el); markControl(el) } })
  // in case the blocks were highlighted before this file loaded
  document.querySelectorAll('pre code.hljs').forEach(el => { embedScripts(el); markControl(el) })
})()

// The expressions of λORM with the colours the IDE gives them in Monaco (its language 3xpr, CodeEditor.tsx in
// lambda-orm/data-gateway): in a text with its light theme; in a block, which is dark, with its dark one.
;(function () {
  const TOKENS = new RegExp([
    '(?<comment>//[^\\n]*)',
    '(?<string>\\\\"(?:(?!\\\\").)*\\\\"|"(?:[^"\\\\]|\\\\.)*"|\'(?:[^\'\\\\]|\\\\.)*\')',
    '(?<fn>[A-Za-z_$][\\w$]*(?=\\s*\\())',
    '(?<keyword>\\b(?:true|false|null)\\b)',
    '(?<name>[A-Za-z_$][\\w$]*)',
    '(?<number>\\d+(?:\\.\\d+)?)'
  ].join('|'), 'g')
  // an element with its text as tokens; nothing is parsed as HTML
  const colour = (text) => {
    const out = document.createDocumentFragment()
    let last = 0
    for (const match of text.matchAll(TOKENS)) {
      out.append(text.slice(last, match.index))
      const span = document.createElement('span')
      span.className = 'x-' + Object.keys(match.groups).find(k => match.groups[k] !== undefined)
      span.textContent = match[0]
      out.append(span)
      last = match.index + match[0].length
    }
    out.append(text.slice(last))
    return out
  }
  const LAMBDA = /(?:^|[\s(,[{:])\(?[\w$, ]*\)?\s*=>/
  // an expression starts with a name, or with a clause (.filter(…)); not a JSON nor a command
  const STARTS = /^\s*(?:\.?[A-Za-z_$][\w$]*\s*(?:[.(]|=>|=|&&|\|\||[<>!=]=?)|\()/

  // in a text: `Orders.filter(p => p.id == id)`, `.page(1, 100)`, `p.price > min`, `p.category.name`
  const isInline = (text) =>
    !/^(?:dgw|curl|npm|docker|git|cargo|pip)\s/.test(text) && !/^[A-Z][A-Z0-9_ ]*\(/.test(text) &&
    ((LAMBDA.test(text) && (STARTS.test(text) || /^["']/.test(text))) ||
      /^\.?[A-Za-z_$][\w$]*(?:\.[A-Za-z_$][\w$]*)*\(.*\)$/.test(text) ||
      /^[A-Za-z_$][\w$.]*\s(?:==|!=|>=|<=|>|<)\s[\w$."'-]+/.test(text) ||
      /^[a-z](?:\.[A-Za-z_]\w*)+$/.test(text))
  const inline = () => {
    document.querySelectorAll('.rst-content code').forEach(el => {
      if (el.closest('pre, a, th, .tool-name, .endpoint-path') || el.children.length) return
      const text = el.textContent
      // the first column of a table is a name, unless it is a whole expression
      if (!isInline(text) || (el.closest('td:first-child') && !text.includes('=>'))) return
      el.replaceChildren(colour(text))
      el.classList.add('expression')
    })
  }

  // in a block: the expression a string has (in a program, a JSON, a YAML or a command), or the whole block
  const inString = (span) => {
    const text = span.textContent
    if (span.children.length || !text.includes('=>')) return
    const quote = /^["'`]/.test(text) && text.endsWith(text[0]) && text.length > 1 ? text[0] : ''
    const inner = quote ? text.slice(1, -1) : text
    const out = document.createDocumentFragment()
    const mark = (code) => {
      const el = document.createElement('span')
      el.className = 'expression'
      el.append(colour(code))
      return el
    }
    if (STARTS.test(inner)) out.append(quote, mark(inner), quote)
    else {
      // a JSON in a command: '{ "query": "Orders.filter(p => …)" }'
      let last = 0
      for (const match of text.matchAll(/"((?:[^"\\]|\\.)*=>(?:[^"\\]|\\.)*)"/g)) {
        if (!STARTS.test(match[1])) continue
        out.append(text.slice(last, match.index + 1), mark(match[1]))
        last = match.index + match[0].length - 1
      }
      if (!last) return
      out.append(text.slice(last))
    }
    span.replaceChildren(out)
  }
  const block = (el) => {
    if (el.dataset.expressions) return
    el.dataset.expressions = 'yes'
    const text = el.textContent
    const code = text.replace(/\/\/[^\n]*/g, '').trim()
    const isQuery = /language-(?:js|javascript|ts|typescript)\b/.test(el.className) && /^[A-Z]\w*\s*\.\s*\w+\s*\(/.test(code) &&
      !/;|=>\s*\{\s*(?:return|const)\b|===|\b(?:await|const|let|new|import|console)\b/.test(code)
    if (isQuery) {
      el.replaceChildren(colour(text))
      el.classList.add('expression')
    } else el.querySelectorAll('.hljs-string').forEach(inString)
  }
  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', inline)
  else inline()
  if (!window.hljs) return
  hljs.addPlugin({ 'after:highlightElement': ({ el }) => block(el) })
  document.querySelectorAll('pre code.hljs').forEach(block)
})()
