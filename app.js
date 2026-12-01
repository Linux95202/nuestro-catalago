const STORAGE_KEY = 'nexus_catalog_state_v1';

const DEFAULT_DATA = {
  references: [
    {
      id: 'ref-1',
      url: 'https://images.unsplash.com/photo-1611162617474-5b21e879e113?auto=format&fit=crop&w=600&q=80',
      title: 'Entrega Streaming 4K — Activación 2 min'
    },
    {
      id: 'ref-2',
      url: 'https://images.unsplash.com/photo-1677442136019-21780ecad995?auto=format&fit=crop&w=600&q=80',
      title: 'ChatGPT Plus — Cuenta verificada'
    },
    {
      id: 'ref-3',
      url: 'https://images.unsplash.com/photo-1618005182384-a83a8bd57fbe?auto=format&fit=crop&w=600&q=80',
      title: 'Midjourney Pro — Cliente satisfecho'
    },
    {
      id: 'ref-4',
      url: 'https://images.unsplash.com/photo-1550745165-9bc0b252726f?auto=format&fit=crop&w=600&q=80',
      title: 'Combo IA + Streaming entregado'
    },
    {
      id: 'ref-5',
      url: 'https://images.unsplash.com/photo-1633356122544-f134324a6cee?auto=format&fit=crop&w=600&q=80',
      title: 'Renovación mensual garantizada'
    }
  ],
  products: [
    {
      id: 'prod-1',
      name: 'ChatGPT Plus (1 Mes)',
      category: 'IA',
      price: 20.0,
      promoPrice: 12.99,
      badge: '-35% OFF',
      featured: true,
      image: '',
      desc: 'Acceso completo a GPT-4o, generación de imágenes y análisis avanzado.'
    },
    {
      id: 'prod-2',
      name: 'Claude Pro (1 Mes)',
      category: 'IA',
      price: 20.0,
      promoPrice: 13.5,
      badge: 'Top Ventas',
      featured: true,
      image: '',
      desc: 'Ideal para programación, redacción larga y proyectos complejos.'
    },
    {
      id: 'prod-3',
      name: 'Midjourney Pro',
      category: 'IA',
      price: 30.0,
      promoPrice: 18.0,
      badge: 'Oferta',
      featured: true,
      image: '',
      desc: 'Generación rápida de imágenes fotorrealistas en alta resolución.'
    },
    {
      id: 'prod-4',
      name: 'Netflix 4K UHD (1 Mes)',
      category: 'Streaming',
      price: 15.99,
      promoPrice: 6.99,
      badge: '-56% OFF',
      image: '',
      desc: 'Perfil privado con PIN, calidad Ultra HD y garantía total.'
    },
    {
      id: 'prod-5',
      name: 'Spotify Premium Individual',
      category: 'Streaming',
      price: 10.99,
      promoPrice: 4.99,
      badge: 'Promo',
      image: '',
      desc: 'Música sin anuncios, descargas offline y audio de alta calidad.'
    },
    {
      id: 'prod-6',
      name: 'Canva Pro (1 Año)',
      category: 'Otros',
      price: 55.0,
      promoPrice: 14.99,
      badge: 'Anual',
      image: '',
      desc: 'Todas las plantillas premium, quitafondos y kit de marca.'
    }
  ],
  funnels: [
    {
      id: 'fun-1',
      title: 'Pack Creador IA Total',
      subtitle: 'Oferta relámpago: llévate ChatGPT Plus + Claude Pro + Midjourney en un solo acceso con descuento único.',
      triggerProductId: 'prod-1',
      productIds: ['prod-1', 'prod-2', 'prod-3'],
      bundlePrice: 34.99,
      expiresAt: Date.now() + 25 * 60 * 1000
    },
    {
      id: 'fun-2',
      title: 'Combo IA + Streaming VIP',
      subtitle: 'Productividad y entretenimiento en un solo pago único antes de que termine el reloj.',
      triggerProductId: 'prod-4',
      productIds: ['prod-1', 'prod-4', 'prod-5'],
      bundlePrice: 19.99,
      expiresAt: Date.now() + 12 * 60 * 1000
    }
  ],
  settings: {
    storeTitle: 'NUESTRO CATÁLOGO PREMIUM',
    adminPassword: 'admin2026',
    whatsapp: '51987654321',
    exchangeRate: 3.75,
    payments: {
      yape: {
        name: 'NexusStream Perú',
        account: '987 654 321',
        image: ''
      },
      binance: {
        name: 'NexusPay Global',
        account: 'ID: 482910384',
        image: ''
      },
      paypal: {
        name: 'NexusStream International',
        account: 'pagos@nexusstream.com',
        image: ''
      }
    }
  }
};

let state = loadState();
let currentCategory = 'all';
let catalogSearchQuery = '';
let rotatedProductOrder = [];
let currentCurrency = 'PEN';
let activeCheckoutItem = null;
let selectedPayMethod = 'yape';

function loadState() {
  try {
    const raw = localStorage.getItem(STORAGE_KEY);
    if (!raw) return structuredClone(DEFAULT_DATA);
    const parsed = JSON.parse(raw);
    return {
      references: parsed.references || [],
      products: parsed.products || [],
      funnels: parsed.funnels || [],
      settings: parsed.settings || structuredClone(DEFAULT_DATA.settings)
    };
  } catch {
    return structuredClone(DEFAULT_DATA);
  }
}

const GH_SYNC_KEY = 'nexus_github_sync_cfg_v1';

function getGitHubSyncConfig() {
  try {
    return JSON.parse(localStorage.getItem(GH_SYNC_KEY) || 'null');
  } catch {
    return null;
  }
}

let ghSyncTimer = null;
async function publishCatalogToGitHub(manual = false) {
  const cfg = getGitHubSyncConfig();
  if (!cfg || !cfg.repo || !cfg.token) {
    if (manual) showToast('Configura tu repositorio y token de GitHub primero');
    return;
  }

  const statusEl = document.getElementById('ghSyncStatus');
  if (statusEl) statusEl.textContent = '⏳ Publicando cambios automáticamente en GitHub Pages...';

  const branch = cfg.branch || 'main';
  const apiUrl = `https://api.github.com/repos/${cfg.repo}/contents/catalog-data.json`;
  const headers = {
    Authorization: `Bearer ${cfg.token}`,
    Accept: 'application/vnd.github+json',
    'Content-Type': 'application/json'
  };

  try {
    let sha = undefined;
    const getRes = await fetch(`${apiUrl}?ref=${encodeURIComponent(branch)}`, { headers });
    if (getRes.ok) {
      const existing = await getRes.json();
      sha = existing.sha;
    }

    const payloadObj = {
      ...state,
      syncedAt: new Date().toISOString()
    };
    const jsonStr = JSON.stringify(payloadObj, null, 2);
    const bytes = new TextEncoder().encode(jsonStr);
    let binary = '';
    bytes.forEach((b) => (binary += String.fromCharCode(b)));
    const contentB64 = btoa(binary);

    const putRes = await fetch(apiUrl, {
      method: 'PUT',
      headers,
      body: JSON.stringify({
        message: `Actualización automática del catálogo (${new Date().toLocaleString('es-PE')})`,
        content: contentB64,
        branch,
        ...(sha ? { sha } : {})
      })
    });

    if (putRes.ok) {
      if (statusEl) statusEl.textContent = `✔ Publicado automáticamente en ${cfg.repo} (${new Date().toLocaleTimeString('es-PE')})`;
      if (manual) showToast('Catálogo publicado automáticamente en GitHub Pages');
    } else {
      const errData = await putRes.json().catch(() => ({}));
      if (statusEl) statusEl.textContent = `⚠️ Error al publicar en GitHub: ${errData.message || putRes.status}`;
    }
  } catch (err) {
    if (statusEl) statusEl.textContent = `⚠️ Error de red al publicar en GitHub: ${err.message}`;
  }
}

function saveState() {
  localStorage.setItem(STORAGE_KEY, JSON.stringify(state));
  // Si el admin conectó GitHub, auto-publica en segundo plano sin intervención manual
  if (document.getElementById('adminShell') && getGitHubSyncConfig()?.token) {
    clearTimeout(ghSyncTimer);
    ghSyncTimer = setTimeout(() => publishCatalogToGitHub(false), 1200);
  }
}

function showToast(message) {
  const toast = document.getElementById('toast');
  toast.textContent = message;
  toast.classList.remove('hidden');
  clearTimeout(showToast._timer);
  showToast._timer = setTimeout(() => toast.classList.add('hidden'), 2600);
}

function getRate() {
  return Number(state.settings?.exchangeRate) || 3.75;
}

function formatMoney(penVal) {
  const num = Number(penVal);
  if (currentCurrency === 'PEN') {
    return `S/ ${num.toFixed(2)}`;
  }
  return `$${(num / getRate()).toFixed(2)}`;
}

function formatUSD(penVal) {
  return `$${(Number(penVal) / getRate()).toFixed(2)} USD`;
}

function formatPEN(penVal) {
  return `S/ ${Number(penVal).toFixed(2)}`;
}

async function detectCurrencyByIP() {
  const cached = sessionStorage.getItem('nexus_detected_currency');
  if (cached === 'PEN' || cached === 'USD') {
    currentCurrency = cached;
    return;
  }

  try {
    const controller = new AbortController();
    const timer = setTimeout(() => controller.abort(), 3000);
    const res = await fetch('https://ipapi.co/json/', { signal: controller.signal });
    clearTimeout(timer);
    if (res.ok) {
      const data = await res.json();
      currentCurrency = data.country_code === 'PE' ? 'PEN' : 'USD';
      sessionStorage.setItem('nexus_detected_currency', currentCurrency);
      return;
    }
  } catch {
    // Fallback por zona horaria si la API de IP no responde
  }

  try {
    const tz = Intl.DateTimeFormat().resolvedOptions().timeZone || '';
    currentCurrency = tz === 'America/Lima' ? 'PEN' : 'USD';
  } catch {
    currentCurrency = 'PEN';
  }
}

/* ==================== 1. CARRUSEL CONTINUO DE REFERENCIAS ==================== */
function createRefCard(ref) {
  const card = document.createElement('div');
  card.className = 'ref-card';
  card.innerHTML = `
    <div class="ref-image-box">
      <img src="${ref.url}" alt="${ref.title || 'Referencia'}" loading="lazy" decoding="async" onerror="this.src='data:image/svg+xml;utf8,<svg xmlns=%22http://www.w3.org/2000/svg%22 width=%22400%22 height=%22400%22><rect width=%22100%%22 height=%22100%%22 fill=%22%2318181c%22/><text x=%2250%%22 y=%2250%%22 fill=%22%23a1a1aa%22 font-family=%22sans-serif%22 font-size=%2218%22 text-anchor=%22middle%22>Imagen URL</text></svg>'" />
      <span class="ref-trust-badge">
        <svg width="14" height="14" viewBox="0 0 24 24" aria-hidden="true">
          <path fill="#04150d" d="M12 1.5l2.47 1.66 2.94-.37 1.28 2.68 2.68 1.28-.37 2.94L22.5 12l-1.5 2.31.37 2.94-2.68 1.28-1.28 2.68-2.94-.37L12 22.5l-2.47-1.66-2.94.37-1.28-2.68-2.68-1.28.37-2.94L1.5 12l1.5-2.31-.37-2.94 2.68-1.28 1.28-2.68 2.94.37L12 1.5z"/>
          <path fill="#00ff87" d="M10.4 15.6l-3.2-3.2 1.4-1.4 1.8 1.8 4.9-4.9 1.4 1.4-6.3 6.3z"/>
        </svg>
        Compra Verificada
      </span>
    </div>
    <div class="ref-caption"><span class="ref-check">✓</span><span>${ref.title || 'Entrega inmediata confirmada'}</span></div>
  `;
  return card;
}

function renderCarousel() {
  const track = document.getElementById('carouselTrack');
  if (!track) return;
  track.innerHTML = '';

  if (state.references.length === 0) {
    track.style.animation = 'none';
    track.innerHTML = `<p style="color:var(--text-muted)">No hay referencias aún. Agrégalas desde el Panel Admin.</p>`;
    return;
  }

  // Asegurar que cada grupo llene más que el ancho de pantalla para evitar huecos al reiniciar
  let baseGroup = [...state.references];
  while (baseGroup.length < 7) {
    baseGroup = baseGroup.concat(state.references);
  }

  const group1 = document.createElement('div');
  group1.className = 'marquee-group';
  baseGroup.forEach((ref) => group1.appendChild(createRefCard(ref)));

  const group2 = document.createElement('div');
  group2.className = 'marquee-group';
  group2.setAttribute('aria-hidden', 'true');
  baseGroup.forEach((ref) => group2.appendChild(createRefCard(ref)));

  track.appendChild(group1);
  track.appendChild(group2);

  track.style.animation = '';
  const duration = Math.max(42, baseGroup.length * 7.5);
  track.style.animationDuration = `${duration}s`;
}

/* ==================== 2. PRODUCTOS DESTACADOS ==================== */
function getCategoryClass(cat) {
  const c = (cat || '').toLowerCase();
  if (c.includes('streaming')) return 'cat-streaming';
  if (c.includes('inteligencia') || c === 'ia') return 'cat-ia';
  if (c.includes('música') || c.includes('musica')) return 'cat-musica';
  if (c.includes('video')) return 'cat-video';
  if (c.includes('licencia')) return 'cat-licencias';
  return 'cat-otros';
}

