const pages = document.querySelectorAll('.page');
const mainLinks = document.querySelectorAll('#navigation a');
const filterLinks = document.querySelectorAll('.filters a');
const menu = document.querySelector('#navigation');
const menuButton = document.querySelector('#menu-button');
const watchGrid = document.querySelector('#watch-grid');
const priceRows = document.querySelector('#price-rows');
const dialog = document.querySelector('#detail');
const categories = { vintage: 'Vintage', luxury: 'Luxury', smart: 'Smart Watches' };
const money = new Intl.NumberFormat('en-US', {
  style: 'currency',
  currency: 'USD',
  maximumFractionDigits: 0
});

let watches = [];
let catalogMessage = 'Loading watches…';
let currentPage;
let dialogTrigger;

function setMenu(open) {
  menu.classList.toggle('open', open);
  menuButton.setAttribute('aria-expanded', String(open));
}

menuButton.addEventListener('click', () => setMenu(!menu.classList.contains('open')));

function setActive(links, hash) {
  for (const link of links) {
    if (link.hash === hash) {
      link.setAttribute('aria-current', 'page');
    } else {
      link.removeAttribute('aria-current');
    }
  }
}

function showPage() {
  if (location.hash === '#main' && currentPage) return;
  const [requestedPage, category] = location.hash.slice(1).split('/');
  const page = Array.from(pages).find(section => section.id === requestedPage) || pages[0];
  const filter = Object.hasOwn(categories, category) ? category : '';

  if (dialog.open) dialog.close();
  for (const section of pages) section.hidden = section !== page;
  setActive(mainLinks, '#' + page.id);

  if (page.id === 'products') {
    setActive(filterLinks, filter ? '#products/' + filter : '#products');
    showWatches(filter);
  }

  setMenu(false);
  document.title = page.id === 'home'
    ? 'Alberto Watch Company'
    : page.querySelector('h1').textContent + ' | Alberto Watch Company';

  if (currentPage !== page) {
    if (currentPage) {
      const heading = page.querySelector('h1');
      heading.tabIndex = -1;
      heading.focus({ preventScroll: true });
    }
    window.scrollTo(0, 0);
  }
  currentPage = page;
}

function showWatches(filter) {
  watchGrid.replaceChildren();
  document.querySelector('#catalog-status').textContent = catalogMessage;
  const visibleWatches = filter ? watches.filter(watch => watch.category === filter) : watches;

  for (const watch of visibleWatches) {
    const card = document.createElement('article');
    card.className = 'watch';
    const image = document.createElement('img');
    image.src = watch.image;
    image.alt = watch.alt;
    image.loading = 'lazy';

    const copy = document.createElement('div');
    copy.className = 'watch-copy';
    const line = document.createElement('small');
    line.textContent = categories[watch.category];
    const name = document.createElement('h2');
    name.textContent = watch.name;
    const price = document.createElement('p');
    price.textContent = money.format(watch.price);
    const button = document.createElement('button');
    button.type = 'button';
    button.textContent = 'View details';
    button.setAttribute('aria-label', 'View details for ' + watch.name);
    button.addEventListener('click', () => openDetail(watch, button));

    copy.append(line, name, price, button);
    card.append(image, copy);
    watchGrid.append(card);
  }
}

function openDetail(item, trigger) {
  const image = document.querySelector('#detail-image');
  const price = document.querySelector('#detail-price');
  const description = document.querySelector('#detail-description');
  document.querySelector('#detail-title').textContent = item.name;
  image.src = item.image;
  image.alt = item.alt;
  price.hidden = item.price === undefined;
  price.textContent = price.hidden ? '' : money.format(item.price);
  description.hidden = !item.description;
  description.textContent = item.description || '';
  dialogTrigger = trigger;
  dialog.showModal();
}

dialog.addEventListener('close', () => {
  if (dialogTrigger && dialogTrigger.getClientRects().length) dialogTrigger.focus();
});

for (const button of document.querySelectorAll('.gallery button')) {
  button.addEventListener('click', () => {
    const image = button.querySelector('img');
    openDetail({ name: image.alt, image: image.src, alt: image.alt }, button);
  });
}

async function loadCatalog() {
  try {
    const response = await fetch('watches.json');
    if (!response.ok) throw new Error('Unable to load catalog');
    watches = await response.json();
    for (const watch of watches) {
      const row = priceRows.insertRow();
      row.insertCell().textContent = watch.name;
      row.insertCell().textContent = categories[watch.category];
      row.insertCell().textContent = money.format(watch.price);
    }
    catalogMessage = '';
  } catch {
    catalogMessage = 'The watch catalog could not load. Start the local server, then reload this page.';
  }
  document.querySelector('#price-status').textContent = catalogMessage;
  if (currentPage.id === 'products') showPage();
}

function countVisit() {
  let count = 1;
  try {
    const previous = Number(localStorage.getItem('alberto-visit-count'));
    if (Number.isSafeInteger(previous) && previous > 0) count += previous;
    localStorage.setItem('alberto-visit-count', String(count));
  } catch {
    // The site still works when browser storage is blocked.
  }
  document.querySelector('#visit-count').textContent = count;
}

const tickerText = document.querySelector('#ticker-text');
const tickerCopy = document.querySelector('#ticker-copy');
const tickerButton = document.querySelector('#ticker-button');
const locationButton = document.querySelector('#location-button');
let locationText = 'Location off';

function updateTicker() {
  const now = new Date();
  const date = now.toLocaleDateString(undefined, { dateStyle: 'full' });
  tickerText.textContent = date + '  •  ' + now.toLocaleTimeString() + '  •  ' + locationText;
  tickerCopy.textContent = tickerText.textContent;
}

tickerButton.addEventListener('click', () => {
  const paused = tickerButton.closest('.ticker').classList.toggle('paused');
  tickerButton.textContent = paused ? 'Play' : 'Pause';
  tickerButton.setAttribute('aria-label', paused ? 'Resume ticker' : 'Pause ticker');
  tickerButton.title = tickerButton.getAttribute('aria-label');
});

locationButton.addEventListener('click', () => {
  if (!navigator.geolocation || !window.isSecureContext) {
    locationText = 'Location requires localhost or HTTPS';
    updateTicker();
    return;
  }

  locationButton.disabled = true;
  locationText = 'Finding location…';
  updateTicker();
  navigator.geolocation.getCurrentPosition(position => {
    const { latitude, longitude } = position.coords;
    locationText = 'Location ' + latitude.toFixed(2) + '°, ' + longitude.toFixed(2) + '°';
    locationButton.disabled = false;
    updateTicker();
  }, error => {
    locationText = error.code === 1 ? 'Location permission declined' : 'Location unavailable';
    locationButton.disabled = false;
    updateTicker();
  }, { timeout: 8000 });
});

window.addEventListener('hashchange', showPage);
showPage();
loadCatalog();
countVisit();
updateTicker();
setInterval(updateTicker, 1000);
