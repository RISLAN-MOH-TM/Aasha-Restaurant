/**
 * FOODORA Kandy - Main Shared Utility Script
 * Handles navigation, food placeholders, toast notifications,
 * LKR currency formatting, LocalStorage management, and Lucide icons activation.
 */

// Global App State Helper
const FoodoraStorage = {
  get(key, defaultVal = null) {
    try {
      const data = localStorage.getItem(`foodora_${key}`);
      return data ? JSON.parse(data) : defaultVal;
    } catch (e) {
      console.error("Storage error:", e);
      return defaultVal;
    }
  },
  set(key, val) {
    try {
      localStorage.setItem(`foodora_${key}`, JSON.stringify(val));
    } catch (e) {
      console.error("Storage save error:", e);
    }
  },
  remove(key) {
    localStorage.removeItem(`foodora_${key}`);
  }
};

// Toast Notification system
function showToast(message, type = "success", duration = 3000) {
  let container = document.getElementById("toast-container");
  if (!container) {
    container = document.createElement("div");
    container.id = "toast-container";
    document.body.appendChild(container);
  }

  const toast = document.createElement("div");
  toast.className = `toast-msg toast-${type}`;

  let iconSvg = '';
  if (type === 'success') {
    iconSvg = '<svg class="w-5 h-5 text-emerald-400 shrink-0" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path stroke-linecap="round" stroke-linejoin="round" stroke-width="2" d="M5 13l4 4L19 7"></path></svg>';
  } else if (type === 'error') {
    iconSvg = '<svg class="w-5 h-5 text-rose-400 shrink-0" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path stroke-linecap="round" stroke-linejoin="round" stroke-width="2" d="M6 18L18 6M6 6l12 12"></path></svg>';
  } else {
    iconSvg = '<svg class="w-5 h-5 text-orange-400 shrink-0" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path stroke-linecap="round" stroke-linejoin="round" stroke-width="2" d="M13 16h-1v-4h-1m1-4h.01M21 12a9 9 0 11-18 0 9 9 0 0118 0z"></path></svg>';
  }

  toast.innerHTML = `
    ${iconSvg}
    <div class="text-sm font-medium text-slate-100 flex-1">${message}</div>
    <button onclick="this.parentElement.remove()" class="text-slate-400 hover:text-white ml-2 text-xs">✕</button>
  `;

  container.appendChild(toast);

  requestAnimationFrame(() => {
    toast.classList.add("show");
  });

  setTimeout(() => {
    toast.classList.remove("show");
    setTimeout(() => toast.remove(), 300);
  }, duration);
}

// Format Currency in Sri Lankan Rupees (LKR)
function formatPrice(amount) {
  const num = Number(amount) || 0;
  return `LKR ${num.toLocaleString('en-US', { minimumFractionDigits: 2, maximumFractionDigits: 2 })}`;
}

