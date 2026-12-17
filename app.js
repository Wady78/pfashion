/* ============================================================
   pFashion Passion Unlimited — Shared App Logic (ES6 Modules)
   Handles: theme, auth state, navbar, products, cart, checkout, orders
   ============================================================ */
import { supabase } from './supabase-config.js';

/* ------------------------------------------------------------
   0. THEME (light / dark) — persisted in localStorage
   ------------------------------------------------------------ */
const THEME_KEY = 'pfashion-theme';
const CART_KEY = 'pfashion-cart';

export function applyTheme(theme) {
  if (theme === 'dark') {
    document.documentElement.setAttribute('data-theme', 'dark');
  } else {
    document.documentElement.removeAttribute('data-theme');
  }
}

export function getStoredTheme() {
  const stored = localStorage.getItem(THEME_KEY);
  if (stored === 'dark' || stored === 'light') return stored;
  return window.matchMedia('(prefers-color-scheme: dark)').matches ? 'dark' : 'light';
}

export function setTheme(theme) {
  applyTheme(theme);
  localStorage.setItem(THEME_KEY, theme);
  document.querySelectorAll('.theme-toggle').forEach((btn) => {
    btn.textContent = theme === 'dark' ? '☀️' : '🌙';
    btn.setAttribute('aria-label', theme === 'dark' ? 'Switch to light mode' : 'Switch to dark mode');
    btn.setAttribute('title', theme === 'dark' ? 'Light mode' : 'Dark mode');
  });
}

export function toggleTheme() {
  const current = document.documentElement.getAttribute('data-theme') === 'dark' ? 'dark' : 'light';
  setTheme(current === 'dark' ? 'light' : 'dark');
}

export function initThemeToggle() {
  const initial = getStoredTheme();
  applyTheme(initial);
  localStorage.setItem(THEME_KEY, initial);

  document.querySelectorAll('.theme-toggle').forEach((btn) => {
    btn.textContent = initial === 'dark' ? '☀️' : '🌙';
    btn.setAttribute('aria-label', initial === 'dark' ? 'Switch to light mode' : 'Switch to dark mode');
    btn.setAttribute('title', initial === 'dark' ? 'Light mode' : 'Dark mode');
    if (btn.dataset.themeBound === '1') return;
    btn.dataset.themeBound = '1';
    btn.addEventListener('click', toggleTheme);
  });
}

initThemeToggle();
document.addEventListener('DOMContentLoaded', initThemeToggle);

/* ------------------------------------------------------------
   0b. CART HELPERS (persisted in localStorage)
   ------------------------------------------------------------ */
export function getCart() {
  try {
    const raw = localStorage.getItem(CART_KEY);
    const parsed = raw ? JSON.parse(raw) : [];
    return Array.isArray(parsed) ? parsed : [];
  } catch {
    return [];
  }
}

function saveCart(cart) {
  localStorage.setItem(CART_KEY, JSON.stringify(cart));
  updateCartBadge();
}

function getCartCount(cart = getCart()) {
  return cart.reduce((sum, item) => sum + (Number(item.quantity) || 1), 0);
}

function updateCartBadge() {
  const count = getCartCount();
  document.querySelectorAll('.cart-count-label').forEach((el) => {
    el.textContent = `Cart (${count})`;
  });
}

function addToCart(product, size, qtyToAdd = 1) {
  const cart = getCart();
  const idx = cart.findIndex((item) => item.name === product.name && item.size === size);
  if (idx >= 0) {
    cart[idx].quantity = Math.min(10, (Number(cart[idx].quantity) || 1) + qtyToAdd);
  } else {
    cart.push({
      name: product.name,
      price: Number(product.price),
      size,
      quantity: qtyToAdd,
      photoLabel: product.photoLabel || '[Product Photo]',
      image_url: product.image_url || null,
    });
  }
  saveCart(cart);
}

/* ------------------------------------------------------------
   1. PRODUCT DATA (fallback when products table is empty)
   ------------------------------------------------------------ */