function getProductBrandIcon(prod) {
  const n = (prod.name || '').toLowerCase();
  const makeLogo = (file, glow) =>
    `<span class="product-brand-icon" style="box-shadow:0 0 12px ${glow};"><img src="./assets/logos/${file}" alt="${prod.name}" loading="lazy" decoding="async" /></span>`;

  const matches = [];
  if (n.includes('apple music')) matches.push(makeLogo('applemusic.svg', 'rgba(250,36,60,0.55)'));
  else if (n.includes('apple')) matches.push(makeLogo('appletv.svg', 'rgba(255,255,255,0.35)'));

  if (n.includes('netflix')) matches.push(makeLogo('netflix.svg', 'rgba(229,9,20,0.65)'));
  if (n.includes('crunchy')) matches.push(makeLogo('crunchyroll.svg', 'rgba(244,117,33,0.65)'));
  if (n.includes('paramount') || n.includes('paramoun')) matches.push(makeLogo('paramount.svg', 'rgba(0,100,255,0.65)'));
  if (n.includes('disney')) matches.push(makeLogo('disney.png', 'rgba(59,130,246,0.65)'));
  if (n.includes('hbo')) matches.push(`<span class="product-brand-icon" style="padding:0;box-shadow:0 0 14px rgba(147,51,234,0.8);"><img src="./assets/logos/hbomax.png" alt="HBO Max" style="object-fit:cover;filter:contrast(1.12) saturate(1.15);" loading="lazy" decoding="async" /></span>`);
  if (n.includes('prime')) matches.push(makeLogo('primevideo.png', 'rgba(0,168,225,0.65)'));
  if (n.includes('youtube')) matches.push(makeLogo('youtube.svg', 'rgba(255,0,0,0.65)'));
  if (n.includes('spotify')) matches.push(makeLogo('spotify.svg', 'rgba(29,185,84,0.65)'));
  if (n.includes('gpt') || n.includes('openai')) matches.push(makeLogo('chatgpt.png', 'rgba(16,163,127,0.65)'));
  if (n.includes('claude')) matches.push(makeLogo('claude.svg', 'rgba(217,119,87,0.65)'));
  if (n.includes('perplex') || n.includes('perpelx')) matches.push(makeLogo('perplexity.svg', 'rgba(31,184,205,0.65)'));
  if (n.includes('grok')) matches.push(makeLogo('grok.png', 'rgba(255,255,255,0.45)'));
  if (n.includes('gemini')) matches.push(makeLogo('gemini.svg', 'rgba(66,133,244,0.65)'));
  if (n.includes('capcut')) matches.push(makeLogo('capcut.png', 'rgba(0,240,255,0.55)'));
  if (n.includes('canva')) matches.push(makeLogo('canva.png', 'rgba(0,196,204,0.65)'));
  if (n.includes('adobe')) matches.push(makeLogo('adobe.png', 'rgba(255,0,0,0.65)'));
  if (n.includes('windows') || n.includes('win')) matches.push(makeLogo('windows.png', 'rgba(0,120,212,0.65)'));
  if (n.includes('office')) matches.push(makeLogo('office.png', 'rgba(234,62,35,0.65)'));
  if (n.includes('autocad') || n.includes('civil') || n.includes('revit')) matches.push(makeLogo('autocad.svg', 'rgba(6,150,215,0.65)'));
  if (n.includes('turnitin')) matches.push(makeLogo('turnitin.png', 'rgba(0,112,205,0.65)'));

  if (matches.length > 0) {
    return `<span class="brand-icons-group">${matches.slice(0, 3).join('')}</span>`;
  }
  return `<span class="product-brand-icon" style="color:#a5b4fc;font-size:0.8rem;">⚡</span>`;
}

function renderFeaturedProducts() {
  const grid = document.getElementById('featuredGrid');
  if (!grid) return;
  grid.innerHTML = '';

  const featuredList = state.products.filter((p) => p.featured);
  const items = featuredList.length ? featuredList : state.products.slice(0, 3);
  const frag = document.createDocumentFragment();

  items.forEach((prod) => {
    const hasPromo = prod.promoPrice !== null && prod.promoPrice !== '' && Number(prod.promoPrice) > 0;
    const finalPrice = hasPromo ? prod.promoPrice : prod.price;
    const linkedFunnel = state.funnels.find((f) => f.triggerProductId === prod.id);

    const card = document.createElement('div');
    card.className = 'featured-card';
    card.innerHTML = `
      <div class="featured-thumb ${linkedFunnel ? 'has-funnel' : ''}" title="${linkedFunnel ? 'Haz clic para ver el embudo de este producto' : ''}">
        ${
          prod.image
            ? `<img src="${prod.image}" alt="${prod.name}" loading="lazy" decoding="async" />`
            : `<span class="product-fallback-icon">${getCategoryIcon(prod.category)}</span>`
        }
        <div class="featured-badges">
          <span class="badge-destacado">Destacado</span>
          ${hasPromo || prod.badge ? `<span class="badge-oferta">${prod.badge || 'Oferta'}</span>` : ''}
        </div>
        ${linkedFunnel ? `<span class="product-funnel-hint">Ver Embudo ⚡</span>` : ''}
      </div>

      <h3 class="featured-title title-verified-row">
        ${getProductBrandIcon(prod)}
        <span>${prod.name}</span>
      </h3>

      <div class="featured-price-row">
        <span class="featured-price-now">${formatMoney(finalPrice)}</span>
        ${hasPromo ? `<span class="featured-price-old">${formatMoney(prod.price)}</span>` : ''}
      </div>

      <button type="button" class="btn-gold-buy">
        <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round"><circle cx="9" cy="21" r="1"/><circle cx="20" cy="21" r="1"/><path d="M1 1h4l2.68 13.39a2 2 0 0 0 2 1.61h9.72a2 2 0 0 0 2-1.61L23 6H6"/></svg>
        Comprar ahora
      </button>
    `;

    card.querySelector('.featured-thumb').style.cursor = 'pointer';
    card.querySelector('.featured-thumb').addEventListener('click', () => {
      window.location.href = `producto.html?id=${encodeURIComponent(prod.id)}`;
    });
    card.querySelector('.featured-title').style.cursor = 'pointer';
    card.querySelector('.featured-title').addEventListener('click', () => {
      window.location.href = `producto.html?id=${encodeURIComponent(prod.id)}`;
    });

    card.querySelector('.btn-gold-buy').addEventListener('click', () => {
      openCheckout(prod.name, finalPrice);
    });

    frag.appendChild(card);
  });

  grid.appendChild(frag);
}

function formatCountdown(ms) {
  if (ms <= 0) return '00:00:00';
  const totalSec = Math.floor(ms / 1000);
  const hrs = String(Math.floor(totalSec / 3600)).padStart(2, '0');
  const mins = String(Math.floor((totalSec % 3600) / 60)).padStart(2, '0');
  const secs = String(totalSec % 60).padStart(2, '0');
  return `${hrs}:${mins}:${secs}`;
}

function tickCountdowns() {
  const timers = document.querySelectorAll('.countdown-timer');
  if (!timers.length) return;
  timers.forEach((el) => {
    let expires = Number(el.dataset.expires);
    const durationMins = Math.max(1, Number(el.dataset.durationMinutes) || 15);
    let diff = expires - Date.now();

    // Temporizador evergreen: nunca llega a 0 ni bloquea la oferta; se reinicia automáticamente
    if (diff <= 1000) {
      expires = Date.now() + durationMins * 60 * 1000;
      el.dataset.expires = String(expires);
      diff = expires - Date.now();
    }
    el.textContent = formatCountdown(diff);
  });
}

/* ==================== 3. CATÁLOGO DE PRODUCTOS ==================== */
function getCategoryIcon(cat) {
  if (cat === 'IA' || cat === 'Inteligencia Artificial') {
    return `<svg width="22" height="22" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round"><path d="M12 2a4 4 0 0 1 4 4v2h2a4 4 0 0 1 0 8h-2v2a4 4 0 0 1-8 0v-2H6a4 4 0 0 1 0-8h2V6a4 4 0 0 1 4-4z"/></svg>`;
  }
  if (cat === 'Streaming') {
    return `<svg width="22" height="22" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round"><polygon points="5 3 19 12 5 21 5 3"/></svg>`;
  }
  return `<svg width="22" height="22" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round"><polygon points="13 2 3 14 12 14 11 22 21 10 12 10 13 2"/></svg>`;
}

function renderCategoryTabs() {
  const tabsWrap = document.getElementById('categoryTabs');
  if (!tabsWrap) return;
  const cats = state.categories?.length
    ? state.categories
    : Array.from(new Set(state.products.map((p) => p.category)));

  tabsWrap.innerHTML =
    `<button class="filter-tab cat-all ${currentCategory === 'all' ? 'active' : ''}" data-category="all">Todos</button>` +
    cats
      .map(
        (c) =>
          `<button class="filter-tab ${getCategoryClass(c)} ${currentCategory === c ? 'active' : ''}" data-category="${c}">${c}</button>`
      )
      .join('');
}

function shuffleProductsForStore() {
  const ids = state.products.map((p) => p.id);
  for (let i = ids.length - 1; i > 0; i--) {
    const j = Math.floor(Math.random() * (i + 1));
    [ids[i], ids[j]] = [ids[j], ids[i]];
  }
  rotatedProductOrder = ids;
}

function rotateProductsStep() {
  if (document.hidden || document.documentElement.classList.contains('funnel-mode')) return;
  if (catalogSearchQuery.trim() !== '') return;
  if (rotatedProductOrder.length <= 1) return;
  const shiftCount = Math.min(4, rotatedProductOrder.length - 1);
  const moved = rotatedProductOrder.splice(0, shiftCount);
  rotatedProductOrder.push(...moved);

  const grid = document.getElementById('productsGrid');
  if (!grid || grid.children.length <= shiftCount) return;

  // Mueve nodos existentes sin destruir ni re-parsear las 43 tarjetas (cero tirones)
  const frag = document.createDocumentFragment();
  for (let i = 0; i < shiftCount; i++) {
    if (grid.firstElementChild) frag.appendChild(grid.firstElementChild);
  }
  grid.appendChild(frag);
}

function renderProducts() {
  const grid = document.getElementById('productsGrid');
  if (!grid) return;
  grid.innerHTML = '';

  if (rotatedProductOrder.length !== state.products.length) {
    shuffleProductsForStore();
  }

  const productById = new Map(state.products.map((p) => [p.id, p]));
  const orderedProducts = rotatedProductOrder
    .map((id) => productById.get(id))
    .filter(Boolean);

  const q = catalogSearchQuery.trim().toLowerCase();
  const filtered = orderedProducts.filter((p) => {
    const matchesCat = currentCategory === 'all' || p.category === currentCategory;
    if (!matchesCat) return false;
    if (!q) return true;
    return (
      (p.name || '').toLowerCase().includes(q) ||
      (p.category || '').toLowerCase().includes(q) ||
      (p.desc || '').toLowerCase().includes(q)
    );
  });

  if (!filtered.length) {
    grid.innerHTML = `<p style="color:var(--text-muted)">No se encontraron productos para "${catalogSearchQuery || currentCategory}".</p>`;
    return;
  }

  const frag = document.createDocumentFragment();

  filtered.forEach((prod) => {
    const hasPromo = prod.promoPrice !== null && prod.promoPrice !== '' && Number(prod.promoPrice) > 0;
    const finalPrice = hasPromo ? prod.promoPrice : prod.price;
    const linkedFunnel = state.funnels.find((f) => f.triggerProductId === prod.id);
    const catClass = getCategoryClass(prod.category);

    const card = document.createElement('div');
    card.className = 'product-card';
    card.innerHTML = `
      <div class="product-thumb ${linkedFunnel ? 'has-funnel' : ''}" title="${linkedFunnel ? 'Haz clic para ver el embudo de este producto' : ''}">
        ${
          prod.image
            ? `<img src="${prod.image}" alt="${prod.name}" loading="lazy" decoding="async" />`
            : `<span class="product-fallback-icon">${getCategoryIcon(prod.category)}</span>`
        }
        <span class="product-cat ${catClass}">${prod.category}</span>
        ${prod.badge ? `<span class="product-badge">${prod.badge}</span>` : ''}
        ${linkedFunnel ? `<span class="product-funnel-hint">Ver Embudo ⚡</span>` : ''}
      </div>
      <div class="product-body">
        <h3 class="product-title title-verified-row">
          ${getProductBrandIcon(prod)}
          <span>${prod.name}</span>
        </h3>
        <p class="product-desc">${prod.desc || 'Activación rápida y soporte incluido.'}</p>
        ${prod.stock !== null && prod.stock !== undefined ? `<span style="font-size:0.75rem;color:#34d399;font-weight:600;">Stock disponible: ${prod.stock}</span>` : ''}
        <div class="product-footer">
          <div class="price-wrap">
            <span class="price-current">${formatMoney(finalPrice)}</span>
            ${hasPromo ? `<span class="price-old">${formatMoney(prod.price)}</span>` : ''}
          </div>
          <button class="btn btn-primary btn-sm buy-prod-btn">Comprar</button>
        </div>
      </div>
    `;

    card.querySelector('.product-thumb').style.cursor = 'pointer';
    card.querySelector('.product-thumb').addEventListener('click', () => {
      window.location.href = `producto.html?id=${encodeURIComponent(prod.id)}`;
    });
    card.querySelector('.product-title').style.cursor = 'pointer';
    card.querySelector('.product-title').addEventListener('click', () => {
      window.location.href = `producto.html?id=${encodeURIComponent(prod.id)}`;
    });

    card.querySelector('.buy-prod-btn').addEventListener('click', () => {
      openCheckout(prod.name, finalPrice);
    });

    frag.appendChild(card);
  });

  grid.appendChild(frag);
}