// SVG Category Icons & Clean Food Placeholder Generator
function getCategoryIconSvg(category = '') {
  const cat = (category || '').toLowerCase();
  if (cat.includes('rice')) {
    // Bowl of rice & steam
    return `<svg class="w-10 h-10 text-[#FF5A1F]" fill="none" stroke="currentColor" stroke-width="1.8" viewBox="0 0 24 24"><path stroke-linecap="round" stroke-linejoin="round" d="M12 3v3m-4-2v2m8-2v2M4 11h16a8 8 0 01-16 0zm2 0a6 6 0 0012 0H6z"/></svg>`;
  } else if (cat.includes('kottu') || cat.includes('roti')) {
    // Sizzling pan / hot skillet
    return `<svg class="w-10 h-10 text-[#FF5A1F]" fill="none" stroke="currentColor" stroke-width="1.8" viewBox="0 0 24 24"><path stroke-linecap="round" stroke-linejoin="round" d="M12 6V3m-4 3V4m8 2V4M4 14a8 8 0 0015.3 3.3L22 20M3 14h14a7 7 0 01-14 0z"/></svg>`;
  } else if (cat.includes('hopper')) {
    // Traditional hopper bowl
    return `<svg class="w-10 h-10 text-[#FF5A1F]" fill="none" stroke="currentColor" stroke-width="1.8" viewBox="0 0 24 24"><path stroke-linecap="round" stroke-linejoin="round" d="M12 8a4 4 0 100 8 4 4 0 000-8zM3 13a9 9 0 0018 0H3z"/></svg>`;
  } else if (cat.includes('chicken')) {
    // Drumstick / Poultry
    return `<svg class="w-10 h-10 text-[#FF5A1F]" fill="none" stroke="currentColor" stroke-width="1.8" viewBox="0 0 24 24"><path stroke-linecap="round" stroke-linejoin="round" d="M15 6a5 5 0 01-7.1 7.1L5 16l-2-2 2.9-2.9A5 5 0 0112 4l3 2zm3.5 12.5a2.5 2.5 0 11-3.5-3.5 2.5 2.5 0 013.5 3.5z"/></svg>`;
  } else if (cat.includes('seafood') || cat.includes('fish') || cat.includes('prawn') || cat.includes('crab')) {
    // Fish / Seafood
    return `<svg class="w-10 h-10 text-[#FF5A1F]" fill="none" stroke="currentColor" stroke-width="1.8" viewBox="0 0 24 24"><path stroke-linecap="round" stroke-linejoin="round" d="M16 8c-3-3-9-2-12 1 3 3 2 9-1 12 4-1 10 0 13-3 2-2 2-6 0-10zm-4 4h.01M19 12a7 7 0 01-3 5.5l5 2.5-2.5-5A7 7 0 0119 12z"/></svg>`;
  } else if (cat.includes('veg') || cat.includes('dhal') || cat.includes('sambol')) {
    // Fresh Plant Leaf
    return `<svg class="w-10 h-10 text-emerald-500" fill="none" stroke="currentColor" stroke-width="1.8" viewBox="0 0 24 24"><path stroke-linecap="round" stroke-linejoin="round" d="M5 21c6 0 14-5 14-16-11 0-16 8-16 14 0 1 .5 2 2 2zm0 0l7-7"/></svg>`;
  } else if (cat.includes('short') || cat.includes('eats') || cat.includes('bun') || cat.includes('roll') || cat.includes('wade')) {
    // Crispy pastry / snack
    return `<svg class="w-10 h-10 text-[#FF5A1F]" fill="none" stroke="currentColor" stroke-width="1.8" viewBox="0 0 24 24"><path stroke-linecap="round" stroke-linejoin="round" d="M4 12a8 8 0 0116 0v2a4 4 0 01-4 4H8a4 4 0 01-4-4v-2zm4-2h8m-6 4h4"/></svg>`;
  } else if (cat.includes('dessert') || cat.includes('sweet') || cat.includes('watalappan')) {
    // Sweet / Cake / Treat
    return `<svg class="w-10 h-10 text-amber-500" fill="none" stroke="currentColor" stroke-width="1.8" viewBox="0 0 24 24"><path stroke-linecap="round" stroke-linejoin="round" d="M12 2v3m-3-1l1 2m5-2l-1 2M4 14a8 8 0 0016 0v-2H4v2zm2 4h12a2 2 0 012 2v1H4v-1a2 2 0 012-2z"/></svg>`;
  } else if (cat.includes('beverage') || cat.includes('tea') || cat.includes('juice')) {
    // Ceylon Tea / Beverage Glass
    return `<svg class="w-10 h-10 text-amber-600" fill="none" stroke="currentColor" stroke-width="1.8" viewBox="0 0 24 24"><path stroke-linecap="round" stroke-linejoin="round" d="M18 8h1a4 4 0 010 8h-1M2 8h16v9a4 4 0 01-4 4H6a4 4 0 01-4-4V8zm4-5v2m4-2v2m4-2v2"/></svg>`;
  } else {
    // Burger & Sandwich
    return `<svg class="w-10 h-10 text-[#FF5A1F]" fill="none" stroke="currentColor" stroke-width="1.8" viewBox="0 0 24 24"><path stroke-linecap="round" stroke-linejoin="round" d="M4 11a8 8 0 0116 0v1H4v-1zm0 7a3 3 0 003 3h10a3 3 0 003-3v-1H4v1zm-1-4h18v2H3v-2z"/></svg>`;
  }
}

function getFallbackSvgPlaceholder(category = '', name = '', extraClasses = 'w-full h-48') {
  const icon = getCategoryIconSvg(category);
  const shortCat = (category || 'Specialty').split('&')[0].trim();
  return `
    <div class="${extraClasses} bg-gradient-to-br from-amber-50 via-orange-50 to-orange-100/60 border-b border-orange-100 flex flex-col items-center justify-center p-4 relative overflow-hidden select-none">
      <div class="absolute -right-6 -bottom-6 w-24 h-24 bg-orange-200/20 rounded-full blur-xl pointer-events-none"></div>
      <div class="absolute -left-6 -top-6 w-24 h-24 bg-amber-200/20 rounded-full blur-xl pointer-events-none"></div>
      
      <div class="w-14 h-14 rounded-2xl bg-white shadow-sm border border-orange-100 flex items-center justify-center mb-2 z-10 transition-transform group-hover:scale-110">
        ${icon}
      </div>
      <span class="text-[10px] font-extrabold uppercase tracking-widest text-[#FF5A1F] bg-white/80 px-2.5 py-0.5 rounded-full border border-orange-200/50 shadow-xs z-10">
        ${shortCat}
      </span>
      <span class="text-[9px] font-semibold text-slate-400 mt-1 z-10">Aasha Restaurant Kandy</span>
    </div>
  `;
}

