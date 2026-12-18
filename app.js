/* Nube Market · tienda online 100 % frontend.
 * Los datos (carrito y pedidos) se guardan en localStorage del navegador,
 * por lo que la web funciona como sitio estático en Amazon S3, sin backend.
 */

const PRODUCTS = [
  { id: 1, name: "Camiseta Cloud",       emoji: "👕", price: 19.99, desc: "Algodón orgánico con logo de nube." },
  { id: 2, name: "Taza Serverless",      emoji: "☕", price: 9.50,  desc: "Para el café de los cold starts." },
  { id: 3, name: "Sudadera Lambda",      emoji: "🧥", price: 39.90, desc: "Escala contigo cuando hace frío." },
  { id: 4, name: "Pegatinas AWS (pack)", emoji: "🏷️", price: 4.99,  desc: "10 pegatinas para el portátil." },
  { id: 5, name: "Mochila Bucket",       emoji: "🎒", price: 49.00, desc: "Almacenamiento ilimitado*. *No." },
  { id: 6, name: "Gorra EC2",            emoji: "🧢", price: 14.95, desc: "Tamaño único: t3.medium." },
  { id: 7, name: "Libreta Microservicios", emoji: "📓", price: 7.25, desc: "Una página por responsabilidad." },
  { id: 8, name: "Auriculares Stream",   emoji: "🎧", price: 59.99, desc: "Baja latencia, alta disponibilidad." },
];

const STATUSES = ["pendiente", "preparando", "enviado", "entregado"];
const STATUS_LABEL = {
  pendiente: "Pendiente", preparando: "Preparando", enviado: "Enviado",
  entregado: "Entregado", cancelado: "Cancelado",
};
const SHIPPING = { estandar: 0, express: 4.99 };

/* ---------- Persistencia (localStorage) ---------- */
const store = {
  get(key, fallback) {
    try { return JSON.parse(localStorage.getItem(key)) ?? fallback; }
    catch { return fallback; }
  },
  set(key, value) {
    try { localStorage.setItem(key, JSON.stringify(value)); } catch { /* modo privado, etc. */ }
  },
};

let cart = store.get("nm_cart", {});       // { productId: cantidad }
let orders = store.get("nm_orders", []);   // lista de pedidos

const money = (n) => n.toLocaleString("es-ES", { style: "currency", currency: "EUR" });
const $ = (sel) => document.querySelector(sel);

/* ---------- Navegación entre vistas ---------- */
function showView(name) {
  document.querySelectorAll(".view").forEach((v) => v.classList.toggle("active", v.id === name));
  document.querySelectorAll(".tab").forEach((t) => t.classList.toggle("active", t.dataset.view === name));
  location.hash = name;
}
document.querySelectorAll(".tab").forEach((t) => t.addEventListener("click", () => showView(t.dataset.view)));

function toast(msg) {
  const el = $("#toast");
  el.textContent = msg;
  el.classList.add("show");
  clearTimeout(toast._t);
  toast._t = setTimeout(() => el.classList.remove("show"), 2200);
}

/* ---------- Catálogo ---------- */
function renderProducts() {
  const q = $("#search").value.trim().toLowerCase();
  const list = PRODUCTS.filter((p) => p.name.toLowerCase().includes(q) || p.desc.toLowerCase().includes(q));
  $("#products").innerHTML = list.length
    ? list.map((p) => `
      <article class="card product">
        <div class="emoji" aria-hidden="true">${p.emoji}</div>
        <h3>${p.name}</h3>
        <p>${p.desc}</p>
        <div class="row">
          <span class="price">${money(p.price)}</span>
          <button class="btn primary" data-add="${p.id}">Añadir</button>
        </div>
      </article>`).join("")
    : `<p class="muted">No hay productos que coincidan con la búsqueda.</p>`;
}
$("#search").addEventListener("input", renderProducts);
$("#products").addEventListener("click", (e) => {
  const id = e.target.dataset.add;
  if (!id) return;
  cart[id] = (cart[id] || 0) + 1;
  saveCart();
  toast("Producto añadido al carrito");
});

/* ---------- Carrito ---------- */
function cartLines() {
  return Object.entries(cart)
    .map(([id, qty]) => ({ product: PRODUCTS.find((p) => p.id === Number(id)), qty }))
    .filter((l) => l.product && l.qty > 0);
}
function cartSubtotal() {
  return cartLines().reduce((sum, l) => sum + l.product.price * l.qty, 0);
}
function saveCart() {
  store.set("nm_cart", cart);
  renderCart();
}
function renderCart() {
  const lines = cartLines();
  $("#cart-items").innerHTML = lines.map(({ product: p, qty }) => `
    <li class="card cart-item">
      <span class="emoji" aria-hidden="true">${p.emoji}</span>
      <div><strong>${p.name}</strong><div class="muted">${money(p.price)} / ud.</div></div>
      <div class="qty">
        <button class="btn" data-dec="${p.id}" aria-label="Quitar una unidad">−</button>
        <span>${qty}</span>
        <button class="btn" data-inc="${p.id}" aria-label="Añadir una unidad">+</button>
      </div>
      <strong>${money(p.price * qty)}</strong>
    </li>`).join("");
  $("#cart-empty").style.display = lines.length ? "none" : "block";
  $("#cart-total").textContent = money(cartSubtotal());
  $("#cart-count").textContent = lines.reduce((n, l) => n + l.qty, 0);
  $("#submit-order").disabled = lines.length === 0;
}
$("#cart-items").addEventListener("click", (e) => {
  const inc = e.target.dataset.inc, dec = e.target.dataset.dec;
  if (inc) cart[inc] = (cart[inc] || 0) + 1;
  if (dec) { cart[dec] -= 1; if (cart[dec] <= 0) delete cart[dec]; }
  if (inc || dec) saveCart();
});

