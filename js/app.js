const CART_KEY = "dafa-home-cart";
let cart = loadCart();
let activeCategory = "All";

/* ---------- Helpers ---------- */
const $ = (id) => document.getElementById(id);
const formatPrice = (n) => "$" + n.toFixed(2);
const findProduct = (id) => PRODUCTS.find((p) => p.id === id);

function showToast(message) {
  const toast = $("toast");
  toast.textContent = message;
  toast.classList.add("show");
  clearTimeout(showToast.timer);
  showToast.timer = setTimeout(() => toast.classList.remove("show"), 2000);
}

/* ---------- LocalStorage ---------- */
function loadCart() {
  try {
    return JSON.parse(localStorage.getItem(CART_KEY)) || [];
  } catch (error) {
    return [];
  }
}

function saveCart() {
  try {
    localStorage.setItem(CART_KEY, JSON.stringify(cart));
  } catch (error) {
    console.error("Could not save the cart", error);
  }
}

/* ---------- Products: render, search, filter ---------- */
function getFilteredProducts() {
  const term = $("searchInput").value.trim().toLowerCase();
  return PRODUCTS.filter((p) =>
    (activeCategory === "All" || p.category === activeCategory) &&
    p.name.toLowerCase().includes(term)
  );
}

function productCard(p) {
  return `
    <article class="card">
      <div class="thumb" aria-hidden="true">${p.icon}</div>
      <span class="tag">${p.category}</span>
      <h3>${p.name}</h3>
      <p class="price">${formatPrice(p.price)}</p>
      <div class="card__actions">
        <button class="btn btn--ghost" data-action="details" data-id="${p.id}">Details</button>
        <button class="btn" data-action="add" data-id="${p.id}">Add to Cart</button>
      </div>
    </article>`;
}

function renderProducts() {
  const list = getFilteredProducts();
  $("productGrid").innerHTML = list.map(productCard).join("");
  $("noResults").hidden = list.length > 0;
}

function renderFilters() {
  const categories = ["All", ...new Set(PRODUCTS.map((p) => p.category))];
  $("filters").innerHTML = categories
    .map((c) => `<button class="chip ${c === activeCategory ? "active" : ""}" data-category="${c}">${c}</button>`)
    .join("");
}

/* ---------- Product details ---------- */
function openDetails(id) {
  const p = findProduct(id);
  $("dialogBody").innerHTML = `
    <div class="thumb thumb--big" aria-hidden="true">${p.icon}</div>
    <span class="tag">${p.category}</span>
    <h3>${p.name}</h3>
    <p>${p.description}</p>
    <p class="price">${formatPrice(p.price)}</p>
    <div class="card__actions">
      <button class="btn btn--ghost" data-action="close">Close</button>
      <button class="btn" data-action="add" data-id="${p.id}">Add to Cart</button>
    </div>`;
  $("productDialog").showModal();
}

/* ---------- Cart logic ---------- */
function addToCart(id) {
  const item = cart.find((i) => i.id === id);
  if (item) item.qty += 1;
  else cart.push({ id, qty: 1 });
  refreshCart();
  showToast(findProduct(id).name + " added to cart");
}

function removeFromCart(id) {
  cart = cart.filter((i) => i.id !== id);
  refreshCart();
}

function changeQty(id, change) {
  const item = cart.find((i) => i.id === id);
  if (!item) return;
  item.qty += change;
  if (item.qty <= 0) removeFromCart(id);
  else refreshCart();
}

function cartTotal() {
  return cart.reduce((sum, i) => sum + findProduct(i.id).price * i.qty, 0);
}

function renderCart() {
  const isEmpty = cart.length === 0;
  $("cartEmpty").hidden = !isEmpty;
  $("cartContent").hidden = isEmpty;
  $("cartItems").innerHTML = cart.map((i) => {
    const p = findProduct(i.id);
    return `
      <li class="cart-item">
        <span class="cart-item__icon" aria-hidden="true">${p.icon}</span>
        <div class="cart-item__info">
          <strong>${p.name}</strong>
          <span>${formatPrice(p.price)}</span>
        </div>
        <div class="qty">
          <button data-action="dec" data-id="${p.id}" aria-label="Decrease quantity">&minus;</button>
          <span>${i.qty}</span>
          <button data-action="inc" data-id="${p.id}" aria-label="Increase quantity">+</button>
        </div>
        <strong class="cart-item__sub">${formatPrice(p.price * i.qty)}</strong>
        <button class="remove" data-action="remove" data-id="${p.id}" aria-label="Remove ${p.name}">&times;</button>
      </li>`;
  }).join("");
  $("cartTotal").textContent = formatPrice(cartTotal());
}

function updateBadge() {
  $("cartCount").textContent = cart.reduce((sum, i) => sum + i.qty, 0);
}

function refreshCart() {
  saveCart();
  renderCart();
  updateBadge();
}

/* ---------- Events ---------- */
function handleAction(event) {
  const button = event.target.closest("[data-action]");
  if (!button) return;
  const id = Number(button.dataset.id);
  const actions = {
    add: () => addToCart(id),
    details: () => openDetails(id),
    inc: () => changeQty(id, 1),
    dec: () => changeQty(id, -1),
    remove: () => removeFromCart(id),
    close: () => $("productDialog").close()
  };
  actions[button.dataset.action]();
}

$("productGrid").addEventListener("click", handleAction);
$("cartItems").addEventListener("click", handleAction);
$("dialogBody").addEventListener("click", handleAction);
$("productDialog").addEventListener("click", (e) => { if (e.target === e.currentTarget) e.currentTarget.close(); });
$("searchInput").addEventListener("input", renderProducts);

$("filters").addEventListener("click", (e) => {
  const chip = e.target.closest("[data-category]");
  if (!chip) return;
  activeCategory = chip.dataset.category;
  renderFilters();
  renderProducts();
});

$("clearCart").addEventListener("click", () => { cart = []; refreshCart(); });
$("checkout").addEventListener("click", () => showToast("Thank you! This is a demo store, so no payment was made."));

/* ---------- Contact form validation ---------- */
function setError(id, message) {
  $(id).parentElement.classList.toggle("invalid", message !== "");
  $(id + "Error").textContent = message;
}

$("contactForm").addEventListener("submit", (event) => {
  event.preventDefault();
  const checks = [
    ["name", $("name").value.trim().length >= 3, "Please enter your name (at least 3 characters)."],
    ["email", /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test($("email").value.trim()), "Please enter a valid email address."],
    ["message", $("message").value.trim().length >= 10, "Your message must be at least 10 characters."]
  ];
  checks.forEach(([id, ok, message]) => setError(id, ok ? "" : message));
  if (checks.every(([, ok]) => ok)) {
    event.target.reset();
    showToast("Thank you! Your message was sent.");
  }
});

/* ---------- Start ---------- */
renderFilters();
renderProducts();
renderCart();
updateBadge();
