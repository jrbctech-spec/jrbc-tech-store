import { isCheckoutUrl, isQuantity, products } from '../../js/ssd-catalog.mjs';

function json(data, status = 200) {
  return Response.json(data, { status, headers: { 'Cache-Control': 'no-store' } });
}

async function readCart(request) {
  if (!/^application\/json(?:\s*;|$)/i.test(request.headers.get('Content-Type') || '')) {
    throw new Error('Formato inválido.');
  }
  if (!request.body) throw new Error('Carrinho vazio.');
  const reader = request.body.getReader();
  const decoder = new TextDecoder();
  let size = 0;
  let text = '';
  while (true) {
    const { value, done } = await reader.read();
    if (done) break;
    size += value.byteLength;
    if (size > 2048) {
      await reader.cancel();
      throw new Error('Carrinho muito grande.');
    }
    text += decoder.decode(value, { stream: true });
  }
  return JSON.parse(text + decoder.decode()).items;
}

function checkoutSettings(env) {
  const handle = env.INFINITEPAY_HANDLE?.trim();
  if (env.INFINITEPAY_CHECKOUT_ENABLED !== 'true' || !handle || !/^[a-zA-Z0-9_-]+$/.test(handle)) {
    return null;
  }

  const stock = Object.fromEntries([
    ['nvme-256', env.STOCK_NVME_256],
    ['sata-256', env.STOCK_SATA_256],
  ].map(([id, value]) => [id, /^\d+$/.test(value?.trim() ?? '') ? Number(value) : NaN]));
  if (!Object.values(stock).every(value => Number.isSafeInteger(value) && value >= 0)) return null;
  return { handle, stock };
}

export async function onRequest({ request, env }) {
  const settings = checkoutSettings(env);
  if (request.method === 'GET') return json({ stock: settings?.stock ?? null });

  if (request.method !== 'POST') {
    return new Response(null, { status: 405, headers: { Allow: 'GET, POST' } });
  }

  if (!settings) {
    return json({ error: 'O checkout do carrinho está indisponível. Use os links individuais.' }, 503);
  }
  const { handle, stock } = settings;

  let cart;
  try {
    cart = await readCart(request);
  } catch {
    return json({ error: 'Carrinho inválido.' }, 400);
  }
  if (!Array.isArray(cart) || !cart.length || cart.length > Object.keys(products).length) {
    return json({ error: 'Carrinho inválido.' }, 400);
  }

  const ids = new Set();
  const items = [];
  for (const entry of cart) {
    if (!entry || typeof entry.id !== 'string' || !Object.hasOwn(products, entry.id) ||
        ids.has(entry.id) || !isQuantity(entry.quantity)) {
      return json({ error: 'Produto ou quantidade inválida.' }, 400);
    }
    if (entry.quantity > stock[entry.id]) {
      return json({ error: 'A quantidade solicitada excede o estoque disponível.' }, 409);
    }
    ids.add(entry.id);
    const { price, description } = products[entry.id];
    items.push({ price, description, quantity: entry.quantity });
  }

  try {
    const response = await fetch('https://api.checkout.infinitepay.io/links', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ handle, items }),
      redirect: 'error',
      signal: AbortSignal.timeout(10000),
    });
    if (response.ok) {
      const result = await response.json();
      const url = result.checkout_url ?? result.link ?? result.url;
      if (isCheckoutUrl(url)) return json({ url });
    }
  } catch {
    // A vitrine mantém os links individuais disponíveis se o provedor falhar.
  }
  return json({ error: 'Não foi possível abrir o checkout. Tente novamente ou use os links individuais.' }, 502);
}
