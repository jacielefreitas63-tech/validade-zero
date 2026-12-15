"use strict";

/* ============================================================
   ValidadeZero — anti-desperdício para mercadinhos e padarias
   HTML/CSS/JS puro. Persistência em localStorage.
   ============================================================ */

const STORAGE_PRODUCTS = "validadeZero.products.v1";
const STORAGE_STATS = "validadeZero.stats.v1";

/* ---------- utilidades de data ---------- */
function todayLocal() {
  const now = new Date();
  return new Date(now.getFullYear(), now.getMonth(), now.getDate());
}

function toISODate(date) {
  const y = date.getFullYear();
  const m = String(date.getMonth() + 1).padStart(2, "0");
  const d = String(date.getDate()).padStart(2, "0");
  return `${y}-${m}-${d}`;
}

function dateOffset(days) {
  const date = todayLocal();
  date.setDate(date.getDate() + days);
  return toISODate(date);
}

function parseISODate(iso) {
  const [y, m, d] = String(iso).split("-").map(Number);
  return new Date(y, m - 1, d);
}

/** Dias até vencer: negativo = já venceu, 0 = hoje. */
function daysUntil(iso) {
  const diff = parseISODate(iso) - todayLocal();
  return Math.round(diff / 86400000);
}

function formatDateBR(iso) {
  return parseISODate(iso).toLocaleDateString("pt-BR", {
    day: "2-digit", month: "2-digit", year: "numeric",
  });
}

const brl = new Intl.NumberFormat("pt-BR", { style: "currency", currency: "BRL" });
const formatBRL = (value) => brl.format(Number(value) || 0);

function escapeHTML(text) {
  return String(text).replace(/[&<>"']/g, (ch) => ({
    "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;",
  }[ch]));
}

const uid = () => `p-${Date.now().toString(36)}-${Math.random().toString(36).slice(2, 8)}`;

/* ---------- regras de urgência e desconto ---------- */
function urgencyOf(days) {
  if (days < 0) return "expired";
  if (days === 0) return "today";
  if (days === 1) return "tomorrow";
  if (days <= 7) return "week";
  return "ok";
}

const URGENCY_LABEL = {
  expired: "vencido! 🚨",
  today: "vence hoje!",
  tomorrow: "vence amanhã",
  week: "vence esta semana",
  ok: "tranquilo ✓",
};

/** Desconto progressivo: quanto mais perto do vencimento, maior. */
function discountOf(days) {
  if (days < 0) return 0;        // vencido: não vende, descarta
  if (days === 0) return 0.60;   // hoje
  if (days === 1) return 0.40;   // amanhã
  if (days <= 4) return 0.25;    // 2–4 dias
  if (days <= 7) return 0.10;    // 5–7 dias
  return 0;
}

function promoPrice(product) {
  const discount = discountOf(daysUntil(product.expiry));
  return Math.round(product.price * (1 - discount) * 100) / 100;
}

function countdownText(days) {
  if (days < 0) return { big: `${Math.abs(days)}d`, small: days === -1 ? "vencido ontem" : "dias vencido" };
  if (days === 0) return { big: "HOJE", small: "último dia!" };
  if (days === 1) return { big: "1d", small: "amanhã" };
  return { big: `${days}d`, small: "para vencer" };
}

/** Largura da barrinha de urgência (100% = no limite). */
function urgencyBarWidth(days) {
  if (days < 0) return 100;
  if (days >= 14) return 8;
  return Math.round(100 - (days / 14) * 92);
}
const BAR_COLOR = { expired: "#e5322d", today: "#ff6b1a", tomorrow: "#ffc800", week: "#9ed81e", ok: "#b9d8c2" };

