/**
 * FOODORA Admin - Food & Category Management Script
 * Handles CRUD for food items, categories, real-time search, filters, stock toggle, and pagination.
 */

let currentPage = 1;
const limit = 10;
let categoriesList = [];

document.addEventListener('DOMContentLoaded', async () => {
  if (!checkAuth()) return;

  // Check URL query parameters (e.g., ?stock=0 from dashboard alert)
  const params = new URLSearchParams(window.location.search);
  if (params.has('stock')) {
    const stockVal = params.get('stock');
    document.getElementById('food-stock-filter').value = stockVal;
  }

  setupEventListeners();
  await loadCategories();
  await loadFoods(1);
});

function setupEventListeners() {
  // Search input with debounce
  let debounceTimeout;
  const searchInput = document.getElementById('food-search-input');
  searchInput.addEventListener('input', (e) => {
    clearTimeout(debounceTimeout);
    debounceTimeout = setTimeout(() => {
      loadFoods(1);
    }, 300);
  });

  // Filters
  document.getElementById('food-category-filter').addEventListener('change', () => loadFoods(1));
  document.getElementById('food-stock-filter').addEventListener('change', () => loadFoods(1));
  document.getElementById('food-sort-filter').addEventListener('change', () => loadFoods(1));

  // Food Form
  document.getElementById('food-form').addEventListener('submit', handleFoodFormSubmit);

  // Image upload picker
  initFoodImageUpload();

  // Stock checkbox label toggle in modal
  const stockCheckbox = document.getElementById('food-stock-checkbox');
  const stockLabel = document.getElementById('food-stock-label');
  stockCheckbox.addEventListener('change', () => {
    if (stockCheckbox.checked) {
      stockLabel.textContent = 'In Stock';
      stockLabel.style.color = 'var(--success)';
    } else {
      stockLabel.textContent = 'Out of Stock';
      stockLabel.style.color = 'var(--danger)';
    }
  });

  // Category Form
  document.getElementById('category-form').addEventListener('submit', handleCategoryFormSubmit);
}

function resetFoodFilters() {
  document.getElementById('food-search-input').value = '';
  document.getElementById('food-category-filter').value = 'all';
  document.getElementById('food-stock-filter').value = 'all';
  document.getElementById('food-sort-filter').value = 'newest';
  loadFoods(1);
}

/**
 * Load Categories for dropdowns
 */
async function loadCategories() {
  try {
    const res = await fetchApi('/categories');
    if (res.success) {
      categoriesList = res.categories || [];
      populateCategoryDropdowns();
    }
  } catch (err) {
    showToast('Failed to load menu categories.', 'error');
  }
}

function populateCategoryDropdowns() {
  const filterSelect = document.getElementById('food-category-filter');
  const formSelect = document.getElementById('food-category-select');

  // Preserve selected filter value
  const curFilter = filterSelect.value;

  filterSelect.innerHTML = '<option value="all">All Categories</option>' +
    categoriesList.map(c => `<option value="${c.id}">${c.name}</option>`).join('');
  filterSelect.value = curFilter;

  formSelect.innerHTML = '<option value="">-- Select Category --</option>' +
    categoriesList.map(c => `<option value="${c.id}">${c.name}</option>`).join('');
}

/**
 * Load Foods Table
 */