function renderFoodPlaceholder(category = '', name = '', extraClasses = 'w-full h-48', image = '') {
  let imgUrl = image;
  if (!imgUrl && name && typeof FOODORA_PRODUCTS !== 'undefined') {
    const found = FOODORA_PRODUCTS.find(p => p.name.toLowerCase() === name.toLowerCase());
    if (found && found.image) {
      imgUrl = found.image;
    }
  }

  if (imgUrl) {
    return `
      <div class="${extraClasses} overflow-hidden bg-slate-100 relative group flex items-center justify-center">
        <img src="${imgUrl}" alt="${name || 'Food Dish'}" class="w-full h-full object-cover group-hover:scale-105 transition-transform duration-300" loading="lazy" onerror="this.onerror=null; this.parentElement.innerHTML=getFallbackSvgPlaceholder('${(category||'').replace(/'/g, "\\'")}', '${(name||'').replace(/'/g, "\\'")}', '${extraClasses}')">
      </div>
    `;
  }

  return getFallbackSvgPlaceholder(category, name, extraClasses);
}

// Update Badge Counters across navbar
function updateNavCounters() {
  const cart = FoodoraStorage.get("cart", []);
  const favs = FoodoraStorage.get("favourites", []);

  const totalCartCount = cart.reduce((acc, item) => acc + (item.quantity || 1), 0);
  const cartBadges = document.querySelectorAll(".nav-cart-count");
  cartBadges.forEach(badge => {
    badge.textContent = totalCartCount;
    badge.style.display = totalCartCount > 0 ? "flex" : "none";
  });

  const favBadges = document.querySelectorAll(".nav-fav-count");
  favBadges.forEach(badge => {
    badge.textContent = favs.length;
    badge.style.display = favs.length > 0 ? "flex" : "none";
  });
}

