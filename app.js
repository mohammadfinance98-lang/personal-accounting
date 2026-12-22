const $ = id => document.getElementById(id);
const KEY = 'transactions'; // همان کلید قبلی، داده‌ها حفظ می‌شوند
let data = JSON.parse(localStorage.getItem(KEY)) || [];
let editId = null;

// [عنوان، اثر روی پول خودم، امانت، طلب، بدهی]
const TYPES = {
  income: ['درآمد', 1, 0, 0, 0], expense: ['هزینه', -1, 0, 0, 0],
  'others-in': ['دریافت امانت', 0, 1, 0, 0], 'others-out': ['برگرداندن امانت', 0, -1, 0, 0],
  'loan-given': ['قرض دادم', -1, 0, 1, 0], 'loan-taken': ['قرض گرفتم', 1, 0, 0, 1],
  'loan-repay': ['بازپرداخت بدهی', -1, 0, 0, -1], 'loan-collect': ['دریافت طلب', 1, 0, -1, 0]
};
const CATS = ['سایر', 'حقوق', 'خوراک', 'مسکن', 'رفت‌وآمد', 'قبوض', 'درمان', 'خرید', 'تفریح', 'آموزش', 'سرمایه‌گذاری'];
const MONTHS = ['فروردین', 'اردیبهشت', 'خرداد', 'تیر', 'مرداد', 'شهریور', 'مهر', 'آبان', 'آذر', 'دی', 'بهمن', 'اسفند'];

