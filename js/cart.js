/**
 * FOODORA - Cart Management Module (Sri Lanka Edition)
 * Supports add, quantity update, remove, coupon discounts, fee calculations in LKR,
 * and live persistence with LocalStorage.
 */

const Cart = {
  getCart() {
    return FoodoraStorage.get("cart", []);
  },

  saveCart(items) {
    FoodoraStorage.set("cart", items);
    updateNavCounters();
  },

  addItem(item) {
    const cart = this.getCart();

    // Check if exact same customization already exists
    const existingIndex = cart.findIndex(c => c.cartItemId === item.cartItemId);

    if (existingIndex > -1) {
      cart[existingIndex].quantity += (item.quantity || 1);
    } else {
      cart.push(item);
    }

    this.saveCart(cart);
    showToast(`Added ${item.name} to your basket!`, "success");
  },

  updateQuantity(cartItemId, delta) {
    let cart = this.getCart();
    const item = cart.find(c => c.cartItemId === cartItemId);

    if (item) {
      item.quantity += delta;
      if (item.quantity <= 0) {
        cart = cart.filter(c => c.cartItemId !== cartItemId);
        showToast("Item removed from your cart", "info");
      }
      this.saveCart(cart);
    }
    return cart;
  },

  removeItem(cartItemId) {
    let cart = this.getCart();
    cart = cart.filter(c => c.cartItemId !== cartItemId);
    this.saveCart(cart);
    showToast("Item removed", "info");
    return cart;
  },

  clearCart() {
    this.saveCart([]);
  },

  // Calculate pricing breakdown in LKR
  calculateTotals() {
    const cart = this.getCart();
    const subtotal = cart.reduce((sum, item) => sum + (item.unitPrice * item.quantity), 0);

    // Check applied coupon
    const coupon = FoodoraStorage.get("applied_coupon", null);
    let discountAmount = 0;
    let couponCode = null;

    if (coupon && coupon.valid) {
      discountAmount = (subtotal * coupon.percentage) / 100;
      couponCode = coupon.code;
    }

    // Delivery fee (LKR 450 standard in Kandy/suburbs, FREE for orders of LKR 6000+).
    const deliveryFee = subtotal >= 6000 || subtotal === 0 ? 0 : 450;

    // Sri Lanka Restaurant Service & VAT (8%)
    const taxableAmount = Math.max(0, subtotal - discountAmount);
    const tax = taxableAmount > 0 ? taxableAmount * 0.08 : 0;

    const grandTotal = Math.max(0, taxableAmount + deliveryFee + tax);

    return {
      subtotal,
      discountAmount,
      couponCode,
      deliveryFee,
      tax,
      grandTotal,
      itemCount: cart.reduce((acc, it) => acc + it.quantity, 0)
    };
  },

  applyCoupon(code) {
    const clean = (code || "").trim().toUpperCase();
    if (!clean) {
      return { success: false, message: "Please enter a coupon code." };
    }

    if (clean === "WELCOME10") {
      FoodoraStorage.set("applied_coupon", {
        code: "WELCOME10",
        percentage: 10,
        valid: true
      });
      return { success: true, message: "Coupon WELCOME10 applied! 10% discount added." };
    } else if (clean === "AASHA20") {
      FoodoraStorage.set("applied_coupon", {
        code: "AASHA20",
        percentage: 20,
        valid: true
      });
      return { success: true, message: "VIP Coupon applied! 20% discount granted." };
    } else {
      return { success: false, message: "Invalid promo code. Try WELCOME10" };
    }
  },

  removeCoupon() {
    FoodoraStorage.remove("applied_coupon");
  }
};
