import { isCheckoutUrl, isQuantity, products } from './ssd-catalog.mjs';

const storageKey = 'jrbc-ssd-cart';
const tbody = document.querySelector('#cart-items');
const subtotal = document.querySelector('#cart-subtotal');
const empty = document.querySelector('#cart-empty');
const checkout = document.querySelector('#cart-checkout');
const status = document.querySelector('#cart-status');
const count = document.querySelector('#cart-count');
const addButtons = [...document.querySelectorAll('[data-add]')];
const currency = new Intl.NumberFormat('pt-BR', { style: 'currency', currency: 'BRL' });
const format = cents => currency.format(cents / 100);
const cart = new Map();
let stock = null;
const limit = id => stock?.[id] ?? 0;
let pending = false;

try {
  const stored = JSON.parse(localStorage.getItem(storageKey) || '{}');
  for (const id of Object.keys(products)) {
    if (isQuantity(stored?.[id])) cart.set(id, stored[id]);
  }
} catch {
  // O carrinho continua utilizável nesta página se o armazenamento estiver indisponível.
}

function update() {
  let items = 0;
  let total = 0;
  for (const [id, quantity] of cart) {
    items += quantity;
    total += products[id].price * quantity;
  }
  count.textContent = String(items);
  subtotal.textContent = format(total);
  empty.hidden = cart.size > 0;
  checkout.disabled = pending || !cart.size;
  for (const button of addButtons) {
    button.disabled = pending || (cart.get(button.dataset.add) || 0) >= limit(button.dataset.add);
  }
  for (const control of tbody.querySelectorAll('input, button')) control.disabled = pending;
}

function render() {
  tbody.replaceChildren();
  for (const [id, quantity] of cart) {
    const product = products[id];
    const row = document.querySelector('#cart-row').content.cloneNode(true);
    const name = row.querySelector('[data-name]');
    const input = row.querySelector('input');
    const lineTotal = row.querySelector('[data-line-total]');
    const remove = row.querySelector('button');
    name.textContent = product.name;
    input.value = quantity;
    input.max = limit(id);
    input.setAttribute('aria-label', 'Quantidade de ' + product.name);
    lineTotal.textContent = format(product.price * quantity);
    remove.setAttribute('aria-label', 'Remover ' + product.name);
    input.addEventListener('change', () => {
      if (!isQuantity(input.valueAsNumber) || input.valueAsNumber > limit(id)) {
        input.value = cart.get(id);
        status.textContent = 'Informe uma quantidade inteira entre 1 e ' + limit(id) + '.';
        return;
      }
      cart.set(id, input.valueAsNumber);
      lineTotal.textContent = format(product.price * input.valueAsNumber);
      save();
      update();
      status.textContent = 'Quantidade atualizada.';
    });
    remove.addEventListener('click', () => {
      cart.delete(id);
      save();
      render();
      (tbody.querySelector('button') || addButtons[0]).focus();
      status.textContent = product.name + ' removido do carrinho.';
    });
    tbody.append(row);
  }
  update();
}

function save() {
  try {
    localStorage.setItem(storageKey, JSON.stringify(Object.fromEntries(cart)));
  } catch {
    // A sessão atual mantém o carrinho em memória.
  }
}

for (const button of addButtons) {
  const id = button.dataset.add;
  const product = products[id];
  button.closest('article').querySelector('[data-unit-price]').textContent = format(product.price);
  button.addEventListener('click', () => {
    const quantity = (cart.get(id) || 0) + 1;
    if (!isQuantity(quantity) || quantity > limit(id)) {
      status.textContent = 'Limite por produto atingido.';
      return;
    }
    cart.set(id, quantity);
    save();
    render();
    status.textContent = product.name + ' adicionado ao carrinho.';
  });
}

checkout.addEventListener('click', async () => {
  if (pending || !cart.size) return;
  pending = true;
  update();
  status.textContent = 'Abrindo o checkout da InfinitePay…';
  try {
    const items = Array.from(cart, ([id, quantity]) => ({ id, quantity }));
    const response = await fetch('/api/checkout', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ items }),
      signal: AbortSignal.timeout(15000),
    });
    const result = await response.json();
    if (!response.ok || !isCheckoutUrl(result.url)) throw new Error();
    window.location.assign(result.url);
  } catch {
    status.textContent = 'Não foi possível abrir o checkout. Tente novamente ou use os links individuais.';
    pending = false;
    update();
  }
});

window.addEventListener('pageshow', event => {
  if (event.persisted) {
    pending = false;
    status.textContent = '';
    update();
  }
});

async function initialize() {
  try {
    const response = await fetch('/api/checkout', { signal: AbortSignal.timeout(5000) });
    if (!response.ok) return;
    const result = await response.json();
    if (!result.stock || !Object.keys(products).every(id =>
      Number.isSafeInteger(result.stock[id]) && result.stock[id] >= 0
    )) return;
    stock = result.stock;
  } catch {
    return;
  }

  for (const [id, quantity] of cart) {
    if (!limit(id)) cart.delete(id);
    else cart.set(id, Math.min(quantity, limit(id)));
  }
  save();
  document.querySelector('#carrinho').hidden = false;
  document.querySelector('.cart-link').hash = 'carrinho';
  for (const button of addButtons) button.hidden = limit(button.dataset.add) === 0;
  render();
}

initialize();