// Render dynamic authentication elements in desktop & mobile navigation
function renderNavAuth() {
  const currentUser = FoodoraStorage.get("current_user", null);
  const authContainers = document.querySelectorAll(".nav-auth-container");
  const mobileAuthContainers = document.querySelectorAll(".nav-mobile-auth-container");

  authContainers.forEach(container => {
    if (currentUser) {
      container.innerHTML = `
        <div class="relative nav-user-dropdown-wrapper">
          <button type="button" id="nav-user-dropdown-btn" class="flex items-center gap-2 px-3 py-1.5 rounded-full border border-slate-200 bg-white hover:border-[#FF5A1F] transition-all text-xs font-bold text-slate-800 cursor-pointer focus:outline-none focus:border-[#FF5A1F] select-none">
            <div class="w-6 h-6 rounded-full bg-orange-100 text-[#FF5A1F] flex items-center justify-center text-[10px] font-extrabold">
              ${(currentUser.name || 'U').charAt(0).toUpperCase()}
            </div>
            <span class="nav-user-name max-w-[110px] truncate">${(currentUser.name || 'User').split(' ')[0]}</span>
            <i data-lucide="chevron-down" id="nav-dropdown-chevron" class="w-3.5 h-3.5 text-slate-400 transition-transform duration-200"></i>
          </button>

          <!-- Dropdown menu: stays open on click, closes when clicking outside -->
          <div id="nav-user-dropdown-menu" class="absolute right-0 mt-2 w-48 bg-white rounded-2xl shadow-xl border border-amber-100 p-2 hidden transition-all duration-150 z-50">
            <div class="px-3 py-2 border-b border-slate-100 mb-1">
              <span class="text-[10px] font-bold text-slate-400 uppercase tracking-wider block">Signed in as</span>
              <span class="text-xs font-bold text-slate-900 block truncate">${currentUser.name}</span>
            </div>
            <a href="my-account.html" class="flex items-center gap-2 px-3 py-2 rounded-xl text-xs font-medium text-slate-700 hover:bg-slate-50 hover:text-[#FF5A1F] transition-colors">
              <i data-lucide="user" class="w-4 h-4 text-slate-400"></i>
              <span>My Account</span>
            </a>
            <a href="my-account.html#section-orders" class="flex items-center gap-2 px-3 py-2 rounded-xl text-xs font-medium text-slate-700 hover:bg-slate-50 hover:text-[#FF5A1F] transition-colors">
              <i data-lucide="package" class="w-4 h-4 text-slate-400"></i>
              <span>My Orders</span>
            </a>
            <a href="favourites.html" class="flex items-center gap-2 px-3 py-2 rounded-xl text-xs font-medium text-slate-700 hover:bg-slate-50 hover:text-[#FF5A1F] transition-colors">
              <i data-lucide="heart" class="w-4 h-4 text-slate-400"></i>
              <span>Favourites</span>
            </a>
            <button type="button" onclick="Auth.logout()" class="w-full flex items-center gap-2 px-3 py-2 rounded-xl text-xs font-bold text-rose-600 hover:bg-rose-50 transition-colors mt-1 border-t border-slate-100 pt-2 text-left cursor-pointer">
              <i data-lucide="log-out" class="w-4 h-4 text-rose-500"></i>
              <span>Logout</span>
            </button>
          </div>
        </div>
      `;
    } else {
      container.innerHTML = `
        <div class="nav-auth-anonymous flex items-center gap-2">
          <a href="login.html" class="px-3 py-2 rounded-full text-xs font-bold text-slate-700 hover:text-[#FF5A1F] transition-colors">
            Login
          </a>
          <a href="register.html" class="px-4 py-2 rounded-full bg-[#FF5A1F] hover:bg-[#E4480E] text-white text-xs font-bold shadow-sm transition-all">
            Register
          </a>
        </div>
      `;
    }
  });

  mobileAuthContainers.forEach(container => {
    if (currentUser) {
      container.innerHTML = `
        <div class="pt-3 border-t border-slate-100 space-y-2">
          <div class="px-2 py-1 flex items-center justify-between">
            <span class="text-xs font-bold text-slate-900">${currentUser.name}</span>
            <span class="text-[10px] text-emerald-600 font-bold bg-emerald-50 px-2 py-0.5 rounded">Active</span>
          </div>
          <a href="my-account.html" class="block py-1.5 px-2 hover:text-[#FF5A1F] text-xs font-semibold">My Account</a>
          <a href="my-account.html#section-orders" class="block py-1.5 px-2 hover:text-[#FF5A1F] text-xs font-semibold">My Orders</a>
          <button onclick="Auth.logout()" class="block w-full text-left py-1.5 px-2 text-rose-600 font-bold text-xs cursor-pointer">Logout</button>
        </div>
      `;
    } else {
      container.innerHTML = `
        <div class="pt-3 border-t border-slate-100 flex gap-2">
          <a href="login.html" class="flex-1 py-2 text-center rounded-xl border border-slate-200 text-xs font-bold text-slate-800">Login</a>
          <a href="register.html" class="flex-1 py-2 text-center rounded-xl bg-[#FF5A1F] text-white text-xs font-bold">Register</a>
        </div>
      `;
    }
  });

  if (window.lucide) {
    lucide.createIcons();
  }
}

// Global click event handler for user dropdown
document.addEventListener("click", (e) => {
  const btn = e.target.closest("#nav-user-dropdown-btn");
  const dropdownMenu = document.getElementById("nav-user-dropdown-menu");
  const chevron = document.getElementById("nav-dropdown-chevron");

  if (btn) {
    e.stopPropagation();
    if (dropdownMenu) {
      const isHidden = dropdownMenu.classList.contains("hidden");
      if (isHidden) {
        dropdownMenu.classList.remove("hidden");
        dropdownMenu.classList.add("block");
        if (chevron) chevron.style.transform = "rotate(180deg)";
      } else {
        dropdownMenu.classList.add("hidden");
        dropdownMenu.classList.remove("block");
        if (chevron) chevron.style.transform = "rotate(0deg)";
      }
    }
    return;
  }

  // If clicked inside the dropdown menu
  if (dropdownMenu && dropdownMenu.contains(e.target)) {
    // If a link or button was clicked inside, close the dropdown
    if (e.target.closest("a") || e.target.closest("button")) {
      dropdownMenu.classList.add("hidden");
      dropdownMenu.classList.remove("block");
      if (chevron) chevron.style.transform = "rotate(0deg)";
    }
    return;
  }

  // Click outside closes the dropdown
  if (dropdownMenu && !dropdownMenu.classList.contains("hidden")) {
    dropdownMenu.classList.add("hidden");
    dropdownMenu.classList.remove("block");
    if (chevron) chevron.style.transform = "rotate(0deg)";
  }
});