/* ---------- Crear pedido ---------- */
function newOrderId() {
  const d = new Date();
  const ymd = d.toISOString().slice(0, 10).replace(/-/g, "");
  const rnd = Math.random().toString(36).slice(2, 6).toUpperCase();
  return `NM-${ymd}-${rnd}`;
}

$("#order-form").addEventListener("submit", (e) => {
  e.preventDefault();
  const msg = $("#form-msg");
  const lines = cartLines();
  if (!lines.length) {
    msg.textContent = "El carrito está vacío.";
    msg.className = "form-msg error";
    return;
  }
  const data = Object.fromEntries(new FormData(e.target));
  const shipping = SHIPPING[data.envio] ?? 0;
  const order = {
    id: newOrderId(),
    createdAt: new Date().toISOString(),
    customer: { nombre: data.nombre.trim(), email: data.email.trim(), direccion: data.direccion.trim() },
    envio: data.envio,
    items: lines.map((l) => ({ id: l.product.id, name: l.product.name, price: l.product.price, qty: l.qty })),
    subtotal: cartSubtotal(),
    shipping,
    total: cartSubtotal() + shipping,
    status: "pendiente",
    history: [{ status: "pendiente", at: new Date().toISOString() }],
  };
  orders.unshift(order);
  store.set("nm_orders", orders);
  cart = {};
  saveCart();
  e.target.reset();
  msg.textContent = "";
  msg.className = "form-msg";
  renderOrders();
  showView("pedidos");
  toast(`Pedido ${order.id} creado`);
});

/* ---------- Pedidos y estados ---------- */
function setStatus(id, status) {
  const o = orders.find((x) => x.id === id);
  if (!o) return;
  o.status = status;
  o.history.push({ status, at: new Date().toISOString() });
  store.set("nm_orders", orders);
  renderOrders();
  toast(`Pedido ${id}: ${STATUS_LABEL[status]}`);
}

function timeline(o) {
  if (o.status === "cancelado") return "";
  const idx = STATUSES.indexOf(o.status);
  return `<div class="timeline">${STATUSES.map((s, i) =>
    `<div class="step ${i <= idx ? "done" : ""}">${STATUS_LABEL[s]}</div>`).join("")}</div>`;
}

function escapeHtml(s) {
  return s.replace(/[&<>"']/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" }[c]));
}

function renderOrders() {
  const filter = $("#status-filter").value;
  const q = $("#order-search").value.trim().toUpperCase();
  const list = orders.filter((o) => (filter === "todos" || o.status === filter) && o.id.includes(q));

  $("#orders-count").textContent = orders.length;
  $("#orders-empty").style.display = orders.length ? "none" : "block";
  $("#orders").innerHTML = list.map((o) => {
    const idx = STATUSES.indexOf(o.status);
    const next = idx >= 0 && idx < STATUSES.length - 1 ? STATUSES[idx + 1] : null;
    const canCancel = o.status === "pendiente" || o.status === "preparando";
    const date = new Date(o.createdAt).toLocaleString("es-ES");
    return `
      <article class="card order">
        <div class="order-head">
          <span class="order-id">${o.id}</span>
          <span class="status ${o.status}">${STATUS_LABEL[o.status]}</span>
        </div>
        <div class="order-meta">${date} · ${escapeHtml(o.customer.nombre)} · ${escapeHtml(o.customer.direccion)}</div>
        ${timeline(o)}
        <ul>${o.items.map((i) => `<li>${i.qty} × ${i.name} — ${money(i.price * i.qty)}</li>`).join("")}</ul>
        <div><strong>Total: ${money(o.total)}</strong>
          <span class="muted">(envío ${o.envio === "express" ? "express" : "estándar"}: ${money(o.shipping)})</span></div>
        <div class="order-actions">
          ${next ? `<button class="btn" data-next="${o.id}" data-status="${next}">Marcar como ${STATUS_LABEL[next].toLowerCase()}</button>` : ""}
          ${canCancel ? `<button class="btn danger" data-cancel="${o.id}">Cancelar pedido</button>` : ""}
        </div>
      </article>`;
  }).join("") || (orders.length ? `<p class="muted">Ningún pedido coincide con el filtro.</p>` : "");
}

$("#orders").addEventListener("click", (e) => {
  const { next, status, cancel } = e.target.dataset;
  if (next) setStatus(next, status);
  if (cancel && confirm(`¿Cancelar el pedido ${cancel}?`)) setStatus(cancel, "cancelado");
});
$("#status-filter").addEventListener("change", renderOrders);
$("#order-search").addEventListener("input", renderOrders);

/* ---------- Inicio ---------- */
renderProducts();
renderCart();
renderOrders();
const initial = location.hash.slice(1);
if (["catalogo", "carrito", "pedidos"].includes(initial)) showView(initial);
