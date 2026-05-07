const API = "https://69f9d0f0c509a40d3aa35e9d.mockapi.io/products";
const PAGE_SIZE = 9;
const PLACEHOLDER_IMAGE = "https://placehold.co/300x300/000000/ffffff?text=No+Image";
const PLACEHOLDER_AVATAR = "https://placehold.co/80x80/000000/ffffff?text=No";

let products = [];
let cart = [];
let page = 1;
let totalPages = 1;
let searchQuery = "";
let loading = false;

// ===== FETCH =====
async function fetchProducts() {
    if (loading) return;
    loading = true;
    renderSkeletons();

    try {
        const res = await fetch(`${API}?limit=100`);
        if (!res.ok) throw new Error("API ERROR");

        let all = await res.json();

        //  FIX: create id if missing
        all = all.map((p, index) => ({
            id: p.id || String(index + 1),
            name: p.name || "Unnamed product",
            price: p.price || 0,
            image: p.image || p.avatar || PLACEHOLDER_IMAGE,
            brand: p.brand || p.category || "SPORT",
            description: p.description || ""
        }));

        console.log("DATA:", all);

        if (!all.length) {
            document.getElementById("productsGrid").innerHTML = `
                <div class="no-results">
                    <h3> No products found</h3>
                </div>`;
            return;
        }

        let filtered = all;

        if (searchQuery.trim()) {
            const q = searchQuery.toLowerCase();
            filtered = all.filter(p =>
                p.name.toLowerCase().includes(q) ||
                p.description.toLowerCase().includes(q)
            );
        }

        totalPages = Math.max(1, Math.ceil(filtered.length / PAGE_SIZE));
        if (page > totalPages) page = 1;

        products = filtered.slice((page - 1) * PAGE_SIZE, page * PAGE_SIZE);

        document.getElementById("sectionTitle").textContent =
            searchQuery
                ? `Search results for "${searchQuery}" (${filtered.length} items)`
                : "New Arrivals";

        renderProducts();
        renderPagination();

    } catch (e) {
        console.error(e);
        document.getElementById("productsGrid").innerHTML = `
            <div class="no-results">
                <h3><span class="icon-inline" aria-hidden="true"><svg viewBox="0 0 24 24" width="24" height="24" fill="currentColor"><path d="M11 15h2v2h-2zm0-8h2v6h-2zm1-5C6.48 2 2 6.48 2 12s4.48 10 10 10 10-4.48 10-10S17.52 2 12 2zm0 18c-4.41 0-8-3.59-8-8s3.59-8 8-8 8 3.59 8 8-3.59 8-8 8z"/></svg></span> Unable to load products</h3>
            </div>`;
    } finally {
        loading = false;
    }
}

// ===== RENDER PRODUCTS =====
function renderSkeletons() {
    const grid = document.getElementById("productsGrid");
    grid.innerHTML = Array(9).fill(0).map(() => `
    <div class="skeleton">
      <div class="skeleton skeleton-img"></div>
      <div class="skeleton skeleton-line" style="margin-top:14px;width:35%"></div>
      <div class="skeleton skeleton-line" style="width:80%"></div>
      <div class="skeleton skeleton-line short"></div>
      <div class="skeleton skeleton-btn"></div>
    </div>
  `).join('');
}

function renderProducts() {
    const grid = document.getElementById("productsGrid");

    if (!products.length) {
        grid.innerHTML = `
      <div class="no-results">
        <h3><span class="icon-inline" aria-hidden="true"><svg viewBox="0 0 24 24" width="24" height="24" fill="currentColor"><path d="M15.5 14h-.79l-.28-.27A6.471 6.471 0 0016 9.5 6.5 6.5 0 109.5 16c1.61 0 3.09-.59 4.23-1.57l.27.28v.79l5 4.99L20.49 19l-4.99-5zM10 14a4 4 0 114-4 4 4 0 01-4 4z"/></svg></span> No products found</h3>
      </div>`;
        return;
    }

    grid.innerHTML = products.map(p => {
        const price = Number(p.price || 0).toLocaleString('th-TH', { minimumFractionDigits: 2 });
        const img = p.image || p.avatar || PLACEHOLDER_IMAGE;
        const brand = p.brand || p.category || "SPORT";
        const name = p.name || "Product";

        return `
      <div class="card">
        <div class="card-img-wrap">
          <img class="card-img" src="${img}" alt="${name}" loading="lazy" onerror="this.src='${PLACEHOLDER_IMAGE}'">
        </div>
        <div class="card-body">
          <div class="card-brand">${brand}</div>
          <div class="card-name">${name}</div>
          <div class="card-price">${price} THB</div>
          <button class="add-btn" onclick="addToCart(${p.id})">+ Add to cart</button>
        </div>
      </div>`;
    }).join('');
}

// ===== PAGINATION =====
function renderPagination() {
    const el = document.getElementById("pagination");
    el.innerHTML = `
      <button class="page-btn" onclick="changePage(${page - 1})" ${page <= 1 ? 'disabled' : ''}>← Previous</button>
      <span class="page-info">Page ${page} / ${totalPages}</span>
      <button class="page-btn" onclick="changePage(${page + 1})" ${page >= totalPages ? 'disabled' : ''}>Next →</button>
    `;
}

function changePage(p) {
    if (p < 1 || p > totalPages) return;
    page = p;
    fetchProducts();
    window.scrollTo({ top: document.querySelector('.section').offsetTop - 80, behavior: 'smooth' });
}

