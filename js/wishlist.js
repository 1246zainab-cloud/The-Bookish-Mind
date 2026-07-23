/* ============================================================
   THE BOOKISH MIND - Wishlist Module
   Handles wishlist display, removal, and move-to-cart.
   ============================================================ */

const WishlistApp = {
  init() {
    this.renderWishlist();
    window.addEventListener('wishlistUpdated', () => {
      this.renderWishlist();
    });
    console.log('[WishlistApp] Initialized.');
  },

  renderWishlist() {
    const container = document.getElementById('wishlist-container');
    if (!container) return;

    const wishlist = Storage.getWishlist();
    const books = Storage.getBooks() || [];

    if (wishlist.length === 0) {
      container.innerHTML = `
        <div class="wishlist-empty">
          <i class="fas fa-heart"></i>
          <h2>Your Wishlist is Empty</h2>
          <p>Save your favorite books here! Browse our collection and add books you love to your wishlist.</p>
          <a href="books.html" class="btn btn-primary"><i class="fas fa-book-open"></i> Browse Books</a>
        </div>
      `;
      return;
    }

    // Get full book objects for wishlist items
    const wishlistBooks = wishlist
      .map(id => books.find(b => b.id === id))
      .filter(Boolean);

    if (wishlistBooks.length === 0) {
      // Wishlist IDs might be stale - clean up
      Storage.setWishlist([]);
      this.renderWishlist();
      return;
    }

    container.innerHTML = wishlistBooks.map(book => {
      const price = book.discountPrice || book.price;
      const discountPercent = book.discountPrice
        ? Math.round(((book.price - book.discountPrice) / book.price) * 100)
        : 0;

      return `
        <div class="book-card" data-book-id="${book.id}">
          <div class="book-badges">
            ${book.featured ? '<span class="badge badge-featured">Featured</span>' : ''}
            ${book.bestSeller ? '<span class="badge badge-best-seller">Best Seller</span>' : ''}
            ${!book.inStock ? '<span class="badge badge-out-of-stock">Out of Stock</span>' : ''}
            ${discountPercent > 0 ? `<span class="badge badge-sale">-${discountPercent}%</span>` : ''}
          </div>
          <div class="book-image-wrapper">
            <img src="${Storage.getBookImageUrl(book)}" alt="${book.title}" class="book-image" loading="lazy">
            <div class="book-actions">
              <button class="book-action-btn wishlist-remove-btn active" title="Remove from Wishlist">
                <i class="fas fa-trash-alt"></i>
              </button>
              ${book.inStock ? `
                <button class="book-action-btn move-to-cart-btn" title="Move to Cart">
                  <i class="fas fa-shopping-cart"></i>
                </button>
              ` : ''}
            </div>
          </div>
          <div class="book-info">
            <div class="book-category">${book.category}</div>
            <a href="book-details.html?id=${book.id}" class="book-title">${book.title}</a>
            <div class="book-author">by ${book.author}</div>
            <div class="book-rating">
              ${App.renderStars(book.rating || 0)}
              <span class="rating-count">(${book.reviewCount || 0})</span>
            </div>
            <div class="book-price">
              <span class="current-price">${Storage.formatPrice(price)}</span>
              ${book.discountPrice ? `<span class="original-price">${Storage.formatPrice(book.price)}</span>` : ''}
            </div>
            <div style="display:flex;gap:var(--space-sm);">
              <button class="btn btn-sm btn-primary add-to-cart-from-wishlist" ${!book.inStock ? 'disabled' : ''}>
                <i class="fas fa-shopping-cart"></i> Add to Cart
              </button>
            </div>
          </div>
        </div>
      `;
    }).join('');

    // Attach events
    container.querySelectorAll('.wishlist-remove-btn').forEach(btn => {
      btn.addEventListener('click', () => {
        const card = btn.closest('.book-card');
        const bookId = card.dataset.bookId;
        Storage.removeFromWishlist(bookId);
        App.showNotification('Removed from wishlist.', 'info');
      });
    });

    container.querySelectorAll('.move-to-cart-btn, .add-to-cart-from-wishlist').forEach(btn => {
      btn.addEventListener('click', () => {
        const card = btn.closest('.book-card');
        const bookId = card.dataset.bookId;
        Storage.addToCart(bookId);
        Storage.removeFromWishlist(bookId);
        App.showNotification('Moved to cart!', 'success');
      });
    });
  }
};

document.addEventListener('DOMContentLoaded', () => {
  WishlistApp.init();
});