/* ---------- dados de exemplo (fictícios, relativos a hoje) ---------- */
function seedProducts() {
  const seed = [
    // nome, categoria, qtd, custo, venda, dias até vencer
    ["Leite integral 1L", "Laticínios", 14, 3.80, 5.99, -1],
    ["Bolo de cenoura c/ chocolate", "Padaria", 6, 9.00, 18.90, 0],
    ["Iogurte de morango 170g", "Laticínios", 24, 1.90, 3.49, 0],
    ["Pão francês (pacote c/ 6)", "Padaria", 18, 3.20, 6.50, 1],
    ["Queijo minas frescal 500g", "Laticínios", 8, 14.50, 24.90, 1],
    ["Banana prata (dúzia)", "Hortifruti", 10, 4.00, 7.99, 2],
    ["Presunto fatiado 200g", "Frios e carnes", 12, 5.60, 9.90, 3],
    ["Maçã gala (kg)", "Hortifruti", 15, 6.20, 11.90, 4],
    ["Suco de laranja 1L", "Bebidas", 9, 5.10, 8.99, 6],
    ["Frango resfriado inteiro (kg)", "Frios e carnes", 7, 9.80, 15.90, 5],
    ["Café torrado e moído 500g", "Mercearia", 20, 16.00, 27.90, 45],
    ["Arroz branco tipo 1 — 5kg", "Mercearia", 11, 19.50, 29.90, 90],
  ];
  return seed.map(([name, category, qty, cost, price, offset]) => ({
    id: uid() + offset, name, category, qty, cost, price, expiry: dateOffset(offset),
  }));
}

function seedStats() {
  // Histórico fictício de demonstração, para o painel já nascer vivo.
  return { saved: 248.90, loss: 37.40, soldUnits: 41, discardedUnits: 9 };
}

/* ---------- estado ---------- */
let products = load(STORAGE_PRODUCTS, null);
let stats = load(STORAGE_STATS, null);
if (!Array.isArray(products) || !stats) {
  products = seedProducts();
  stats = seedStats();
  save();
}

const filters = { urgency: "all", category: "all", search: "" };
let editingId = null;

function load(key, fallback) {
  try {
    const raw = localStorage.getItem(key);
    return raw ? JSON.parse(raw) : fallback;
  } catch {
    return fallback;
  }
}

function save() {
  try {
    localStorage.setItem(STORAGE_PRODUCTS, JSON.stringify(products));
    localStorage.setItem(STORAGE_STATS, JSON.stringify(stats));
  } catch {
    /* localStorage indisponível: o app continua em memória */
  }
}

/* ---------- elementos ---------- */
const $ = (id) => document.getElementById(id);
const els = {
  list: $("productList"),
  empty: $("emptyState"),
  shelfCount: $("shelfCount"),
  statSaved: $("statSaved"),
  statRisk: $("statRisk"),
  statCritical: $("statCritical"),
  statCriticalDetail: $("statCriticalDetail"),
  statLoss: $("statLoss"),
  statLossDetail: $("statLossDetail"),
  form: $("productForm"),
  submitBtn: $("submitBtn"),
  cancelEditBtn: $("cancelEditBtn"),
  formTitle: $("formTitle"),
  preview: $("formPreview"),
  search: $("searchInput"),
  categoryFilter: $("categoryFilter"),
  chips: $("urgencyChips"),
  toast: $("toast"),
  fields: {
    id: $("fieldId"), name: $("fieldName"), category: $("fieldCategory"),
    qty: $("fieldQty"), cost: $("fieldCost"), price: $("fieldPrice"), expiry: $("fieldExpiry"),
  },
};

/* ---------- toast ---------- */
let toastTimer = null;
function toast(html) {
  els.toast.innerHTML = html;
  els.toast.hidden = false;
  clearTimeout(toastTimer);
  toastTimer = setTimeout(() => { els.toast.hidden = true; }, 4200);
}

/* ---------- painel de impacto ---------- */
function renderStats() {
  const risk = products
    .filter((p) => { const d = daysUntil(p.expiry); return d >= 0 && d <= 7; })
    .reduce((sum, p) => sum + p.price * p.qty, 0);

  const criticalProducts = products.filter((p) => daysUntil(p.expiry) <= 1);
  const criticalUnits = criticalProducts.reduce((sum, p) => sum + p.qty, 0);

  els.statSaved.textContent = formatBRL(stats.saved);
  els.statRisk.textContent = formatBRL(risk);
  els.statCritical.textContent = String(criticalUnits);
  els.statCriticalDetail.textContent = criticalProducts.length
    ? `unidades em ${criticalProducts.length} ${criticalProducts.length === 1 ? "produto" : "produtos"} — vencidos, hoje ou amanhã`
    : "nenhum item no limite agora. Respira! 😌";
  els.statLoss.textContent = formatBRL(stats.loss);
  els.statLossDetail.textContent = stats.discardedUnits
    ? `${stats.discardedUnits} unidades descartadas — a meta é não subir`
    : "nada descartado até agora — a meta é continuar assim";
}