/* ==================== 4. PANEL DE ADMINISTRACIÓN ==================== */
function renderAdmin() {
  const statRefs = document.getElementById('statRefs');
  if (!statRefs) return;
  statRefs.textContent = state.references.length;
  document.getElementById('statProds').textContent = state.products.length;
  document.getElementById('statFunnels').textContent = state.funnels.length;
  document.getElementById('statRate').textContent = `S/ ${getRate().toFixed(2)}`;

  // Referencias
  const refsList = document.getElementById('adminRefsList');
  refsList.innerHTML = state.references
    .map(
      (r) => `
      <div class="admin-item">
        <div class="admin-item-info">
          <img class="admin-thumb" src="${r.url}" alt="" />
          <div>
            <div class="admin-item-title">${r.title || 'Sin título'}</div>
            <div class="admin-item-sub">${r.url}</div>
          </div>
        </div>
        <div class="admin-item-actions">
          <button class="btn btn-ghost btn-sm" onclick="deleteReference('${r.id}')">Eliminar</button>
        </div>
      </div>`
    )
    .join('');

  // Productos (con filtro de búsqueda en admin.html)
  const searchTerm = (document.getElementById('adminProdSearch')?.value || '').trim().toLowerCase();
  const prodsToShow = searchTerm
    ? state.products.filter(
        (p) =>
          p.name.toLowerCase().includes(searchTerm) ||
          (p.category || '').toLowerCase().includes(searchTerm)
      )
    : state.products;

  const prodsList = document.getElementById('adminProductsList');
  prodsList.innerHTML = prodsToShow
    .map(
      (p) => `
      <div class="admin-item">
        <div class="admin-item-info">
          ${p.image ? `<img class="admin-thumb" src="${p.image}" alt="" />` : ''}
          <div>
            <div class="admin-item-title">${p.name} <span style="color:#a5b4fc;font-size:0.78rem">(${p.category})</span> ${p.featured ? '<span style="color:#fbbf24;font-size:0.75rem">★ Destacado</span>' : ''}</div>
            <div class="admin-item-sub">
              Normal: ${formatMoney(p.price)} ${p.promoPrice ? `| Oferta: ${formatMoney(p.promoPrice)}` : ''} ${p.badge ? `| ${p.badge}` : ''}
            </div>
          </div>
        </div>
        <div class="admin-item-actions">
          <button class="btn btn-ghost btn-sm" onclick="editProduct('${p.id}')">Editar</button>
          <button class="btn btn-ghost btn-sm" onclick="deleteProduct('${p.id}')">Eliminar</button>
        </div>
      </div>`
    )
    .join('');

  // Selector de productos para embudos
  const selector = document.getElementById('funnelProductsSelector');
  selector.innerHTML = state.products
    .map(
      (p) => `
      <label class="checkbox-item">
        <input type="checkbox" value="${p.id}" />
        <span>${p.name} (${formatMoney(p.promoPrice || p.price)})</span>
      </label>`
    )
    .join('');

  // Selector de producto disparador para embudos
  const triggerSelect = document.getElementById('funnelTriggerProd');
  if (triggerSelect) {
    triggerSelect.innerHTML =
      `<option value="">Ninguno (solo visible en sección Embudos)</option>` +
      state.products.map((p) => `<option value="${p.id}">${p.name}</option>`).join('');
  }

  // Lista de embudos con URL personalizada en el dominio principal
  const prefixEl = document.getElementById('funnelDomainPrefix');
  if (prefixEl) prefixEl.textContent = `${getSiteBaseUrl()}#`;

  const funnelsList = document.getElementById('adminFunnelsList');
  if (funnelsList) {
    if (!state.funnels.length) {
      funnelsList.innerHTML = `<p style="color:var(--text-muted)">Aún no has creado embudos. Usa el panel superior para unir productos y generar tu URL personalizada.</p>`;
    } else {
      funnelsList.innerHTML = state.funnels
        .map((f) => {
          const slug = f.slug || f.id;
          const displayUrl = `${getSiteBaseUrl()}#${encodeURIComponent(slug)}`;
          const fullUrl = getFunnelShareUrl(f);
          return `
          <div class="admin-item">
            <div class="admin-item-info">
              <div>
                <div class="admin-item-title">${f.title} ${f.hasOffer !== false && f.bundlePrice ? `— ${formatMoney(f.bundlePrice)}` : ''}</div>
                <div class="admin-item-sub">
                  <strong>URL lista para anuncios:</strong> <span style="color:#38bdf8;">${displayUrl}</span> • ${f.productIds.length} productos
                  ${f.hasTimer !== false ? ` • ⏳ ${f.durationMinutes || 15} min (evergreen)` : ''}
                </div>
              </div>
            </div>
            <div class="admin-item-actions">
              <button class="btn btn-primary btn-sm" onclick="copyToClipboard('${fullUrl.replace(/'/g, "\\'")}')">Copiar URL</button>
              <a class="btn btn-ghost btn-sm" href="${fullUrl}" target="_blank" style="text-decoration:none;">Abrir</a>
              <button class="btn btn-ghost btn-sm" onclick="deleteFunnel('${f.id}')">Eliminar</button>
            </div>
          </div>`;
        })
        .join('');
    }
  }
  updateFunnelLivePreview();

  // Cargar configuración de Auto-Publicación GitHub Pages (privada en este navegador)
  const ghCfg = getGitHubSyncConfig();
  if (ghCfg) {
    const repoEl = document.getElementById('ghRepo');
    const brEl = document.getElementById('ghBranch');
    const tkEl = document.getElementById('ghToken');
    if (repoEl) repoEl.value = ghCfg.repo || '';
    if (brEl) brEl.value = ghCfg.branch || 'main';
    if (tkEl) tkEl.value = ghCfg.token || '';
  }

  // Cargar configuración de pagos y WhatsApp
  const s = state.settings || DEFAULT_DATA.settings;
  const titleInput = document.getElementById('storeBannerInput');
  if (titleInput) titleInput.value = s.storeTitle || 'NUESTRO CATÁLOGO PREMIUM';
  document.getElementById('payWhatsapp').value = s.whatsapp || '';
  document.getElementById('payExchangeRate').value = s.exchangeRate || 3.75;
  const passInput = document.getElementById('adminNewPassword');
  if (passInput) passInput.value = s.adminPassword || 'admin2026';
  document.getElementById('yapeName').value = s.payments?.yape?.name || '';
  document.getElementById('yapeAccount').value = s.payments?.yape?.account || '';
  document.getElementById('yapeImage').value = s.payments?.yape?.image || '';
  document.getElementById('binanceName').value = s.payments?.binance?.name || '';
  document.getElementById('binanceAccount').value = s.payments?.binance?.account || '';
  document.getElementById('binanceImage').value = s.payments?.binance?.image || '';
  document.getElementById('paypalName').value = s.payments?.paypal?.name || '';
  document.getElementById('paypalAccount').value = s.payments?.paypal?.account || '';
  document.getElementById('paypalImage').value = s.payments?.paypal?.image || '';
}

/* ==================== 5. CHECKOUT FLOTANTE & MEDIOS DE PAGO ==================== */
function openCheckout(title, penPrice) {
  activeCheckoutItem = { title, penPrice: Number(penPrice) };
  selectedPayMethod = currentCurrency === 'PEN' ? 'yape' : 'binance';

  document.getElementById('checkoutItemTitle').textContent = title;
  document.getElementById('checkoutItemPrice').textContent =
    `Total: ${formatPEN(penPrice)}  •  ${formatUSD(penPrice)}`;

  document.querySelectorAll('.pay-method-btn').forEach((btn) => {
    btn.classList.toggle('active', btn.dataset.method === selectedPayMethod);
  });

  renderCheckoutPaymentDetails();
  document.getElementById('checkoutModal').classList.remove('hidden');
}

