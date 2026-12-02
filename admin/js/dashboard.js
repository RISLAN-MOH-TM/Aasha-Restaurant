/**
 * FOODORA Admin - Dashboard Overview Script
 * Loads real-time system metrics, inventory alerts, status distribution, and recent orders.
 */

document.addEventListener('DOMContentLoaded', async () => {
  if (!checkAuth()) return;
  await loadDashboardMetrics();
});

async function loadDashboardMetrics() {
  try {
    const res = await fetchApi('/dashboard/metrics');
    if (!res.success) return;

    const data = res.data;

    // Stat Cards
    document.getElementById('stat-revenue').textContent = formatLKR(data.totalRevenue);
    document.getElementById('stat-total-orders').textContent = data.totalOrders;
    document.getElementById('stat-pending-orders').textContent = data.pendingOrders;
    document.getElementById('stat-active-users').textContent = data.activeUsers;

    // Out of stock alert
    const alertBox = document.getElementById('out-of-stock-alert');
    if (data.outOfStockFoods > 0) {
      alertBox.style.display = 'block';
      document.getElementById('out-of-stock-text').textContent = 
        `There are ${data.outOfStockFoods} menu item(s) currently marked Out of Stock.`;
    } else {
      alertBox.style.display = 'none';
    }

    // Status Pipeline Breakdown
    const b = data.statusBreakdown || {};
    document.getElementById('breakdown-pending').textContent = b.pending || 0;
    document.getElementById('breakdown-preparing').textContent = b.preparing || 0;
    document.getElementById('breakdown-out-for-delivery').textContent = b.out_for_delivery || 0;
    document.getElementById('breakdown-delivered').textContent = b.delivered || 0;
    document.getElementById('breakdown-cancelled').textContent = b.cancelled || 0;

    // Recent Orders Table
    renderRecentOrders(data.recentOrders || []);
  } catch (err) {
    showToast('Failed to load dashboard metrics. Check server status.', 'error');
  }
}

function renderRecentOrders(orders) {
  const tbody = document.getElementById('recent-orders-tbody');
  if (!tbody) return;

  if (orders.length === 0) {
    tbody.innerHTML = `<tr><td colspan="7" style="text-align:center; padding:24px; color:var(--text-muted);">No orders found.</td></tr>`;
    return;
  }

  tbody.innerHTML = orders.map(ord => `
    <tr>
      <td><strong>${ord.order_number}</strong></td>
      <td>
        <div><strong>${escapeHtml(ord.customer_name)}</strong></div>
        <div style="font-size:11px; color:var(--text-muted);">${ord.customer_phone || ''}</div>
      </td>
      <td><span style="text-transform:capitalize;">${ord.order_type}</span></td>
      <td><span class="badge badge-${ord.status}">${ord.status.replace(/_/g, ' ')}</span></td>
      <td><strong>${formatLKR(ord.total_amount)}</strong></td>
      <td style="color:var(--text-muted); font-size:12px;">${formatDate(ord.created_at)}</td>
      <td>
        <a href="orders.html?id=${ord.id}" class="btn btn-secondary btn-sm">Inspect</a>
      </td>
    </tr>
  `).join('');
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
