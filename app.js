// داده‌ها از localStorage
let transactions = JSON.parse(localStorage.getItem('transactions')) || [];

// المان‌ها
const form = document.getElementById('transaction-form');
const list = document.getElementById('transaction-list');
const totalBalance = document.getElementById('total-balance');
const loanGivenEl = document.getElementById('loan-given');
const loanTakenEl = document.getElementById('loan-taken');
const filterBtns = document.querySelectorAll('.filter-btn');

let currentFilter = 'all';

// ذخیره
function save() {
  localStorage.setItem('transactions', JSON.stringify(transactions));
}

// فرمت عدد
function formatMoney(num) {
  return new Intl.NumberFormat('fa-IR').format(num) + ' تومان';
}

// محاسبه موجودی و قرض‌ها
function calculate() {
  let balance = 0;
  let given = 0;
  let taken = 0;

  transactions.forEach(t => {
    if (t.type === 'income') balance += t.amount;
    if (t.type === 'expense') balance -= t.amount;
    if (t.type === 'loan-given') {
      given += t.amount;
      balance -= t.amount;
    }
    if (t.type === 'loan-taken') {
      taken += t.amount;
      balance += t.amount;
    }
    if (t.type === 'loan-repay') {
      // بازپرداخت قرض گرفته‌شده
      taken -= t.amount;
      balance -= t.amount;
    }
  });

  totalBalance.textContent = formatMoney(balance);
  loanGivenEl.textContent = formatMoney(given);
  loanTakenEl.textContent = formatMoney(taken);
}

// رندر لیست
function render() {
  list.innerHTML = '';

  const filtered = transactions.filter(t => {
    if (currentFilter === 'all') return true;
    if (currentFilter === 'loan') return t.type.includes('loan');
    return t.type === currentFilter;
  });

  if (filtered.length === 0) {
    list.innerHTML = '<li style="text-align:center;color:#888;">تراکنشی وجود ندارد</li>';
    return;
  }

  filtered
    .sort((a, b) => new Date(b.date) - new Date(a.date))
    .forEach((t, index) => {
      const li = document.createElement('li');
      const typeClass = t.type.includes('loan') ? 'loan' : t.type;
      const sign = (t.type === 'income' || t.type === 'loan-taken') ? '+' : '-';

      li.innerHTML = `
        <div>
          <strong>${t.desc}</strong><br>
          <small>${t.date} • ${getTypeLabel(t.type)}</small>
        </div>
        <div style="display:flex;align-items:center;gap:10px;">
          <span class="amount ${typeClass}">${sign}${formatMoney(t.amount)}</span>
          <button class="delete-btn" data-id="${t.id}">×</button>
        </div>
      `;
      list.appendChild(li);
    });

  // حذف
  document.querySelectorAll('.delete-btn').forEach(btn => {
    btn.addEventListener('click', (e) => {
      const id = e.target.dataset.id;
      transactions = transactions.filter(t => t.id !== id);
      save();
      calculate();
      render();
    });
  });
}

function getTypeLabel(type) {
  const map = {
    income: 'درآمد',
    expense: 'هزینه',
    'loan-given': 'قرض دادم',
    'loan-taken': 'قرض گرفتم',
    'loan-repay': 'بازپرداخت'
  };
  return map[type] || type;
}

// ثبت تراکنش
form.addEventListener('submit', (e) => {
  e.preventDefault();

  const desc = document.getElementById('desc').value.trim();
  const amount = Number(document.getElementById('amount').value);
  const type = document.getElementById('type').value;
  const date = document.getElementById('date').value;

  if (!desc || !amount || amount <= 0) return;

  transactions.push({
    id: Date.now().toString(),
    desc,
    amount,
    type,
    date
  });

  save();
  calculate();
  render();
  form.reset();
  document.getElementById('date').valueAsDate = new Date();
});

// فیلترها
filterBtns.forEach(btn => {
  btn.addEventListener('click', () => {
    filterBtns.forEach(b => b.classList.remove('active'));
    btn.classList.add('active');
    currentFilter = btn.dataset.filter;
    render();
  });
});

// مقداردهی اولیه
document.getElementById('date').valueAsDate = new Date();
calculate();
render();