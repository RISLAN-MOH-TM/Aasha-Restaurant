/**
 * FOODORA - Checkout & Order Generation Script (Sri Lanka Edition)
 * Handles delivery checkout and prepares order details for the restaurant on WhatsApp.
 */

const RESTAURANT_WHATSAPP_NUMBER = "94753515951"; // Replace with your restaurant's WhatsApp number
// Set your live domain (e.g. "https://aasharestaurant.lk") so WhatsApp links stay clickable even when testing locally.
const PUBLIC_SITE_URL = "";

document.addEventListener("DOMContentLoaded", () => {
  const cartItems = Cart.getCart();

  if (cartItems.length === 0 && window.location.pathname.includes("checkout.html")) {
    showToast("Your basket is empty. Redirecting to menu...", "info");
    setTimeout(() => {
      window.location.href = "menu.html";
    }, 1200);
    return;
  }

  // Pre-fill profile / current authenticated user details
  const currentUser = Auth.getCurrentUser();
  const profile = FoodoraStorage.get("profile", {});

  const nameInput = document.getElementById("customer-name");
  const addressInput = document.getElementById("delivery-address");

  FoodoraStorage.set("order_type", "delivery");

  if (nameInput) nameInput.value = currentUser ? currentUser.name : (profile.name || "");
  if (addressInput) {
    addressInput.value = [profile.defaultAddress, profile.city].filter(Boolean).join(", ");
  }

  // Populate saved addresses dropdown if logged in
  const savedAddrSelect = document.getElementById("saved-addresses-select");
  if (savedAddrSelect && Auth.isLoggedIn()) {
    const addresses = Auth.getAddresses();
    if (addresses.length > 0) {
      document.getElementById("saved-addresses-wrapper")?.classList.remove("hidden");
      savedAddrSelect.innerHTML = `<option value="">-- Choose from Saved Addresses --</option>` +
        addresses.map(a => `<option value="${a.id}" data-address="${a.street}, ${a.city}">${a.label} (${a.street}, ${a.city})</option>`).join("");
      
      savedAddrSelect.addEventListener("change", (e) => {
        const opt = e.target.selectedOptions[0];
        if (opt && opt.value) {
          if (addressInput) addressInput.value = opt.getAttribute("data-address");
        }
      });
    }
  }

  // Render Checkout Order Summary Sidebar
  function renderCheckoutSummary() {
    const summaryItems = document.getElementById("checkout-items-list");
    const subtotalEl = document.getElementById("checkout-subtotal");
    const discountEl = document.getElementById("checkout-discount");
    const discountRow = document.getElementById("checkout-discount-row");
    const deliveryEl = document.getElementById("checkout-delivery");
    const taxEl = document.getElementById("checkout-tax");
    const totalEl = document.getElementById("checkout-total");

    const totals = Cart.calculateTotals();
    const cart = Cart.getCart();

    if (summaryItems) {
      summaryItems.innerHTML = cart.map(item => `
        <div class="flex items-start justify-between py-2.5 border-b border-amber-100/60 text-sm">
          <div class="pr-2">
            <span class="font-semibold text-slate-800">${item.quantity}x</span> 
            <span class="text-slate-700">${item.name}</span>
            ${item.selectedSize ? `<p class="text-xs text-amber-700/80 font-medium">Size: ${item.selectedSize.name}</p>` : ''}
            ${item.customizations && item.customizations.length > 0 ? `
              <p class="text-xs text-slate-500">${item.customizations.map(c => c.name).join(", ")}</p>
            ` : ''}
          </div>
          <span class="font-semibold text-slate-800 shrink-0">${formatPrice(item.unitPrice * item.quantity)}</span>
        </div>
      `).join("");
    }

    if (subtotalEl) subtotalEl.textContent = formatPrice(totals.subtotal);

    if (discountRow) {
      if (totals.discountAmount > 0) {
        discountRow.classList.remove("hidden");
        discountEl.textContent = `-${formatPrice(totals.discountAmount)} (${totals.couponCode})`;
      } else {
        discountRow.classList.add("hidden");
      }
    }

    if (deliveryEl) {
      deliveryEl.textContent = totals.deliveryFee === 0 ? "FREE" : formatPrice(totals.deliveryFee);
    }
    if (taxEl) taxEl.textContent = formatPrice(totals.tax);
    if (totalEl) totalEl.textContent = formatPrice(totals.grandTotal);
  }

  renderCheckoutSummary();

  // Checkout Form Submission
  const checkoutForm = document.getElementById("checkout-form");
  if (checkoutForm) {
    checkoutForm.addEventListener("submit", async (e) => {
      e.preventDefault();

      if (!Auth.isLoggedIn()) {
        showToast("Please sign in or register before placing your order.", "info", 4000);
        sessionStorage.setItem("foodora_redirect_after_login", "checkout.html");
        setTimeout(() => {
          window.location.href = "login.html?redirect=checkout.html";
        }, 1000);
        return;
      }

      const orderType = "delivery";
      const name = document.getElementById("customer-name")?.value.trim();
      const paymentMethod = "Cash on Delivery (LKR)";

      if (!name) {
        showToast("Please enter your name.", "error");
        return;
      }

      const deliveryAddress = document.getElementById("delivery-address")?.value.trim();
      if (!deliveryAddress) {
        showToast("Please provide your delivery address.", "error");
        return;
      }

      const totals = Cart.calculateTotals();
      const cart = Cart.getCart();

      const orderNum = "FD-" + Math.floor(10000 + Math.random() * 90000);
      const now = new Date();
      const dateFormatted = now.toLocaleDateString("en-US", { month: "short", day: "numeric", year: "numeric" }) + 
        " • " + now.toLocaleTimeString("en-US", { hour: "numeric", minute: "2-digit" });

      const newOrder = {
        orderId: orderNum,
        date: dateFormatted,
        timestamp: Date.now(),
        status: "Awaiting WhatsApp Confirmation",
        statusCode: 1,
        type: orderType.charAt(0).toUpperCase() + orderType.slice(1),
        paymentMethod: paymentMethod,
        items: Cart.getCart(),
        subtotal: totals.subtotal,
        discount: totals.discountAmount,
        couponCode: totals.couponCode,
        deliveryFee: totals.deliveryFee,
        tax: totals.tax,
        total: totals.grandTotal,
        prepTimeEstimated: "30-45 min",
        customer: {
          name,
          phone: currentUser?.mobile || profile.phone || "",
          email: currentUser?.email || profile.email || "",
          address: deliveryAddress
        }
      };

      const orders = FoodoraStorage.get("orders", []);
      orders.unshift(newOrder);
      FoodoraStorage.set("orders", orders);
      FoodoraStorage.set("latest_order", newOrder);

      // Open blank tab synchronously so browser popup blocker does not block WhatsApp after async save
      const whatsappWindow = window.open("about:blank", "_blank");

      let savedToBackend = false;
      try {
        const controller = new AbortController();
        const timer = setTimeout(() => controller.abort(), 1500);
        const res = await fetch("/api/orders/public", {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify(newOrder),
          signal: controller.signal
        });
        clearTimeout(timer);
        if (res.ok) {
          savedToBackend = true;
        }
      } catch (err) {
        savedToBackend = false;
      }

      const billToken = typeof Orders !== "undefined" && Orders.encodeBillData
        ? Orders.encodeBillData(newOrder)
        : "";
      const billQuery = !savedToBackend && billToken ? `&b=${encodeURIComponent(billToken)}` : "";
      const baseHref = PUBLIC_SITE_URL
        ? `${PUBLIC_SITE_URL.replace(/\/+$/, "")}/`
        : window.location.href;
      const ownerBillUrl = new URL(
        `confirmation.html?orderId=${encodeURIComponent(orderNum)}&view=owner${billQuery}`,
        baseHref
      ).href;
      const customerConfUrl = `confirmation.html?orderId=${encodeURIComponent(orderNum)}${billToken ? `&b=${encodeURIComponent(billToken)}` : ""}`;

      const itemLines = cart.map(item => {
        const options = [
          item.selectedSize ? ` (${item.selectedSize.name})` : "",
          item.customizations && item.customizations.length
            ? ` - ${item.customizations.map(option => option.name).join(", ")}`
            : ""
        ].join("");
        return `- ${item.name}${options} x ${item.quantity} @ ${formatPrice(item.unitPrice)} each = ${formatPrice(item.unitPrice * item.quantity)}`;
      });
      const message = [
        "Hello Aasha Restaurant, I'd like to place this order:",
        `Order ID: ${orderNum}`,
        `Customer: ${name}`,
        ...(newOrder.customer.phone ? [`Phone: ${newOrder.customer.phone}`] : []),
        `Delivery address: ${deliveryAddress}`,
        "",
        "Items:",
        ...itemLines,
        "",
        `Subtotal: ${formatPrice(totals.subtotal)}`,
        ...(totals.discountAmount > 0 ? [`Discount: -${formatPrice(totals.discountAmount)}`] : []),
        `Delivery: ${totals.deliveryFee === 0 ? "FREE" : formatPrice(totals.deliveryFee)}`,
        `VAT & service: ${formatPrice(totals.tax)}`,
        `Total: ${formatPrice(totals.grandTotal)}`,
        `Payment: ${paymentMethod}`,
        "",
        "Graphical Bill & Print Statement:",
        ownerBillUrl
      ].join("\n");
      const whatsappUrl = `https://wa.me/${RESTAURANT_WHATSAPP_NUMBER}?text=${encodeURIComponent(message)}`;

      Cart.clearCart();
      Cart.removeCoupon();

      if (!whatsappWindow) {
        window.location.href = whatsappUrl;
        return;
      }
      whatsappWindow.opener = null;
      whatsappWindow.location.href = whatsappUrl;
      window.location.href = customerConfUrl;
    });
  }
});