const FALLBACK_PRODUCTS = [
  {
    name: 'Lavender Wrap Dress',
    description: 'Flowy midi wrap dress in soft lavender crepe.',
    price: 1899,
    photoLabel: '[Product Photo #1]',
    image_url: null,
    sizes: ['S', 'M', 'L'],
  },
  {
    name: 'Rosé Satin Blouse',
    description: 'Lustrous satin blouse with a relaxed drape.',
    price: 1299,
    photoLabel: '[Product Photo #2]',
    image_url: null,
    sizes: ['S', 'M', 'L'],
  },
  {
    name: 'Plum Pleated Skirt',
    description: 'High-waist pleated midi skirt in deep plum.',
    price: 1499,
    photoLabel: '[Product Photo #3]',
    image_url: null,
    sizes: ['S', 'M', 'L'],
  },
  {
    name: 'Blush Knit Cardigan',
    description: 'Cozy cropped cardigan in blush pink knit.',
    price: 1099,
    photoLabel: '[Product Photo #4]',
    image_url: null,
    sizes: ['S', 'M', 'L'],
  },
];

/* ------------------------------------------------------------
   2. AUTH STATE HELPERS
   ------------------------------------------------------------ */
export async function getCurrentUser() {
  const { data, error } = await supabase.auth.getUser();
  if (error || !data?.user) return null;
  return data.user;
}

export async function getProfile(userId) {
  const { data, error } = await supabase
    .from('profiles')
    .select('full_name, phone, address')
    .eq('id', userId)
    .single();
  if (error) return null;
  return data;
}

export async function logout() {
  await supabase.auth.signOut();
  window.location.href = 'index.html';
}

/* ------------------------------------------------------------
   3. NAVBAR AUTH STATE + CART BUTTON
   ------------------------------------------------------------ */
export async function renderNavbarAuth() {
  const navAuth = document.getElementById('navAuth');
  if (!navAuth) return;

  const count = getCartCount();
  const user = await getCurrentUser();

  if (!user) {
    navAuth.innerHTML = `
      <button type="button" id="openCartBtn" class="btn btn--ghost btn--sm cart-count-label">Cart (${count})</button>
      <a href="signup.html" class="btn btn--primary btn--sm">Sign Up / Login</a>
    `;
    document.getElementById('openCartBtn').addEventListener('click', openCartModal);
    return;
  }

  const profile = await getProfile(user.id);
  const rawName = (profile?.full_name || user.user_metadata?.full_name || '').trim();
  const displayName = rawName
    ? rawName.replace(/^[^,]+,\s*/, '').split(/\s+/)[0]
    : 'Customer';

  navAuth.innerHTML = `
    <span class="nav-auth__greeting">Hi, ${escapeHtml(displayName)}</span>
    <button type="button" id="openCartBtn" class="btn btn--ghost btn--sm cart-count-label">Cart (${count})</button>
    <button type="button" id="myOrdersBtn" class="btn btn--ghost btn--sm">My Orders</button>
    <button type="button" id="logoutBtn" class="btn btn--ghost btn--sm">Logout</button>
  `;

  document.getElementById('openCartBtn').addEventListener('click', openCartModal);
  document.getElementById('logoutBtn').addEventListener('click', logout);
  document.getElementById('myOrdersBtn').addEventListener('click', openMyOrdersModal);
}

/* ------------------------------------------------------------
   4. ESCAPE HTML & CURRENCY FORMATTER
   ------------------------------------------------------------ */