const fa = n => new Intl.NumberFormat('fa-IR', { useGrouping: false }).format(n);
const money = n => '\u2068' + Math.round(n).toLocaleString('fa-IR') + '\u2069 تومان';
const digits = s => s.replace(/[۰-۹]/g, c => c.charCodeAt(0) - 1776).replace(/[٠-٩]/g, c => c.charCodeAt(0) - 1632).replace(/\D/g, '');
const esc = s => String(s ?? '').replace(/[&<>"']/g, c => `&#${c.charCodeAt(0)};`);

/* تاریخ شمسی */
const jf = new Intl.DateTimeFormat('en-US-u-ca-persian-nu-latn', { timeZone: 'UTC', year: 'numeric', month: 'numeric', day: 'numeric' });
function toJ(date) {
  const p = Object.fromEntries(jf.formatToParts(date).map(x => [x.type, parseInt(x.value)]));
  return [p.year, p.month, p.day];
}
const isoToJ = iso => toJ(new Date(iso + 'T12:00:00Z'));
function toISO(y, m, d) {
  const t = new Date(Date.UTC(y + 621, 2, 18, 12));
  while (toJ(t)[0] !== y) t.setUTCDate(t.getUTCDate() + 1); // اول فروردین
  t.setUTCDate(t.getUTCDate() + (m <= 7 ? (m - 1) * 31 : (m - 1) * 30 + 6) + d - 1);
  return t.toISOString().slice(0, 10);
}
const showDate = iso => { const [y, m, d] = isoToJ(iso); return `${fa(d)} ${MONTHS[m - 1]} ${fa(y)}`; };
const now = new Date();
const today = toJ(new Date(Date.UTC(now.getFullYear(), now.getMonth(), now.getDate(), 12)));
let [vy, vm] = today;

const opts = (el, arr) => el.innerHTML = arr.map(([v, t]) => `<option value="${v}">${t}</option>`).join('');
opts($('type'), Object.entries(TYPES).map(([k, v]) => [k, v[0]]));
opts($('cat'), CATS.map(c => [c, c]));
opts($('m'), MONTHS.map((n, i) => [i + 1, n]));
function fillDays() {
  const y = +$('y').value, m = +$('m').value, old = +$('d').value || 1;
  let max = m <= 6 ? 31 : 30;
  if (m === 12 && isoToJ(toISO(y, 12, 30))[1] !== 12) max = 29;
  opts($('d'), Array.from({ length: max }, (_, i) => [i + 1, fa(i + 1)]));
  $('d').value = Math.min(old, max);
}
function setDate([y, m, d]) {
  const from = Math.min(y, today[0] - 10);
  opts($('y'), Array.from({ length: Math.max(y, today[0] + 1) - from + 1 }, (_, i) => [from + i, fa(from + i)]));
  $('y').value = y; $('m').value = m; fillDays(); $('d').value = d;
}
$('m').onchange = $('y').onchange = fillDays;
$('amount').oninput = e => { const v = digits(e.target.value); e.target.value = v && Number(v).toLocaleString('en-US'); };

function render() {
  localStorage.setItem(KEY, JSON.stringify(data));
  const sum = [0, 0, 0, 0], people = {};
  data.forEach(t => {
    const e = TYPES[t.type];
    if (!e) return;
    e.slice(1).forEach((k, i) => sum[i] += k * t.amount);
    if (t.person) {
      const p = people[t.person] ||= [0, 0, 0];
      p.forEach((_, i) => p[i] += e[i + 2] * t.amount);
    }
  });
  ['personal', 'others', 'given', 'taken'].forEach((id, i) => $(id).textContent = money(sum[i]));
  $('total').textContent = money(sum[0] + sum[1]);

  const rows = Object.entries(people).flatMap(([name, v]) => v.map((n, i) => n ? `<li><span>${esc(name)}<small>${['امانت او نزد من', 'به من بدهکار است', 'به او بدهکارم'][i]}</small></span><b>${money(n)}</b></li>` : ''));
  $('people').innerHTML = rows.join('');
  $('peopleBox').hidden = !rows.join('');

  const month = data.filter(t => { const [y, m] = isoToJ(t.date); return y === vy && m === vm; });
  const total = type => month.filter(t => t.type === type).reduce((s, t) => s + t.amount, 0);
  const inc = total('income'), exp = total('expense');
  $('monthName').textContent = `${MONTHS[vm - 1]} ${fa(vy)}`;
  $('inc').textContent = money(inc); $('exp').textContent = money(exp); $('net').textContent = money(inc - exp);
  const byCat = {};
  month.filter(t => t.type === 'expense').forEach(t => byCat[t.cat || 'سایر'] = (byCat[t.cat || 'سایر'] || 0) + t.amount);
  $('bars').innerHTML = Object.entries(byCat).sort((a, b) => b[1] - a[1]).map(([c, v]) =>
    `<div class="bar"><div><span>${esc(c)}</span><span>${money(v)}</span></div><progress max="${exp}" value="${v}"></progress></div>`).join('');

  const q = $('search').value.trim(), f = $('filter').value;
  const list = (q ? data : month)
    .filter(t => (!f || t.type === f || t.type.startsWith(f + '-')) && `${t.desc} ${t.person || ''} ${t.cat || ''}`.includes(q))
    .sort((a, b) => b.date.localeCompare(a.date) || b.id - a.id);
  $('list').innerHTML = list.map(t => {
    const e = TYPES[t.type], plus = e[1] + e[2] > 0;
    return `<li><span>${esc(t.desc)}<small>${showDate(t.date)}، ${e[0]}${t.person ? '، ' + esc(t.person) : ''}</small></span>
      <span class="end"><b class="${plus ? 'plus' : 'minus'}">${plus ? '+' : '−'} ${money(t.amount)}</b><br>
      <button data-edit="${esc(t.id)}">ویرایش</button><button data-del="${esc(t.id)}">حذف</button></span></li>`;
  }).join('') || '<li>تراکنشی در این بخش نیست. از فرم بالا ثبت کنید.</li>';
}

function reset() {
  editId = null; $('form').reset(); setDate(today);
  $('submit').textContent = $('formTitle').textContent = 'ثبت تراکنش';
  $('cancel').hidden = true;
}
$('cancel').onclick = reset;
$('form').onsubmit = e => {
  e.preventDefault();
  const amount = +digits($('amount').value), desc = $('desc').value.trim();
  if (!amount || !desc) return;
  const t = { id: editId || Date.now().toString(), desc, amount, type: $('type').value, cat: $('cat').value,
    person: $('person').value.trim(), date: toISO(+$('y').value, +$('m').value, +$('d').value) };
  data = data.filter(x => x.id !== editId).concat(t);
  [vy, vm] = isoToJ(t.date);
  reset(); render();
};
$('list').onclick = e => {
  const { edit, del } = e.target.dataset;
  if (del && confirm('این تراکنش حذف شود؟')) { data = data.filter(t => t.id !== del); if (del === editId) reset(); render(); }
  if (edit) {
    const t = data.find(x => x.id === edit);
    editId = edit;
    ['desc', 'type'].forEach(k => $(k).value = t[k]);
    $('person').value = t.person || ''; $('cat').value = t.cat || 'سایر';
    $('amount').value = t.amount.toLocaleString('en-US');
    setDate(isoToJ(t.date));
    $('submit').textContent = 'ذخیره تغییرات'; $('formTitle').textContent = 'ویرایش تراکنش';
    $('cancel').hidden = false; $('form').scrollIntoView();
  }
};
const move = step => { vm += step; if (vm < 1) { vm = 12; vy--; } if (vm > 12) { vm = 1; vy++; } render(); };
$('prev').onclick = () => move(-1);
$('next').onclick = () => move(1);
$('search').oninput = $('filter').onchange = render;

function download(name, text, type) {
  const a = document.createElement('a');
  a.href = URL.createObjectURL(new Blob([text], { type }));
  a.download = name; a.click();
}
$('backup').onclick = () => download('hesab-backup.json', JSON.stringify(data), 'application/json');
$('csv').onclick = () => download('hesab.csv', '\ufeff' + [['تاریخ', 'نوع', 'مبلغ', 'دسته', 'طرف حساب', 'توضیحات'],
  ...data.map(t => [showDate(t.date), TYPES[t.type][0], t.amount, t.cat, t.person, t.desc])]
  .map(r => r.map(v => `"${String(v ?? '').replace(/^[=+\-@]/, "'$&").replace(/"/g, '""')}"`).join(',')).join('\n'), 'text/csv');
$('restore').onchange = async e => {
  try {
    const next = JSON.parse(await e.target.files[0].text());
    if (!Array.isArray(next) || !next.every(t => TYPES[t.type] && t.amount > 0 && typeof t.desc === 'string' && /^\d{4}-\d\d-\d\d$/.test(t.date))) throw 0;
    if (confirm('اطلاعات فعلی با پشتیبان جایگزین شود؟')) { data = next.map(t => ({ ...t, id: String(t.id) })); reset(); render(); }
  } catch { alert('این فایل پشتیبان معتبر نیست.'); }
  e.target.value = '';
};

reset(); render();