async function loadFoods(page = 1) {
  currentPage = page;
  const tbody = document.getElementById('foods-table-body');
  tbody.innerHTML = `<tr><td colspan="7" style="text-align:center; padding:32px; color:var(--text-muted);">Loading dishes...</td></tr>`;

  const search = document.getElementById('food-search-input').value.trim();
  const categoryId = document.getElementById('food-category-filter').value;
  const isAvailable = document.getElementById('food-stock-filter').value;
  const sort = document.getElementById('food-sort-filter').value;

  let queryUrl = `/foods?page=${page}&limit=${limit}`;
  if (search) queryUrl += `&search=${encodeURIComponent(search)}`;
  if (categoryId !== 'all') queryUrl += `&category_id=${encodeURIComponent(categoryId)}`;
  if (isAvailable !== 'all') queryUrl += `&is_available=${encodeURIComponent(isAvailable)}`;
  if (sort) queryUrl += `&sort=${encodeURIComponent(sort)}`;

  try {
    const res = await fetchApi(queryUrl);
    if (!res.success) throw new Error(res.message);

    renderFoodsTable(res.data);
    const paginationEl = document.getElementById('foods-pagination');
    paginationEl.innerHTML = renderPagination(res.pagination, 'loadFoods');
  } catch (err) {
    tbody.innerHTML = `<tr><td colspan="7" style="text-align:center; padding:32px; color:var(--danger);">Failed to load food items.</td></tr>`;
    showToast('Could not load food items.', 'error');
  }
}

function renderFoodsTable(foods) {
  const tbody = document.getElementById('foods-table-body');
  if (!tbody) return;

  if (foods.length === 0) {
    tbody.innerHTML = `<tr><td colspan="7" style="text-align:center; padding:32px; color:var(--text-muted);">No food items found matching criteria.</td></tr>`;
    return;
  }

  tbody.innerHTML = foods.map(item => {
    const isStocked = item.is_available === 1;
    return `
      <tr>
        <td>
          <div class="food-thumb">
            ${item.image_url
              ? `<img src="${escapeHtml(item.image_url)}" alt="${escapeHtml(item.name)}" loading="lazy" onerror="this.parentElement.textContent='🍲';">`
              : '🍲'}
          </div>
        </td>
        <td>
          <div style="font-weight:700; color:var(--text-main);">${escapeHtml(item.name)}</div>
          <div style="font-size:12px; color:var(--text-muted); max-width:320px; white-space:nowrap; overflow:hidden; text-overflow:ellipsis;">
            ${escapeHtml(item.description || 'No description')}
          </div>
        </td>
        <td>
          <span style="display:inline-block; padding:3px 8px; border-radius:6px; background:#f1f5f9; font-size:12px; font-weight:600; color:#334155;">
            ${escapeHtml(item.category_name || 'General')}
          </span>
        </td>
        <td><strong>${formatLKR(item.price)}</strong></td>
        <td style="color:var(--text-muted); font-size:12px;">${item.prep_time || '20 mins'}</td>
        <td>
          <div style="display:flex; align-items:center; gap:8px;">
            <label class="switch">
              <input type="checkbox" ${isStocked ? 'checked' : ''} onchange="toggleFoodStock(${item.id})">
              <span class="slider"></span>
            </label>
            <span style="font-size:11px; font-weight:700; color:${isStocked ? 'var(--success)' : 'var(--danger)'};">
              ${isStocked ? 'In Stock' : 'Out'}
            </span>
          </div>
        </td>
        <td style="text-align:right;">
          <div style="display:inline-flex; gap:6px;">
            <button onclick="openEditFoodModal(${item.id})" class="btn btn-secondary btn-sm" title="Edit Item">
              Edit
            </button>
            <button onclick="confirmDeleteFood(${item.id}, '${escapeHtml(item.name)}')" class="btn btn-secondary btn-sm" style="color:var(--danger);" title="Delete Item">
              Delete
            </button>
          </div>
        </td>
      </tr>
    `;
  }).join('');
}

/**
 * Toggle Food Stock Availability
 */
async function toggleFoodStock(foodId) {
  try {
    const res = await fetchApi(`/foods/${foodId}/toggle-stock`, { method: 'PATCH' });
    if (res.success) {
      showToast(res.message, 'success');
      loadFoods(currentPage);
    }
  } catch (err) {
    showToast('Failed to update stock status.', 'error');
    loadFoods(currentPage);
  }
}

/**
 * Add / Edit Food Modal Logic
 */