// ===== SEARCH =====
let searchTimer;
document.getElementById("searchInput").addEventListener("input", e => {
    clearTimeout(searchTimer);
    searchTimer = setTimeout(() => {
        searchQuery = e.target.value;
        page = 1;
        fetchProducts();
    }, 400);
});

function doSearch() {
    searchQuery = document.getElementById("searchInput").value;
    page = 1;
    fetchProducts();
}

document.getElementById("searchInput").addEventListener("keydown", e => {
    if (e.key === "Enter") doSearch();
});

// ===== CART =====
function addToCart(id) {
    const product = products.find(p => p.id == id);
    if (!product) return;

    const exist = cart.find(i => i.id === product.id);

    if (exist) {
        exist.qty++;
    } else {
        cart.push({ ...product, qty: 1 });
    }

    renderCart();
    updateCartCount();
    showToast("Added to cart");
}

function removeItem(id) {
    cart = cart.filter(i => i.id !== id);
    renderCart();
    updateCartCount();
}

function updateQty(id, delta) {
    const item = cart.find(i => i.id === id);
    if (!item) return;
    item.qty += delta;
    if (item.qty <= 0) removeItem(id);
    else { renderCart(); updateCartCount(); }
}

function updateCartCount() {
    const total = cart.reduce((s, i) => s + i.qty, 0);
    const badge = document.getElementById("cartCount");
    badge.textContent = total;
    badge.style.display = total > 0 ? 'flex' : 'none';
}

function renderCart() {
    const el = document.getElementById("cartItems");
    const footer = document.getElementById("cartFooter");

    if (!cart.length) {
        el.innerHTML = `
      <div class="cart-empty">
        <div class="cart-empty-icon"><svg viewBox="0 0 24 24" width="36" height="36" fill="currentColor" aria-hidden="true"><path d="M7 18c-1.1 0-1.99.9-1.99 2S5.9 22 7 22s2-.9 2-2-.9-2-2-2zm10 0c-1.1 0-1.99.9-1.99 2S15.9 22 17 22s2-.9 2-2-.9-2-2-2zM7.16 14l.84-2h7.45c.43 0 .81-.28.95-.68l1.58-4.59A1 1 0 0016.97 6H7.21l-.94-2H1v2h3l3.6 8.59-1.35 2.45C5.08 17.59 5 17.8 5 18a2 2 0 002 2h12v-2H7.42a.49.49 0 01-.45-.32l.03-.08L7.16 14z"/></svg></div>
        <p>Your cart is empty</p>
      </div>`;
        footer.style.display = "none";
        return;
    }

    footer.style.display = "block";
    let total = 0;

    el.innerHTML = cart.map(item => {
        const subtotal = item.price * item.qty;
        total += subtotal;
        const img = item.image || item.avatar || PLACEHOLDER_AVATAR;
        const brand = item.brand || item.category || "SPORT";
        const priceF = Number(item.price).toLocaleString('th-TH', { minimumFractionDigits: 2 });

        return `
      <div class="cart-item">
        <img src="${img}" alt="${item.name}" onerror="this.src='${PLACEHOLDER_AVATAR}'">
        <div class="cart-item-info">
          <div class="cart-item-brand">${brand}</div>
          <div class="cart-item-name">${item.name}</div>
          <div class="cart-item-price">${priceF} THB</div>
          <div class="cart-item-controls">
            <button class="qty-btn" onclick="updateQty('${item.id}', -1)">−</button>
            <div class="qty-display">${item.qty}</div>
            <button class="qty-btn" onclick="updateQty('${item.id}', 1)">+</button>
            <button class="delete-btn" onclick="removeItem('${item.id}')" title="Remove"><svg viewBox="0 0 24 24" width="18" height="18" fill="currentColor" aria-hidden="true"><path d="M16 9v10H8V9h8m-1.5-6h-5l-1 1H5v2h14V4h-4.5l-1-1z"/></svg></button>
          </div>
        </div>
      </div>`;
    }).join('');

    document.getElementById("cartTotal").textContent =
        total.toLocaleString('th-TH', { minimumFractionDigits: 2 }) + " THB";
}

// ===== CART TOGGLE =====
function toggleCart() {
    const sidebar = document.getElementById("cartSidebar");
    const overlay = document.getElementById("cartOverlay");
    sidebar.classList.toggle("open");
    overlay.classList.toggle("open");
    if (sidebar.classList.contains("open")) renderCart();
}

// ===== TOAST =====
function showToast(msg) {
    const t = document.getElementById("toast");
    t.textContent = msg;
    t.classList.add("show");
    setTimeout(() => t.classList.remove("show"), 2200);
}

// ===== HERO SLIDER =====
function initHeroSlider() {
    if (typeof Swiper === 'undefined') return;

    new Swiper('.hero.swiper', {
        effect: 'fade',
        loop: true,
        speed: 1200,
        autoplay: {
            delay: 5200,
            disableOnInteraction: false,
        },
        pagination: {
            el: '.swiper-pagination',
            clickable: true,
        },
        fadeEffect: {
            crossFade: true,
        },
        grabCursor: true,
    });
}

// ===== INIT =====
document.addEventListener("DOMContentLoaded", () => {
    renderCart();
    initHeroSlider();
    fetchProducts(); // Load products immediately on page load
});