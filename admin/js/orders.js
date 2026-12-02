/**
 * FOODORA Admin - Order Management Script
 * Handles order listing, filtering by status, date, customer, lifecycle transitions, and cancellations.
 */

let currentPage = 1;
const limit = 10;
let currentStatusFilter = 'all';
let currentActiveOrder = null;

document.addEventListener('DOMContentLoaded', async () => {
  if (!checkAuth()) return;

  setupEventListeners();

  // If URL has an ?id= parameter (from dashboard Inspect button), open details modal directly
  const params = new URLSearchParams(window.location.search);
  if (params.has('id')) {
    const orderId = params.get('id');
    await loadOrders(1);
    await openOrderDetailsModal(orderId);
  } else {
    await loadOrders(1);
  }
});

function setupEventListeners() {
  // Search input with debounce
  let debounceTimeout;
  const searchInput = document.getElementById('order-search-input');
  searchInput.addEventListener('input', () => {
    clearTimeout(debounceTimeout);
    debounceTimeout = setTimeout(() => {
      loadOrders(1);
    }, 300);
  });
}

function setStatusTab(status) {
  currentStatusFilter = status;

  // Update tabs UI
  const tabs = document.querySelectorAll('.status-tab');
  tabs.forEach(tab => {
    if (tab.textContent.toLowerCase().includes(status.replace(/_/g, ' '))) {
      tab.classList.add('active');
    } else {
      tab.classList.remove('active');
    }
  });

  loadOrders(1);
}

function applyDateFilter() {
  loadOrders(1);
}

function resetOrderFilters() {
  document.getElementById('order-search-input').value = '';
  document.getElementById('order-date-from').value = '';
  document.getElementById('order-date-to').value = '';
  setStatusTab('all');
}

/**
 * Load Orders Table
 */
async function loadOrders(page = 1) {
  currentPage = page;
  const tbody = document.getElementById('orders-table-body');
  tbody.innerHTML = `<tr><td colspan="8" style="text-align:center; padding:32px; color:var(--text-muted);">Loading orders...</td></tr>`;

  const search = document.getElementById('order-search-input').value.trim();
  const dateFrom = document.getElementById('order-date-from').value;
  const dateTo = document.getElementById('order-date-to').value;

  let queryUrl = `/orders?page=${page}&limit=${limit}`;
  if (currentStatusFilter !== 'all') queryUrl += `&status=${encodeURIComponent(currentStatusFilter)}`;
  if (search) queryUrl += `&search=${encodeURIComponent(search)}`;
  if (dateFrom) queryUrl += `&date_from=${encodeURIComponent(dateFrom)}`;
  if (dateTo) queryUrl += `&date_to=${encodeURIComponent(dateTo)}`;

  try {
    const res = await fetchApi(queryUrl);
    if (!res.success) throw new Error(res.message);

    renderOrdersTable(res.data);
    const paginationEl = document.getElementById('orders-pagination');
    paginationEl.innerHTML = renderPagination(res.pagination, 'loadOrders');
  } catch (err) {
    tbody.innerHTML = `<tr><td colspan="8" style="text-align:center; padding:32px; color:var(--danger);">Failed to load orders.</td></tr>`;
    showToast('Could not load orders list.', 'error');
  }
}