/* ---------- prateleira ---------- */
function visibleProducts() {
  const term = filters.search.trim().toLowerCase();
  return [...products]
    .sort((a, b) => daysUntil(a.expiry) - daysUntil(b.expiry) || b.qty - a.qty)
    .filter((p) => filters.urgency === "all" || urgencyOf(daysUntil(p.expiry)) === filters.urgency)
    .filter((p) => filters.category === "all" || p.category === filters.category)
    .filter((p) => !term || p.name.toLowerCase().includes(term) || p.category.toLowerCase().includes(term));
}

function productCard(p) {
  const days = daysUntil(p.expiry);
  const urgency = urgencyOf(days);
  const discount = discountOf(days);
  const promo = promoPrice(p);
  const count = countdownText(days);
  const margin = p.price - p.cost;

  let priceTag;
  if (urgency === "expired") {
    priceTag = `<div class="price-tag is-dead">
        <span class="old">${formatBRL(p.price)}</span>
        <span class="now">FORA DA<br>PRATELEIRA</span>
        <span class="off">descartar</span>
      </div>`;
  } else if (discount > 0) {
    priceTag = `<div class="price-tag is-promo">
        <span class="old">${formatBRL(p.price)}</span>
        <span class="now">${formatBRL(promo)}</span>
        <span class="off">-${Math.round(discount * 100)}% hoje</span>
      </div>`;
  } else {
    priceTag = `<div class="price-tag">
        <span class="now">${formatBRL(p.price)}</span>
        <span class="full-note">preço cheio ✓</span>
      </div>`;
  }

  const sellLabel = discount > 0
    ? `💸 Vendi 1 un. por ${formatBRL(promo)}`
    : `✓ Vendi 1 un. por ${formatBRL(p.price)}`;

  return `<li class="product is-${urgency}" data-id="${p.id}">
    <div class="countdown"><strong>${count.big}</strong><span>${count.small}</span></div>
    <div class="product-main">
      <div class="product-top">
        <span class="category-tag">${escapeHTML(p.category)}</span>
        <span class="urgency-badge">${URGENCY_LABEL[urgency]}</span>
      </div>
      <h3>${escapeHTML(p.name)}</h3>
      <p class="product-meta">
        <b>${p.qty} un.</b> em estoque · validade <b>${formatDateBR(p.expiry)}</b><br>
        custo ${formatBRL(p.cost)} · margem ${formatBRL(margin)}/un. ·
        lote vale <b>${formatBRL(p.price * p.qty)}</b>
      </p>
      <div class="urgency-bar" aria-hidden="true"><i style="width:${urgencyBarWidth(days)}%;background:${BAR_COLOR[urgency]}"></i></div>
    </div>
    ${priceTag}
    <div class="product-actions">
      ${urgency !== "expired"
        ? `<button type="button" class="action ${discount > 0 ? "action-sell-promo" : "action-sell"}" data-action="sell">${sellLabel}</button>`
        : ""}
      <button type="button" class="action action-discard" data-action="discard">🗑️ Descartar lote (${p.qty} un.)</button>
      <button type="button" class="action action-edit" data-action="edit">✏️ Editar</button>
      <button type="button" class="action action-remove" data-action="remove">Remover</button>
    </div>
  </li>`;
}

function renderList() {
  const visible = visibleProducts();
  els.list.innerHTML = visible.map(productCard).join("");
  els.empty.hidden = visible.length > 0;
  const totalUnits = products.reduce((sum, p) => sum + p.qty, 0);
  els.shelfCount.textContent = visible.length === products.length
    ? `${products.length} produtos · ${totalUnits} unidades no total.`
    : `Mostrando ${visible.length} de ${products.length} produtos.`;
}

function renderCategoryOptions() {
  const categories = [...new Set(products.map((p) => p.category))].sort((a, b) => a.localeCompare(b, "pt-BR"));
  const current = filters.category;
  els.categoryFilter.innerHTML =
    `<option value="all">Todas as categorias</option>` +
    categories.map((c) => `<option value="${escapeHTML(c)}">${escapeHTML(c)}</option>`).join("");
  els.categoryFilter.value = categories.includes(current) ? current : "all";
  filters.category = els.categoryFilter.value;
}

function render() {
  renderStats();
  renderCategoryOptions();
  renderList();
}

/* ---------- ações por item ---------- */
function findProduct(id) {
  return products.find((p) => p.id === id);
}

