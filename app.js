let transactions = JSON.parse(localStorage.getItem('transactions')) || [];

const form = document.getElementById('transaction-form');
const list = document.getElementById('transaction-list');
const personalEl = document.getElementById('personal-balance');
const othersEl = document.getElementById('others-balance');
const totalEl = document.getElementById('total-balance');
const loanGivenEl = document.getElementById('loan-given');
const loanTakenEl = document.getElementById('loan-taken');
const filterBtns = document.querySelectorAll('.filter-btn');

let currentFilter = 'all';

function save() {
  localStorage.setItem('transactions', JSON.stringify(transactions));
}

function formatMoney(num) {
  return new Intl.NumberFormat('fa-IR').format(Math.round(num)) + ' تومان';
}

function calculate() {
  let personal = 0;
  let others = 0;
  let given = 0;
  let taken = 0;

  transactions.forEach(t => {
    switch (t.type) {
      case 'income':
        personal += t.amount;
        break;
      case 'expense':
        personal -= t.amount;
        break;
      case 'others-in':
        others += t.amount;
        break;
      case 'others-out':
        others -= t.amount;
        break;
      case 'loan-given':
        personal -= t.amount;
        given += t.amount;
        break;
      case 'loan-taken':
        personal += t.amount;
        taken += t.amount;
        break;
      case 'loan-repay': // بازپرداخت بدهی من
        personal -= t.amount;
        taken -= t.amount;
        break;
      case 'loan-collect': // دریافت طلب من
        personal += t.amount;
        given -= t.amount;
        break;
    }
  });

  // جلوگیری از منفی شدن غیرمنطقی
  if (others < 0) others = 0;
  if (given < 0) given = 0;
  if (taken < 0) taken = 0;

  personalEl.textContent = formatMoney(personal);
  othersEl.textContent = formatMoney(others);
  totalEl.textContent = formatMoney(personal + others);
  loanGivenEl.textContent = formatMoney(given);
  loanTakenEl.textContent = formatMoney(taken);
}

function getTypeLabel(type) {
  const map = {
    income: 'درآمد شخصی',
    expense: 'هزینه شخصی',
    'others-in': 'دریافت امانت',
    'others-out': 'برگرداندن امانت',
    'loan-given': 'قرض دادم',
    'loan-taken': 'قرض گرفتم',
    'loan-repay': 'بازپرداخت بدهی',
    'loan-collect': 'دریافت طلب'
  };
  return map[type] || type;
}

function getTypeClass(type) {
  if (type === 'income' || type === 'loan-collect') return 'income';
  if (type === 'expense' || type === 'loan-repay') return 'expense';
  if (type.includes('others')) return 'others';
  return 'loan';
}

function render() {
  list.innerHTML = '';

  const filtered = transactions.filter(t => {
    if (currentFilter === 'all') return true;
    if (currentFilter === 'others') return t.type.includes('others');
    if (currentFilter === 'loan') return t.type.includes('loan');
    return t.type === currentFilter;
  });

  if (filtered.length === 0) {
    list.innerHTML = '<li class="empty-state">هنوز تراکنشی ثبت نشده</li>';
    return;
  }

  filtered
    .sort((a, b) => new Date(b.date) - new Date(a.date))
    .forEach(t => {
      const li = document.createElement('li');
      const typeClass = getTypeClass(t.type);
      const isPositive = ['income', 'others-in', 'loan-taken', 'loan-collect'].includes(t.type);
      const sign = isPositive ? '+' : '−';

      li.innerHTML = `
        <div class="tx-info">
          <strong>${t.desc}</strong>
          <small>${t.date} • ${getTypeLabel(t.type)}</small>
        </div>
        <div class="tx-amount ${typeClass}">
          <span>${sign}${formatMoney(t.amount)}</span>
          <button class="delete-btn" data-id="${t.id}">×</button>
        </div>
      `;
      list.appendChild(li);
    });

  document.querySelectorAll('.delete-btn').forEach(btn => {
    btn.addEventListener('click', e => {
      const id = e.target.dataset.id;
      transactions = transactions.filter(t => t.id !== id);
      save();
      calculate();
      render();
    });
  });
}

form.addEventListener('submit', e => {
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
