/* ============================================================
   pfashion — Shared App Logic (ES6 Modules)
   Handles: theme toggle, auth state, navbar, products, checkout, orders
   ============================================================ */

import { supabase } from './supabase-config.js';

/* ------------------------------------------------------------
   0. THEME (light / dark) — persisted in localStorage
   ------------------------------------------------------------ */
const THEME_KEY = 'pfashion-theme';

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

const FALLBACK_PRODUCTS = [
  {
    name: 'Lavender Wrap Dress',
    description: 'Flowy midi wrap dress in soft lavender crepe.',
    price: 1899,
    photoLabel: '[Product Photo #1]',
    sizes: ['S', 'M', 'L'],
  },
  {
    name: 'Rosé Satin Blouse',
    description: 'Lustrous satin blouse with a relaxed drape.',
    price: 1299,
    photoLabel: '[Product Photo #2]',
    sizes: ['S', 'M', 'L'],
  },
  {
    name: 'Plum Pleated Skirt',
    description: 'High-waist pleated midi skirt in deep plum.',
    price: 1499,
    photoLabel: '[Product Photo #3]',
    sizes: ['S', 'M', 'L'],
  },
  {
    name: 'Blush Knit Cardigan',
    description: 'Cozy cropped cardigan in blush pink knit.',
    price: 1099,
    photoLabel: '[Product Photo #4]',
    sizes: ['S', 'M', 'L'],
  },
];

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

export async function renderNavbarAuth() {
  const navAuth = document.getElementById('navAuth');
  if (!navAuth) return;

  const user = await getCurrentUser();

  if (!user) {
    navAuth.innerHTML = `
      <a href="signup.html" class="btn btn--primary btn--sm">Sign Up / Login</a>
    `;
    return;
  }

  const profile = await getProfile(user.id);
  const firstName = (profile?.full_name || user.email || 'Customer')
    .split(' ')[0];

  navAuth.innerHTML = `
    <span class="nav-auth__greeting">Hi, ${escapeHtml(firstName)}</span>
    <button id="myOrdersBtn" class="btn btn--ghost btn--sm">My Orders</button>
    <button id="logoutBtn" class="btn btn--ghost btn--sm">Logout</button>
  `;

  document.getElementById('logoutBtn').addEventListener('click', logout);
  document.getElementById('myOrdersBtn').addEventListener('click', openMyOrdersModal);
}

function escapeHtml(str) {
  return String(str)
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;')
    .replace(/'/g, '&#039;');
}

export function renderProducts(products = FALLBACK_PRODUCTS) {
  const grid = document.getElementById('productGrid');
  if (!grid) return;

  grid.innerHTML = products
    .map((p, idx) => {
      const sizes = p.sizes || ['S', 'M', 'L'];
      const price = Number(p.price).toLocaleString('en-PH', {
        style: 'currency',
        currency: 'PHP',
        minimumFractionDigits: 0,
      });

      return `
        <article class="product-card" data-product-index="${idx}">
          <div class="product-card__photo">${escapeHtml(p.photoLabel || '[Product Photo]')}</div>
          <h3 class="product-card__title">${escapeHtml(p.name)}</h3>
          <p class="product-card__desc">${escapeHtml(p.description)}</p>
          <p class="product-card__price">${price}</p>

          <div class="size-selector" data-size-group>
            ${sizes
              .map(
                (s) =>
                  `<button type="button" class="size-btn" data-size="${s}">${s}</button>`
              )
              .join('')}
          </div>

          <button type="button" class="btn btn--primary btn--block order-btn">
            Order Now
          </button>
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

  grid.querySelectorAll('.order-btn').forEach((btn) => {
    btn.addEventListener('click', async () => {
      const card = btn.closest('.product-card');
      const idx = Number(card.dataset.productIndex);
      const product = products[idx];
      const activeSize = card.querySelector('.size-btn.active')?.dataset.size || 'M';
      await handleOrderClick(product, activeSize);
    });
  });
}

async function handleOrderClick(product, size) {
  const user = await getCurrentUser();

  if (!user) {
    alert(
      'An account is required to place orders.\n\n' +
        'Please create an account or log in to continue.'
    );
    window.location.href = 'signup.html';
    return;
  }

  const profile = await getProfile(user.id);
  openCheckoutModal(product, size, profile);
}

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

  const price = Number(product.price).toLocaleString('en-PH', {
    style: 'currency',
    currency: 'PHP',
    minimumFractionDigits: 0,
  });

  content.innerHTML = `
    <div class="modal__header">
      <h2 class="modal__title">Checkout</h2>
      <button class="modal__close" id="closeCheckout" aria-label="Close">&times;</button>
    </div>

    <div class="modal__item">
      <div class="modal__item-photo">${escapeHtml(product.photoLabel || '[Photo]')}</div>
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
        <textarea id="deliveryAddress" rows="2" required>${escapeHtml(
          profile?.address || ''
        )}</textarea>
      </div>

      <div class="field">
        <label for="paymentMethod">Payment Method</label>
        <select id="paymentMethod" required>
          <option value="GCash">GCash</option>
          <option value="Card">Credit / Debit Card</option>
          <option value="Cash">Cash (COD / Pick-up)</option>
        </select>
      </div>

      <button type="submit" class="btn btn--primary btn--block">
        Place Order
      </button>
    </form>
  `;

  content.querySelector('#closeCheckout').addEventListener('click', closeCheckoutModal);
  content.querySelector('#checkoutForm').addEventListener('submit', async (e) => {
    e.preventDefault();
    await submitOrder(product, size, profile);
  });

  overlay.classList.add('open');
}

async function submitOrder(product, size, profile) {
  const user = await getCurrentUser();
  if (!user) return;

  const quantity = Number(document.getElementById('quantity').value) || 1;
  const paymentMethod = document.getElementById('paymentMethod').value;
  const address = document.getElementById('deliveryAddress').value.trim();

  if (address && address !== profile?.address) {
    await supabase
      .from('profiles')
      .update({ address })
      .eq('id', user.id);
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

function showOrderConfirmation(product, size, quantity, paymentMethod, address) {
  const content = document.getElementById('checkoutModalContent');

  const unit = Number(product.price);
  const total = (unit * quantity).toLocaleString('en-PH', {
    style: 'currency',
    currency: 'PHP',
    minimumFractionDigits: 0,
  });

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
    bodyHtml = `<p style="color:#B91C1C">Could not load orders: ${escapeHtml(
      error.message
    )}</p>`;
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
              <p>Size ${escapeHtml(o.size)} · Qty ${o.quantity} · ${escapeHtml(
          o.payment_method
        )}</p>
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

document.addEventListener('DOMContentLoaded', async () => {
  initThemeToggle();
  await renderNavbarAuth();

  if (document.getElementById('productGrid')) {
    renderProducts(FALLBACK_PRODUCTS);
  }
});