// Application State Initializer
function initAppState() {
  if (FoodoraStorage.get("menu_version") !== "regular-menu-1") {
    const cart = FoodoraStorage.get("cart", []);
    const favourites = FoodoraStorage.get("favourites", []);
    FoodoraStorage.set("cart", (Array.isArray(cart) ? cart : []).filter(item =>
      item.category !== "Daily Specials" && !String(item.productId || "").startsWith("spec-")
    ));
    FoodoraStorage.set("favourites", (Array.isArray(favourites) ? favourites : [])
      .filter(id => !String(id).startsWith("spec-")));
    FoodoraStorage.set("menu_version", "regular-menu-1");
  }

  const currentVersion = FoodoraStorage.get("app_version");
  if (currentVersion !== "kandy-prod-2.0") {
    FoodoraStorage.set("app_version", "kandy-prod-2.0");

    // Pre-seed registered user so user can easily sign in
    if (!FoodoraStorage.get("users")) {
      FoodoraStorage.set("users", [
        {
          id: "usr_01",
          name: "Kasun Jayasuriya",
          email: "kasun.jayasuriya@example.lk",
          mobile: "0771234567",
          password: "Password123!",
          createdAt: "2026-11-20"
        }
      ]);
    }

    // Default profile for Kandy
    FoodoraStorage.set("profile", {
      name: "Kasun Jayasuriya",
      email: "kasun.jayasuriya@example.lk",
      phone: "+94 77 123 4567",
      defaultAddress: "18 Dalada Veediya",
      city: "Kandy",
      avatar: ""
    });

    FoodoraStorage.set("favourites", ["norm-faluda", "norm-chicken-kurma", "norm-naan"]);

    // Seed previous order in Kandy with new menu items
    const sampleOrder = {
      orderId: "FD-92140",
      date: "Nov 30, 2026 • 1:15 PM",
      status: "Completed",
      statusCode: 5,
      type: "Delivery",
      paymentMethod: "Cash on Delivery (LKR)",
      items: [
        {
          name: "Naan",
          category: "Breads & Roti",
          price: 200,
          unitPrice: 200,
          quantity: 2,
          selectedSize: null,
          customizations: [],
          specialInstructions: "Extra butter please"
        },
        {
          name: "Faluda",
          category: "Beverages & Drinks",
          price: 350,
          unitPrice: 350,
          quantity: 2,
          selectedSize: null,
          customizations: [],
          specialInstructions: ""
        }
      ],
      subtotal: 1100,
      discount: 110,
      couponCode: "WELCOME10",
      deliveryFee: 450,
      tax: 79.20,
      total: 1419.20,
      prepTimeEstimated: "8-10 minutes",
      customer: {
        name: "Kasun Jayasuriya",
        email: "kasun.jayasuriya@example.lk",
        phone: "+94 77 123 4567",
        address: "18 Dalada Veediya, Kandy"
      }
    };
    FoodoraStorage.set("orders", [sampleOrder]);
  }
}

// Navigation mobile drawer toggle (shared floating frosted glass drawer across all pages)
function getCurrentNavKey() {
  const path = (window.location.pathname || "").split("/").pop().toLowerCase();
  if (!path || path === "index.html") return "home";
  if (path === "menu.html" || path === "food-details.html") return "menu";
  if (path === "about.html") return "about";
  if (path === "contact.html") return "contact";
  if (path === "favourites.html") return "favourites";
  if (path === "my-account.html") return "account";
  return "";
}

