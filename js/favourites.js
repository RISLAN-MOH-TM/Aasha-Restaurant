/**
 * FOODORA - Favourites Module
 * Toggles and manages favourite food IDs in LocalStorage.
 */

const Favourites = {
  getAll() {
    return FoodoraStorage.get("favourites", []);
  },

  isFavourite(productId) {
    const list = this.getAll();
    return list.includes(productId);
  },

  toggle(productId) {
    let list = this.getAll();
    let added = false;

    if (list.includes(productId)) {
      list = list.filter(id => id !== productId);
      showToast("Removed from favourites", "info");
      added = false;
    } else {
      list.push(productId);
      showToast("Added to your favourites!", "success");
      added = true;
    }

    FoodoraStorage.set("favourites", list);
    updateNavCounters();
    return added;
  },

  renderButtonState(buttonEl, productId) {
    if (!buttonEl) return;
    const isFav = this.isFavourite(productId);
    if (isFav) {
      buttonEl.classList.add("text-rose-500", "bg-rose-50");
      buttonEl.classList.remove("text-slate-400", "bg-white/80");
      buttonEl.innerHTML = `
        <svg class="w-5 h-5 fill-rose-500 stroke-rose-500" viewBox="0 0 24 24">
          <path d="M12 21.35l-1.45-1.32C5.4 15.36 2 12.28 2 8.5 2 5.42 4.42 3 7.5 3c1.74 0 3.41.81 4.5 2.09C13.09 3.81 14.76 3 16.5 3 19.58 3 22 5.42 22 8.5c0 3.78-3.4 6.86-8.55 11.54L12 21.35z"/>
        </svg>
      `;
    } else {
      buttonEl.classList.remove("text-rose-500", "bg-rose-50");
      buttonEl.classList.add("text-slate-400", "bg-white/80");
      buttonEl.innerHTML = `
        <svg class="w-5 h-5 fill-none stroke-current" stroke-width="2" viewBox="0 0 24 24">
          <path d="M12 21.35l-1.45-1.32C5.4 15.36 2 12.28 2 8.5 2 5.42 4.42 3 7.5 3c1.74 0 3.41.81 4.5 2.09C13.09 3.81 14.76 3 16.5 3 19.58 3 22 5.42 22 8.5c0 3.78-3.4 6.86-8.55 11.54L12 21.35z"/>
        </svg>
      `;
    }
  }
};
