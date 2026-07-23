/* ============================================================
   THE BOOKISH MIND - Shopping Cart Module
   Handles cart display, quantity updates, removal,
   coupon application, and cart summary calculations.
   ============================================================ */

const CartApp = {
  init() {
    this.renderCart();
    this.setupCoupon();
    this.setupContinueShopping();
    this.setupCheckoutButton();
    // Listen for cart updates
    window.addEventListener('cartUpdated', () => {
      this.renderCart();
    });
    console.log('[CartApp] Initialized.');
  },

  renderCart() {
    const container = document.getElementById('cart-items-container');
    const summaryContainer = document.getElementById('cart-summary');
    if (!container) return;

    const cart = Storage.getCart();
    const books = Storage.getBooks() || [];

    if (cart.length === 0) {
      container.innerHTML = `
        <div class="cart-empty">
          <i class="fas fa-shopping-cart"></i>
          <h2>Your Cart is Empty</h2>
          <p>Looks like you haven't added any books to your cart yet. Browse our collection and find your next great read!</p>
          <a href="books.html" class="btn btn-primary"><i class="fas fa-book-open"></i> Browse Books</a>
        </div>
      `;
      if (summaryContainer) summaryContainer.innerHTML = '';
      return;
    }

    // Build cart items
    let itemsHtml = `
      <div class="cart-header">
        <span>Product</span>
        <span>Price</span>
        <span>Quantity</span>
        <span>Total</span>
        <span></span>
      </div>
    `;

    let subtotal = 0;
    let totalDiscount = 0;
    const cartItems = [];

    cart.forEach(item => {
      const book = books.find(b => b.id === item.bookId);
      if (!book) return;

      const price = book.discountPrice || book.price;
      const originalPrice = book.price;
      const itemTotal = price * item.quantity;
      const itemDiscount = book.discountPrice ? (originalPrice - book.discountPrice) * item.quantity : 0;

      subtotal += itemTotal;
      totalDiscount += itemDiscount;

      cartItems.push({
        bookId: book.id,
        title: book.title,
        author: book.author,
        image: book.images && book.images[0] ? book.images[0] : '',
        quantity: item.quantity,
        price: price,
        originalPrice: originalPrice
      });

      itemsHtml += `
        <div class="cart-item" data-book-id="${book.id}">
          <div class="item-product">
            <img src="${Storage.getBookImageUrl(book)}" alt="${book.title}" class="item-image">
            <div class="item-details">
              <div class="item-title">${book.title}</div>
              <div class="item-author">by ${book.author}</div>
              ${book.discountPrice ? `<div style="font-size:0.78rem;color:var(--color-success);">Save ${Storage.formatPrice(originalPrice - price)}</div>` : ''}
            </div>
          </div>
          <div class="item-price">${Storage.formatPrice(price)}</div>
          <div class="item-quantity">
            <button class="qty-minus">-</button>
            <input type="number" value="${item.quantity}" min="1" max="${book.stock || 99}" class="qty-input" readonly>
            <button class="qty-plus">+</button>
          </div>
          <div class="item-total">${Storage.formatPrice(itemTotal)}</div>
          <button class="item-remove" title="Remove item"><i class="fas fa-trash-alt"></i></button>
        </div>
      `;
    });

    container.innerHTML = itemsHtml;

    // Attach event listeners
    container.querySelectorAll('.qty-minus').forEach(btn => {
      btn.addEventListener('click', function () {
        const input = this.parentElement.querySelector('.qty-input');
        let val = parseInt(input.value) - 1;
        if (val < 1) val = 1;
        input.value = val;
        const bookId = this.closest('.cart-item').dataset.bookId;
        Storage.updateCartQuantity(bookId, val);
      });
    });

    container.querySelectorAll('.qty-plus').forEach(btn => {
      btn.addEventListener('click', function () {
        const input = this.parentElement.querySelector('.qty-input');
        let val = parseInt(input.value) + 1;
        const bookId = this.closest('.cart-item').dataset.bookId;
        const book = books.find(b => b.id === bookId);
        if (book && val > book.stock) val = book.stock;
        input.value = val;
        Storage.updateCartQuantity(bookId, val);
      });
    });

    container.querySelectorAll('.item-remove').forEach(btn => {
      btn.addEventListener('click', function () {
        const bookId = this.closest('.cart-item').dataset.bookId;
        const bookTitle = this.closest('.cart-item').querySelector('.item-title').textContent;
        if (confirm(`Remove "${bookTitle}" from cart?`)) {
          Storage.removeFromCart(bookId);
          App.showNotification('Item removed from cart.', 'info');
        }
      });
    });

    // Update summary
    this.updateSummary(subtotal, totalDiscount, cartItems);
  },

  updateSummary(subtotal, totalDiscount, cartItems) {
    const summaryContainer = document.getElementById('cart-summary');
    if (!summaryContainer) return;

    const shippingThreshold = 999;
    const shipping = subtotal >= shippingThreshold ? 0 : 149;
    const tax = Storage.calculateTax(subtotal);
    const grandTotal = subtotal + shipping + tax;

    summaryContainer.innerHTML = `
      <h3>Order Summary</h3>
      <div class="summary-row">
        <span>Subtotal</span>
        <span>${Storage.formatPrice(subtotal)}</span>
      </div>
      <div class="summary-row">
        <span>Shipping</span>
        <span>${shipping === 0 ? '<span style="color:var(--color-success);">FREE</span>' : Storage.formatPrice(shipping)}</span>
      </div>
      ${subtotal < shippingThreshold ? `<div style="font-size:0.78rem;color:var(--color-medium-gray);margin-bottom:var(--space-md);">Add ${Storage.formatPrice(shippingThreshold - subtotal)} more for free shipping!</div>` : ''}
      <div class="summary-row">
        <span>Tax (5%)</span>
        <span>${Storage.formatPrice(tax)}</span>
      </div>
      ${totalDiscount > 0 ? `
        <div class="summary-row" style="color:var(--color-success);">
          <span>You Save</span>
          <span>-${Storage.formatPrice(totalDiscount)}</span>
        </div>
      ` : ''}
      <div class="summary-row total">
        <span>Total</span>
        <span>${Storage.formatPrice(grandTotal)}</span>
      </div>

      <div class="promo-input">
        <input type="text" id="coupon-input" placeholder="Enter coupon code" ${this.appliedCoupon ? 'disabled' : ''}>
        <button id="apply-coupon-btn" ${this.appliedCoupon ? 'disabled' : ''}>
          ${this.appliedCoupon ? 'Applied' : 'Apply'}
        </button>
      </div>
      ${this.appliedCoupon ? `
        <div style="font-size:0.82rem;color:var(--color-success);margin-bottom:var(--space-md);">
          <i class="fas fa-check-circle"></i> Coupon "${this.appliedCoupon}" applied!
          <button onclick="CartApp.removeCoupon()" style="color:var(--color-error);margin-left:var(--space-sm);text-decoration:underline;background:none;border:none;cursor:pointer;">Remove</button>
        </div>
      ` : ''}

      <button class="checkout-btn" onclick="CartApp.proceedToCheckout()">
        <i class="fas fa-lock"></i> Proceed to Checkout
      </button>
    `;

    // Store calculated values for checkout
    this.cartSummary = { subtotal, shipping, tax, totalDiscount, grandTotal, items: cartItems };

    // Re-attach coupon listener
    this.setupCoupon();
  },

  /* ============================================================
     COUPON
     ============================================================ */
  appliedCoupon: null,
  couponDiscount: 0,

  setupCoupon() {
    const applyBtn = document.getElementById('apply-coupon-btn');
    const couponInput = document.getElementById('coupon-input');
    if (!applyBtn || !couponInput) return;

    applyBtn.addEventListener('click', () => {
      const code = couponInput.value.trim();
      if (!code) {
        App.showNotification('Please enter a coupon code.', 'warning');
        return;
      }

      const subtotal = this.cartSummary?.subtotal || 0;
      const result = Storage.validateCoupon(code, subtotal);

      if (result.valid) {
        this.appliedCoupon = code.toUpperCase();
        this.couponDiscount = result.type === 'freeshipping' ? this.cartSummary?.shipping || 149 : result.discount;
        App.showNotification(`Coupon "${code.toUpperCase()}" applied! You save ${Storage.formatPrice(this.couponDiscount)}`, 'success');
        this.renderCart(); // Re-render to show updated summary
      } else {
        App.showNotification(result.message, 'error');
      }
    });
  },

  removeCoupon() {
    this.appliedCoupon = null;
    this.couponDiscount = 0;
    App.showNotification('Coupon removed.', 'info');
    this.renderCart();
  },

  /* ============================================================
     CONTINUE SHOPPING
     ============================================================ */
  setupContinueShopping() {
    // This is handled by the main "Browse Books" button in empty cart
    // and the nav links
  },

  /* ============================================================
     CHECKOUT BUTTON
     ============================================================ */
  setupCheckoutButton() {
    // Now handled dynamically in updateSummary
  },

  proceedToCheckout() {
    const cart = Storage.getCart();
    if (cart.length === 0) {
      App.showNotification('Your cart is empty!', 'warning');
      return;
    }

    // Save checkout data to session for the checkout page
    sessionStorage.setItem('tbm_checkout', JSON.stringify({
      items: this.cartSummary?.items || [],
      subtotal: this.cartSummary?.subtotal || 0,
      shipping: this.cartSummary?.shipping || 0,
      tax: this.cartSummary?.tax || 0,
      discount: (this.cartSummary?.totalDiscount || 0) + (this.couponDiscount || 0),
      total: (this.cartSummary?.grandTotal || 0) - (this.couponDiscount || 0),
      coupon: this.appliedCoupon
    }));

    window.location.href = 'checkout.html';
  }
};

document.addEventListener('DOMContentLoaded', () => {
  CartApp.init();
});