function renderCheckoutPaymentDetails() {
  if (!activeCheckoutItem) return;
  const container = document.getElementById('paymentDetailsCard');
  container.dataset.method = selectedPayMethod;
  const payments = state.settings?.payments || DEFAULT_DATA.settings.payments;
  const info = payments[selectedPayMethod] || {};

  const basePen = activeCheckoutItem.penPrice;
  const baseUsd = basePen / getRate();
  const paypalFee = baseUsd * 0.054;
  const paypalTotalUsd = baseUsd + paypalFee;

  const labels = {
    yape: { accountLabel: 'Número Yape / Plin', amount: formatPEN(basePen), feeNote: '' },
    binance: { accountLabel: 'Binance ID / Correo', amount: `${baseUsd.toFixed(2)} USDT`, feeNote: '' },
    paypal: {
      accountLabel: 'Correo / PayPal.me',
      amount: `$${paypalTotalUsd.toFixed(2)} USD`,
      feeNote: `Base $${baseUsd.toFixed(2)} + Comisión PayPal 5.4% ($${paypalFee.toFixed(2)})`
    }
  };
  const meta = labels[selectedPayMethod];

  container.innerHTML = `
    ${
      info.image
        ? `<div class="pay-qr-wrap"><img class="pay-qr-img" src="${info.image}" alt="QR ${selectedPayMethod}" onerror="this.parentElement.style.display='none'" /></div>`
        : ''
    }
    <div class="pay-info-rows">
      <div class="pay-info-row">
        <div>
          <span class="pay-info-label">Monto exacto a pagar</span>
          <span class="pay-info-value" style="font-family:'JetBrains Mono',monospace;color:#34d399;">${meta.amount}</span>
          ${meta.feeNote ? `<span class="pay-info-label" style="margin-top:3px;color:#bae6fd;">${meta.feeNote}</span>` : ''}
        </div>
        <button type="button" class="pay-copy-btn" onclick="copyToClipboard('${meta.amount}')">Copiar</button>
      </div>
      <div class="pay-info-row">
        <div>
          <span class="pay-info-label">Titular / Nombre</span>
          <span class="pay-info-value">${info.name || 'No configurado'}</span>
        </div>
      </div>
      <div class="pay-info-row">
        <div>
          <span class="pay-info-label">${meta.accountLabel}</span>
          <span class="pay-info-value">${info.account || 'No configurado'}</span>
        </div>
        ${
          info.account
            ? `<button type="button" class="pay-copy-btn" onclick="copyToClipboard('${info.account.replace(/'/g, "\\'")}')">Copiar</button>`
            : ''
        }
      </div>
    </div>
  `;
}

window.copyToClipboard = (text) => {
  navigator.clipboard?.writeText(text);
  showToast(`Copiado: ${text}`);
};

/* ==================== 6. MODAL FLOTANTE ESTILO SYSTEME.IO ==================== */
window.openFunnelModal = (funnelId) => {
  const funnel = state.funnels.find((f) => f.id === funnelId);
  if (!funnel) return;

  const included = funnel.productIds
    .map((id) => state.products.find((p) => p.id === id))
    .filter(Boolean);

  const normalTotal = included.reduce(
    (sum, p) => sum + (p.promoPrice ? Number(p.promoPrice) : Number(p.price)),
    0
  );
  const savings = Math.max(0, normalTotal - Number(funnel.bundlePrice));
  const isExpired = Date.now() >= funnel.expiresAt;

  const body = document.getElementById('funnelModalBody');
  body.innerHTML = `
    <div class="systeme-hero">
      <h2>${funnel.title}</h2>
      <p>${funnel.subtitle || 'Aprovecha este paquete exclusivo por tiempo limitado antes de que vuelva a su precio regular.'}</p>
    </div>

    <div class="systeme-stack">
      <div class="systeme-stack-title">Lo que recibes hoy dentro de este embudo (${included.length} servicios)</div>
      ${included
        .map(
          (p) => `
        <div class="systeme-stack-item">
          <div>
            <strong>✔ ${p.name}</strong>
            <small>${p.desc || 'Activación rápida y garantía completa.'}</small>
          </div>
          <span class="systeme-item-price">${formatMoney(p.promoPrice || p.price)}</span>
        </div>`
        )
        .join('')}
    </div>

    <div class="systeme-cta-box">
      <div class="systeme-price-compare">
        <span class="systeme-price-now">${formatMoney(funnel.bundlePrice)}</span>
        <span class="systeme-price-old">${formatMoney(normalTotal)}</span>
        <span class="funnel-badge">Ahorras ${formatMoney(savings)}</span>
      </div>

      <button type="button" id="systemeBuyBtn" class="btn btn-hot" style="width:100%;padding:14px 20px;font-size:1rem;" ${isExpired ? 'disabled' : ''}>
        ${isExpired ? 'Oferta Finalizada' : '¡Sí, quiero aprovechar este embudo ahora! ⚡'}
      </button>

      <div class="countdown-box ${isExpired ? 'expired' : ''}">
        <span class="countdown-label">${isExpired ? 'Tiempo agotado — Oferta finalizada' : '⏳ Esta oferta termina en:'}</span>
        <div class="countdown-timer" data-expires="${funnel.expiresAt}">
          ${formatCountdown(funnel.expiresAt - Date.now())}
        </div>
      </div>

      <div class="systeme-guarantees">
        <span>✔ Entrega inmediata</span>
        <span>✔ Soporte por WhatsApp</span>
        <span>✔ Pagos por Yape, Binance y PayPal</span>
      </div>
    </div>
  `;

  document.getElementById('systemeBuyBtn')?.addEventListener('click', () => {
    document.getElementById('funnelModal').classList.add('hidden');
    openCheckout(funnel.title, funnel.bundlePrice);
  });

  document.getElementById('funnelModal').classList.remove('hidden');
};

window.deleteReference = (id) => {
  state.references = state.references.filter((r) => r.id !== id);
  saveState();
  renderAll();
  showToast('Referencia eliminada');
};

window.deleteProduct = (id) => {
  state.products = state.products.filter((p) => p.id !== id);
  state.funnels.forEach((f) => {
    f.productIds = f.productIds.filter((pid) => pid !== id);
  });
  saveState();
  renderAll();
  showToast('Producto eliminado');
};

window.editProduct = (id) => {
  const p = state.products.find((item) => item.id === id);
  if (!p) return;
  document.getElementById('prodId').value = p.id;
  document.getElementById('prodName').value = p.name;
  document.getElementById('prodCategory').value = p.category;
  document.getElementById('prodPrice').value = p.price;
  document.getElementById('prodPromoPrice').value = p.promoPrice || '';
  document.getElementById('prodBadge').value = p.badge || '';
  document.getElementById('prodImage').value = p.image || '';
  document.getElementById('prodDesc').value = p.desc || '';
  document.getElementById('prodFeatured').checked = Boolean(p.featured);
  document.getElementById('saveProdBtn').textContent = 'Actualizar Producto';
  document.getElementById('cancelEditProdBtn').classList.remove('hidden');
  document.getElementById('productForm')?.scrollIntoView({ behavior: 'smooth', block: 'start' });
};

window.deleteFunnel = (id) => {
  state.funnels = state.funnels.filter((f) => f.id !== id);
  saveState();
  renderAll();
  showToast('Embudo eliminado');
};

window.restartFunnel = (id) => {
  const f = state.funnels.find((item) => item.id === id);
  if (!f) return;
  f.expiresAt = Date.now() + 15 * 60 * 1000;
  saveState();
  renderAll();
  showToast('Temporizador reiniciado a 15 minutos');
};

function renderStoreBanner() {
  const el = document.getElementById('storeBannerText');
  if (!el) return;
  const title = (state.settings?.storeTitle || 'NUESTRO CATÁLOGO PREMIUM').trim();
  const parts = title.split(/\s+/);
  const lastWord = parts.pop() || '';
  const prefix = parts.join(' ');
  const icon = document.querySelector('.meta-verified-icon');

  if (icon && icon.parentElement) {
    const container = el.parentElement;
    el.textContent = prefix ? `${prefix} ` : '';
    const lastSpan = document.createElement('span');
    lastSpan.className = 'store-banner-last';
    lastSpan.textContent = lastWord;
    lastSpan.appendChild(icon);
    container.querySelectorAll('.store-banner-last').forEach((n) => n.remove());
    container.appendChild(lastSpan);
  } else {
    el.textContent = title;
  }
}

function renderProductDetailPage() {
  const root = document.getElementById('productDetailRoot');
  if (!root) return;

  const params = new URLSearchParams(window.location.search);
  const prodId = params.get('id');
  const prod = state.products.find((p) => p.id === prodId) || state.products[0];

  if (!prod) {
    root.innerHTML = `<p style="color:var(--text-muted)">Producto no encontrado.</p>`;
    return;
  }

  document.title = `${prod.name} — Catálogo Premium`;
  const hasPromo = prod.promoPrice !== null && prod.promoPrice !== '' && Number(prod.promoPrice) > 0;
  const finalPrice = hasPromo ? prod.promoPrice : prod.price;
  const catClass = getCategoryClass(prod.category);
  const features = Array.isArray(prod.features) && prod.features.length
    ? prod.features
    : (prod.desc ? prod.desc.split('•').map((s) => s.trim()).filter(Boolean) : ['Activación inmediata', 'Garantía completa']);

  root.innerHTML = `
    <div class="product-detail-media">
      ${
        prod.image
          ? `<img src="${prod.image}" alt="${prod.name}" />`
          : `<span class="product-fallback-icon">${getCategoryIcon(prod.category)}</span>`
      }
      <span class="product-cat ${catClass}">${prod.category}</span>
      ${prod.badge ? `<span class="product-badge">${prod.badge}</span>` : ''}
    </div>
    <div class="product-detail-info">
      <div class="title-verified-row">
        ${getProductBrandIcon(prod)}
        <h1>${prod.name}</h1>
      </div>
      ${prod.stock !== null && prod.stock !== undefined ? `<span style="font-size:0.84rem;color:#00ff87;font-weight:700;">✔ Stock disponible: ${prod.stock} unidades</span>` : ''}
      <ul class="product-features-list">
        ${features.map((f) => `<li>${f}</li>`).join('')}
      </ul>
      <div class="featured-price-row">
        <span class="featured-price-now">${formatMoney(finalPrice)}</span>
        ${hasPromo ? `<span class="featured-price-old">${formatMoney(prod.price)}</span>` : ''}
      </div>
      <button type="button" id="detailBuyBtn" class="btn-gold-buy" style="max-width:360px;">
        <svg width="17" height="17" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round"><circle cx="9" cy="21" r="1"/><circle cx="20" cy="21" r="1"/><path d="M1 1h4l2.68 13.39a2 2 0 0 0 2 1.61h9.72a2 2 0 0 0 2-1.61L23 6H6"/></svg>
        Comprar ahora
      </button>
    </div>
  `;

  document.getElementById('detailBuyBtn').addEventListener('click', () => {
    openCheckout(prod.name, finalPrice);
  });

  // Mostrar embudo unido si este producto pertenece o dispara un embudo creado en Admin
  const funnelSection = document.getElementById('productFunnelSection');
  const funnel = state.funnels.find(
    (f) => f.triggerProductId === prod.id || (Array.isArray(f.productIds) && f.productIds.includes(prod.id))
  );

  if (!funnel || !funnelSection) {
    funnelSection?.classList.add('hidden');
    return;
  }

  const included = funnel.productIds
    .map((id) => state.products.find((p) => p.id === id))
    .filter(Boolean);
  const normalTotal = included.reduce(
    (sum, p) => sum + (p.promoPrice ? Number(p.promoPrice) : Number(p.price)),
    0
  );
  const savings = Math.max(0, normalTotal - Number(funnel.bundlePrice));
  const durationMins = Math.max(1, Number(funnel.durationMinutes) || 15);
  const freshExpires = Date.now() + durationMins * 60 * 1000;

  funnelSection.classList.remove('hidden');
  funnelSection.innerHTML = `
    <div style="display:flex;justify-content:space-between;align-items:center;flex-wrap:wrap;gap:12px;">
      <div>
        <span class="pill pill-hot"><span class="live-dot hot"></span> Embudo Exclusivo • Productos Unidos</span>
        <h2 style="margin-top:8px;">${funnel.title}</h2>
        <p class="section-desc">${funnel.subtitle || 'Elige cualquiera de los planes incluidos o llévate el embudo completo a precio especial.'}</p>
      </div>
      ${
        funnel.hasTimer !== false
          ? `<div class="countdown-box">
              <span class="countdown-label">⏳ Termina en:</span>
              <div class="countdown-timer" data-expires="${freshExpires}" data-duration-minutes="${durationMins}">
                ${formatCountdown(freshExpires - Date.now())}
              </div>
            </div>`
          : ''
      }
    </div>

    <div class="product-funnel-grid">
      ${included
        .map((item) => {
          const ip = item.promoPrice ? item.promoPrice : item.price;
          return `
          <div class="product-card">
            <div class="product-thumb" style="height:125px;cursor:pointer;" onclick="window.location.href='producto.html?id=${encodeURIComponent(item.id)}'">
              ${item.image ? `<img src="${item.image}" alt="${item.name}" />` : `<span class="product-fallback-icon">${getCategoryIcon(item.category)}</span>`}
              ${item.badge ? `<span class="product-badge">${item.badge}</span>` : ''}
            </div>
            <div class="product-body">
              <h3 class="product-title title-verified-row">
                ${getProductBrandIcon(item)}
                <span>${item.name}</span>
              </h3>
              <div class="product-footer">
                <span class="price-current">${formatMoney(ip)}</span>
                <button type="button" class="btn btn-primary btn-sm buy-prod-btn" onclick="openCheckout('${item.name.replace(/'/g, "\\'")}', ${ip})">Comprar</button>
              </div>
            </div>
          </div>`;
        })
        .join('')}
    </div>

    <div class="systeme-cta-box">
      <div class="systeme-price-compare">
        <span class="systeme-price-now">${formatMoney(funnel.bundlePrice)}</span>
        <span class="systeme-price-old">${formatMoney(normalTotal)}</span>
        <span class="funnel-badge">Ahorras ${formatMoney(savings)}</span>
      </div>
      <button type="button" id="detailFunnelBuyBtn" class="btn btn-hot" style="width:100%;padding:14px 20px;font-size:1rem;">
        ¡Llevar Todo Este Embudo Ahora! ⚡
      </button>
    </div>
  `;

  document.getElementById('detailFunnelBuyBtn')?.addEventListener('click', () => {
    openCheckout(funnel.title, funnel.bundlePrice);
  });
}

function getSiteBaseUrl() {
  const path = window.location.pathname.replace(/\/(admin|index|embudo|producto)\.html$/i, '/').replace(/\/admin\/?$/i, '/');
  const normalized = path.endsWith('/') ? path : `${path}/`;
  return `${window.location.origin}${normalized}`;
}

function encodeFunnelData(funnel) {
  try {
    const compact = {
      t: funnel.title,
      s: funnel.slug,
      d: funnel.subtitle || '',
      img: funnel.bannerImage || '',
      ben: funnel.benefits || [],
      bon: funnel.bonus || '',
      sca: funnel.scarcity || '',
      ob: funnel.offerBadge || 'OFERTA LIMITADA',
      ht: funnel.hasTimer !== false ? 1 : 0,
      ho: funnel.hasOffer !== false ? 1 : 0,
      hn: funnel.hasNotifs !== false ? 1 : 0,
      hv: funnel.hasViewers !== false ? 1 : 0,
      hf: funnel.hasFaq !== false ? 1 : 0,
      sc: funnel.stickyCta !== false ? 1 : 0,
      hr: funnel.hasRating !== false ? 1 : 0,
      hq: funnel.hasQuickWa !== false ? 1 : 0,
      m: funnel.durationMinutes || 15,
      p: funnel.bundlePrice || 0,
      o: funnel.blockOrder || DEFAULT_FUNNEL_ORDER,
      ids: funnel.productIds || []
    };
    const bytes = new TextEncoder().encode(JSON.stringify(compact));
    let bin = '';
    bytes.forEach((b) => (bin += String.fromCharCode(b)));
    return btoa(bin).replace(/\+/g, '-').replace(/\//g, '_').replace(/=+$/, '');
  } catch {
    return '';
  }
}

function decodeFunnelData(token) {
  try {
    const b64 = token.replace(/-/g, '+').replace(/_/g, '/');
    const pad = b64 + '==='.slice((b64.length + 3) % 4);
    const bin = atob(pad);
    const bytes = Uint8Array.from(bin, (c) => c.charCodeAt(0));
    const c = JSON.parse(new TextDecoder().decode(bytes));
    return {
      id: `url-${c.s || 'embudo'}`,
      slug: c.s || 'embudo',
      title: c.t || 'Oferta Exclusiva',
      subtitle: c.d || '',
      bannerImage: c.img || '',
      benefits: Array.isArray(c.ben) ? c.ben : [],
      bonus: c.bon || '',
      scarcity: c.sca || '',
      offerBadge: c.ob || 'OFERTA LIMITADA',
      hasTimer: c.ht !== 0,
      hasOffer: c.ho !== 0,
      hasNotifs: c.hn !== 0,
      hasViewers: c.hv !== 0,
      hasFaq: c.hf !== 0,
      stickyCta: c.sc !== 0,
      hasRating: c.hr !== 0,
      hasQuickWa: c.hq !== 0,
      durationMinutes: c.m || 15,
      bundlePrice: Number(c.p) || 0,
      blockOrder: Array.isArray(c.o) ? c.o : DEFAULT_FUNNEL_ORDER,
      productIds: Array.isArray(c.ids) ? c.ids : []
    };
  } catch {
    return null;
  }
}

function getFunnelShareUrl(slugOrFunnel) {
  if (typeof slugOrFunnel === 'object' && slugOrFunnel) {
    const slug = slugOrFunnel.slug || slugOrFunnel.id || 'embudo';
    const encoded = encodeFunnelData(slugOrFunnel);
    return encoded
      ? `${getSiteBaseUrl()}#${encodeURIComponent(slug)}?f=${encoded}`
      : `${getSiteBaseUrl()}#${encodeURIComponent(slug)}`;
  }
  return `${getSiteBaseUrl()}#${encodeURIComponent(slugOrFunnel)}`;
}

