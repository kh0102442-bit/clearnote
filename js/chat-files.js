// ============================================================
// ClearNote · js/chat-files.js
// نسخ الصور والملفات، وتنزيلها، ومعاينتها داخل الشات.
// وحدة مستقلة تحقن أنماطها بنفسها، ولا تحتاج CSS خارجياً.
// ============================================================

const ICONS = {
  eye: 'M2 12s3.5-7 10-7 10 7 10 7-3.5 7-10 7S2 12 2 12zm10-3a3 3 0 1 0 0 6 3 3 0 0 0 0-6z',
  copy: 'M9 9h11v11H9zM5 15V5h10',
  download: 'M12 3v12m0 0-4-4m4 4 4-4M4 17v3h16v-3',
  external: 'M14 4h6v6M20 4l-9 9M18 14v6H4V6h6',
  close: 'M6 6l12 12M18 6 6 18',
  plus: 'M12 5v14M5 12h14',
  minus: 'M5 12h14',
  reset: 'M4 12a8 8 0 1 0 2.3-5.6M4 4v4h4',
};

const TYPE_RULES = [
  { re: /^pdf$/, label: 'مستند PDF', short: 'PDF', tone: 'red' },
  { re: /^(docx?|odt|rtf)$/, label: 'مستند Word', short: 'DOC', tone: 'blue' },
  { re: /^(xlsx?|ods|csv)$/, label: 'جدول Excel', short: 'XLS', tone: 'green' },
  { re: /^(pptx?|odp)$/, label: 'عرض PowerPoint', short: 'PPT', tone: 'orange' },
  { re: /^(zip|rar|7z|tar|gz)$/, label: 'ملف مضغوط', short: 'ZIP', tone: 'gray' },
  { re: /^(txt|md|log)$/, label: 'ملف نصي', short: 'TXT', tone: 'slate' },
  { re: /^(js|mjs|ts|py|java|c|cpp|h|cs|html|css|json|xml|php|sql)$/, label: 'ملف برمجي', short: 'CODE', tone: 'purple' },
];
const OFFICE_RE = /^(docx?|pptx?|xlsx?|odt|odp|ods|rtf)$/;
const TEXT_RE = /^(txt|md|log|csv|json|js|mjs|ts|py|java|c|cpp|h|cs|html|css|xml|php|sql)$/;
const TEXT_MAX_BYTES = 1.5 * 1024 * 1024;
const TEXT_MAX_CHARS = 300000;
const AVATAR_SEL = '[class*="avatar"]';