function buildFloatingMobileDrawerHtml(activeKey) {
  const links = [
    { key: "home", href: "index.html", label: "Home", icon: "flame" },
    { key: "menu", href: "menu.html", label: "Explore Food Menu", icon: "utensils", badge: "LKR" },
    { key: "about", href: "about.html", label: "About Aasha Restaurant", icon: "sparkles" },
    { key: "contact", href: "contact.html", label: "Contact & Hours", icon: "map-pin" },
    { key: "favourites", href: "favourites.html", label: "My Saved Favourites", icon: "heart", hoverClass: "group-hover:text-rose-400" },
    { key: "account", href: "my-account.html", label: "My Account", icon: "user" }
  ];

  const itemsHtml = links.map(item => {
    const isActive = item.key === activeKey;
    const rowCls = isActive
      ? "flex items-center justify-between px-3 py-2.5 rounded-2xl bg-[#FF5A1F]/15 border border-[#FF5A1F]/40 text-white transition-all"
      : "group flex items-center justify-between px-3 py-2.5 rounded-2xl border border-transparent hover:bg-white/[0.06] hover:border-white/10 transition-all";
    const iconBoxCls = isActive
      ? "w-8 h-8 rounded-xl bg-[#FF5A1F] text-white flex items-center justify-center shadow-sm"
      : `w-8 h-8 rounded-xl bg-white/[0.07] text-zinc-300 ${item.hoverClass || "group-hover:text-[#FF5A1F]"} flex items-center justify-center transition-colors`;
    const rightEl = item.badge && !isActive
      ? `<span class="text-[10px] font-bold uppercase tracking-wider text-zinc-400 bg-white/5 px-2 py-0.5 rounded-full">${item.badge}</span>`
      : `<i data-lucide="chevron-right" class="w-4 h-4 ${isActive ? "text-[#FF5A1F]" : "text-zinc-500 group-hover:text-white transition-colors"}"></i>`;

    return `
      <a href="${item.href}" class="${rowCls}">
        <span class="flex items-center gap-3">
          <span class="${iconBoxCls}">
            <i data-lucide="${item.icon}" class="w-4 h-4"></i>
          </span>
          <span>${item.label}</span>
        </span>
        ${rightEl}
      </a>
    `;
  }).join("");

  return `
    <div class="mobile-drawer-header flex items-center justify-between px-2 pb-3 mb-3 border-b border-white/10">
      <span class="text-[11px] font-bold uppercase tracking-[0.2em] text-zinc-400">Navigation</span>
      <span class="text-[11px] font-semibold text-[#FF5A1F] bg-[#FF5A1F]/10 border border-[#FF5A1F]/25 px-2.5 py-0.5 rounded-full">18 Dalada Veediya</span>
    </div>
    <div class="flex flex-col gap-1.5 font-semibold text-sm text-zinc-200">
      ${itemsHtml}
      <a href="menu.html"
        class="mt-2 py-3 px-4 bg-[#FF5A1F] hover:bg-[#E4480E] text-white text-center font-bold text-sm flex items-center justify-center gap-2 shadow-lg shadow-orange-600/30 chamfer-btn transition-all btn-press">
        <span>Order now</span>
        <i data-lucide="arrow-right" class="w-4 h-4"></i>
      </a>
      <div class="nav-mobile-auth-container"></div>
    </div>
  `;
}

function setupMobileMenu() {
  const header = document.querySelector("header");
  const headerRow = header?.querySelector(".flex.items-center.justify-between.h-20");
  if (!header || !headerRow) return;

  const actions = headerRow.lastElementChild;
  let toggleBtn = header.querySelector("#mobile-menu-btn");
  if (!toggleBtn && actions) {
    toggleBtn = document.createElement("button");
    toggleBtn.type = "button";
    toggleBtn.id = "mobile-menu-btn";
    toggleBtn.className = "nav-menu-toggle lg:hidden flex items-center justify-center cursor-pointer";
    toggleBtn.setAttribute("aria-label", "Open navigation menu");
    toggleBtn.setAttribute("aria-controls", "mobile-menu");
    toggleBtn.setAttribute("aria-expanded", "false");
    toggleBtn.innerHTML = '<span class="hamburger-lines" aria-hidden="true"><span></span><span></span><span></span></span>';
    actions.appendChild(toggleBtn);
  } else if (toggleBtn) {
    toggleBtn.classList.add("nav-menu-toggle");
    toggleBtn.setAttribute("aria-controls", "mobile-menu");
    toggleBtn.setAttribute("aria-expanded", "false");
    toggleBtn.setAttribute("aria-label", "Open navigation menu");
    if (!toggleBtn.querySelector(".hamburger-lines")) {
      toggleBtn.innerHTML = '<span class="hamburger-lines" aria-hidden="true"><span></span><span></span><span></span></span>';
    }
  }

  let mobileMenu = header.querySelector("#mobile-menu");
  if (!mobileMenu) {
    mobileMenu = document.createElement("div");
    mobileMenu.id = "mobile-menu";
    mobileMenu.className = "hidden lg:hidden p-4";
    mobileMenu.innerHTML = buildFloatingMobileDrawerHtml(getCurrentNavKey());
    header.appendChild(mobileMenu);
    renderNavAuth();
  } else if (!mobileMenu.querySelector(".mobile-drawer-header")) {
    mobileMenu.className = "hidden lg:hidden p-4";
    mobileMenu.innerHTML = buildFloatingMobileDrawerHtml(getCurrentNavKey());
    renderNavAuth();
  }

  if (toggleBtn && !toggleBtn.dataset.menuBound) {
    toggleBtn.dataset.menuBound = "true";
    const closeDrawer = () => {
      if (!mobileMenu.classList.contains("hidden")) {
        mobileMenu.classList.add("hidden");
        toggleBtn.setAttribute("aria-expanded", "false");
        toggleBtn.setAttribute("aria-label", "Open navigation menu");
      }
    };

    toggleBtn.addEventListener("click", (e) => {
      e.stopPropagation();
      const isOpen = !mobileMenu.classList.contains("hidden");
      mobileMenu.classList.toggle("hidden", isOpen);
      toggleBtn.setAttribute("aria-expanded", String(!isOpen));
      toggleBtn.setAttribute("aria-label", isOpen ? "Open navigation menu" : "Close navigation menu");
    });

    document.addEventListener("click", (e) => {
      if (!mobileMenu.contains(e.target) && !toggleBtn.contains(e.target)) {
        closeDrawer();
      }
    });

    document.addEventListener("keydown", (e) => {
      if (e.key === "Escape") closeDrawer();
    });
  }
}