function generateSmartProductBadge() {
  const name = (document.getElementById('prodName')?.value || '').trim().toLowerCase();
  const cat = (document.getElementById('prodCategory')?.value || '').toLowerCase();
  const price = parseFloat(document.getElementById('prodPrice')?.value) || 0;
  const promo = parseFloat(document.getElementById('prodPromoPrice')?.value) || 0;

  if (price > 0 && promo > 0 && promo < price) {
    const pct = Math.round((1 - promo / price) * 100);
    return `-${pct}% OFF`;
  }
  if (name.includes('perpetu') || name.includes('vida') || cat.includes('licencia')) return 'PERPETUA';
  if (name.includes('pack') || name.includes('trillo') || name.includes('+')) return 'SUPER COMBO';
  if (name.includes('4k') || cat.includes('streaming')) return '4K UHD';
  if (cat.includes('inteligencia') || name.includes('gpt') || name.includes('claude')) return 'TOP IA PRO';
  if (cat.includes('video') || name.includes('canva') || name.includes('capcut')) return 'PRO ACTIVO';
  return 'TOP VENTAS';
}

function generateSmartProductDesc() {
  const name = (document.getElementById('prodName')?.value || '').trim().toLowerCase();
  const cat = (document.getElementById('prodCategory')?.value || '').toLowerCase();
  const isPersonal = name.includes('correo personal') || name.includes('personal');

  if (name.includes('turnitin')) {
    return name.includes('ia')
      ? 'REPORTE ANTIPLAGIO OFICIAL • DETECCIÓN DE IA • ENTREGA RÁPIDA EN PDF • 100% CONFIDENCIAL'
      : 'REPORTE ANTIPLAGIO OFICIAL • SIN DEPÓSITO EN REPOSITORIO • ENTREGA RÁPIDA EN PDF';
  }
  if (name.includes('canva')) {
    return isPersonal
      ? 'CANVA PRO A TU CORREO PERSONAL • TODAS LAS PLANTILLAS Y ELEMENTOS PRO • GARANTÍA TOTAL'
      : 'CANVA PRO COMPLETO • TODAS LAS FUNCIONES PRO ACTIVAS • PC Y MÓVIL • GARANTÍA TOTAL';
  }
  if (name.includes('capcut')) {
    const dev = name.includes('pc') && name.includes('movil') ? 'PC Y MÓVIL' : name.includes('pc') ? 'PC / LAPTOP' : '1 DISPOSITIVO MÓVIL';
    return `CAPCUT PRO TODAS LAS FUNCIONES ACTIVAS • SIN MARCA DE AGUA • ${dev} • ENTREGA INMEDIATA`;
  }
  if (name.includes('adobe')) {
    return 'ADOBE CREATIVE CLOUD COMPLETA • PHOTOSHOP, PREMIERE, ILLUSTRATOR • ACTIVACIÓN INMEDIATA';
  }
  if (name.includes('gpt') || name.includes('claude') || name.includes('perplex') || name.includes('grok') || name.includes('gemini') || cat.includes('inteligencia')) {
    return isPersonal
      ? 'ACTIVACIÓN A TU CORREO PERSONAL • MODELOS AVANZADOS PRO • PC Y MÓVIL • GARANTÍA TOTAL'
      : 'ACCESO PRO COMPLETO • MODELOS AVANZADOS SIN LÍMITES • ACTIVACIÓN INMEDIATA • GARANTÍA TOTAL';
  }
  if (name.includes('windows') || name.includes('office')) {
    return 'LICENCIA ORIGINAL PERPETUA • ACTIVACIÓN OFICIAL Y SEGURA • SOPORTE PASO A PASO • GARANTÍA';
  }
  if (name.includes('autocad') || name.includes('civil') || name.includes('revit') || cat.includes('licencia')) {
    return 'ACTIVACIÓN A TU CORREO PERSONAL • LICENCIA OFICIAL AUTODESK • 1 AÑO COMPLETO • SOPORTE';
  }
  if (name.includes('spotify') || name.includes('apple music') || cat.includes('música') || cat.includes('musica')) {
    return 'MÚSICA SIN ANUNCIOS • DESCARGAS OFFLINE • AUDIO ALTA CALIDAD • GARANTÍA TOTAL';
  }
  if (name.includes('netflix') || name.includes('disney') || name.includes('hbo') || name.includes('prime') || name.includes('paramount') || name.includes('apple tv') || name.includes('crunchy') || cat.includes('streaming')) {
    return 'FULL HD 4K UHD • PERFIL PRIVADO • 1 DISPOSITIVO • SE ENTREGA CORREO Y CONTRASEÑA';
  }
  return 'ACTIVACIÓN INMEDIATA • ACCESO VERIFICADO • SOPORTE POR WHATSAPP • GARANTÍA TOTAL';
}

function generatePersuasiveCopyForProducts(selectedProds, titleVal) {
  const names = selectedProds.map((p) => p.name).join(' ').toLowerCase();
  const displayNames = selectedProds.slice(0, 3).map((p) => p.name).join(' + ') || titleVal || 'estos planes premium';

  let subtitle = `🔥 ¡No pagues precio completo! Llévate ${displayNames} hoy mismo con activación inmediata y ahorra al máximo antes de que termine la promoción.`;
  let benefits = [
    'Ahorra hasta un 85% comparado con las tarifas oficiales mensuales',
    'Activación rápida y entrega verificada directamente por WhatsApp',
    'Garantía total y soporte técnico durante todo el periodo de tu plan',
    'Pagos seguros con Yape (Perú), Binance y PayPal (Internacional)'
  ];
  let bonus = '🎁 Activación prioritaria + Garantía 100% asegurada y soporte personalizado';
  let scarcity = '⚠️ Quedan pocos cupos disponibles a este precio promocional hoy';

  if (names.includes('gpt') || names.includes('claude') || names.includes('perplex') || names.includes('grok') || names.includes('gemini')) {
    subtitle = `🚀 Multiplica tu productividad x10 hoy mismo. Elige tu plan ideal de Inteligencia Artificial con activación inmediata y ahorra hasta un 85% frente al precio oficial.`;
    benefits = [
      'Ahorra horas cada día automatizando tareas, redacción, código e investigación',
      'Acceso completo a modelos avanzados de IA sin pagar suscripciones costosas',
      'Ideal para universitarios, programadores, emprendedores y creadores',
      'Entrega inmediata y soporte garantizado por WhatsApp'
    ];
    bonus = '🎁 Activación express en minutos + Guía rápida y soporte total incluido';
  } else if (names.includes('canva') || names.includes('capcut') || names.includes('adobe')) {
    subtitle = `🎨 Activa tus herramientas PRO hoy mismo y crea diseños o videos de nivel profesional en minutos. Elige el plan que prefieras y ahorra más del 80%.`;
    benefits = [
      'Desbloquea todas las plantillas, efectos, fuentes y recursos PRO sin marca de agua',
      'Perfecto para redes sociales, emprendimientos, tareas y trabajos creativos',
      'Activación rápida directamente en tu cuenta o con acceso verificado',
      'Garantía completa y soporte personalizado por WhatsApp'
    ];
    bonus = '🎁 Activación inmediata + Soporte garantizado para PC y móvil';
  } else if (names.includes('netflix') || names.includes('hbo') || names.includes('disney') || names.includes('prime') || names.includes('paramount') || names.includes('apple') || names.includes('crunchy')) {
    subtitle = `🎬 Disfruta tus series, películas y estrenos en calidad 4K UHD hoy mismo pagando una fracción del precio oficial. ¡Elige tu plan y actívalo en minutos!`;
    benefits = [
      'Calidad Full HD / 4K UHD sin interrupciones ni anuncios molestos',
      'Perfil privado con entrega rápida de credenciales por WhatsApp',
      'Compatible con Smart TV, celular, tablet y computadora',
      'Garantía real y atención inmediata ante cualquier consulta'
    ];
    bonus = '🎁 Entrega inmediata + Garantía total durante todo el mes';
  } else if (names.includes('windows') || names.includes('office') || names.includes('autocad') || names.includes('revit') || names.includes('civil') || names.includes('turnitin')) {
    subtitle = `💻 Trabaja sin límites ni bloqueos con ${displayNames}. Licencias verificadas y listas para usar en tu equipo o correo personal hoy mismo.`;
    benefits = [
      'Activación limpia, segura y sin programas riesgosos de terceros',
      'Ahorro enorme frente a las licencias minoristas tradicionales',
      'Ideal para ingeniería, arquitectura, oficina y tesis universitarias',
      'Acompañamiento paso a paso por WhatsApp hasta dejarlo funcionando'
    ];
    bonus = '🎁 Asistencia en la activación + Garantía de funcionamiento';
  }

  return { subtitle, benefits, bonus, scarcity };
}

function slugifyText(str) {
  return (str || '')
    .toLowerCase()
    .normalize('NFD')
    .replace(/[\u0300-\u036f]/g, '')
    .replace(/[^a-z0-9]+/g, '-')
    .replace(/^-+|-+$/g, '') || 'mi-embudo';
}

const DEFAULT_FUNNEL_ORDER = ['header', 'banner', 'scarcity', 'timer', 'benefits', 'products', 'bonus', 'offer'];
let draftFunnelOrder = [...DEFAULT_FUNNEL_ORDER];

window.moveFunnelBlock = (blockKey, delta) => {
  const idx = draftFunnelOrder.indexOf(blockKey);
  if (idx === -1) return;
  const target = idx + delta;
  if (target < 0 || target >= draftFunnelOrder.length) return;
  [draftFunnelOrder[idx], draftFunnelOrder[target]] = [draftFunnelOrder[target], draftFunnelOrder[idx]];
  updateFunnelLivePreview();
};

function updateFunnelLivePreview() {
  const preview = document.getElementById('funnelLivePreview');
  if (!preview) return;

  const title = document.getElementById('funnelTitle')?.value.trim() || 'Nombre de tu Embudo';
  const slug = slugifyText(document.getElementById('funnelSlug')?.value.trim() || title);
  const subtitle =
    document.getElementById('funnelSubtitle')?.value.trim() ||
    'Elige tu plan o aprovecha esta selección especial.';
  const bannerImage = document.getElementById('funnelBannerImage')?.value.trim() || '';
  const benefitsText = document.getElementById('funnelBenefits')?.value.trim() || '';
  const benefits = benefitsText
    ? benefitsText.split('\n').map((s) => s.trim()).filter(Boolean)
    : [];
  const bonus = document.getElementById('funnelBonus')?.value.trim() || '';
  const scarcity = document.getElementById('funnelScarcity')?.value.trim() || '';
  const hasTimer = document.getElementById('funnelHasTimer')?.checked ?? true;
  const minutes = Math.max(1, parseInt(document.getElementById('funnelMinutes')?.value, 10) || 15);
  const hasOffer = document.getElementById('funnelHasOffer')?.checked ?? true;
  const hasNotifs = document.getElementById('funnelHasNotifs')?.checked ?? true;
  const hasViewers = document.getElementById('funnelHasViewers')?.checked ?? true;
  const hasFaq = document.getElementById('funnelHasFaq')?.checked ?? true;
  const bundlePrice = parseFloat(document.getElementById('funnelPrice')?.value) || 0;
  const offerBadge = document.getElementById('funnelOfferBadge')?.value.trim() || 'OFERTA LIMITADA';

  const urlChip = document.getElementById('funnelPreviewUrl');
  if (urlChip) urlChip.textContent = getFunnelShareUrl(slug);

  const checkedIds = Array.from(
    document.querySelectorAll('#funnelProductsSelector input[type="checkbox"]:checked')
  ).map((cb) => cb.value);

  const selectedProds = checkedIds
    .map((id) => state.products.find((p) => p.id === id))
    .filter(Boolean);

  const normalTotal = selectedProds.reduce(
    (sum, p) => sum + (p.promoPrice ? Number(p.promoPrice) : Number(p.price)),
    0
  );
  const savings = hasOffer && bundlePrice > 0 ? Math.max(0, normalTotal - bundlePrice) : 0;

  const blockDefs = {
    header: {
      label: 'Título y Descripción',
      html: `<div>
        <div style="display:flex;gap:8px;flex-wrap:wrap;align-items:center;">
          ${hasOffer ? `<span class="pill pill-hot"><span class="live-dot hot"></span> ${offerBadge}</span>` : `<span class="pill">Selección Exclusiva</span>`}
          ${hasViewers ? `<span class="funnel-viewers-bar"><span class="live-dot hot"></span> 14 personas viendo ahora</span>` : ''}
          ${hasNotifs ? `<span class="pill" style="font-size:0.65rem;">🔔 Notif. solo de estos productos</span>` : ''}
        </div>
        <h2 style="margin-top:8px;font-size:1.35rem;">${title}</h2>
        <p class="section-desc" style="font-size:0.84rem;">${subtitle}</p>
      </div>`
    },
    banner: {
      label: 'Imagen de Beneficios',
      html: bannerImage
        ? `<div class="funnel-banner-wrap"><img src="${bannerImage}" alt="Beneficios" onerror="this.parentElement.innerHTML='<p style=padding:12px;color:#f87171;font-size:0.8rem>URL de imagen inválida</p>'" /></div>`
        : ''
    },
    scarcity: {
      label: 'Aviso de Escasez',
      html: scarcity ? `<div class="funnel-scarcity-bar">${scarcity}</div>` : ''
    },
    timer: {
      label: 'Tiempo Límite',
      html: hasTimer
        ? `<div class="countdown-box">
            <span class="countdown-label">⏳ Tiempo límite:</span>
            <div class="preview-countdown-timer">${String(Math.floor(minutes / 60)).padStart(2, '0')}:${String(minutes % 60).padStart(2, '0')}:00</div>
          </div>`
        : ''
    },
    benefits: {
      label: 'Lista de Beneficios',
      html: benefits.length
        ? `<ul class="product-features-list">${benefits.map((b) => `<li>${b}</li>`).join('')}</ul>`
        : ''
    },
    products: {
      label: 'Productos Unidos',
      html: `<div class="systeme-stack">
        <div class="systeme-stack-title">Productos unidos (${selectedProds.length})</div>
        ${
          selectedProds.length
            ? selectedProds
                .map((p) => {
                  const pr = p.promoPrice ? p.promoPrice : p.price;
                  return `
                  <div class="systeme-stack-item">
                    <div style="display:flex;align-items:center;gap:8px;min-width:0;">
                      ${getProductBrandIcon(p)}
                      <div style="min-width:0;">
                        <strong style="font-size:0.85rem;">${p.name}</strong>
                        <small>${p.category}</small>
                      </div>
                    </div>
                    <span style="font-family:'JetBrains Mono',monospace;color:#00f0ff;font-weight:700;font-size:0.85rem;">${formatMoney(pr)}</span>
                  </div>`;
                })
                .join('')
            : `<p style="color:var(--text-muted);font-size:0.84rem;">Marca productos en el panel izquierdo para ver cómo se unen aquí en vivo.</p>`
        }
      </div>`
    },
    bonus: {
      label: 'Bono y Garantía',
      html: `${bonus ? `<div class="funnel-bonus-box">${bonus}</div>` : ''}${
        hasFaq
          ? `<div class="funnel-faq-box" style="margin-top:8px;">
              <h4>🛡️ Garantía &amp; Respuestas Rápidas</h4>
              <div class="funnel-faq-item"><strong>¿Cuánto demora la entrega?</strong><p>Activación inmediata en minutos tras enviar tu captura por WhatsApp.</p></div>
              <div class="funnel-faq-item"><strong>¿Tiene garantía real?</strong><p>Sí, 100% garantizado durante todo tu plan con soporte directo.</p></div>
            </div>`
          : ''
      }`
    },
    offer: {
      label: 'Oferta Combo Final',
      html:
        hasOffer && bundlePrice > 0
          ? `<div class="systeme-cta-box" style="padding:14px;">
              <div class="systeme-price-compare">
                <span class="systeme-price-now" style="font-size:1.65rem;">${formatMoney(bundlePrice)}</span>
                ${normalTotal > bundlePrice ? `<span class="systeme-price-old">${formatMoney(normalTotal)}</span>` : ''}
                ${savings > 0 ? `<span class="funnel-badge">Ahorras ${formatMoney(savings)}</span>` : ''}
              </div>
              <button type="button" class="btn btn-hot" style="width:100%;pointer-events:none;">¡Aprovechar Oferta Ahora! ⚡</button>
            </div>`
          : ''
    }
  };

  preview.innerHTML = draftFunnelOrder
    .map((key) => {
      const def = blockDefs[key];
      if (!def || !def.html) return '';
      return `
        <div class="preview-block-wrap" data-block="${key}">
          <div class="preview-block-toolbar">
            <span class="preview-block-label">↕ ${def.label}</span>
            <div class="preview-move-btns">
              <button type="button" class="preview-move-btn" title="Subir" onclick="moveFunnelBlock('${key}', -1)">▲</button>
              <button type="button" class="preview-move-btn" title="Bajar" onclick="moveFunnelBlock('${key}', 1)">▼</button>
            </div>
          </div>
          ${def.html}
        </div>
      `;
    })
    .join('');
}

