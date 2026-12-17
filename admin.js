import { supabase } from './supabase-config.js';
import { getCurrentUser, renderNavbarAuth, initThemeToggle } from './app.js';

const guardEl = document.getElementById('adminGuard');
const panelEl = document.getElementById('adminPanel');
const msgEl = document.getElementById('adminMsg');
const formEl = document.getElementById('addProductForm');
const listEl = document.getElementById('adminProductsList');
const ordersEl = document.getElementById('adminOrdersList');

function escapeHtml(str) {
  return String(str ?? '')
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;')
    .replace(/'/g, '&#039;');
}

function showMsg(html, isError = false) {
  msgEl.innerHTML = `<div class="${isError ? 'auth-error' : 'auth-success'}">${html}</div>`;
}

async function loadProductsList() {
  const { data, error } = await supabase
    .from('products')
    .select('*')
    .order('id', { ascending: false });

  if (error) {
    listEl.innerHTML = `<p style="color:#B91C1C">${escapeHtml(error.message)}</p>`;
    return;
  }

  if (!data || data.length === 0) {
    listEl.innerHTML = `<p style="color:var(--text-muted)">No products in Supabase yet.</p>`;
    return;
  }

  listEl.innerHTML = data
    .map((p) => {
      const price = Number(p.price).toLocaleString('en-PH', {
        style: 'currency',
        currency: 'PHP',
        minimumFractionDigits: 0,
      });
      return `
        <div class="modal__item" style="justify-content:space-between;align-items:center;margin-bottom:0.75rem;">
          <div class="modal__item-info">
            <h4>${escapeHtml(p.name)} — ${price}</h4>
            <p>${escapeHtml(p.description || '')}</p>
            <p>Status: <strong>${p.in_stock ? 'In Stock' : 'Out of Stock'}</strong></p>
          </div>
          <div style="display:flex;gap:0.5rem;flex-wrap:wrap;">
            <button type="button" class="btn btn--ghost btn--sm" data-toggle="${p.id}" data-stock="${p.in_stock}">
              ${p.in_stock ? 'Mark Out' : 'Mark In Stock'}
            </button>
            <button type="button" class="btn btn--ghost btn--sm" data-delete="${p.id}">Delete</button>
          </div>
        </div>
      `;
    })
    .join('');

  listEl.querySelectorAll('[data-toggle]').forEach((btn) => {
    btn.addEventListener('click', async () => {
      const id = Number(btn.dataset.toggle);
      const currentStock = btn.dataset.stock === 'true';
      const { error: updErr } = await supabase
        .from('products')
        .update({ in_stock: !currentStock })
        .eq('id', id);
      if (updErr) return showMsg(escapeHtml(updErr.message), true);
      await loadProductsList();
    });
  });

  listEl.querySelectorAll('[data-delete]').forEach((btn) => {
    btn.addEventListener('click', async () => {
      const id = Number(btn.dataset.delete);
      const { error: delErr } = await supabase.from('products').delete().eq('id', id);
      if (delErr) return showMsg(escapeHtml(delErr.message), true);
      showMsg('Product deleted.');
      await loadProductsList();
    });
  });
}

async function loadOrdersList() {
  const { data, error } = await supabase
    .from('orders')
    .select('*')
    .order('created_at', { ascending: false });

  if (error) {
    ordersEl.innerHTML = `<p style="color:var(--text-muted)">Orders will appear once signed in and allowed by RLS.</p>`;
    return;
  }

  if (!data || data.length === 0) {
    ordersEl.innerHTML = `<p style="color:var(--text-muted)">No orders yet.</p>`;
    return;
  }

  ordersEl.innerHTML = data
    .map((o) => `
      <div class="modal__item" style="margin-bottom:0.75rem;">
        <div class="modal__item-info">
          <h4>${escapeHtml(o.product_name)} (Size ${escapeHtml(o.size)})</h4>
          <p>Qty ${o.quantity} · ${escapeHtml(o.payment_method)} · Status: <strong>${escapeHtml(o.status)}</strong></p>
        </div>
      </div>
    `)
    .join('');
}

formEl.addEventListener('submit', async (e) => {
  e.preventDefault();
  msgEl.innerHTML = '';

  const name = document.getElementById('prodName').value.trim();
  const description = document.getElementById('prodDesc').value.trim();
  const price = Number(document.getElementById('prodPrice').value);
  const imageUrl = document.getElementById('prodImage').value.trim() || null;
  const inStock = document.getElementById('prodInStock').checked;

  const { error } = await supabase.from('products').insert({
    name,
    description,
    price,
    image_url: imageUrl,
    in_stock: inStock,
  });

  if (error) {
    showMsg('Could not add product: ' + escapeHtml(error.message), true);
    return;
  }

  formEl.reset();
  document.getElementById('prodInStock').checked = true;
  showMsg('Product added to Supabase!');
  await loadProductsList();
});

document.addEventListener('DOMContentLoaded', async () => {
  initThemeToggle();
  await renderNavbarAuth();

  const user = await getCurrentUser();
  if (!user) {
    guardEl.classList.remove('hidden');
    guardEl.innerHTML = `Please <a href="signup.html" style="text-decoration:underline;">log in</a> first to access the admin dashboard.`;
    return;
  }

  panelEl.classList.remove('hidden');
  await Promise.all([loadProductsList(), loadOrdersList()]);
});