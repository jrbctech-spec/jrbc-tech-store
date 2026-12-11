const search = document.querySelector('.search input');
const filters = document.querySelectorAll('[data-filter]');
const results = document.querySelector('#results');
const normalize = value => value.toLowerCase().normalize('NFD')
  .replace(/[\u0300-\u036f]/g, '').replace(/[^a-z0-9]+/g, ' ').trim();
const items = Array.from(document.querySelectorAll('[data-category]'), element => ({
  element,
  category: element.dataset.category,
  text: normalize((element.dataset.tags || '') + ' ' + element.textContent)
}));
let category = 'all';

function filterStore() {
  const query = normalize(search.value);
  const terms = query.split(' ');
  let count = 0;
  for (const item of items) {
    item.element.hidden = (category !== 'all' && category !== item.category)
      || !terms.every(term => item.text.includes(term));
    if (!item.element.hidden) count++;
  }
  for (const section of document.querySelectorAll('#ssds, #coretech')) {
    section.hidden = !section.querySelector('article:not([hidden])');
  }
  const filtered = category !== 'all' || Boolean(query);
  document.querySelector('.hero').hidden = filtered;
  document.querySelector('.filter-summary').hidden = !filtered;
  results.textContent = !filtered ? '' : count ? 'Resultados encontrados: ' + count
    : 'Nenhum resultado. Tente outra busca ou selecione Todos.';
}

for (const button of filters) {
  button.addEventListener('click', () => {
    category = button.dataset.filter;
    search.value = '';
    for (const option of filters) option.setAttribute('aria-pressed', String(option === button));
    filterStore();
  });
}
document.querySelector('#clear-filters').addEventListener('click', () => {
  const all = document.querySelector('[data-filter="all"]');
  all.click();
  all.scrollIntoView({ block: 'nearest', inline: 'start' });
  search.focus();
});
search.addEventListener('input', filterStore);
window.addEventListener('pageshow', filterStore);

document.querySelector('#quote').addEventListener('submit', event => {
  event.preventDefault();
  const data = new FormData(event.currentTarget);
  const message = 'Olá, gostaria de uma cotação via Ingram.' +
    '\nEmpresa: ' + data.get('company').trim() +
    '\nSolução: ' + data.get('solution').trim() +
    '\nUsuários: ' + data.get('users');
  window.open('https://wa.me/5563936180837?text=' + encodeURIComponent(message), '_blank', 'noopener');
});

for (const photo of document.querySelectorAll('.catalog-card img')) {
  const fallback = () => { photo.classList.add('missing'); };
  photo.addEventListener('error', fallback);
  if (photo.complete && !photo.naturalWidth) fallback();
}
