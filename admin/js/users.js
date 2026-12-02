/**
 * FOODORA Admin - User Management Script
 * Handles user listing, search/filter, role assignment, status toggle, details modal, and deletion.
 */

let currentPage = 1;
const limit = 10;

document.addEventListener('DOMContentLoaded', async () => {
  if (!checkAuth()) return;
  setupEventListeners();
  await loadUsers(1);
});

function setupEventListeners() {
  // Search with debounce
  let debounceTimeout;
  const searchInput = document.getElementById('user-search-input');
  searchInput.addEventListener('input', () => {
    clearTimeout(debounceTimeout);
    debounceTimeout = setTimeout(() => {
      loadUsers(1);
    }, 300);
  });

  // Filters
  document.getElementById('user-role-filter').addEventListener('change', () => loadUsers(1));
  document.getElementById('user-status-filter').addEventListener('change', () => loadUsers(1));

  // Edit User Form
  document.getElementById('edit-user-form').addEventListener('submit', handleEditUserSubmit);
}

function resetUserFilters() {
  document.getElementById('user-search-input').value = '';
  document.getElementById('user-role-filter').value = 'all';
  document.getElementById('user-status-filter').value = 'all';
  loadUsers(1);
}

/**
 * Load Users Table
 */
async function loadUsers(page = 1) {
  currentPage = page;
  const tbody = document.getElementById('users-table-body');
  tbody.innerHTML = `<tr><td colspan="7" style="text-align:center; padding:32px; color:var(--text-muted);">Loading users...</td></tr>`;

  const search = document.getElementById('user-search-input').value.trim();
  const role = document.getElementById('user-role-filter').value;
  const status = document.getElementById('user-status-filter').value;

  let queryUrl = `/users?page=${page}&limit=${limit}`;
  if (search) queryUrl += `&search=${encodeURIComponent(search)}`;
  if (role !== 'all') queryUrl += `&role=${encodeURIComponent(role)}`;
  if (status !== 'all') queryUrl += `&status=${encodeURIComponent(status)}`;

  try {
    const res = await fetchApi(queryUrl);
    if (!res.success) throw new Error(res.message);

    renderUsersTable(res.data);
    const paginationEl = document.getElementById('users-pagination');
    paginationEl.innerHTML = renderPagination(res.pagination, 'loadUsers');
  } catch (err) {
    tbody.innerHTML = `<tr><td colspan="7" style="text-align:center; padding:32px; color:var(--danger);">Failed to load users.</td></tr>`;
    showToast('Could not load users list.', 'error');
  }
}

function renderUsersTable(users) {
  const tbody = document.getElementById('users-table-body');
  if (!tbody) return;

  if (users.length === 0) {
    tbody.innerHTML = `<tr><td colspan="7" style="text-align:center; padding:32px; color:var(--text-muted);">No user accounts found matching criteria.</td></tr>`;
    return;
  }

  tbody.innerHTML = users.map(u => {
    const isActive = u.status === 'active';
    const firstLetter = (u.full_name || u.username || 'U').charAt(0).toUpperCase();

    return `
      <tr>
        <td>
          <div style="display:flex; align-items:center; gap:10px;">
            <div style="width:36px; height:36px; border-radius:50%; background:${u.role === 'admin' ? '#7c3aed' : 'var(--primary)'}; color:white; display:flex; align-items:center; justify-content:center; font-weight:700; font-size:14px; flex-shrink:0;">
              ${firstLetter}
            </div>
            <div>
              <div style="font-weight:700; color:var(--text-main);">${escapeHtml(u.full_name)}</div>
              <div style="font-size:12px; color:var(--text-muted);">@${escapeHtml(u.username)}</div>
            </div>
          </div>
        </td>
        <td>
          <div style="color:var(--text-main); font-size:13px;">${escapeHtml(u.email)}</div>
          <div style="font-size:11px; color:var(--text-muted);">${escapeHtml(u.phone || 'No phone recorded')}</div>
        </td>
        <td><span class="badge badge-${u.role}">${u.role}</span></td>
        <td><span class="badge badge-${u.status}">${u.status}</span></td>
        <td><strong>${u.total_orders || 0}</strong> orders</td>
        <td><strong>${formatLKR(u.lifetime_spend || 0)}</strong></td>
        <td style="text-align:right;">
          <div style="display:inline-flex; gap:6px;">
            <button onclick="viewUserDetails(${u.id})" class="btn btn-secondary btn-sm" title="View Profile & Orders">
              Details
            </button>
            <button onclick="openEditUserModal(${u.id})" class="btn btn-secondary btn-sm" title="Edit Profile & Role">
              Edit
            </button>
            <button onclick="toggleUserStatus(${u.id})" class="btn btn-secondary btn-sm" title="${isActive ? 'Deactivate' : 'Activate'}">
              ${isActive ? 'Deactivate' : 'Activate'}
            </button>
            <button onclick="confirmDeleteUser(${u.id}, '${escapeHtml(u.username)}')" class="btn btn-secondary btn-sm" style="color:var(--danger);" title="Delete Account">
              Delete
            </button>
          </div>
        </td>
      </tr>
    `;
  }).join('');
}

/**
 * View User Details & Order History Modal
 */
