/* Render escaped Markdown message payloads on the trusted preview host.
   Never insert arbitrary input into the live parent DOM. */
(() => {
  const validTags = new Set('P H1 H2 H3 H4 H5 H6 BLOCKQUOTE UL OL LI PRE CODE TABLE THEAD TBODY TFOOT TR TH TD STRONG EM DEL S B I BR HR A IMG INPUT'.split(' '));
  function sanitize(markup) {
    const t = document.createElement('template');
    t.innerHTML = markup;
    for (const el of [...t.content.querySelectorAll('*')]) {
      if (!el.parentNode) continue;
      if (!validTags.has(el.tagName)) {
        el.replaceWith(document.createTextNode(el.textContent || ''));
        continue;
      }
      const href = el.getAttribute('href');
      const src = el.getAttribute('src');
      const alt = el.getAttribute('alt') || '';
      const type = el.getAttribute('type');
      const checked = el.hasAttribute('checked');
      const start = el.getAttribute('start');
      const css = el.getAttribute('class') || '';
      for (const a of [...el.attributes]) el.removeAttribute(a.name);
      if (el.tagName === 'A') {
        if (href && /^(https?:\/\/|mailto:)/i.test(href)) {
          el.setAttribute('href', href);
          el.setAttribute('target', '_blank');
          el.setAttribute('rel', 'noopener noreferrer');
        }
      } else if (el.tagName === 'IMG') {
        if (src && /^data:image\/(png|jpeg|gif|webp);base64,/i.test(src)) {
          el.setAttribute('src', src);
          el.setAttribute('alt', alt);
        } else el.replaceWith(document.createTextNode(alt));
      } else if (el.tagName === 'CODE' && /^language-[\w+-]+$/.test(css)) {
        el.setAttribute('class', css);
      } else if (el.tagName === 'OL' && /^\d+$/.test(start || '')) {
        el.setAttribute('start',start);
      } else if (el.tagName === 'INPUT') {
        if (type !== 'checkbox') el.remove();
        else {
          el.setAttribute('type','checkbox');
          el.setAttribute('disabled','');
          if (checked) el.setAttribute('checked','');
        }
      }
    }
    return t.innerHTML;
  }
  const styles = `
    * { box-sizing:border-box; }
    :root { color-scheme:light; font-family:system-ui,-apple-system,BlinkMacSystemFont,"Segoe UI",sans-serif; color:#202124; background:#fff; }
    body { margin:0; }
    .chat { max-width:790px; margin:0 auto; padding:76px 24px 54px; }
    .message { display:flex; margin:0 0 32px; width:100%; min-width:0; }
    .sender { justify-content:flex-end; }
    .sender .bubble { max-width: min(85%, 620px); background:#f0f1f3; border-radius:20px; padding:12px 18px; }
    .assistant { justify-content:center; }
    .assistant .bubble { width:100%; max-width:100%; }
    .bubble { font-size:16px; line-height:1.7; overflow-wrap:anywhere; min-width:0; }
    .bubble > :first-child { margin-top:0; } .bubble > :last-child { margin-bottom:0; }
    h1,h2,h3,h4 { line-height:1.35; margin:1.6em 0 .55em; }
    h1 { font-size:1.55rem; } h2 { font-size:1.25rem; } h3 { font-size:1.1rem; }
    p { margin:.75em 0; } ul,ol { padding-left:1.55em; }
    pre { margin:1em 0; background:#f2f3f5; border:1px solid #e1e3e7; border-radius:10px; padding:14px; overflow-x:auto; white-space:pre; }
    code { font: .9em ui-monospace,SFMono-Regular,Consolas,monospace; background:#f2f3f5; border-radius:4px; padding:.1em .3em; }
    pre code { background:none; padding:0; }
    table { display:block; max-width:100%; overflow-x:auto; border-collapse:collapse; margin:1em 0; font-size:.94rem; }
    th,td { border-bottom:1px solid #dfe1e5; text-align:left; padding:9px 13px; vertical-align:top; min-width:90px; }
    th { background:#f6f7f8; } blockquote { border-inline-start:3px solid #adb5bd; margin:1em 0; padding:0 1em;color:#52565b; }
    a { color:#1769aa; text-decoration:underline; } img { max-width:100%; height:auto; } hr { border:0;border-top:1px solid #ddd; }
    @media(max-width:600px){ .chat{padding:68px 14px 36px} .sender .bubble{max-width:90%;padding:10px 14px} .bubble{font-size:16px} }
  `;
  window.renderChatPayload = function (html) {
    const t = document.createElement('template');
    t.innerHTML = html;
    const chat = t.content.querySelector('section[data-chat-export="1"]');
    if (!chat) return null;
    if (!window.marked?.parse) throw new Error('Markdown renderer is unavailable.');
    const articles = [...chat.children].filter(e => e.tagName === 'ARTICLE');
    const out = articles.map((article, i) => {
      const field = article.querySelector('pre[data-markdown]');
      if (!field) throw new Error('Invalid chat payload.');
      const role = i % 2 === 0 ? 'sender' : 'assistant';
      const rendered = sanitize(window.marked.parse(field.textContent, {gfm:true,breaks:false}));
      return '<article class="message '+role+'" aria-label="'+role+'"><div class="bubble">'+rendered+'</div></article>';
    });
    return '<html lang="en"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width, initial-scale=1"><style>'+styles+'</style></head><body><main class="chat">'+out.join('')+'</main></body></html>';
  };
})();