function openAddFoodModal() {
  document.getElementById('food-modal-title').textContent = 'Add New Food Item';
  document.getElementById('food-id').value = '';
  document.getElementById('food-name').value = '';
  document.getElementById('food-price').value = '';
  document.getElementById('food-category-select').value = '';
  document.getElementById('food-description').value = '';
  document.getElementById('food-preptime').value = '20-25 mins';
  resetFoodImagePicker();
  
  const stockCheckbox = document.getElementById('food-stock-checkbox');
  stockCheckbox.checked = true;
  document.getElementById('food-stock-label').textContent = 'In Stock';
  document.getElementById('food-stock-label').style.color = 'var(--success)';

  document.getElementById('food-modal-overlay').classList.add('open');
}

async function openEditFoodModal(id) {
  try {
    const res = await fetchApi(`/foods/${id}`);
    if (!res.success) return;

    const food = res.food;
    document.getElementById('food-modal-title').textContent = `Edit "${food.name}"`;
    document.getElementById('food-id').value = food.id;
    document.getElementById('food-name').value = food.name;
    document.getElementById('food-price').value = food.price;
    document.getElementById('food-category-select').value = food.category_id;
    document.getElementById('food-description').value = food.description || '';
    document.getElementById('food-preptime').value = food.prep_time || '20-25 mins';
    setFoodImageValue(food.image_url || '');

    const stockCheckbox = document.getElementById('food-stock-checkbox');
    stockCheckbox.checked = food.is_available === 1;
    const stockLabel = document.getElementById('food-stock-label');
    stockLabel.textContent = food.is_available === 1 ? 'In Stock' : 'Out of Stock';
    stockLabel.style.color = food.is_available === 1 ? 'var(--success)' : 'var(--danger)';

    document.getElementById('food-modal-overlay').classList.add('open');
  } catch (err) {
    showToast('Failed to retrieve food details for editing.', 'error');
  }
}

function closeFoodModal() {
  document.getElementById('food-modal-overlay').classList.remove('open');
}

async function handleFoodFormSubmit(e) {
  e.preventDefault();
  const submitBtn = document.getElementById('food-submit-btn');
  submitBtn.disabled = true;

  const id = document.getElementById('food-id').value;
  const name = document.getElementById('food-name').value.trim();
  const price = parseFloat(document.getElementById('food-price').value);
  const category_id = parseInt(document.getElementById('food-category-select').value);
  const is_available = document.getElementById('food-stock-checkbox').checked ? 1 : 0;
  const description = document.getElementById('food-description').value.trim();
  const prep_time = document.getElementById('food-preptime').value.trim();
  const image_url = document.getElementById('food-image-url').value.trim();

  const payload = { name, price, category_id, is_available, description, prep_time, image_url };
  const method = id ? 'PUT' : 'POST';
  const url = id ? `/foods/${id}` : '/foods';

  try {
    const res = await fetchApi(url, {
      method,
      body: JSON.stringify(payload)
    });

    if (res.success) {
      showToast(res.message, 'success');
      closeFoodModal();
      loadFoods(currentPage);
    } else {
      showToast(res.message || 'Error saving food item', 'error');
    }
  } catch (err) {
    showToast('Failed to save food item.', 'error');
  } finally {
    submitBtn.disabled = false;
  }
}

/**
 * Image Upload Picker
 * Lets admins choose a dish image from their device instead of typing a URL.
 * The file is resized/compressed in the browser and stored as a data URL in the
 * existing image_url field, so no extra backend upload service is required.
 */
const FOOD_IMAGE_MAX_BYTES = 5 * 1024 * 1024;
const FOOD_IMAGE_MAX_DIMENSION = 1000;
const FOOD_IMAGE_QUALITY = 0.85;