// ==========================================================================
// All-Device Responsive Scroll Animations Engine
// ==========================================================================
let _scrollRevealObserver = null;
let _scrollViewportTier = null;

function getScrollViewportTier() {
  const w = window.innerWidth || document.documentElement.clientWidth || 1024;
  if (w < 768) return "mobile";
  if (w < 1024) return "tablet";
  return "desktop";
}

function createScrollObserver() {
  const reducedMotion = window.matchMedia && window.matchMedia("(prefers-reduced-motion: reduce)").matches;
  if (reducedMotion || !("IntersectionObserver" in window)) {
    return null;
  }

  const tier = getScrollViewportTier();
  _scrollViewportTier = tier;

  const threshold = tier === "mobile" ? 0.06 : tier === "tablet" ? 0.1 : 0.12;
  const rootMargin = tier === "mobile" ? "0px 0px -30px 0px" : tier === "tablet" ? "0px 0px -50px 0px" : "0px 0px -70px 0px";

  if (_scrollRevealObserver) {
    _scrollRevealObserver.disconnect();
  }

  _scrollRevealObserver = new IntersectionObserver((entries, observer) => {
    entries.forEach((entry) => {
      if (entry.isIntersecting) {
        entry.target.classList.add("is-visible");
        observer.unobserve(entry.target);
      }
    });
  }, { threshold, rootMargin });

  return _scrollRevealObserver;
}

function autoTagScrollTargets(root = document) {
  const tier = getScrollViewportTier();
  const stepDelay = tier === "mobile" ? 75 : 100;
  const maxDelay = tier === "mobile" ? 260 : 420;

  // Tag dynamically rendered or existing food cards & category cards
  const cardContainers = root.querySelectorAll
    ? root.querySelectorAll("#home-featured-grid, #menu-products-grid, #fav-grid, [data-scroll-stagger]")
    : [];

  cardContainers.forEach((grid) => {
    const children = Array.from(grid.children);
    children.forEach((child, idx) => {
      if (child.closest("#mobile-menu, #toast-container, #chart-modal, .modal-backdrop")) return;
      if (!child.classList.contains("scroll-reveal")) {
        child.classList.add("scroll-reveal");
        if (!child.hasAttribute("data-scroll")) {
          child.setAttribute("data-scroll", "fade-up");
        }
      }
      const delay = Math.min((idx % 4) * stepDelay, maxDelay);
      child.style.setProperty("--reveal-delay", `${delay}ms`);
    });
  });

  // Tag common page blocks if not explicitly annotated
  const blockSelectors = [
    ".food-card",
    "footer > div"
  ];

  blockSelectors.forEach((sel) => {
    document.querySelectorAll(sel).forEach((el) => {
      if (el.closest("#mobile-menu, #toast-container, #chart-modal, .modal-backdrop")) return;
      if (!el.classList.contains("scroll-reveal")) {
        el.classList.add("scroll-reveal");
        if (!el.hasAttribute("data-scroll")) {
          el.setAttribute("data-scroll", "fade-up");
        }
      }
    });
  });

  // Also promote any element with [data-scroll] into .scroll-reveal
  document.querySelectorAll("[data-scroll]").forEach((el) => {
    if (!el.classList.contains("scroll-reveal")) {
      el.classList.add("scroll-reveal");
    }
    const explicitDelay = el.getAttribute("data-scroll-delay");
    if (explicitDelay) {
      const parsed = parseInt(explicitDelay, 10) || 0;
      const responsiveDelay = tier === "mobile" ? Math.min(parsed, 150) : parsed;
      el.style.setProperty("--reveal-delay", `${responsiveDelay}ms`);
    }
  });
}