const CSS = `
.cf-bar{display:flex;flex-wrap:wrap;gap:6px;margin-top:6px}
.cf-btn{display:inline-flex;align-items:center;justify-content:center;gap:5px;min-height:30px;padding:4px 11px;border-radius:999px;border:1px solid rgba(127,127,127,.35);background:transparent;color:inherit;font:inherit;font-size:12px;line-height:1;cursor:pointer;white-space:nowrap;-webkit-tap-highlight-color:transparent;transition:background .15s ease}
.cf-btn:hover{background:rgba(127,127,127,.14)}
.cf-btn:focus-visible{outline:2px solid var(--cs-accent,#2f7cf6);outline-offset:2px}
.cf-btn:disabled{opacity:.6;cursor:progress}
.cf-btn svg{width:15px;height:15px;flex:0 0 auto}
.cf-btn.cf-icon{width:38px;height:38px;min-height:0;padding:0;border-radius:12px}
.cf-btn.cf-icon svg{width:18px;height:18px}
.cf-viewer{position:fixed;inset:0;z-index:10000;display:flex;flex-direction:column;background:rgba(7,10,18,.94);color:#fff;animation:cf-in .18s ease both}
.cf-viewer .cf-btn{color:#fff;border-color:rgba(255,255,255,.28)}
.cf-viewer .cf-btn:hover{background:rgba(255,255,255,.14)}
.cf-top{display:flex;align-items:center;gap:8px;padding:calc(10px + env(safe-area-inset-top,0px)) 12px 10px}
.cf-title{flex:1;min-width:0;display:flex;flex-direction:column;gap:2px}
.cf-title b{font-size:14px;overflow:hidden;text-overflow:ellipsis;white-space:nowrap}
.cf-title small{font-size:12px;opacity:.7}
.cf-stage{flex:1;min-height:0;display:flex;overflow:auto;padding:12px}
.cf-stage>*{margin:auto}
.cf-stage.cf-doc{padding:0}
.cf-stage.cf-doc>iframe{width:100%;height:100%;border:0;background:#fff}
.cf-stage img{display:block;max-width:100%;max-height:100%;object-fit:contain;border-radius:8px;user-select:none;-webkit-user-drag:none;transition:width .15s ease}
.cf-media{display:block;max-width:100%;max-height:100%;border-radius:10px;background:#000}
.cf-zoom{display:flex;align-items:center;justify-content:center;gap:8px;padding:8px 12px calc(12px + env(safe-area-inset-bottom,0px))}
.cf-zoom-lbl{min-width:54px;text-align:center;font-size:13px}
.cf-note{padding:0 14px calc(10px + env(safe-area-inset-bottom,0px));opacity:.75;font-size:12px;text-align:center}
.cf-card{display:flex;flex-direction:column;align-items:center;gap:10px;width:min(380px,92vw);padding:22px;border-radius:18px;text-align:center;background:var(--cs-surface,#fff);color:var(--cs-text,#1d2433)}
.cf-card small{opacity:.7}
.cf-card audio{width:100%}
.cf-card .cf-btn{color:var(--cs-text,#1d2433);border-color:rgba(0,0,0,.16)}
.cf-card .cf-btn:hover{background:rgba(0,0,0,.06)}
.cf-hint{margin:0;font-size:13px;line-height:1.7;opacity:.85}
.cf-actions{display:flex;flex-wrap:wrap;justify-content:center;gap:8px}
.cf-badge{width:68px;height:68px;border-radius:18px;display:grid;place-items:center;color:#fff;font-size:14px;font-weight:700;letter-spacing:.4px}
.cf-t-red{background:#e5484d}
.cf-t-blue{background:#2f6fe4}
.cf-t-green{background:#1f9d55}
.cf-t-orange{background:#ef7d1a}
.cf-t-gray{background:#6b7280}
.cf-t-slate{background:#475569}
.cf-t-purple{background:#7c4dd6}
.cf-t-teal{background:#0f9488}
.cf-t-pink{background:#d6457a}
.cf-text{margin:auto;width:min(960px,96vw);max-height:100%;overflow:auto;padding:14px;border-radius:12px;background:#fff;color:#1d2433;direction:ltr;text-align:left;white-space:pre-wrap;word-break:break-word;font:13px/1.7 ui-monospace,SFMono-Regular,Consolas,monospace}
#cf-toast{position:fixed;left:50%;bottom:calc(24px + env(safe-area-inset-bottom,0px));transform:translate(-50%,16px);opacity:0;pointer-events:none;background:#1d2433;color:#fff;padding:10px 16px;border-radius:12px;font-size:13px;max-width:90vw;z-index:10001;transition:opacity .25s ease,transform .25s ease;box-shadow:0 8px 24px rgba(0,0,0,.25)}
#cf-toast.cf-show{opacity:1;transform:translate(-50%,0)}
#cf-toast[data-tone="success"]{background:#1f7a4a}
#cf-toast[data-tone="danger"]{background:#b42318}
html.cs-sel-on .cf-bar{display:none}
@keyframes cf-in{from{opacity:0;transform:scale(.985)}to{opacity:1;transform:none}}
@media (prefers-reduced-motion:reduce){.cf-viewer,.cf-stage img{animation:none;transition:none}#cf-toast{transition:none}}
`;

let current = null;   // العارض المفتوح حالياً
let toastTimer = 0;

// ---------- أدوات صغيرة ----------
function el(tag, cls = '', text = '') {
  const node = document.createElement(tag);
  if (cls) node.className = cls;
  if (text) node.textContent = text;
  return node;
}

function svg(name, size = 16) {
  return `<svg viewBox="0 0 24 24" width="${size}" height="${size}" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="${ICONS[name]}"/></svg>`;
}

function ensureStyle() {
  if (document.getElementById('cf-style')) return;
  const style = el('style');
  style.id = 'cf-style';
  style.textContent = CSS;
  document.head.append(style);
}