function escapeHtml(str) {
  return String(str ?? '')
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;')
    .replace(/'/g, '&#039;');
}

function formatPeso(amount) {
  return Number(amount).toLocaleString('en-PH', {
    style: 'currency',
    currency: 'PHP',
    minimumFractionDigits: 0,
  });
}

function renderPhotoContent(product, altText = 'Product photo') {
  if (product.image_url) {
    return `<img src="${escapeHtml(product.image_url)}" alt="${escapeHtml(altText)}" style="width:100%;height:100%;object-fit:cover;border-radius:inherit;" />`;
  }
  return escapeHtml(product.photoLabel || '[Product Photo]');
}

/* ------------------------------------------------------------
   5. PRODUCT CATALOG RENDERING
   ------------------------------------------------------------ */
async function fetchProductsFromDb() {
  const { data, error } = await supabase
    .from('products')
    .select('id, name, description, price, image_url')
    .order('id', { ascending: true });

  if (error || !data || data.length === 0) return FALLBACK_PRODUCTS;

  return data.map((item, i) => ({
    ...item,
    price: Number(item.price),
    photoLabel: `[Product Photo #${i + 1}]`,
    sizes: ['S', 'M', 'L'],
  }));
}

export function renderProducts(products = FALLBACK_PRODUCTS) {
  const grid = document.getElementById('productGrid');
  if (!grid) return;

  grid.innerHTML = products
    .map((p, idx) => {
      const sizes = p.sizes || ['S', 'M', 'L'];
      const price = formatPeso(p.price);

      return `
        <article class="product-card" data-product-index="${idx}">
          <div class="product-card__photo">${renderPhotoContent(p, p.name)}</div>
          <h3 class="product-card__title">${escapeHtml(p.name)}</h3>
          <p class="product-card__desc">${escapeHtml(p.description)}</p>
          <p class="product-card__price">${price}</p>
          <div class="size-selector" data-size-group>
            ${sizes
              .map((s) => `<button type="button" class="size-btn" data-size="${s}">${s}</button>`)
              .join('')}
          </div>
          <button type="button" class="btn btn--ghost btn--block add-cart-btn">Add to Cart</button>
          <button type="button" class="btn btn--primary btn--block order-btn">Order Now</button>
        </article>
      `;
    })
    .join('');

  grid.querySelectorAll('[data-size-group]').forEach((group) => {
    const btns = group.querySelectorAll('.size-btn');
    btns[0]?.classList.add('active');
    btns.forEach((btn) => {
      btn.addEventListener('click', () => {
        btns.forEach((b) => b.classList.remove('active'));
        btn.classList.add('active');
      });
    });
  });

  grid.querySelectorAll('.add-cart-btn').forEach((btn) => {
    btn.addEventListener('click', () => {
      const card = btn.closest('.product-card');
      const idx = Number(card.dataset.productIndex);
      const product = products[idx];
      if (!product) return;
      const activeSize = card.querySelector('.size-btn.active')?.dataset.size || 'M';
      addToCart(product, activeSize, 1);
      const prevText = btn.textContent;
      btn.textContent = 'Added!';
      setTimeout(() => {
        btn.textContent = prevText;
      }, 800);
    });
  });

  grid.querySelectorAll('.order-btn').forEach((btn) => {
    btn.addEventListener('click', async () => {
      const card = btn.closest('.product-card');
      const idx = Number(card.dataset.productIndex);
      const product = products[idx];
      if (!product) return;
      const activeSize = card.querySelector('.size-btn.active')?.dataset.size || 'M';
      await handleOrderClick(product, activeSize);
    });
  });
}

/* ------------------------------------------------------------
   5b. CART MODAL & MULTI-ITEM CHECKOUT
   ------------------------------------------------------------ */
async function openCartModal() {
  const overlay = ensureCheckoutModal();
  const content = overlay.querySelector('#checkoutModalContent');
  const cart = getCart();

  if (cart.length === 0) {
    content.innerHTML = `
      <div class="modal__header">
        <h2 class="modal__title">Your Cart</h2>
        <button class="modal__close" id="closeCart" aria-label="Close">&times;</button>
      </div>
      <p style="color:var(--text-muted);">Your cart is currently empty. Click <strong>Add to Cart</strong> on any piece to start.</p>
    `;
    content.querySelector('#closeCart').addEventListener('click', closeCheckoutModal);
    overlay.classList.add('open');
    return;
  }

  const subtotal = cart.reduce(
    (sum, item) => sum + Number(item.price) * (Number(item.quantity) || 1),
    0
  );

  const itemsHtml = cart
    .map(
      (item, i) => `
        <div class="cart-item">
          <div class="cart-item__meta">
            <h4>${escapeHtml(item.name)}</h4>
            <p>Size ${escapeHtml(item.size)} · ${formatPeso(item.price)} each</p>
          </div>
          <div class="cart-item__controls">
            <button type="button" class="cart-qty-btn" data-dec="${i}" aria-label="Decrease quantity">&minus;</button>
            <span style="min-width:1.4rem;text-align:center;font-weight:600;">${item.quantity}</span>
            <button type="button" class="cart-qty-btn" data-inc="${i}" aria-label="Increase quantity">+</button>
            <button type="button" class="btn btn--ghost btn--sm" data-rm="${i}">Remove</button>
          </div>
        </div>
      `
    )
    .join('');

  const user = await getCurrentUser();
  const profile = user ? await getProfile(user.id) : null;

  content.innerHTML = `
    <div class="modal__header">
      <h2 class="modal__title">Your Cart</h2>
      <button class="modal__close" id="closeCart" aria-label="Close">&times;</button>
    </div>
    <div>${itemsHtml}</div>
    <div class="cart-total-row">
      <span>Subtotal</span>
      <span>${formatPeso(subtotal)}</span>
    </div>
    <form id="cartCheckoutForm" style="margin-top:0.75rem;">
      <div class="field">
        <label for="cartDeliveryAddress">Delivery Address</label>
        <textarea id="cartDeliveryAddress" rows="2" required>${escapeHtml(profile?.address || '')}</textarea>
      </div>
      <div class="field">
        <label for="cartPaymentMethod">Payment Method</label>
        <select id="cartPaymentMethod" required>
          <option value="GCash">GCash</option>
          <option value="Card">Credit / Debit Card</option>
          <option value="Cash">Cash (COD / Pick-up)</option>
        </select>
      </div>
      <button type="submit" class="btn btn--primary btn--block">Checkout Cart</button>
    </form>
  `;

  content.querySelector('#closeCart').addEventListener('click', closeCheckoutModal);

  content.querySelectorAll('[data-dec]').forEach((btn) => {
    btn.addEventListener('click', () => {
      const i = Number(btn.dataset.dec);
      const next = getCart();
      if (next[i].quantity > 1) {
        next[i].quantity -= 1;
      } else {
        next.splice(i, 1);
      }
      saveCart(next);
      openCartModal();
    });
  });

  content.querySelectorAll('[data-inc]').forEach((btn) => {
    btn.addEventListener('click', () => {
      const i = Number(btn.dataset.inc);
      const next = getCart();
      next[i].quantity = Math.min(10, (Number(next[i].quantity) || 1) + 1);
      saveCart(next);
      openCartModal();
    });
  });

  content.querySelectorAll('[data-rm]').forEach((btn) => {
    btn.addEventListener('click', () => {
      const i = Number(btn.dataset.rm);
      const next = getCart();
      next.splice(i, 1);
      saveCart(next);
      openCartModal();
    });
  });

  content.querySelector('#cartCheckoutForm').addEventListener('submit', async (e) => {
    e.preventDefault();
    await submitCartOrder(profile);
  });

  overlay.classList.add('open');
}

async function submitCartOrder(profile) {
  const currentUser = await getCurrentUser();
  if (!currentUser) {
    alert('Please sign up or log in to place your cart order.');
    window.location.href = 'signup.html';
    return;
  }

  const cart = getCart();
  if (cart.length === 0) return;

  const paymentMethod = document.getElementById('cartPaymentMethod').value;
  const address = document.getElementById('cartDeliveryAddress').value.trim();

  if (address && address !== profile?.address) {
    await supabase.from('profiles').update({ address }).eq('id', currentUser.id);
  }

  const rows = cart.map((item) => ({
    user_id: currentUser.id,
    product_name: item.name,
    size: item.size,
    quantity: Number(item.quantity) || 1,
    payment_method: paymentMethod,
    status: 'Pending',
  }));

  const { error } = await supabase.from('orders').insert(rows);
  if (error) {
    alert('Sorry — there was a problem placing your order: ' + error.message);
    return;
  }

  saveCart([]);
  const total = rows.reduce((sum, r) => {
    const match = cart.find((c) => c.name === r.product_name && c.size === r.size);
    return sum + (Number(match?.price) || 0) * r.quantity;
  }, 0);

  const content = document.getElementById('checkoutModalContent');
  content.innerHTML = `
    <div class="modal__header">
      <h2 class="modal__title">Order Confirmed</h2>
      <button class="modal__close" id="closeConfirm" aria-label="Close">&times;</button>
    </div>
    <div class="confirmation">
      <div class="confirmation__icon">✓</div>
      <h3>Thank you for your order!</h3>
      <p>We received ${rows.length} item line(s) and will process them shortly.</p>
      <div class="confirmation__summary">
        <div><span>Items</span><strong>${rows.reduce((s, x) => s + x.quantity, 0)} pcs</strong></div>
        <div><span>Payment</span><strong>${escapeHtml(paymentMethod)}</strong></div>
        <div><span>Total</span><strong>${formatPeso(total)}</strong></div>
        <div><span>Deliver to</span><strong>${escapeHtml(address)}</strong></div>
      </div>
      <button class="btn btn--primary btn--block" id="doneBtn">Done</button>
    </div>
  `;
  const close = () => closeCheckoutModal();
  content.querySelector('#closeConfirm').addEventListener('click', close);
  content.querySelector('#doneBtn').addEventListener('click', close);
}

/* ------------------------------------------------------------
   6. ORDER CLICK HANDLER
   ------------------------------------------------------------ */
async function handleOrderClick(product, size) {
  const user = await getCurrentUser();
  if (!user) {
    alert('An account is required to place orders.\n\nPlease create an account or log in to continue.');
    window.location.href = 'signup.html';
    return;
  }

  const profile = await getProfile(user.id);
  openCheckoutModal(product, size, profile);
}

/* ------------------------------------------------------------
   7. CHECKOUT MODAL
   ------------------------------------------------------------ */
function ensureCheckoutModal() {
  let overlay = document.getElementById('checkoutModal');
  if (overlay) return overlay;

  overlay = document.createElement('div');
  overlay.id = 'checkoutModal';
  overlay.className = 'modal-overlay';
  overlay.innerHTML = `<div class="modal" id="checkoutModalContent"></div>`;
  document.body.appendChild(overlay);

  overlay.addEventListener('click', (e) => {
    if (e.target === overlay) closeCheckoutModal();
  });

  return overlay;
}

function closeCheckoutModal() {
  const overlay = document.getElementById('checkoutModal');
  if (overlay) overlay.classList.remove('open');
}

function openCheckoutModal(product, size, profile) {
  const overlay = ensureCheckoutModal();
  const content = overlay.querySelector('#checkoutModalContent');
  const price = formatPeso(product.price);

  content.innerHTML = `
    <div class="modal__header">
      <h2 class="modal__title">Checkout</h2>
      <button class="modal__close" id="closeCheckout" aria-label="Close">&times;</button>
    </div>
    <div class="modal__item">
      <div class="modal__item-photo">${renderPhotoContent(product, product.name)}</div>
      <div class="modal__item-info">
        <h4>${escapeHtml(product.name)}</h4>
        <p>Size: ${escapeHtml(size)}</p>
        <p>${price} each</p>
      </div>
    </div>
    <form id="checkoutForm">
      <div class="field">
        <label for="quantity">Quantity</label>
        <input type="number" id="quantity" min="1" max="10" value="1" required />
      </div>
      <div class="field">
        <label for="deliveryAddress">Delivery Address</label>
        <textarea id="deliveryAddress" rows="2" required>${escapeHtml(profile?.address || '')}</textarea>
      </div>
      <div class="field">
        <label for="paymentMethod">Payment Method</label>
        <select id="paymentMethod" required>
          <option value="GCash">GCash</option>
          <option value="Card">Credit / Debit Card</option>
          <option value="Cash">Cash (COD / Pick-up)</option>
        </select>
      </div>
      <button type="submit" class="btn btn--primary btn--block">Place Order</button>
    </form>
  `;

  content.querySelector('#closeCheckout').addEventListener('click', closeCheckoutModal);
  content.querySelector('#checkoutForm').addEventListener('submit', async (e) => {
    e.preventDefault();
    await submitOrder(product, size, profile);
  });

  overlay.classList.add('open');
}

/* ------------------------------------------------------------
   8. SUBMIT ORDER TO SUPABASE
   ------------------------------------------------------------ */
async function submitOrder(product, size, profile) {
  const user = await getCurrentUser();
  if (!user) return;

  const quantity = Number(document.getElementById('quantity').value) || 1;
  const paymentMethod = document.getElementById('paymentMethod').value;
  const address = document.getElementById('deliveryAddress').value.trim();

  if (address && address !== profile?.address) {
    await supabase.from('profiles').update({ address }).eq('id', user.id);
  }

  const { error } = await supabase.from('orders').insert({
    user_id: user.id,
    product_name: product.name,
    size,
    quantity,
    payment_method: paymentMethod,
    status: 'Pending',
  });

  if (error) {
    alert('Sorry — there was a problem placing your order: ' + error.message);
    return;
  }

  showOrderConfirmation(product, size, quantity, paymentMethod, address);
}

/* ------------------------------------------------------------
   9. ORDER CONFIRMATION
   ------------------------------------------------------------ */
function showOrderConfirmation(product, size, quantity, paymentMethod, address) {
  const content = document.getElementById('checkoutModalContent');
  const unit = Number(product.price);
  const total = formatPeso(unit * quantity);

  content.innerHTML = `
    <div class="modal__header">
      <h2 class="modal__title">Order Confirmed</h2>
      <button class="modal__close" id="closeConfirm" aria-label="Close">&times;</button>
    </div>
    <div class="confirmation">
      <div class="confirmation__icon">✓</div>
      <h3>Thank you for your order!</h3>
      <p>We've received your order and will process it shortly.</p>
      <div class="confirmation__summary">
        <div><span>Item</span><strong>${escapeHtml(product.name)}</strong></div>
        <div><span>Size</span><strong>${escapeHtml(size)}</strong></div>
        <div><span>Quantity</span><strong>${quantity}</strong></div>
        <div><span>Payment</span><strong>${escapeHtml(paymentMethod)}</strong></div>
        <div><span>Total</span><strong>${total}</strong></div>
        <div><span>Deliver to</span><strong>${escapeHtml(address)}</strong></div>
      </div>
      <button class="btn btn--primary btn--block" id="doneBtn">Done</button>
    </div>
  `;

  const close = () => closeCheckoutModal();
  content.querySelector('#closeConfirm').addEventListener('click', close);
  content.querySelector('#doneBtn').addEventListener('click', close);
}

/* ------------------------------------------------------------
   10. MY ORDERS MODAL
   ------------------------------------------------------------ */
async function openMyOrdersModal() {
  const user = await getCurrentUser();
  if (!user) return;

  const { data: orders, error } = await supabase
    .from('orders')
    .select('*')
    .eq('user_id', user.id)
    .order('created_at', { ascending: false });

  const overlay = ensureCheckoutModal();
  const content = overlay.querySelector('#checkoutModalContent');
  let bodyHtml = '';

  if (error) {
    bodyHtml = `<p style="color:#B91C1C">Could not load orders: ${escapeHtml(error.message)}</p>`;
  } else if (!orders || orders.length === 0) {
    bodyHtml = `<p style="color:var(--text-muted)">You haven't placed any orders yet.</p>`;
  } else {
    bodyHtml = orders
      .map((o) => {
        const date = new Date(o.created_at).toLocaleDateString('en-PH', {
          year: 'numeric',
          month: 'short',
          day: 'numeric',
        });

        return `
          <div class="modal__item" style="margin-bottom:0.75rem;">
            <div class="modal__item-info">
              <h4>${escapeHtml(o.product_name)}</h4>
              <p>Size ${escapeHtml(o.size)} · Qty ${o.quantity} · ${escapeHtml(o.payment_method)}</p>
              <p>Status: <strong>${escapeHtml(o.status)}</strong> · ${date}</p>
            </div>
          </div>
        `;
      })
      .join('');
  }

  content.innerHTML = `
    <div class="modal__header">
      <h2 class="modal__title">My Orders</h2>
      <button class="modal__close" id="closeOrders" aria-label="Close">&times;</button>
    </div>
    <div>${bodyHtml}</div>
  `;

  content.querySelector('#closeOrders').addEventListener('click', closeCheckoutModal);
  overlay.classList.add('open');
}

/* ------------------------------------------------------------
   11. BOOTSTRAP
   ------------------------------------------------------------ */
document.addEventListener('DOMContentLoaded', async () => {
  initThemeToggle();
  await renderNavbarAuth();

  if (document.getElementById('productGrid')) {
    const loadedProducts = await fetchProductsFromDb();
    renderProducts(loadedProducts);

    const searchInput = document.getElementById('productSearch');
    const clearBtn = document.getElementById('clearSearchBtn');

    if (searchInput) {
      const applyFilter = () => {
        const query = searchInput.value.trim().toLowerCase();
        clearBtn?.classList.toggle('hidden', !query);
        if (!query) {
          renderProducts(loadedProducts);
          return;
        }
        const filtered = loadedProducts.filter(
          (p) =>
            String(p.name || '').toLowerCase().includes(query) ||
            String(p.description || '').toLowerCase().includes(query)
        );
        renderProducts(filtered);
      };

      searchInput.addEventListener('input', applyFilter);
      clearBtn?.addEventListener('click', () => {
        searchInput.value = '';
        applyFilter();
        searchInput.focus();
      });
    }
  }
});