function revealVisibleOrObserveAll() {
  const reducedMotion = window.matchMedia && window.matchMedia("(prefers-reduced-motion: reduce)").matches;
  const targets = document.querySelectorAll(".scroll-reveal:not(.is-visible)");
  const vh = window.innerHeight || document.documentElement.clientHeight || 800;

  targets.forEach((el) => {
    if (reducedMotion || !_scrollRevealObserver) {
      el.classList.add("is-visible");
      return;
    }

    const rect = el.getBoundingClientRect();
    // Elements clearly inside the initial viewport animate in smoothly on load
    if (rect.top < vh * 0.88) {
      requestAnimationFrame(() => el.classList.add("is-visible"));
    } else {
      _scrollRevealObserver.observe(el);
    }
  });
}

function refreshScrollAnimations() {
  autoTagScrollTargets(document);
  if (!_scrollRevealObserver) {
    createScrollObserver();
  }
  revealVisibleOrObserveAll();
}

window.refreshScrollAnimations = refreshScrollAnimations;

function initScrollAnimations() {
  // 1. Scroll Progress Bar
  if (!document.getElementById("scroll-progress-bar")) {
    const progressBar = document.createElement("div");
    progressBar.id = "scroll-progress-bar";
    progressBar.setAttribute("aria-hidden", "true");
    document.body.prepend(progressBar);
  }

  // 2. Floating Back-to-Top Button
  if (!document.getElementById("scroll-top-btn")) {
    const topBtn = document.createElement("button");
    topBtn.id = "scroll-top-btn";
    topBtn.type = "button";
    topBtn.setAttribute("aria-label", "Scroll back to top");
    topBtn.title = "Back to top";
    topBtn.innerHTML = `<svg class="w-5 h-5" fill="none" stroke="currentColor" stroke-width="2.4" viewBox="0 0 24 24"><path stroke-linecap="round" stroke-linejoin="round" d="M5 15l7-7 7 7"/></svg>`;
    topBtn.addEventListener("click", () => {
      const reduced = window.matchMedia && window.matchMedia("(prefers-reduced-motion: reduce)").matches;
      window.scrollTo({ top: 0, behavior: reduced ? "auto" : "smooth" });
    });
    document.body.appendChild(topBtn);
  }

  // 3. Initial Observer & Tagging
  createScrollObserver();
  refreshScrollAnimations();

  // 4. Observe dynamic grids (menus, featured items, favourites, cart)
  if ("MutationObserver" in window) {
    const dynamicSelectors = "#home-featured-grid, #menu-products-grid, #fav-grid, #cart-items-table, #orders-container, #account-orders-list";
    document.querySelectorAll(dynamicSelectors).forEach((target) => {
      const mo = new MutationObserver(() => {
        refreshScrollAnimations();
      });
      mo.observe(target, { childList: true });
    });
  }

  // 5. Passive rAF-throttled Scroll & Resize Handler
  let ticking = false;
  const header = document.querySelector("header");
  const progressBar = document.getElementById("scroll-progress-bar");
  const topBtn = document.getElementById("scroll-top-btn");

  function updateScrollEffects() {
    ticking = false;
    const scrollY = window.scrollY || window.pageYOffset || 0;
    const docHeight = document.documentElement.scrollHeight - window.innerHeight;
    const progress = docHeight > 0 ? Math.min(Math.max(scrollY / docHeight, 0), 1) : 0;

    if (progressBar) {
      progressBar.style.transform = `scaleX(${progress})`;
      progressBar.classList.toggle("active", scrollY > 12 && docHeight > 120);
    }

    if (header) {
      header.classList.toggle("header-scrolled", scrollY > 16);
    }

    if (topBtn) {
      const showThreshold = getScrollViewportTier() === "mobile" ? 220 : 300;
      topBtn.classList.toggle("visible", scrollY > showThreshold);
    }
  }

  window.addEventListener("scroll", () => {
    if (!ticking) {
      ticking = true;
      requestAnimationFrame(updateScrollEffects);
    }
  }, { passive: true });

  let resizeTimer = null;
  window.addEventListener("resize", () => {
    clearTimeout(resizeTimer);
    resizeTimer = setTimeout(() => {
      const newTier = getScrollViewportTier();
      if (newTier !== _scrollViewportTier) {
        createScrollObserver();
      }
      refreshScrollAnimations();
      updateScrollEffects();
    }, 150);
  }, { passive: true });

  // Run once initially
  updateScrollEffects();
}

// Document Ready Initialization
document.addEventListener("DOMContentLoaded", () => {
  initAppState();
  updateNavCounters();
  renderNavAuth();
  setupMobileMenu();
  initScrollAnimations();

  if (window.lucide) {
    lucide.createIcons();
  }
});