function initFoodImageUpload() {
  const dropzone = document.getElementById('food-image-dropzone');
  const fileInput = document.getElementById('food-image-file');
  const changeBtn = document.getElementById('food-image-change-btn');
  const removeBtn = document.getElementById('food-image-remove-btn');
  const urlToggle = document.getElementById('food-image-url-toggle');
  const urlWrap = document.getElementById('food-image-url-wrap');
  const urlInput = document.getElementById('food-image-url-input');

  if (!dropzone || !fileInput) return;

  const openPicker = () => fileInput.click();

  dropzone.addEventListener('click', (e) => {
    if (e.target.closest('.image-upload-actions')) return;
    openPicker();
  });

  dropzone.addEventListener('keydown', (e) => {
    if (e.key === 'Enter' || e.key === ' ') {
      e.preventDefault();
      openPicker();
    }
  });

  fileInput.addEventListener('change', () => {
    const file = fileInput.files && fileInput.files[0];
    if (file) handleFoodImageFile(file);
    fileInput.value = '';
  });

  ['dragenter', 'dragover'].forEach((evt) => {
    dropzone.addEventListener(evt, (e) => {
      e.preventDefault();
      dropzone.classList.add('dragover');
    });
  });

  ['dragleave', 'drop'].forEach((evt) => {
    dropzone.addEventListener(evt, (e) => {
      e.preventDefault();
      dropzone.classList.remove('dragover');
    });
  });

  dropzone.addEventListener('drop', (e) => {
    const file = e.dataTransfer && e.dataTransfer.files && e.dataTransfer.files[0];
    if (file) handleFoodImageFile(file);
  });

  changeBtn.addEventListener('click', (e) => {
    e.stopPropagation();
    openPicker();
  });

  removeBtn.addEventListener('click', (e) => {
    e.stopPropagation();
    setFoodImageValue('');
    showToast('Image removed. Save the item to apply the change.', 'info');
  });

  urlToggle.addEventListener('click', () => {
    const isHidden = urlWrap.style.display === 'none' || !urlWrap.style.display;
    urlWrap.style.display = isHidden ? 'block' : 'none';
    urlToggle.textContent = isHidden ? 'Hide image URL field' : 'Or paste an image URL instead';
    if (isHidden) urlInput.focus();
  });

  urlInput.addEventListener('input', () => {
    const url = urlInput.value.trim();
    if (url) {
      setFoodImageValue(url, { name: getFileNameFromUrl(url), sizeLabel: 'Image URL' });
    } else {
      setFoodImageValue('');
    }
  });
}

function resetFoodImagePicker() {
  setFoodImageValue('');
  const urlWrap = document.getElementById('food-image-url-wrap');
  const urlToggle = document.getElementById('food-image-url-toggle');
  if (urlWrap) urlWrap.style.display = 'none';
  if (urlToggle) urlToggle.textContent = 'Or paste an image URL instead';
}

function setFoodImageValue(value, meta = {}) {
  const hidden = document.getElementById('food-image-url');
  const urlInput = document.getElementById('food-image-url-input');
  const preview = document.getElementById('food-image-preview');
  const previewWrap = document.getElementById('food-image-preview-wrap');
  const empty = document.getElementById('food-image-empty');
  if (!hidden || !preview || !previewWrap || !empty) return;

  value = (value || '').trim();
  hidden.value = value;

  if (!value) {
    preview.removeAttribute('src');
    previewWrap.style.display = 'none';
    empty.style.display = 'flex';
    if (urlInput) urlInput.value = '';
    document.getElementById('food-image-filename').textContent = 'Selected image';
    document.getElementById('food-image-filesize').textContent = '';
    return;
  }

  const isDataUrl = value.startsWith('data:');
  if (urlInput && !isDataUrl && urlInput.value !== value) urlInput.value = value;

  preview.src = value;
  document.getElementById('food-image-filename').textContent =
    meta.name || (isDataUrl ? 'Uploaded image' : getFileNameFromUrl(value));
  document.getElementById('food-image-filesize').textContent =
    meta.sizeLabel || (isDataUrl ? 'Ready to save' : 'Image URL');
  empty.style.display = 'none';
  previewWrap.style.display = 'flex';
}