function sellOne(product) {
  const days = daysUntil(product.expiry);
  const discount = discountOf(days);
  const received = promoPrice(product);
  product.qty -= 1;
  stats.soldUnits += 1;
  if (discount > 0) stats.saved = Math.round((stats.saved + received) * 100) / 100;

  if (product.qty <= 0) {
    products = products.filter((p) => p.id !== product.id);
    toast(`🎉 <b>${escapeHTML(product.name)}</b> esgotou! Última unidade vendida por <b>${formatBRL(received)}</b> — zero desperdício.`);
  } else if (discount > 0) {
    toast(`💸 Vendido! <b>${formatBRL(received)}</b> salvos do vencimento. Restam ${product.qty} un. de ${escapeHTML(product.name)}.`);
  } else {
    toast(`✓ Vendido por <b>${formatBRL(received)}</b>. Restam ${product.qty} un. de ${escapeHTML(product.name)}.`);
  }
  save(); render();
}

function discardLot(product) {
  const loss = Math.round(product.cost * product.qty * 100) / 100;
  const ok = window.confirm(
    `Descartar o lote inteiro de "${product.name}" (${product.qty} un.)?\n` +
    `Perda registrada: ${formatBRL(loss)} (preço de custo).`
  );
  if (!ok) return;
  stats.loss = Math.round((stats.loss + loss) * 100) / 100;
  stats.discardedUnits += product.qty;
  products = products.filter((p) => p.id !== product.id);
  if (editingId === product.id) resetForm();
  toast(`🗑️ Lote descartado. Perda de <b>${formatBRL(loss)}</b> registrada — que seja a última!`);
  save(); render();
}

function removeProduct(product) {
  const ok = window.confirm(`Remover "${product.name}" da prateleira sem registrar perda? (ex.: cadastro errado)`);
  if (!ok) return;
  products = products.filter((p) => p.id !== product.id);
  if (editingId === product.id) resetForm();
  toast(`Removido: <b>${escapeHTML(product.name)}</b>.`);
  save(); render();
}

els.list.addEventListener("click", (event) => {
  const button = event.target.closest("[data-action]");
  if (!button) return;
  const card = button.closest("[data-id]");
  const product = card && findProduct(card.dataset.id);
  if (!product) return;

  const action = button.dataset.action;
  if (action === "sell") sellOne(product);
  else if (action === "discard") discardLot(product);
  else if (action === "remove") removeProduct(product);
  else if (action === "edit") startEdit(product);
});

/* ---------- filtros ---------- */
els.chips.addEventListener("click", (event) => {
  const chip = event.target.closest("[data-urgency]");
  if (!chip) return;
  filters.urgency = chip.dataset.urgency;
  els.chips.querySelectorAll(".chip").forEach((c) => c.classList.toggle("is-active", c === chip));
  renderList();
});

els.search.addEventListener("input", () => {
  filters.search = els.search.value;
  renderList();
});

els.categoryFilter.addEventListener("change", () => {
  filters.category = els.categoryFilter.value;
  renderList();
});

$("clearFiltersBtn").addEventListener("click", () => {
  filters.urgency = "all"; filters.category = "all"; filters.search = "";
  els.search.value = "";
  els.chips.querySelectorAll(".chip").forEach((c) => c.classList.toggle("is-active", c.dataset.urgency === "all"));
  render();
});

/* ---------- formulário ---------- */
function setError(field, message) {
  const input = els.fields[field];
  const errorEl = document.querySelector(`[data-error-for="${input.id}"]`);
  input.classList.toggle("is-invalid", Boolean(message));
  if (errorEl) {
    errorEl.textContent = message || "";
    errorEl.classList.toggle("show", Boolean(message));
  }
  return !message;
}

function readForm() {
  return {
    name: els.fields.name.value.trim(),
    category: els.fields.category.value,
    qty: Number(els.fields.qty.value),
    cost: Number(els.fields.cost.value),
    price: Number(els.fields.price.value),
    expiry: els.fields.expiry.value,
  };
}

function validate(data) {
  let valid = true;
  valid = setError("name", data.name.length >= 2 ? "" : "Dê um nome ao produto (mín. 2 letras).") && valid;
  valid = setError("category", data.category ? "" : "Escolha uma categoria.") && valid;
  valid = setError("qty",
    Number.isInteger(data.qty) && data.qty >= 1 ? "" : "Quantidade precisa ser um número inteiro a partir de 1.") && valid;
  valid = setError("cost",
    data.cost > 0 ? "" : "Informe o preço de custo (maior que zero).") && valid;
  valid = setError("price",
    data.price <= 0 ? "Informe o preço de venda (maior que zero)."
      : data.cost > 0 && data.price < data.cost ? "Preço de venda menor que o custo — vai sair no prejuízo!"
      : "") && valid;
  valid = setError("expiry", data.expiry ? "" : "A validade é o coração do ValidadeZero — informe a data.") && valid;
  return valid;
}