function extOf(name = '') {
  const m = /\.([a-z0-9]+)$/i.exec(String(name));
  return m ? m[1].toLowerCase() : '';
}

function typeOf(att) {
  const ext = extOf(att.name);
  const rule = TYPE_RULES.find((r) => r.re.test(ext));
  if (rule) return rule;
  if (att.kind === 'image') return { label: 'صورة', short: 'IMG', tone: 'teal' };
  if (att.kind === 'video') return { label: 'فيديو', short: 'VID', tone: 'pink' };
  if (att.kind === 'audio') return { label: 'مقطع صوتي', short: 'AUD', tone: 'teal' };
  if (att.kind === 'pdf') return TYPE_RULES[0];
  return {
    label: ext ? `ملف ${ext.toUpperCase()}` : 'ملف',
    short: (ext || 'FILE').slice(0, 4).toUpperCase(),
    tone: 'gray',
  };
}

function fmtSize(bytes) {
  const n = Number(bytes) || 0;
  if (n <= 0) return '';
  if (n < 1024) return `${n} بايت`;
  if (n < 1048576) return `${(n / 1024).toFixed(1)} كيلوبايت`;
  return `${(n / 1048576).toFixed(1)} ميجابايت`;
}

function safeName(name) {
  const clean = String(name || 'file').replace(/[\\/:*?"<>|\x00-\x1f]/g, '_').trim();
  return clean.slice(0, 120) || 'file';
}

function attOf(message) {
  const a = message?.attachment;
  return a && typeof a.url === 'string' && a.url ? a : null;
}

function sameUrl(a, b) {
  const norm = (u) => String(u || '').replace(/^http:\/\//i, 'https://');
  return !!a && !!b && norm(a) === norm(b);
}

function toast(text, tone = 'info') {
  let box = document.getElementById('cf-toast');
  if (!box) {
    box = el('div');
    box.id = 'cf-toast';
    box.setAttribute('role', 'status');
    box.setAttribute('aria-live', 'polite');
    document.body.append(box);
  }
  box.textContent = text;
  box.dataset.tone = tone;
  box.classList.add('cf-show');
  clearTimeout(toastTimer);
  toastTimer = setTimeout(() => box.classList.remove('cf-show'), 2600);
}

function btn(icon, label, onClick, iconOnly = false) {
  const b = el('button', `cf-btn${iconOnly ? ' cf-icon' : ''}`);
  b.type = 'button';
  b.title = label;
  b.setAttribute('aria-label', label);
  b.innerHTML = svg(icon);
  if (!iconOnly) b.append(el('span', 'cf-lbl', label));
  b.addEventListener('click', (e) => {
    e.preventDefault();
    e.stopPropagation();
    onClick(b);
  });
  return b;
}

function setBusy(b, busy, text = '') {
  if (!b) return;
  b.disabled = busy;
  const s = b.querySelector('.cf-lbl');
  if (!s) return;
  if (!s.dataset.base) s.dataset.base = s.textContent;
  s.textContent = busy ? (text || '…') : s.dataset.base;
}

// ---------- الحافظة ----------
async function copyText(text) {
  try {
    await navigator.clipboard.writeText(text);
    return true;
  } catch { /* نجرب الاحتياط */ }
  try {
    const ta = el('textarea');
    ta.value = text;
    ta.setAttribute('readonly', '');
    Object.assign(ta.style, { position: 'fixed', opacity: '0', top: '0', left: '0' });
    document.body.append(ta);
    ta.select();
    const ok = document.execCommand('copy');
    ta.remove();
    return ok;
  } catch {
    return false;
  }
}

async function toPng(blob) {
  if (blob.type === 'image/png') return blob;
  const bmp = await createImageBitmap(blob);
  const canvas = el('canvas');
  canvas.width = bmp.width;
  canvas.height = bmp.height;
  canvas.getContext('2d').drawImage(bmp, 0, 0);
  bmp.close?.();
  return new Promise((resolve, reject) =>
    canvas.toBlob((b) => (b ? resolve(b) : reject(new Error('png'))), 'image/png')
  );
}

async function copyImageBlob(url) {
  try {
    if (!navigator.clipboard?.write || !window.ClipboardItem) return false;
    // نمرر وعداً (Promise) حتى يحتفظ المتصفح بإذن النقر أثناء التحميل
    const png = fetchBlob(url).then(toPng);
    await navigator.clipboard.write([new ClipboardItem({ 'image/png': png })]);
    return true;
  } catch {
    return false;
  }
}

async function copyLink(att) {
  const ok = await copyText(att?.url || '');
  toast(ok ? 'تم نسخ الرابط' : 'تعذّر النسخ على هذا المتصفح', ok ? 'success' : 'danger');
}

// نسخ المرفق: الصورة تُنسخ كصورة، وغيرها يُنسخ رابطه
async function copyAttachment(att) {
  if (!att?.url) return;
  if (att.kind !== 'image') return copyLink(att);
  if (await copyImageBlob(att.url)) return toast('تم نسخ الصورة إلى الحافظة', 'success');
  const ok = await copyText(att.url);
  toast(
    ok ? 'لم يسمح المتصفح بنسخ الصورة، تم نسخ رابطها' : 'تعذّر النسخ على هذا المتصفح',
    ok ? 'info' : 'danger'
  );
}

// ---------- التنزيل ----------
async function fetchBlob(url, onProgress) {
  const res = await fetch(url);
  if (!res.ok) throw new Error(`HTTP ${res.status}`);
  if (!res.body || !onProgress) return res.blob();
  const total = Number(res.headers.get('content-length')) || 0;
  const reader = res.body.getReader();
  const parts = [];
  let got = 0;
  for (;;) {
    const { done, value } = await reader.read();
    if (done) break;
    parts.push(value);
    got += value.length;
    if (total) onProgress(Math.min(99, Math.round((got / total) * 100)));
  }
  return new Blob(parts, { type: res.headers.get('content-type') || 'application/octet-stream' });
}

function saveUrl(href, name) {
  const a = el('a');
  a.href = href;
  a.download = name;
  a.rel = 'noopener';
  document.body.append(a);
  a.click();
  a.remove();
}

function saveBlob(blob, name) {
  const url = URL.createObjectURL(blob);
  saveUrl(url, name);
  setTimeout(() => URL.revokeObjectURL(url), 60000);
}

async function download(att, btnEl = null) {
  if (!att?.url) return;
  const name = safeName(att.name);
  setBusy(btnEl, true, '0%');
  try {
    const blob = await fetchBlob(att.url, (p) => setBusy(btnEl, true, `${p}%`));
    saveBlob(blob, name);
    toast(`تم تنزيل: ${name}`, 'success');
  } catch {
    // احتياط: Cloudinary يجبر التنزيل بهذا المعامل دون فتح الملف في الصفحة
    saveUrl(att.url.replace('/upload/', '/upload/fl_attachment/'), name);
    toast('بدأ التنزيل', 'info');
  } finally {
    setBusy(btnEl, false);
  }
}

async function downloadMany(messages = []) {
  const list = messages.map(attOf).filter(Boolean);
  for (const att of list) {
    await download(att);
    await new Promise((r) => setTimeout(r, 400));
  }
  return list.length;
}

// ---------- العارض ----------
function closeViewer() {
  if (!current) return;
  document.removeEventListener('keydown', current.onKey, true);
  current.root.remove();
  current = null;
}

function fileCard(att) {
  const type = typeOf(att);
  const card = el('div', 'cf-card');
  const actions = el('div', 'cf-actions');
  actions.append(
    btn('download', 'تنزيل', (b) => download(att, b)),
    btn('copy', 'نسخ الرابط', () => copyLink(att)),
  );
  card.append(
    el('div', `cf-badge cf-t-${type.tone}`, type.short),
    el('b', '', att.name || 'ملف'),
    el('small', '', [type.label, fmtSize(att.size)].filter(Boolean).join(' · ')),
    el('p', 'cf-hint', 'لا تتوفر معاينة مباشرة لهذا النوع. يمكنك تنزيله أو نسخ رابطه.'),
    actions,
  );
  return card;
}

function openViewer(message) {
  const att = attOf(message);
  if (!att) return;
  ensureStyle();
  closeViewer();

  const type = typeOf(att);
  const name = att.name || 'ملف';
  const ext = extOf(name);
  const isImage = att.kind === 'image';
  const isVideo = att.kind === 'video';
  const isAudio = att.kind === 'audio';
  const isPdf = att.kind === 'pdf' || ext === 'pdf' || att.mime === 'application/pdf';
  const isOffice = !isPdf && OFFICE_RE.test(ext);
  const isText = !isImage && !isVideo && !isAudio && !isPdf && !isOffice
    && TEXT_RE.test(ext) && (Number(att.size) || 0) <= TEXT_MAX_BYTES;

  const root = el('div', 'cf-viewer');
  root.setAttribute('role', 'dialog');
  root.setAttribute('aria-modal', 'true');
  root.setAttribute('aria-label', name);

  // دوال التكبير (للصور فقط)
  let zoomSet = null;
  let zoomNow = () => 1;

  const onKey = (e) => {
    if (e.key === 'Escape') { e.preventDefault(); closeViewer(); return; }
    if (!zoomSet) return;
    if (e.key === '+' || e.key === '=') zoomSet(zoomNow() * 1.25);
    else if (e.key === '-') zoomSet(zoomNow() / 1.25);
    else if (e.key === '0') zoomSet(1);
  };
  document.addEventListener('keydown', onKey, true);
  current = { root, onKey };

  const top = el('div', 'cf-top');
  const title = el('div', 'cf-title');
  title.append(el('b', '', name), el('small', '', [type.label, fmtSize(att.size)].filter(Boolean).join(' · ')));
  top.append(
    title,
    btn('download', 'تنزيل', (b) => download(att, b), true),
    btn('copy', isImage ? 'نسخ الصورة' : 'نسخ الرابط', () => copyAttachment(att), true),
    btn('external', 'فتح في تبويب جديد', () => window.open(att.url, '_blank', 'noopener'), true),
    btn('close', 'إغلاق', () => closeViewer(), true),
  );

  const stage = el('div', 'cf-stage');
  root.append(top, stage);

  if (isImage) {
    const img = el('img');
    img.src = att.url;
    img.alt = name;
    img.draggable = false;
    img.decoding = 'async';
    stage.append(img);

    let scale = 1;
    const label = el('span', 'cf-zoom-lbl', '100%');
    const apply = (s) => {
      scale = Math.min(4, Math.max(0.25, s));
      const big = scale !== 1;
      img.style.width = big ? `${Math.round(scale * 100)}%` : '';
      img.style.maxWidth = big ? 'none' : '';
      img.style.maxHeight = big ? 'none' : '';
      label.textContent = `${Math.round(scale * 100)}%`;
    };
    zoomSet = apply;
    zoomNow = () => scale;

    img.addEventListener('dblclick', () => apply(scale > 1 ? 1 : 2.5));
    img.addEventListener('error', () => stage.replaceChildren(fileCard(att)));
    stage.addEventListener('wheel', (e) => {
      if (!e.ctrlKey) return;
      e.preventDefault();
      apply(scale * (e.deltaY < 0 ? 1.1 : 1 / 1.1));
    }, { passive: false });

    const zoomBar = el('div', 'cf-zoom');
    zoomBar.append(
      btn('minus', 'تصغير', () => apply(scale / 1.25), true),
      label,
      btn('plus', 'تكبير', () => apply(scale * 1.25), true),
      btn('reset', 'الحجم الأصلي', () => apply(1), true),
    );
    root.append(zoomBar);
  } else if (isVideo) {
    const v = el('video', 'cf-media');
    v.controls = true;
    v.playsInline = true;
    v.preload = 'metadata';
    v.src = att.url;
    v.addEventListener('error', () => stage.replaceChildren(fileCard(att)));
    stage.append(v);
  } else if (isAudio) {
    const card = el('div', 'cf-card');
    const a = el('audio');
    a.controls = true;
    a.src = att.url;
    card.append(el('div', `cf-badge cf-t-${type.tone}`, type.short), el('b', '', name), a);
    stage.append(card);
  } else if (isPdf || isOffice) {
    stage.classList.add('cf-doc');
    const frame = el('iframe');
    frame.title = name;
    frame.src = isPdf
      ? att.url
      : `https://view.officeapps.live.com/op/embed.aspx?src=${encodeURIComponent(att.url)}`;
    stage.append(frame);
    if (isOffice) {
      root.append(el('div', 'cf-note',
        'معاينة ملفات Office تتم عبر خدمة مايكروسوفت، وتحتاج اتصالاً بالإنترنت. إن لم تظهر فاستخدم زر التنزيل.'));
    }
  } else if (isText) {
    const pre = el('pre', 'cf-text', 'جارٍ تحميل المعاينة…');
    stage.append(pre);
    fetch(att.url)
      .then((r) => { if (!r.ok) throw new Error('http'); return r.text(); })
      .then((t) => {
        if (current?.root !== root) return;
        pre.textContent = t.length > TEXT_MAX_CHARS ? `${t.slice(0, TEXT_MAX_CHARS)}\n…` : t;
      })
      .catch(() => { if (current?.root === root) stage.replaceChildren(fileCard(att)); });
  } else {
    stage.append(fileCard(att));
  }

  document.body.append(root);
  stage.addEventListener('click', (e) => { if (e.target === stage) closeViewer(); });
  top.lastElementChild?.focus?.();
}

// ---------- الربط بالرسائل ----------
function withAtt(row, fn) {
  const a = attOf(row._cfMsg);
  if (a) return fn(a);
}

function buildBar(row) {
  const bar = el('div', 'cf-bar');
  bar.setAttribute('role', 'group');
  bar.setAttribute('aria-label', 'إجراءات المرفق');
  bar.append(
    btn('eye', 'عرض', () => openViewer(row._cfMsg)),
    btn('copy', 'نسخ', () => withAtt(row, copyAttachment)),
    btn('download', 'تنزيل', (b) => withAtt(row, (a) => download(a, b))),
  );
  return bar;
}

function findAttachmentEl(row, att) {
  const nodes = row.querySelectorAll('img, a[href], video, audio, iframe');
  const usable = [...nodes].filter((n) => !n.closest('.cf-bar') && !n.closest(AVATAR_SEL));
  for (const n of usable) {
    const v = n.currentSrc || n.getAttribute('src') || n.getAttribute('href') || '';
    if (sameUrl(v, att.url)) return n;
  }
  // احتياط إذا لم يتطابق الرابط حرفياً
  for (const n of usable) {
    if (n.tagName === 'IMG' && att.kind === 'image') return n;
    if (n.tagName === 'VIDEO' || n.tagName === 'AUDIO') return n;
    if (n.tagName === 'A' && /cloudinary/i.test(n.href)) return n;
  }
  return null;
}

function onRowClick(e) {
  if (document.documentElement.classList.contains('cs-sel-on')) return; // وضع التحديد له الأولوية
  if (e.button !== 0 || e.ctrlKey || e.metaKey || e.shiftKey || e.altKey) return;
  const row = e.currentTarget;
  const att = attOf(row._cfMsg);
  if (!att) return;
  const hit = e.target.closest?.('img, a[href]');
  if (!hit || !row.contains(hit) || hit.closest('.cf-bar') || hit.closest(AVATAR_SEL)) return;
  const v = hit.currentSrc || hit.getAttribute('src') || hit.getAttribute('href') || '';
  const isAttachment = sameUrl(v, att.url) || (hit.tagName === 'IMG' && att.kind === 'image');
  if (!isAttachment) return;
  e.preventDefault();
  e.stopPropagation();
  openViewer(row._cfMsg);
}

// يُستدعى لكل صف رسالة (مثل ChatSelect.attach). آمن عند تكراره.
function attach(row, message, tries = 0) {
  if (!row) return;
  row._cfMsg = message;
  ensureStyle();
  if (!row._cfBound) {
    row._cfBound = true;
    row.addEventListener('click', onRowClick, true);
  }
  const att = attOf(message);
  if (!att) return;
  const target = findAttachmentEl(row, att);
  if (!target) {
    if (tries < 3) requestAnimationFrame(() => attach(row, message, tries + 1));
    return;
  }
  if (target.nextElementSibling?.classList.contains('cf-bar')) return;
  target.insertAdjacentElement('afterend', buildBar(row));
}

export const ChatFiles = Object.freeze({
  attach,
  openViewer,
  closeViewer,
  download,
  downloadMany,
  copyAttachment,
  copyLink,
  typeOf,
  fmtSize,
});