async function handleFoodImageFile(file) {
  if (!file) return;

  if (!file.type || !file.type.startsWith('image/')) {
    showToast('Please choose an image file (JPG, PNG, WEBP or GIF).', 'error');
    return;
  }

  if (file.size > FOOD_IMAGE_MAX_BYTES) {
    showToast('That image is too large. Please choose a file under 5MB.', 'error');
    return;
  }

  try {
    const dataUrl = await compressFoodImage(file);
    const base64Length = dataUrl.indexOf(',') > -1 ? dataUrl.length - dataUrl.indexOf(',') - 1 : dataUrl.length;
    const approxBytes = Math.round(base64Length * 0.75);
    setFoodImageValue(dataUrl, {
      name: file.name,
      sizeLabel: `${formatFileSize(file.size)} → ${formatFileSize(approxBytes)} saved`
    });
    showToast('Image ready. Click "Save Food Item" to store it.', 'success');
  } catch (err) {
    showToast('Could not read that image. Please try another file.', 'error');
  }
}

function compressFoodImage(file) {
  return new Promise((resolve, reject) => {
    const reader = new FileReader();
    reader.onerror = () => reject(new Error('Unable to read file'));

    reader.onload = () => {
      const raw = String(reader.result || '');

      // Keep SVGs as-is so logos and simple graphics stay crisp.
      if (file.type === 'image/svg+xml') {
        resolve(raw);
        return;
      }

      const img = new Image();
      img.onerror = () => reject(new Error('Unable to decode image'));
      img.onload = () => {
        try {
          const scale = Math.min(1, FOOD_IMAGE_MAX_DIMENSION / Math.max(img.width, img.height));
          const width = Math.max(1, Math.round(img.width * scale));
          const height = Math.max(1, Math.round(img.height * scale));

          const canvas = document.createElement('canvas');
          canvas.width = width;
          canvas.height = height;

          const ctx = canvas.getContext('2d');
          ctx.fillStyle = '#ffffff';
          ctx.fillRect(0, 0, width, height);
          ctx.drawImage(img, 0, 0, width, height);

          resolve(canvas.toDataURL('image/jpeg', FOOD_IMAGE_QUALITY));
        } catch (err) {
          reject(err);
        }
      };
      img.src = raw;
    };

    reader.readAsDataURL(file);
  });
}

function getFileNameFromUrl(url) {
  try {
    const clean = url.split('?')[0].split('#')[0];
    return decodeURIComponent(clean.split('/').pop() || '') || 'Image URL';
  } catch (e) {
    return 'Image URL';
  }
}

function formatFileSize(bytes) {
  if (!bytes && bytes !== 0) return '';
  if (bytes < 1024) return `${bytes} B`;
  if (bytes < 1024 * 1024) return `${(bytes / 1024).toFixed(1)} KB`;
  return `${(bytes / (1024 * 1024)).toFixed(1)} MB`;
}

function confirmDeleteFood(id, name) {
  showConfirmModal({
    title: 'Delete Food Item',
    message: `Are you sure you want to permanently delete <strong>"${name}"</strong>? This will remove it from the menu.`,
    confirmText: 'Delete Item',
    confirmStyle: 'btn-danger',
    onConfirm: async () => {
      try {
        const res = await fetchApi(`/foods/${id}`, { method: 'DELETE' });
        if (res.success) {
          showToast(res.message, 'success');
          loadFoods(currentPage);
        } else {
          showToast(res.message || 'Failed to delete food item', 'error');
        }
      } catch (err) {
        showToast('Error deleting item.', 'error');
      }
    }
  });
}

/**
 * Category Management Modal
 */
function openCategoryModal() {
  renderCategoryTable();
  document.getElementById('category-modal-overlay').classList.add('open');
}

function closeCategoryModal() {
  document.getElementById('category-modal-overlay').classList.remove('open');
}

