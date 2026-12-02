/**
 * FOODORA - Orders Management & History
 * Provides order listing, reorder functionality, order lookup, and profile management.
 */

const Orders = {
  getAll() {
    return FoodoraStorage.get("orders", []);
  },

  getOrderById(orderId) {
    const list = this.getAll();
    return list.find(o => o.orderId === orderId) || null;
  },

  updateOrderStatus(orderId, newStatus, statusCode) {
    let list = this.getAll();
    const order = list.find(o => o.orderId === orderId);
    if (order) {
      order.status = newStatus;
      order.statusCode = statusCode;
      FoodoraStorage.set("orders", list);

      // Also sync latest_order if matching
      const latest = FoodoraStorage.get("latest_order");
      if (latest && latest.orderId === orderId) {
        latest.status = newStatus;
        latest.statusCode = statusCode;
        FoodoraStorage.set("latest_order", latest);
      }
    }
    return order;
  },

  reorder(orderId) {
    const order = this.getOrderById(orderId);
    if (!order || !order.items || order.items.length === 0) {
      showToast("Cannot find items to reorder.", "error");
      return;
    }

    // Add all items into cart
    order.items.forEach(item => {
      Cart.addItem({
        cartItemId: item.cartItemId || (item.productId + "_" + Date.now() + "_" + Math.random().toString(36).substr(2, 4)),
        productId: item.productId,
        name: item.name,
        image: item.image,
        basePrice: item.basePrice || item.unitPrice,
        unitPrice: item.unitPrice,
        quantity: item.quantity,
        selectedSize: item.selectedSize || null,
        customizations: item.customizations || [],
        removals: item.removals || [],
        specialInstructions: item.specialInstructions || ""
      });
    });

    showToast("All items from this order were added to your cart!", "success");
    setTimeout(() => {
      window.location.href = "cart.html";
    }, 600);
  },

  encodeBillData(order) {
    try {
      const payload = [
        order.date || "",
        order.customer?.name || "Guest",
        order.customer?.phone || "",
        order.customer?.address || "",
        order.subtotal || 0,
        order.discount || 0,
        order.deliveryFee || 0,
        order.tax || 0,
        order.total || 0,
        (order.items || []).map(item => {
          const entry = [item.name, item.quantity, item.unitPrice];
          const size = item.selectedSize?.name || "";
          const customs = (item.customizations || []).map(c => c.name);
          if (size || customs.length) entry.push(size);
          if (customs.length) entry.push(customs);
          return entry;
        })
      ];
      const json = JSON.stringify(payload);
      const bytes = new TextEncoder().encode(json);
      let binary = "";
      for (let i = 0; i < bytes.length; i++) {
        binary += String.fromCharCode(bytes[i]);
      }
      return btoa(binary).replace(/\+/g, "-").replace(/\//g, "_").replace(/=+$/, "");
    } catch (e) {
      return "";
    }
  },

  decodeBillData(encoded, fallbackOrderId) {
    try {
      if (!encoded) return null;
      let base64 = encoded.replace(/-/g, "+").replace(/_/g, "/");
      while (base64.length % 4) {
        base64 += "=";
      }
      const binary = atob(base64);
      const bytes = new Uint8Array(binary.length);
      for (let i = 0; i < binary.length; i++) {
        bytes[i] = binary.charCodeAt(i);
      }
      const json = new TextDecoder().decode(bytes);
      const data = JSON.parse(json);

      if (Array.isArray(data) && data.length >= 10 && Array.isArray(data[9])) {
        return {
          orderId: fallbackOrderId || "-",
          date: data[0] || "",
          type: "Delivery",
          paymentMethod: "Cash on Delivery (LKR)",
          customer: {
            name: data[1] || "Guest",
            phone: data[2] || "-",
            address: data[3] || "-"
          },
          subtotal: Number(data[4]) || 0,
          discount: Number(data[5]) || 0,
          couponCode: "",
          deliveryFee: Number(data[6]) || 0,
          tax: Number(data[7]) || 0,
          total: Number(data[8]) || 0,
          items: data[9].map(item => ({
            name: item[0],
            quantity: Number(item[1]) || 1,
            unitPrice: Number(item[2]) || 0,
            selectedSize: item[3] ? { name: item[3] } : null,
            customizations: Array.isArray(item[4]) ? item[4].map(name => ({ name })) : []
          }))
        };
      }

      if (!data || !data.id || !Array.isArray(data.i)) return null;

      return {
        orderId: data.id,
        date: data.d || "",
        type: data.t || "Delivery",
        paymentMethod: data.pm || "Cash on Delivery (LKR)",
        customer: {
          name: data.c?.n || "Guest",
          phone: data.c?.p || "-",
          address: data.c?.a || "-"
        },
        items: data.i.map(item => ({
          name: item.n,
          quantity: Number(item.q) || 1,
          unitPrice: Number(item.u) || 0,
          selectedSize: item.s ? { name: item.s } : null,
          customizations: (item.x || []).map(name => ({ name }))
        })),
        subtotal: Number(data.sub) || 0,
        discount: Number(data.dis) || 0,
        couponCode: data.cc || "",
        deliveryFee: Number(data.del) || 0,
        tax: Number(data.tax) || 0,
        total: Number(data.tot) || 0
      };
    } catch (e) {
      return null;
    }
  }
};