async function viewUserDetails(userId) {
  try {
    const res = await fetchApi(`/users/${userId}`);
    if (!res.success) return;

    const user = res.user;
    const orders = res.orderHistory || [];

    document.getElementById('details-modal-title').textContent = `Account: ${user.full_name}`;
    document.getElementById('details-avatar').textContent = (user.full_name || 'U').charAt(0).toUpperCase();
    document.getElementById('details-name').textContent = user.full_name;
    document.getElementById('details-username').textContent = user.username;
    document.getElementById('details-email').textContent = user.email;
    document.getElementById('details-phone').textContent = user.phone || 'N/A';
    document.getElementById('details-joined').textContent = formatDate(user.created_at);

    const roleBadge = document.getElementById('details-role-badge');
    roleBadge.className = `badge badge-${user.role}`;
    roleBadge.textContent = user.role;

    const statusBadge = document.getElementById('details-status-badge');
    statusBadge.className = `badge badge-${user.status}`;
    statusBadge.textContent = user.status;

    document.getElementById('details-orders-count').textContent = `${orders.length} Total Orders`;

    // Render Order History Table
    const tbody = document.getElementById('details-orders-tbody');
    if (orders.length === 0) {
      tbody.innerHTML = `<tr><td colspan="5" style="text-align:center; padding:16px; color:var(--text-muted);">This customer has not placed any orders yet.</td></tr>`;
    } else {
      tbody.innerHTML = orders.map(ord => `
        <tr>
          <td><strong>${ord.order_number}</strong></td>
          <td><span style="text-transform:capitalize;">${ord.order_type}</span></td>
          <td><span class="badge badge-${ord.status}">${ord.status.replace(/_/g, ' ')}</span></td>
          <td><strong>${formatLKR(ord.total_amount)}</strong></td>
          <td style="color:var(--text-muted); font-size:12px;">${formatDate(ord.created_at)}</td>
        </tr>
      `).join('');
    }

    document.getElementById('user-details-modal-overlay').classList.add('open');
  } catch (err) {
    showToast('Failed to retrieve user profile.', 'error');
  }
}

function closeUserDetailsModal() {
  document.getElementById('user-details-modal-overlay').classList.remove('open');
}

/**
 * Edit User Modal Logic
 */
async function openEditUserModal(userId) {
  try {
    const res = await fetchApi(`/users/${userId}`);
    if (!res.success) return;

    const user = res.user;
    document.getElementById('edit-user-id').value = user.id;
    document.getElementById('edit-user-name').value = user.full_name;
    document.getElementById('edit-user-email').value = user.email;
    document.getElementById('edit-user-phone').value = user.phone || '';
    document.getElementById('edit-user-role').value = user.role;
    document.getElementById('edit-user-status').value = user.status;

    document.getElementById('edit-user-modal-overlay').classList.add('open');
  } catch (err) {
    showToast('Could not load user data.', 'error');
  }
}

function closeEditUserModal() {
  document.getElementById('edit-user-modal-overlay').classList.remove('open');
}

async function handleEditUserSubmit(e) {
  e.preventDefault();
  const submitBtn = document.getElementById('edit-user-submit-btn');
  submitBtn.disabled = true;

  const id = document.getElementById('edit-user-id').value;
  const full_name = document.getElementById('edit-user-name').value.trim();
  const email = document.getElementById('edit-user-email').value.trim();
  const phone = document.getElementById('edit-user-phone').value.trim();
  const role = document.getElementById('edit-user-role').value;
  const status = document.getElementById('edit-user-status').value;

  try {
    const res = await fetchApi(`/users/${id}`, {
      method: 'PUT',
      body: JSON.stringify({ full_name, email, phone, role, status })
    });

    if (res.success) {
      showToast(res.message, 'success');
      closeEditUserModal();
      loadUsers(currentPage);
    } else {
      showToast(res.message || 'Error updating user.', 'error');
    }
  } catch (err) {
    showToast('Failed to save user changes.', 'error');
  } finally {
    submitBtn.disabled = false;
  }
}

/**
 * Toggle Status
 */
async function toggleUserStatus(userId) {
  try {
    const res = await fetchApi(`/users/${userId}/toggle-status`, { method: 'PATCH' });
    if (res.success) {
      showToast(res.message, 'success');
      loadUsers(currentPage);
    } else {
      showToast(res.message || 'Error toggling user status', 'error');
    }
  } catch (err) {
    showToast('Failed to toggle status.', 'error');
  }
}

/**
 * Delete User
 */
function confirmDeleteUser(userId, username) {
  showConfirmModal({
    title: 'Delete User Account',
    message: `Are you sure you want to permanently delete account <strong>"@${username}"</strong>? This action cannot be undone.`,
    confirmText: 'Delete User',
    confirmStyle: 'btn-danger',
    onConfirm: async () => {
      try {
        const res = await fetchApi(`/users/${userId}`, { method: 'DELETE' });
        if (res.success) {
          showToast(res.message, 'success');
          loadUsers(currentPage);
        } else {
          showToast(res.message || 'Failed to delete user.', 'error');
        }
      } catch (err) {
        showToast('Error deleting user account.', 'error');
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