function renderOrdersTable(orders) {
  const tbody = document.getElementById('orders-table-body');
  if (!tbody) return;

  if (orders.length === 0) {
    tbody.innerHTML = `<tr><td colspan="8" style="text-align:center; padding:32px; color:var(--text-muted);">No orders found matching filters.</td></tr>`;
    return;
  }

  tbody.innerHTML = orders.map(ord => {
    return `
      <tr>
        <td><strong>${ord.order_number}</strong></td>
        <td>
          <div style="font-weight:700; color:var(--text-main);">${escapeHtml(ord.customer_name)}</div>
          <div style="font-size:11px; color:var(--text-muted);">${escapeHtml(ord.customer_phone || ord.customer_email)}</div>
        </td>
        <td><span style="text-transform:capitalize;">${ord.order_type}</span></td>
        <td><strong>${ord.item_count || 1}</strong> items</td>
        <td><strong>${formatLKR(ord.total_amount)}</strong></td>
        <td>
          <select class="status-select-inline" onchange="handleInlineStatusChange(${ord.id}, this.value)">
            <option value="pending" ${ord.status === 'pending' ? 'selected' : ''}>Pending</option>
            <option value="preparing" ${ord.status === 'preparing' ? 'selected' : ''}>Preparing</option>
            <option value="out_for_delivery" ${ord.status === 'out_for_delivery' ? 'selected' : ''}>Out for Delivery</option>
            <option value="delivered" ${ord.status === 'delivered' ? 'selected' : ''}>Delivered</option>
            <option value="cancelled" ${ord.status === 'cancelled' ? 'selected' : ''}>Cancelled</option>
          </select>
        </td>
        <td style="color:var(--text-muted); font-size:12px;">${formatDate(ord.created_at)}</td>
        <td style="text-align:right;">
          <div style="display:inline-flex; gap:6px;">
            <button onclick="openOrderDetailsModal(${ord.id})" class="btn btn-secondary btn-sm" title="View Full Order Details">
              Details
            </button>
            ${ord.status !== 'cancelled' && ord.status !== 'delivered' ? `
              <button onclick="confirmCancelOrder(${ord.id}, '${ord.order_number}')" class="btn btn-secondary btn-sm" style="color:var(--danger);" title="Cancel Order">
                Cancel
              </button>
            ` : ''}
          </div>
        </td>
      </tr>
    `;
  }).join('');
}

/**
 * Handle Inline Status Select Change
 */
async function handleInlineStatusChange(orderId, newStatus) {
  try {
    const res = await fetchApi(`/orders/${orderId}/status`, {
      method: 'PATCH',
      body: JSON.stringify({ status: newStatus })
    });

    if (res.success) {
      showToast(res.message, 'success');
      loadOrders(currentPage);
    } else {
      showToast(res.message || 'Status update failed.', 'error');
      loadOrders(currentPage);
    }
  } catch (err) {
    showToast('Failed to update status.', 'error');
    loadOrders(currentPage);
  }
}

/**
 * Full Order Details Modal
 */
async function openOrderDetailsModal(orderId) {
  try {
    const res = await fetchApi(`/orders/${orderId}`);
    if (!res.success) return;

    currentActiveOrder = res.order;
    const ord = currentActiveOrder;

    document.getElementById('modal-order-number').textContent = `Order ${ord.order_number}`;
    document.getElementById('modal-order-date').textContent = `Placed on ${formatDate(ord.created_at)}`;

    const statusBadge = document.getElementById('modal-order-status-badge');
    statusBadge.className = `badge badge-${ord.status}`;
    statusBadge.textContent = ord.status.replace(/_/g, ' ');

    // Customer info
    document.getElementById('modal-customer-name').textContent = ord.customer_name;
    document.getElementById('modal-customer-phone').textContent = ord.customer_phone;
    document.getElementById('modal-customer-email').textContent = ord.customer_email;
    document.getElementById('modal-order-type').textContent = `${ord.order_type} Order`;
    document.getElementById('modal-delivery-address').textContent = ord.delivery_address || 'No delivery address provided.';
    document.getElementById('modal-payment-method').textContent = ord.payment_method;

    // Special notes
    const notesContainer = document.getElementById('modal-notes-container');
    if (ord.special_notes) {
      notesContainer.style.display = 'block';
      document.getElementById('modal-special-notes').textContent = ord.special_notes;
    } else {
      notesContainer.style.display = 'none';
    }

    // Line items
    const itemsTbody = document.getElementById('modal-order-items-tbody');
    itemsTbody.innerHTML = (ord.items || []).map(item => `
      <tr>
        <td>
          <div style="font-weight:700;">${escapeHtml(item.item_name)}</div>
          ${item.customizations ? `<div style="font-size:11px; color:var(--text-muted);">${escapeHtml(item.customizations)}</div>` : ''}
        </td>
        <td>${formatLKR(item.unit_price)}</td>
        <td style="text-align:center;"><strong>x${item.quantity}</strong></td>
        <td style="text-align:right;"><strong>${formatLKR(item.total_price)}</strong></td>
      </tr>
    `).join('');

    // Financial breakdown
    document.getElementById('modal-subtotal').textContent = formatLKR(ord.subtotal);
    document.getElementById('modal-discount').textContent = `-${formatLKR(ord.discount)}`;
    document.getElementById('modal-delivery-fee').textContent = formatLKR(ord.delivery_fee);
    document.getElementById('modal-tax').textContent = formatLKR(ord.tax);
    document.getElementById('modal-grand-total').textContent = formatLKR(ord.total_amount);

    // Render lifecycle button actions
    renderModalLifecycleActions(ord);

    // Cancel button visibility
    const cancelBtn = document.getElementById('modal-cancel-order-btn');
    if (ord.status === 'delivered' || ord.status === 'cancelled') {
      cancelBtn.style.display = 'none';
    } else {
      cancelBtn.style.display = 'inline-block';
    }

    document.getElementById('order-details-modal-overlay').classList.add('open');
  } catch (err) {
    showToast('Failed to load order details.', 'error');
  }
}

