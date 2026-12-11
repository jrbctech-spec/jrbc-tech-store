export const products = Object.freeze({
  'nvme-256': Object.freeze({
    name: 'SSD CoreTech NVMe M.2 256 GB',
    description: 'SSD CoreTech NVMe M.2 256 GB com instalação em Palmas–TO e clonagem',
    price: 53438,
  }),
  'sata-256': Object.freeze({
    name: 'SSD CoreTech SATA III 256 GB',
    description: 'SSD CoreTech SATA III 256 GB com instalação em Palmas–TO',
    price: 40314,
  }),
});

export function isQuantity(quantity) {
  return Number.isSafeInteger(quantity) && quantity >= 1;
}

export function isCheckoutUrl(value) {
  if (typeof value !== 'string') return false;
  try {
    const url = new URL(value);
    return url.origin === 'https://checkout.infinitepay.io' &&
      url.pathname !== '/' && !url.username && !url.password;
  } catch {
    return false;
  }
}