function renderFunnelIntoContainer(root, funnel) {
  if (!root || !funnel) return;
  document.title = `${funnel.title} — Catálogo Premium`;
  const included = funnel.productIds
    .map((pid) => state.products.find((p) => p.id === pid))
    .filter(Boolean);
  const normalTotal = included.reduce(
    (sum, p) => sum + (p.promoPrice ? Number(p.promoPrice) : Number(p.price)),
    0
  );
  const hasTimer = funnel.hasTimer !== false;
  const hasOffer = funnel.hasOffer !== false && Number(funnel.bundlePrice) > 0;
  const hasNotifs = funnel.hasNotifs !== false;
  const hasViewers = funnel.hasViewers !== false;
  const hasFaq = funnel.hasFaq !== false;
  const stickyCta = funnel.stickyCta !== false;
  const hasRating = funnel.hasRating !== false;
  const hasQuickWa = funnel.hasQuickWa !== false;
  const savings = hasOffer ? Math.max(0, normalTotal - Number(funnel.bundlePrice)) : 0;
  const durationMins = Math.max(1, Number(funnel.durationMinutes) || 15);
  const freshExpires = Date.now() + durationMins * 60 * 1000;
  const benefits = Array.isArray(funnel.benefits) ? funnel.benefits.filter(Boolean) : [];
  const viewersCount = 12 + Math.floor(Math.random() * 10);
  const rawWaPhone = (state.settings?.whatsapp || '').replace(/\D/g, '');
  const quickWaUrl = rawWaPhone
    ? `https://wa.me/${rawWaPhone}?text=${encodeURIComponent(`Hola, tengo una consulta sobre ${funnel.title}`)}`
    : '#';

  const order = Array.isArray(funnel.blockOrder) && funnel.blockOrder.length
    ? funnel.blockOrder
    : DEFAULT_FUNNEL_ORDER;

  const sections = {
    header: `<div class="funnel-hero-centered">
      <div class="funnel-hero-badges">
        <span class="pill pill-hot"><span class="live-dot hot"></span> 🔥 ${funnel.offerBadge || 'OFERTA LIMITADA'}</span>
        ${hasViewers ? `<span class="funnel-viewers-bar"><span class="live-dot hot"></span> <span class="live-viewers-num">${viewersCount}</span> personas viendo ahora</span>` : ''}
      </div>
      <h1>${funnel.title}</h1>
      ${hasRating ? `<div class="funnel-rating-bar"><span class="funnel-rating-stars">★★★★★</span><span>4.9/5 • +480 clientes satisfechos</span></div>` : ''}
      <p class="section-desc">${funnel.subtitle || 'Elige cualquiera de los planes incluidos o aprovecha la oferta exclusiva de hoy.'}</p>
      <div class="funnel-trust-strip">
        <span class="funnel-trust-chip">⚡ Entrega en minutos</span>
        <span class="funnel-trust-chip">🛡️ Garantía 100%</span>
        <span class="funnel-trust-chip">💳 Yape / Plin • Binance • PayPal</span>
      </div>
    </div>`,
    banner: funnel.bannerImage
      ? `<div class="funnel-banner-wrap"><img src="${funnel.bannerImage}" alt="Beneficios de ${funnel.title}" /></div>`
      : '',
    scarcity: funnel.scarcity
      ? `<div class="funnel-scarcity-bar">
          <div>${funnel.scarcity}</div>
          <div class="funnel-scarcity-progress"><div class="funnel-scarcity-fill"></div></div>
        </div>`
      : '',
    timer: hasTimer
      ? `<div class="countdown-box">
          <span class="countdown-label">⏳ Esta oferta termina en:</span>
          <div class="countdown-timer" data-expires="${freshExpires}" data-duration-minutes="${durationMins}">
            ${formatCountdown(freshExpires - Date.now())}
          </div>
        </div>`
      : '',
    benefits: benefits.length
      ? `<ul class="product-features-list">${benefits.map((b) => `<li>${b}</li>`).join('')}</ul>`
      : '',
    products: `<div class="product-funnel-grid">
      ${included
        .map((item, idx) => {
          const ip = item.promoPrice ? item.promoPrice : item.price;
          const catClass = getCategoryClass(item.category);
          const isBest = included.length >= 2 && idx === Math.floor(included.length / 2);
          return `
          <div class="product-card ${isBest ? 'funnel-best-plan' : ''}">
            <div class="product-thumb" style="height:150px;cursor:pointer;" onclick="window.location.href='producto.html?id=${encodeURIComponent(item.id)}'">
              ${item.image ? `<img src="${item.image}" alt="${item.name}" />` : `<span class="product-fallback-icon">${getCategoryIcon(item.category)}</span>`}
              <span class="product-cat ${catClass}">${item.category}</span>
              ${item.badge ? `<span class="product-badge">${item.badge}</span>` : ''}
              ${isBest ? `<span class="funnel-best-ribbon">★ Más elegido</span>` : ''}
            </div>
            <div class="product-body">
              <h3 class="product-title title-verified-row">
                ${getProductBrandIcon(item)}
                <span>${item.name}</span>
              </h3>
              <p class="product-desc">${item.desc || 'Activación rápida y soporte incluido.'}</p>
              <div class="product-footer">
                <div class="price-wrap">
                  <span class="price-current">${formatMoney(ip)}</span>
                  ${item.promoPrice ? `<span class="price-old">${formatMoney(item.price)}</span>` : ''}
                </div>
                <button type="button" class="btn btn-primary btn-sm buy-prod-btn" onclick="openCheckout('${item.name.replace(/'/g, "\\'")}', ${ip})">Comprar</button>
              </div>
            </div>
          </div>`;
        })
        .join('')}
    </div>`,
    bonus: `${funnel.bonus ? `<div class="funnel-bonus-box">${funnel.bonus}</div>` : ''}${
      hasFaq
        ? `<div class="funnel-faq-box">
            <h4>🛡️ Compra 100% Segura — Preguntas Frecuentes</h4>
            <div class="funnel-faq-item">
              <strong>¿Cómo recibo mi acceso después de pagar?</strong>
              <p>Al pulsar "Enviar captura de pago por WhatsApp", te enviamos tus credenciales y activamos tu servicio en pocos minutos.</p>
            </div>
            <div class="funnel-faq-item">
              <strong>¿Qué medios de pago aceptan?</strong>
              <p>Aceptamos Yape / Plin en Perú (Soles) y Binance USDT o PayPal para cualquier país del mundo.</p>
            </div>
            <div class="funnel-faq-item">
              <strong>¿Qué pasa si tengo algún inconveniente?</strong>
              <p>Cuentas con garantía total y soporte directo por WhatsApp durante todo el periodo contratado.</p>
            </div>
          </div>`
        : ''
    }${
      hasQuickWa && rawWaPhone
        ? `<div class="funnel-quick-wa">💬 ¿Tienes alguna duda antes de pagar? <a href="${quickWaUrl}" target="_blank">Escríbenos por WhatsApp →</a></div>`
        : ''
    }`,
    offer: hasOffer
      ? `<div class="systeme-cta-box">
          <div class="systeme-price-compare">
            <span class="systeme-price-now">${formatMoney(funnel.bundlePrice)}</span>
            ${normalTotal > funnel.bundlePrice ? `<span class="systeme-price-old">${formatMoney(normalTotal)}</span>` : ''}
            ${savings > 0 ? `<span class="funnel-badge">Ahorras ${formatMoney(savings)}</span>` : ''}
          </div>
          <button type="button" class="btn btn-hot standalone-funnel-buy-btn" style="width:100%;padding:15px 20px;font-size:1rem;">
            ¡Sí, quiero llevar todo este embudo ahora! ⚡
          </button>
        </div>`
      : ''
  };

  root.innerHTML = order.map((key) => sections[key] || '').join('');

  root.querySelector('.standalone-funnel-buy-btn')?.addEventListener('click', () => {
    openCheckout(funnel.title, funnel.bundlePrice);
  });

  // Activar notificaciones SOLO de los productos elegidos en este embudo
  if (hasNotifs) {
    startLivePurchaseNotifications(funnel.productIds);
  } else {
    stopLivePurchaseNotifications();
  }

  // Barra flotante fija abajo para cierre rápido en móvil
  document.getElementById('funnelStickyBar')?.remove();
  if (stickyCta) {
    const lowestPrice = included.length
      ? Math.min(...included.map((p) => Number(p.promoPrice || p.price)))
      : 0;
    const stickyPrice = hasOffer ? funnel.bundlePrice : lowestPrice;
    if (stickyPrice > 0) {
      const bar = document.createElement('div');
      bar.id = 'funnelStickyBar';
      bar.className = 'funnel-sticky-bar';
      bar.innerHTML = `
        <div class="funnel-sticky-bar-info">
          <small>${hasOffer ? '🔥 Combo Especial Hoy' : '🔥 Planes desde'}</small>
          <strong>${formatMoney(stickyPrice)}</strong>
        </div>
        <button type="button" class="btn btn-hot" id="stickyFunnelBuyBtn">${hasOffer ? 'Comprar Combo ⚡' : 'Elegir Plan ↓'}</button>
      `;
      document.body.appendChild(bar);
      document.getElementById('stickyFunnelBuyBtn')?.addEventListener('click', () => {
        if (hasOffer) {
          openCheckout(funnel.title, funnel.bundlePrice);
        } else {
          root.querySelector('.product-funnel-grid')?.scrollIntoView({ behavior: 'smooth', block: 'center' });
        }
      });
    }
  }
}