/** Prévia ao vivo: que desconto esse produto já nasceria tendo? */
function updatePreview() {
  const data = readForm();
  if (!data.expiry || !(data.price > 0)) { els.preview.hidden = true; return; }
  const days = daysUntil(data.expiry);
  const discount = discountOf(days);
  const urgency = urgencyOf(days);
  els.preview.hidden = false;
  if (urgency === "expired") {
    els.preview.innerHTML = `🚨 Esse produto já está <b>vencido</b>. Cadastre só se for pra registrar e descartar o lote.`;
  } else if (discount > 0) {
    const promo = Math.round(data.price * (1 - discount) * 100) / 100;
    els.preview.innerHTML = `🏷️ ${URGENCY_LABEL[urgency]} — já entra com <b>-${Math.round(discount * 100)}%</b>: de ${formatBRL(data.price)} por <b>${formatBRL(promo)}</b>.`;
  } else {
    els.preview.innerHTML = `✓ ${URGENCY_LABEL[urgency]} — entra a preço cheio, <b>${formatBRL(data.price)}</b>, sem desconto por enquanto.`;
  }
}

["name", "category", "qty", "cost", "price", "expiry"].forEach((field) => {
  els.fields[field].addEventListener("input", () => { setError(field, ""); updatePreview(); });
  els.fields[field].addEventListener("change", updatePreview);
});

function resetForm() {
  editingId = null;
  els.form.reset();
  els.fields.id.value = "";
  els.preview.hidden = true;
  els.formTitle.innerHTML = "Etiquetar<br>produto";
  els.submitBtn.textContent = "Colar na prateleira →";
  els.cancelEditBtn.hidden = true;
  ["name", "category", "qty", "cost", "price", "expiry"].forEach((f) => setError(f, ""));
}

function startEdit(product) {
  editingId = product.id;
  els.fields.id.value = product.id;
  els.fields.name.value = product.name;
  els.fields.category.value = product.category;
  els.fields.qty.value = product.qty;
  els.fields.cost.value = product.cost;
  els.fields.price.value = product.price;
  els.fields.expiry.value = product.expiry;
  els.formTitle.innerHTML = "Reetiquetar<br>produto";
  els.submitBtn.textContent = "Salvar alterações ✓";
  els.cancelEditBtn.hidden = false;
  updatePreview();
  document.getElementById("cadastro").scrollIntoView({ behavior: "smooth", block: "start" });
  els.fields.name.focus({ preventScroll: true });
}

els.cancelEditBtn.addEventListener("click", resetForm);

els.form.addEventListener("submit", (event) => {
  event.preventDefault();
  const data = readForm();
  if (!validate(data)) {
    toast("⚠️ Confira os campos destacados — faltou alguma informação da etiqueta.");
    const firstInvalid = els.form.querySelector(".is-invalid");
    if (firstInvalid) firstInvalid.focus();
    return;
  }

  if (editingId) {
    const product = findProduct(editingId);
    if (product) Object.assign(product, data);
    toast(`✏️ <b>${escapeHTML(data.name)}</b> atualizado na prateleira.`);
  } else {
    products.unshift({ id: uid(), ...data });
    const days = daysUntil(data.expiry);
    toast(days <= 1
      ? `🚨 <b>${escapeHTML(data.name)}</b> entrou já no limite — desconto aplicado automaticamente!`
      : `🏷️ <b>${escapeHTML(data.name)}</b> colado na prateleira. Validade sob controle!`);
  }
  save(); render(); resetForm();
});

/* ---------- restaurar demonstração ---------- */
$("resetDemoBtn").addEventListener("click", () => {
  const ok = window.confirm("Restaurar os dados de exemplo? Os produtos e números atuais serão substituídos.");
  if (!ok) return;
  products = seedProducts();
  stats = seedStats();
  resetForm();
  save(); render();
  toast("↺ Prateleira restaurada com os dados de exemplo.");
});

/* ---------- início ---------- */
render();