function renderModalLifecycleActions(ord) {
  const container = document.getElementById('modal-lifecycle-actions');
  let buttonsHtml = '';

  if (ord.status === 'pending') {
    buttonsHtml += `
      <button class="btn btn-primary btn-sm" onclick="transitionOrderStatus(${ord.id}, 'preparing')">
        ✓ Accept & Mark Preparing
      </button>
    `;
  } else if (ord.status === 'preparing') {
    buttonsHtml += `
      <button class="btn btn-primary btn-sm" onclick="transitionOrderStatus(${ord.id}, 'out_for_delivery')">
        🚚 Dispatch / Out for Delivery
      </button>
    `;
  } else if (ord.status === 'out_for_delivery') {
    buttonsHtml += `
      <button class="btn btn-primary btn-sm" style="background:var(--success);" onclick="transitionOrderStatus(${ord.id}, 'delivered')">
        ★ Mark Completed & Delivered
      </button>
    `;
  } else if (ord.status === 'delivered') {
    buttonsHtml = `<span style="font-size:12px; color:var(--success); font-weight:600;">✓ This order has been successfully delivered and closed.</span>`;
  } else if (ord.status === 'cancelled') {
    buttonsHtml = `<span style="font-size:12px; color:var(--danger); font-weight:600;">✕ This order was cancelled.</span>`;
  }

  container.innerHTML = buttonsHtml;
}

async function transitionOrderStatus(orderId, newStatus) {
  try {
    const res = await fetchApi(`/orders/${orderId}/status`, {
      method: 'PATCH',
      body: JSON.stringify({ status: newStatus })
    });

    if (res.success) {
      showToast(res.message, 'success');
      await openOrderDetailsModal(orderId);
      loadOrders(currentPage);
    } else {
      showToast(res.message || 'Status transition failed.', 'error');
    }
  } catch (err) {
    showToast('Failed to update status.', 'error');
  }
}

function closeOrderDetailsModal() {
  document.getElementById('order-details-modal-overlay').classList.remove('open');
}

function handleModalCancelOrder() {
  if (!currentActiveOrder) return;
  confirmCancelOrder(currentActiveOrder.id, currentActiveOrder.order_number, () => {
    closeOrderDetailsModal();
  });
}

function confirmCancelOrder(orderId, orderNumber, callback) {
  showConfirmModal({
    title: 'Cancel Customer Order',
    message: `Are you sure you want to cancel order <strong>${orderNumber}</strong>?`,
    confirmText: 'Cancel Order',
    confirmStyle: 'btn-danger',
    onConfirm: async () => {
      try {
        const res = await fetchApi(`/orders/${orderId}/cancel`, { method: 'PATCH' });
        if (res.success) {
          showToast(res.message, 'success');
          loadOrders(currentPage);
          if (typeof callback === 'function') callback();
        } else {
          showToast(res.message || 'Failed to cancel order.', 'error');
        }
      } catch (err) {
        showToast('Error cancelling order.', 'error');
      }
    }
  });
}

function escapeHtml(str) {
  if (!str) return '';
  return String(str)
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;')
    .replace(/'/g, '&#039;');
}