function checkHashFunnelRoute() {
  const hashView = document.getElementById('hashFunnelView');
  const mainContent = document.getElementById('storeMainContent');
  const hashRoot = document.getElementById('hashFunnelRoot');
  if (!hashView || !mainContent || !hashRoot) return;

  const rawFull = (window.location.hash || '').replace(/^#\/?/, '').trim();
  const [slugPart, queryPart] = rawFull.split('?');
  const rawHash = decodeURIComponent(slugPart || '').trim();
  const reserved = new Set(['', 'referencias', 'destacados', 'catalogo']);
  if (reserved.has(rawHash) && !queryPart) {
    document.documentElement.classList.remove('funnel-mode');
    hashView.classList.add('hidden');
    mainContent.classList.remove('hidden');
    document.getElementById('funnelStickyBar')?.remove();
    startLivePurchaseNotifications(null);
    return;
  }

  let funnel = null;
  if (queryPart) {
    const hashParams = new URLSearchParams(queryPart);
    const token = hashParams.get('f');
    if (token) funnel = decodeFunnelData(token);
  }
  if (!funnel) {
    funnel = state.funnels.find((f) => f.slug === rawHash || f.id === rawHash);
  }

  if (funnel) {
    document.documentElement.classList.add('funnel-mode');
    mainContent.classList.add('hidden');
    hashView.classList.remove('hidden');
    renderFunnelIntoContainer(hashRoot, funnel);
    window.scrollTo({ top: 0, behavior: 'instant' });
  } else {
    document.documentElement.classList.remove('funnel-mode');
    hashView.classList.add('hidden');
    mainContent.classList.remove('hidden');
  }
}

function renderStandaloneFunnelPage() {
  const root = document.getElementById('standaloneFunnelRoot');
  if (!root) return;

  const params = new URLSearchParams(window.location.search);
  const slug = params.get('slug');
  const id = params.get('id');
  const funnel = state.funnels.find((f) => (slug && f.slug === slug) || (id && f.id === id)) || state.funnels[0];

  if (!funnel) {
    root.innerHTML = `<p style="color:var(--text-muted)">Este embudo no existe o fue eliminado.</p>`;
    return;
  }
  renderFunnelIntoContainer(root, funnel);
}

function renderAll() {
  renderStoreBanner();
  renderCarousel();
  renderFeaturedProducts();
  renderCategoryTabs();
  renderProducts();
  renderProductDetailPage();
  renderStandaloneFunnelPage();
  checkHashFunnelRoute();
  renderAdmin();
}

let liveNotifInterval = null;
let liveNotifTimeout = null;
let liveNotifFilterIds = null;

function stopLivePurchaseNotifications() {
  if (liveNotifTimeout) {
    clearTimeout(liveNotifTimeout);
    liveNotifTimeout = null;
  }
  if (liveNotifInterval) {
    clearInterval(liveNotifInterval);
    liveNotifInterval = null;
  }
  document.getElementById('livePurchaseToast')?.classList.remove('show');
}

function startLivePurchaseNotifications(filterProductIds = null) {
  const toastEl = document.getElementById('livePurchaseToast');
  if (!toastEl || !state.products.length) return;

  stopLivePurchaseNotifications();
  liveNotifFilterIds = Array.isArray(filterProductIds) && filterProductIds.length ? [...filterProductIds] : null;

  const getPool = () => {
    if (liveNotifFilterIds) {
      const subset = state.products.filter((p) => liveNotifFilterIds.includes(p.id));
      return subset;
    }
    return state.products;
  };

  const buyers = [
    'Juan M. (Perú)', 'Camila R. (Perú)', 'Mateo G. (Chile)', 'Lucía V. (Perú)',
    'Diego P. (Colombia)', 'Valeria S. (Perú)', 'Sofía L. (México)', 'Carlos T. (Perú)',
    'Andrea F. (Ecuador)', 'Luis H. (Perú)', 'Sebastián C. (Argentina)', 'Paula N. (Perú)',
    'Gabriel R. (Perú)', 'Fernanda M. (Bolivia)', 'Rodrigo A. (Perú)', 'Daniela K. (España)'
  ];
  const timeLabels = ['ahora', 'hace 1 min', 'hace 2 min', 'hace 3 min', 'hace 4 min', 'hace 5 min'];

  let productQueue = [...getPool()].sort(() => Math.random() - 0.5);
  let idx = 0;

  const showNext = () => {
    const pool = getPool();
    if (!pool.length) return;
    if (idx >= productQueue.length) {
      productQueue = [...pool].sort(() => Math.random() - 0.5);
      idx = 0;
    }

    const prod = productQueue[idx++];
    if (!prod) return;
    const buyer = buyers[Math.floor(Math.random() * buyers.length)];
    const timeAgo = timeLabels[Math.floor(Math.random() * timeLabels.length)];
    const hasPromo = prod.promoPrice !== null && prod.promoPrice !== '' && Number(prod.promoPrice) > 0;
    const finalPrice = hasPromo ? prod.promoPrice : prod.price;

    toastEl.classList.remove('hidden');
    toastEl.innerHTML = `
      ${getProductBrandIcon(prod)}
      <div class="live-purchase-content">
        <div class="live-purchase-line">
          <strong>${buyer}</strong> compró <span>${prod.name}</span>
        </div>
        <div class="live-purchase-meta">
          <span class="live-purchase-dot"></span>
          <span>${timeAgo} • Compra verificada</span>
        </div>
      </div>
      <button type="button" class="live-purchase-close" aria-label="Cerrar">✕</button>
    `;

    toastEl.querySelector('.live-purchase-content').addEventListener('click', () => {
      openCheckout(prod.name, finalPrice);
    });
    toastEl.querySelector('.live-purchase-close').addEventListener('click', (e) => {
      e.stopPropagation();
      toastEl.classList.remove('show');
    });

    requestAnimationFrame(() => toastEl.classList.add('show'));
    setTimeout(() => toastEl.classList.remove('show'), 4600);
  };

  liveNotifTimeout = setTimeout(() => {
    showNext();
    liveNotifInterval = setInterval(showNext, 8500);
  }, 1800);
}

/* ==================== EVENTOS ==================== */
if ('serviceWorker' in navigator) {
  window.addEventListener('load', () => {
    navigator.serviceWorker.register('./sw.js').catch(() => {});
  });
}

document.addEventListener('DOMContentLoaded', async () => {
  // Detección instantánea por zona horaria/caché para pintar en <50ms sin esperar a la red
  const cachedCur = sessionStorage.getItem('nexus_detected_currency');
  if (cachedCur === 'PEN' || cachedCur === 'USD') {
    currentCurrency = cachedCur;
  } else {
    try {
      currentCurrency = Intl.DateTimeFormat().resolvedOptions().timeZone === 'America/Lima' ? 'PEN' : 'USD';
    } catch {
      currentCurrency = 'PEN';
    }
  }

  // Pintado inmediato del embudo o catálogo antes de cualquier petición de red
  renderAll();

  // Cargar catalog-data.json y verificar IP en segundo plano sin bloquear la pantalla
  try {
    const res = await fetch('./catalog-data.json');
    if (res.ok) {
      const remote = await res.json();
      if (remote.syncedAt && state.syncedAt !== remote.syncedAt) {
        state.products = remote.products || state.products;
        state.categories = remote.categories || [];
        state.syncedAt = remote.syncedAt;
        if (remote.references) state.references = remote.references;
        if (remote.funnels) state.funnels = remote.funnels;
        if (remote.settings) state.settings = { ...state.settings, ...remote.settings };
        saveState();
        renderAll();
      }
    }
  } catch {
    // Usa datos locales si no existe catalog-data.json
  }

  detectCurrencyByIP().then(() => {
    const prev = cachedCur;
    if (prev !== currentCurrency) {
      renderFeaturedProducts();
      renderProducts();
      renderProductDetailPage();
      renderStandaloneFunnelPage();
      if (document.documentElement.classList.contains('funnel-mode')) {
        checkHashFunnelRoute();
      }
    }
  });

  setInterval(tickCountdowns, 1000);
  setInterval(rotateProductsStep, 22000);
  // Solo inicia notificaciones generales si NO estamos dentro de un embudo filtrado
  const inHashFunnel = document.documentElement.classList.contains('funnel-mode');
  const inStandaloneFunnel = Boolean(document.getElementById('standaloneFunnelRoot'));
  if (!inHashFunnel && !inStandaloneFunnel) {
    startLivePurchaseNotifications(null);
  }

  // Buscador grande en el catálogo principal (con debounce para fluidez al escribir)
  const searchInput = document.getElementById('catalogSearchInput');
  const clearSearchBtn = document.getElementById('clearCatalogSearchBtn');
  let searchDebounceTimer = null;
  searchInput?.addEventListener('input', (e) => {
    catalogSearchQuery = e.target.value;
    clearSearchBtn?.classList.toggle('hidden', !catalogSearchQuery);
    clearTimeout(searchDebounceTimer);
    searchDebounceTimer = setTimeout(() => renderProducts(), 120);
  });
  clearSearchBtn?.addEventListener('click', () => {
    catalogSearchQuery = '';
    if (searchInput) searchInput.value = '';
    clearSearchBtn.classList.add('hidden');
    renderProducts();
  });

  const viewport = document.getElementById('carouselViewport');
  document.getElementById('prevRefBtn')?.addEventListener('click', () => {
    viewport?.scrollBy({ left: -260, behavior: 'smooth' });
  });

  document.getElementById('nextRefBtn')?.addEventListener('click', () => {
    viewport?.scrollBy({ left: 260, behavior: 'smooth' });
  });

  // Filtros de categoría
  document.getElementById('categoryTabs')?.addEventListener('click', (e) => {
    const btn = e.target.closest('.filter-tab');
    if (!btn) return;
    currentCategory = btn.dataset.category;
    document.querySelectorAll('.filter-tab').forEach((b) => b.classList.remove('active'));
    btn.classList.add('active');
    renderProducts();
  });

  // Modal Admin (solo si existe en la página actual)
  const modal = document.getElementById('adminModal');
  if (modal) {
    document.getElementById('openAdminBtn')?.addEventListener('click', () => {
      renderAdmin();
      modal.classList.remove('hidden');
    });
    document.getElementById('closeAdminBtn')?.addEventListener('click', () => {
      modal.classList.add('hidden');
    });
    modal.addEventListener('click', (e) => {
      if (e.target === modal) modal.classList.add('hidden');
    });
  }

  // Buscador de productos en admin.html
  document.getElementById('adminProdSearch')?.addEventListener('input', () => {
    renderAdmin();
  });

  // Filtro por nombre para unir productos en el constructor de Embudos
  document.getElementById('funnelProdFilter')?.addEventListener('input', (e) => {
    const q = e.target.value.trim().toLowerCase();
    document.querySelectorAll('#funnelProductsSelector .checkbox-item').forEach((label) => {
      const text = label.textContent.toLowerCase();
      label.style.display = !q || text.includes(q) ? '' : 'none';
    });
  });

  // Tabs Admin
  document.querySelectorAll('.admin-tab').forEach((tab) => {
    tab.addEventListener('click', () => {
      document.querySelectorAll('.admin-tab').forEach((t) => t.classList.remove('active'));
      document.querySelectorAll('.admin-tab-content').forEach((c) => c.classList.remove('active'));
      tab.classList.add('active');
      document.getElementById(`tab-${tab.dataset.tab}`).classList.add('active');
      const crumb = document.getElementById('adminCurrentCrumb');
      if (crumb) crumb.textContent = tab.textContent.trim();
    });
  });

  // Form Referencia
  document.getElementById('refForm')?.addEventListener('submit', (e) => {
    e.preventDefault();
    const url = document.getElementById('refUrl').value.trim();
    const title = document.getElementById('refTitle').value.trim();
    if (!url) return;
    state.references.unshift({ id: `ref-${Date.now()}`, url, title });
    saveState();
    e.target.reset();
    renderAll();
    showToast('Referencia agregada al carrusel');
  });

  // Form Producto
  document.getElementById('productForm')?.addEventListener('submit', (e) => {
    e.preventDefault();
    const id = document.getElementById('prodId').value;
    const payload = {
      id: id || `prod-${Date.now()}`,
      name: document.getElementById('prodName').value.trim(),
      category: document.getElementById('prodCategory').value,
      price: parseFloat(document.getElementById('prodPrice').value),
      promoPrice: document.getElementById('prodPromoPrice').value
        ? parseFloat(document.getElementById('prodPromoPrice').value)
        : null,
      badge: document.getElementById('prodBadge').value.trim(),
      featured: document.getElementById('prodFeatured').checked,
      image: document.getElementById('prodImage').value.trim(),
      desc: document.getElementById('prodDesc').value.trim()
    };

    if (id) {
      const idx = state.products.findIndex((p) => p.id === id);
      if (idx !== -1) state.products[idx] = payload;
      showToast('Producto actualizado');
    } else {
      state.products.push(payload);
      showToast('Producto agregado al catálogo');
    }

    document.getElementById('prodId').value = '';
    document.getElementById('saveProdBtn').textContent = 'Guardar Producto';
    document.getElementById('cancelEditProdBtn').classList.add('hidden');
    saveState();
    e.target.reset();
    renderAll();
  });

  document.getElementById('genProdBadgeBtn')?.addEventListener('click', () => {
    const el = document.getElementById('prodBadge');
    if (el) el.value = generateSmartProductBadge();
    showToast('Etiqueta promocional generada');
  });

  document.getElementById('genProdDescBtn')?.addEventListener('click', () => {
    const el = document.getElementById('prodDesc');
    if (el) el.value = generateSmartProductDesc();
    showToast('Descripción y características generadas');
  });

  document.getElementById('cancelEditProdBtn')?.addEventListener('click', () => {
    document.getElementById('productForm').reset();
    document.getElementById('prodId').value = '';
    document.getElementById('saveProdBtn').textContent = 'Guardar Producto';
    document.getElementById('cancelEditProdBtn').classList.add('hidden');
  });

  // Form Embudo (con URL personalizada, tiempo límite y oferta limitada)
  const funnelForm = document.getElementById('funnelForm');
  if (funnelForm) {
    const titleInput = document.getElementById('funnelTitle');
    const slugInput = document.getElementById('funnelSlug');
    let slugEditedManually = false;

    slugInput?.addEventListener('input', () => {
      slugEditedManually = slugInput.value.trim().length > 0;
      updateFunnelLivePreview();
    });

    titleInput?.addEventListener('input', () => {
      if (!slugEditedManually && slugInput) {
        slugInput.value = slugifyText(titleInput.value);
      }
      updateFunnelLivePreview();
    });

    const timerCheck = document.getElementById('funnelHasTimer');
    const offerCheck = document.getElementById('funnelHasOffer');
    timerCheck?.addEventListener('change', () => {
      document.getElementById('funnelTimerConfig')?.classList.toggle('hidden', !timerCheck.checked);
      updateFunnelLivePreview();
    });
    offerCheck?.addEventListener('change', () => {
      document.getElementById('funnelOfferConfig')?.classList.toggle('hidden', !offerCheck.checked);
      updateFunnelLivePreview();
    });

    ['funnelHasNotifs', 'funnelHasViewers', 'funnelHasFaq', 'funnelStickyCta', 'funnelHasRating', 'funnelHasQuickWa'].forEach((id) => {
      document.getElementById(id)?.addEventListener('change', updateFunnelLivePreview);
    });

    ['funnelSubtitle', 'funnelBannerImage', 'funnelBenefits', 'funnelBonus', 'funnelScarcity', 'funnelMinutes', 'funnelPrice', 'funnelOfferBadge'].forEach((id) => {
      document.getElementById(id)?.addEventListener('input', updateFunnelLivePreview);
    });
    document.getElementById('funnelProductsSelector')?.addEventListener('change', updateFunnelLivePreview);

    document.getElementById('generateCopyBtn')?.addEventListener('click', () => {
      const checkedIds = Array.from(
        document.querySelectorAll('#funnelProductsSelector input[type="checkbox"]:checked')
      ).map((cb) => cb.value);
      const selectedProds = checkedIds
        .map((id) => state.products.find((p) => p.id === id))
        .filter(Boolean);
      const generated = generatePersuasiveCopyForProducts(selectedProds, titleInput?.value.trim());
      const subEl = document.getElementById('funnelSubtitle');
      const benEl = document.getElementById('funnelBenefits');
      const bonEl = document.getElementById('funnelBonus');
      const scaEl = document.getElementById('funnelScarcity');
      if (subEl) subEl.value = generated.subtitle;
      if (benEl) benEl.value = generated.benefits.join('\n');
      if (bonEl) bonEl.value = generated.bonus;
      if (scaEl) scaEl.value = generated.scarcity;
      updateFunnelLivePreview();
      showToast('Texto persuasivo y beneficios generados según tus productos');
    });

    funnelForm.addEventListener('submit', (e) => {
      e.preventDefault();
      const checked = Array.from(
        document.querySelectorAll('#funnelProductsSelector input[type="checkbox"]:checked')
      ).map((cb) => cb.value);

      if (checked.length < 1) {
        showToast('Selecciona al menos 1 producto para el embudo');
        return;
      }

      const titleVal = document.getElementById('funnelTitle').value.trim();
      const slugVal = slugifyText(document.getElementById('funnelSlug').value.trim() || titleVal);
      const hasTimer = document.getElementById('funnelHasTimer')?.checked ?? true;
      const hasOffer = document.getElementById('funnelHasOffer')?.checked ?? true;
      const hasNotifs = document.getElementById('funnelHasNotifs')?.checked ?? true;
      const hasViewers = document.getElementById('funnelHasViewers')?.checked ?? true;
      const hasFaq = document.getElementById('funnelHasFaq')?.checked ?? true;
      const stickyCta = document.getElementById('funnelStickyCta')?.checked ?? true;
      const hasRating = document.getElementById('funnelHasRating')?.checked ?? true;
      const hasQuickWa = document.getElementById('funnelHasQuickWa')?.checked ?? true;
      const minutes = Math.max(1, parseInt(document.getElementById('funnelMinutes').value, 10) || 15);
      const bundlePrice = parseFloat(document.getElementById('funnelPrice').value) || 0;
      const benefitsRaw = document.getElementById('funnelBenefits')?.value.trim() || '';
      const benefits = benefitsRaw ? benefitsRaw.split('\n').map((s) => s.trim()).filter(Boolean) : [];

      state.funnels.unshift({
        id: `fun-${Date.now()}`,
        slug: slugVal,
        title: titleVal,
        subtitle: document.getElementById('funnelSubtitle').value.trim(),
        bannerImage: document.getElementById('funnelBannerImage')?.value.trim() || '',
        benefits,
        bonus: document.getElementById('funnelBonus')?.value.trim() || '',
        scarcity: document.getElementById('funnelScarcity')?.value.trim() || '',
        offerBadge: document.getElementById('funnelOfferBadge')?.value.trim() || 'OFERTA LIMITADA',
        hasTimer,
        hasOffer,
        hasNotifs,
        hasViewers,
        hasFaq,
        stickyCta,
        hasRating,
        hasQuickWa,
        durationMinutes: minutes,
        bundlePrice,
        blockOrder: [...draftFunnelOrder],
        productIds: checked
      });

      saveState();
      slugEditedManually = false;
      draftFunnelOrder = [...DEFAULT_FUNNEL_ORDER];
      funnelForm.reset();
      renderAll();
      showToast(`Embudo creado: ${getFunnelShareUrl(slugVal)}`);
    });
  }

  window.addEventListener('hashchange', checkHashFunnelRoute);
  document.getElementById('backFromHashFunnel')?.addEventListener('click', (e) => {
    e.preventDefault();
    history.pushState('', document.title, window.location.pathname + window.location.search);
    checkHashFunnelRoute();
  });

  // Exportar JSON completo (incluye settings, embudos, referencias y productos) para GitHub Pages
  document.getElementById('exportJsonBtn')?.addEventListener('click', () => {
    const exportPayload = {
      ...state,
      syncedAt: new Date().toISOString()
    };
    const blob = new Blob([JSON.stringify(exportPayload, null, 2)], { type: 'application/json' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = 'catalog-data.json';
    a.click();
    URL.revokeObjectURL(url);
    showToast('catalog-data.json exportado listo para GitHub Pages');
  });

  // Checkout modal eventos
  const checkoutModal = document.getElementById('checkoutModal');
  if (checkoutModal) {
    document.getElementById('closeCheckoutBtn')?.addEventListener('click', () => {
      checkoutModal.classList.add('hidden');
    });
    checkoutModal.addEventListener('click', (e) => {
      if (e.target === checkoutModal) checkoutModal.classList.add('hidden');
    });
  }

  document.getElementById('paymentMethodsTabs')?.addEventListener('click', (e) => {
    const btn = e.target.closest('.pay-method-btn');
    if (!btn) return;
    selectedPayMethod = btn.dataset.method;
    document.querySelectorAll('.pay-method-btn').forEach((b) => b.classList.remove('active'));
    btn.classList.add('active');
    renderCheckoutPaymentDetails();
  });

  document.getElementById('sendReceiptBtn')?.addEventListener('click', () => {
    if (!activeCheckoutItem) return;
    const rawPhone = (state.settings?.whatsapp || '').replace(/\D/g, '');
    if (!rawPhone) {
      showToast('Configura el número de WhatsApp en el Panel Admin');
      return;
    }
    const methodNames = { yape: 'Yape / Plin', binance: 'Binance', paypal: 'PayPal' };
    const basePen = activeCheckoutItem.penPrice;
    const baseUsd = basePen / getRate();
    const amountText =
      selectedPayMethod === 'yape'
        ? formatPEN(basePen)
        : selectedPayMethod === 'binance'
          ? `${baseUsd.toFixed(2)} USDT`
          : `$${(baseUsd * 1.054).toFixed(2)} USD`;

    const msg = `Hola, acabo de realizar el pago de *${activeCheckoutItem.title}* por *${methodNames[selectedPayMethod]}* (${amountText}). Adjunto mi captura de pago:`;
    window.open(`https://wa.me/${rawPhone}?text=${encodeURIComponent(msg)}`, '_blank');
  });

  // Form Sincronización Automática con GitHub Pages
  document.getElementById('githubSyncForm')?.addEventListener('submit', (e) => {
    e.preventDefault();
    const cfg = {
      repo: document.getElementById('ghRepo').value.trim(),
      branch: document.getElementById('ghBranch').value.trim() || 'main',
      token: document.getElementById('ghToken').value.trim()
    };
    localStorage.setItem(GH_SYNC_KEY, JSON.stringify(cfg));
    showToast('Auto-publicación en GitHub activada');
    publishCatalogToGitHub(true);
  });
  document.getElementById('ghPublishNowBtn')?.addEventListener('click', () => {
    publishCatalogToGitHub(true);
  });

  // Form Pagos & WhatsApp en Admin
  document.getElementById('paymentsForm')?.addEventListener('submit', (e) => {
    e.preventDefault();
    state.settings = {
      storeTitle: document.getElementById('storeBannerInput')?.value.trim() || 'NUESTRO CATÁLOGO PREMIUM',
      adminPassword: document.getElementById('adminNewPassword')?.value.trim() || state.settings?.adminPassword || 'admin2026',
      whatsapp: document.getElementById('payWhatsapp').value.trim(),
      exchangeRate: parseFloat(document.getElementById('payExchangeRate').value) || 3.75,
      payments: {
        yape: {
          name: document.getElementById('yapeName').value.trim(),
          account: document.getElementById('yapeAccount').value.trim(),
          image: document.getElementById('yapeImage').value.trim()
        },
        binance: {
          name: document.getElementById('binanceName').value.trim(),
          account: document.getElementById('binanceAccount').value.trim(),
          image: document.getElementById('binanceImage').value.trim()
        },
        paypal: {
          name: document.getElementById('paypalName').value.trim(),
          account: document.getElementById('paypalAccount').value.trim(),
          image: document.getElementById('paypalImage').value.trim()
        }
      }
    };
    saveState();
    renderAll();
    showToast('Medios de pago y WhatsApp guardados');
  });

  // Seguridad / Login del Panel Admin
  const loginGate = document.getElementById('adminLoginGate');
  const adminShell = document.getElementById('adminShell');
  if (loginGate && adminShell) {
    const unlockAdmin = () => {
      loginGate.classList.add('hidden');
      adminShell.classList.remove('hidden');
    };
    const lockAdmin = () => {
      sessionStorage.removeItem('nexus_admin_auth');
      adminShell.classList.add('hidden');
      loginGate.classList.remove('hidden');
      document.getElementById('adminPasswordInput').value = '';
    };

    if (sessionStorage.getItem('nexus_admin_auth') === '1') {
      unlockAdmin();
    }

    document.getElementById('adminLoginForm')?.addEventListener('submit', (e) => {
      e.preventDefault();
      const entered = document.getElementById('adminPasswordInput').value;
      const expected = state.settings?.adminPassword || 'admin2026';
      const errEl = document.getElementById('adminLoginError');
      if (entered === expected) {
        errEl?.classList.add('hidden');
        sessionStorage.setItem('nexus_admin_auth', '1');
        unlockAdmin();
      } else {
        errEl?.classList.remove('hidden');
      }
    });

    document.getElementById('adminLogoutBtn')?.addEventListener('click', lockAdmin);
  }

  // Modal Embudo Systeme.io
  const funnelModal = document.getElementById('funnelModal');
  if (funnelModal) {
    document.getElementById('closeFunnelModalBtn')?.addEventListener('click', () => {
      funnelModal.classList.add('hidden');
    });
    funnelModal.addEventListener('click', (e) => {
      if (e.target === funnelModal) funnelModal.classList.add('hidden');
    });
  }

  // Sincronización en tiempo real entre pestañas (admin.html <-> index.html)
  window.addEventListener('storage', (e) => {
    if (e.key === STORAGE_KEY) {
      state = loadState();
      renderAll();
    }
  });

  // Restaurar catálogo desde catalog-data.json (protegido con confirmación)
  document.getElementById('resetDemoBtn')?.addEventListener('click', async () => {
    if (!confirm('¿Seguro que deseas restaurar los productos desde catalog-data.json?')) return;
    try {
      const res = await fetch('./catalog-data.json');
      if (res.ok) {
        const remote = await res.json();
        state.products = remote.products || DEFAULT_DATA.products;
        state.categories = remote.categories || [];
        state.syncedAt = remote.syncedAt || new Date().toISOString();
        if (remote.references) state.references = remote.references;
        if (remote.funnels) state.funnels = remote.funnels;
        if (remote.settings) state.settings = { ...state.settings, ...remote.settings };
      } else {
        state = structuredClone(DEFAULT_DATA);
      }
    } catch {
      state = structuredClone(DEFAULT_DATA);
    }
    saveState();
    renderAll();
    showToast('Catálogo restaurado correctamente');
  });
});