function renderCategoryTable() {
  const tbody = document.getElementById('categories-table-body');
  if (categoriesList.length === 0) {
    tbody.innerHTML = `<tr><td colspan="4" style="text-align:center; padding:16px;">No categories found.</td></tr>`;
    return;
  }

  tbody.innerHTML = categoriesList.map(c => `
    <tr>
      <td><strong>${c.display_order || 0}</strong></td>
      <td>
        <div style="font-weight:700;">${escapeHtml(c.name)}</div>
        <div style="font-size:11px; color:var(--text-muted);">${escapeHtml(c.description || '')}</div>
      </td>
      <td>
        <span style="font-weight:700; color:var(--primary);">${c.item_count || 0} dishes</span>
      </td>
      <td style="text-align:right;">
        <button onclick="editCategory(${c.id})" class="btn btn-secondary btn-sm" style="margin-right:4px;">Edit</button>
        <button onclick="confirmDeleteCategory(${c.id}, '${escapeHtml(c.name)}', ${c.item_count || 0})" class="btn btn-secondary btn-sm" style="color:var(--danger);">Delete</button>
      </td>
    </tr>
  `).join('');
}

function editCategory(id) {
  const cat = categoriesList.find(c => c.id === id);
  if (!cat) return;

  document.getElementById('category-form-heading').textContent = `Edit Category: "${cat.name}"`;
  document.getElementById('category-id').value = cat.id;
  document.getElementById('cat-name').value = cat.name;
  document.getElementById('cat-order').value = cat.display_order || 0;
  document.getElementById('cat-desc').value = cat.description || '';
  document.getElementById('cat-cancel-edit-btn').style.display = 'inline-block';
  document.getElementById('cat-submit-btn').textContent = 'Update Category';
}

function cancelCategoryEdit() {
  document.getElementById('category-form-heading').textContent = 'Add New Category';
  document.getElementById('category-id').value = '';
  document.getElementById('cat-name').value = '';
  document.getElementById('cat-order').value = 0;
  document.getElementById('cat-desc').value = '';
  document.getElementById('cat-cancel-edit-btn').style.display = 'none';
  document.getElementById('cat-submit-btn').textContent = '+ Save Category';
}

async function handleCategoryFormSubmit(e) {
  e.preventDefault();
  const id = document.getElementById('category-id').value;
  const name = document.getElementById('cat-name').value.trim();
  const display_order = parseInt(document.getElementById('cat-order').value) || 0;
  const description = document.getElementById('cat-desc').value.trim();

  const payload = { name, display_order, description };
  const method = id ? 'PUT' : 'POST';
  const url = id ? `/categories/${id}` : '/categories';

  try {
    const res = await fetchApi(url, {
      method,
      body: JSON.stringify(payload)
    });

    if (res.success) {
      showToast(res.message, 'success');
      cancelCategoryEdit();
      await loadCategories();
      renderCategoryTable();
    } else {
      showToast(res.message || 'Error saving category.', 'error');
    }
  } catch (err) {
    showToast('Failed to save category.', 'error');
  }
}

function confirmDeleteCategory(id, name, itemCount) {
  if (itemCount > 0) {
    showToast(`Cannot delete "${name}" because it contains ${itemCount} food items. Reassign those items first.`, 'error', 4500);
    return;
  }

  showConfirmModal({
    title: 'Delete Category',
    message: `Are you sure you want to delete category <strong>"${name}"</strong>?`,
    confirmText: 'Delete Category',
    confirmStyle: 'btn-danger',
    onConfirm: async () => {
      try {
        const res = await fetchApi(`/categories/${id}`, { method: 'DELETE' });
        if (res.success) {
          showToast(res.message, 'success');
          await loadCategories();
          renderCategoryTable();
        } else {
          showToast(res.message || 'Failed to delete category.', 'error');
        }
      } catch (err) {
        showToast('Error deleting category.', 'error');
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
