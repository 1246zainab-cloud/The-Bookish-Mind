/* ============================================================
   THE BOOKISH MIND - Checkout Module
   Handles checkout form, shipping selection, payment methods,
   order summary, and order placement.
   ============================================================ */

const CheckoutApp = {
    init() {
        this.loadCheckoutData();
        this.setupShippingOptions();
        this.setupPaymentMethods();
        this.setupOrderForm();
        this.populateOrderSummary();
        this.setupPlaceOrder();
        console.log('[CheckoutApp] Initialized.');
    },

    loadCheckoutData() {
        const data = sessionStorage.getItem('tbm_checkout');
        if (!data) {
            // No checkout data, redirect to cart
            App.showNotification('No items to checkout. Please add items to your cart.', 'warning');
            setTimeout(() => {
                window.location.href = 'cart.html';
            }, 1500);
            return;
        }

        this.checkoutData = JSON.parse(data);
    },

    /* ============================================================
       SHIPPING OPTIONS
       ============================================================ */
    setupShippingOptions() {
        const container = document.querySelector('.shipping-options');
        if (!container) return;

        const options = Storage.getShippingOptions();

        container.innerHTML = options.map((opt, index) => `
      <label class="shipping-option ${index === 0 ? 'selected' : ''}">
        <input type="radio" name="shipping" value="${opt.id}" ${index === 0 ? 'checked' : ''}>
        <span style="font-size:1.5rem;margin-right:var(--space-sm);">${opt.icon}</span>
        <div class="shipping-info">
          <h4>${opt.name}</h4>
          <p>${opt.description}</p>
          <small style="color:var(--color-medium-gray);">Estimated delivery: ${opt.estimatedDays}</small>
        </div>
        <span class="shipping-price">${opt.price === 0 ? 'FREE' : Storage.formatPrice(opt.price)}</span>
      </label>
    `).join('');

        // Handle selection
        container.querySelectorAll('input[name="shipping"]').forEach(input => {
            input.addEventListener('change', () => {
                container.querySelectorAll('.shipping-option').forEach(el => el.classList.remove('selected'));
                input.closest('.shipping-option').classList.add('selected');
                this.updateOrderTotal();
            });
        });
    },

    getSelectedShipping() {
        const selected = document.querySelector('input[name="shipping"]:checked');
        if (!selected) return Storage.getShippingOptions()[0];

        const options = Storage.getShippingOptions();
        return options.find(o => o.id === selected.value) || options[0];
    },

    /* ============================================================
       PAYMENT METHODS
       ============================================================ */
    setupPaymentMethods() {
        const container = document.querySelector('.payment-methods');
        if (!container) return;

        const methods = [
            { id: 'cod', name: 'Cash on Delivery', icon: '💵' },
            { id: 'credit-card', name: 'Credit Card', icon: '💳' },
            { id: 'debit-card', name: 'Debit Card', icon: '💳' },
            { id: 'bank-transfer', name: 'Bank Transfer', icon: '🏦' },
            { id: 'mobile-wallet', name: 'Mobile Wallet', icon: '📱' },
            { id: 'online-payment', name: 'Online Payment Gateway', icon: '🌐' }
        ];

        container.innerHTML = methods.map((m, index) => `
      <label class="payment-method ${index === 0 ? 'selected' : ''}">
        <input type="radio" name="payment" value="${m.id}" ${index === 0 ? 'checked' : ''}>
        <span style="font-size:1.2rem;">${m.icon}</span>
        <span>${m.name}</span>
      </label>
    `).join('');

        container.querySelectorAll('input[name="payment"]').forEach(input => {
            input.addEventListener('change', () => {
                container.querySelectorAll('.payment-method').forEach(el => el.classList.remove('selected'));
                input.closest('.payment-method').classList.add('selected');
            });
        });
    },

    getSelectedPayment() {
        const selected = document.querySelector('input[name="payment"]:checked');
        if (!selected) return 'cod';

        const methods = [
            { id: 'cod', name: 'Cash on Delivery' },
            { id: 'credit-card', name: 'Credit Card' },
            { id: 'debit-card', name: 'Debit Card' },
            { id: 'bank-transfer', name: 'Bank Transfer' },
            { id: 'mobile-wallet', name: 'Mobile Wallet' },
            { id: 'online-payment', name: 'Online Payment Gateway' }
        ];

        const method = methods.find(m => m.id === selected.value);
        return method ? method.name : 'Cash on Delivery';
    },

    /* ============================================================
       ORDER SUMMARY
       ============================================================ */
    populateOrderSummary() {
        const container = document.getElementById('checkout-summary-items');
        if (!container || !this.checkoutData) return;

        const { items, subtotal, discount } = this.checkoutData;

        let itemsHtml = '';
        (items || []).forEach(item => {
            const book = Storage.getBookById(item.bookId);
            const imageUrl = book ? Storage.getBookImageUrl(book) : 'https://via.placeholder.com/50x65?text=B';
            itemsHtml += `
        <div class="summary-item" style="display:flex;align-items:center;gap:var(--space-sm);padding:var(--space-xs) 0;">
          <img src="${imageUrl}" alt="${item.title}" style="width:50px;height:65px;object-fit:cover;border-radius:4px;">
          <div class="item-info" style="flex:1;">
            <span class="item-qty">${item.quantity}x</span>
            <span>${item.title}</span>
          </div>
          <span>${Storage.formatPrice(item.price * item.quantity)}</span>
        </div>
      `;
        });

        container.innerHTML = itemsHtml;
    },

    updateOrderTotal() {
        const container = document.getElementById('checkout-order-total');
        if (!container || !this.checkoutData) return;

        const shipping = this.getSelectedShipping();
        const { subtotal, discount, coupon } = this.checkoutData;
        const shippingCost = shipping.price;
        const tax = Storage.calculateTax(subtotal);
        const finalTotal = subtotal + shippingCost + tax - discount;

        container.innerHTML = `
      <div class="summary-total-row">
        <span>Subtotal</span>
        <span>${Storage.formatPrice(subtotal)}</span>
      </div>
      <div class="summary-total-row">
        <span>Shipping (${shipping.name})</span>
        <span>${shippingCost === 0 ? 'FREE' : Storage.formatPrice(shippingCost)}</span>
      </div>
      <div class="summary-total-row">
        <span>Tax (5%)</span>
        <span>${Storage.formatPrice(tax)}</span>
      </div>
      ${discount > 0 ? `
        <div class="summary-total-row" style="color:var(--color-success);">
          <span>Discount ${coupon ? `(${coupon})` : ''}</span>
          <span>-${Storage.formatPrice(discount)}</span>
        </div>
      ` : ''}
      <hr class="summary-divider">
      <div class="summary-total-row grand-total">
        <span>Total Payable</span>
        <span>${Storage.formatPrice(Math.max(finalTotal, 0))}</span>
      </div>
    `;

        // Store final total for order placement
        this.finalTotal = Math.max(finalTotal, 0);
    },

    /* ============================================================
       ORDER FORM
       ============================================================ */
    setupOrderForm() {
        // Auto-fill from sessionStorage if returning user
        const savedData = JSON.parse(sessionStorage.getItem('tbm_checkout_form') || '{}');
        const form = document.getElementById('checkout-form');
        if (!form) return;

        Object.keys(savedData).forEach(key => {
            const input = form.querySelector(`[name="${key}"]`);
            if (input) input.value = savedData[key];
        });
    },

    /* ============================================================
       PLACE ORDER
       ============================================================ */
    setupPlaceOrder() {
        const btn = document.getElementById('place-order-btn');
        if (!btn) return;

        btn.addEventListener('click', (e) => {
            e.preventDefault();
            this.placeOrder();
        });
    },

    placeOrder() {
        // Validate form
        const form = document.getElementById('checkout-form');
        if (!form) return;

        const formData = new FormData(form);
        const customerName = formData.get('fullName') || '';
        const customerEmail = formData.get('email') || '';
        const customerPhone = formData.get('phone') || '';
        const shippingAddress = formData.get('address') || '';
        const city = formData.get('city') || '';

        if (!customerName || !customerEmail || !customerPhone || !shippingAddress || !city) {
            App.showNotification('Please fill in all required fields.', 'error');
            // Highlight empty required fields
            form.querySelectorAll('[required]').forEach(input => {
                if (!input.value.trim()) {
                    input.style.borderColor = 'var(--color-error)';
                    input.addEventListener('input', function () {
                        this.style.borderColor = '';
                    }, { once: true });
                }
            });
            return;
        }

        // Form validation passed
        const shipping = this.getSelectedShipping();
        const paymentMethod = this.getSelectedPayment();
        const { items, subtotal, discount } = this.checkoutData;
        const shippingCost = shipping.price;
        const tax = Storage.calculateTax(subtotal);
        const total = Math.max(subtotal + shippingCost + tax - discount, 0);

        // Create order
        const order = {
            customerName,
            customerEmail,
            customerPhone,
            shippingAddress: `${shippingAddress}, ${city}`,
            shippingMethod: shipping.name,
            paymentMethod,
            items: items || [],
            subtotal,
            shipping: shippingCost,
            tax,
            discount,
            total,
            estimatedDelivery: shipping.estimatedDays
        };

        const placedOrder = Storage.addOrder(order);

        // Record sale
        Storage.recordSale(total);

        // Save customer
        const customers = Storage.getCustomers() || [];
        const existingCustomer = customers.find(c => c.email === customerEmail);
        if (!existingCustomer) {
            Storage.addCustomer({
                name: customerName,
                email: customerEmail,
                phone: customerPhone
            });
        }

        // Clear cart
        Storage.clearCart();

        // Save order id for confirmation page
        sessionStorage.setItem('tbm_last_order', JSON.stringify({
            ...placedOrder,
            customerName,
            customerEmail,
            customerPhone,
            shippingAddress: `${shippingAddress}, ${city}`,
            shippingMethod: shipping.name,
            paymentMethod,
            estimatedDelivery: shipping.estimatedDays,
            total
        }));

        // Save form data for next time
        sessionStorage.setItem('tbm_checkout_form', JSON.stringify({
            fullName: customerName,
            email: customerEmail,
            phone: customerPhone
        }));

        // Redirect to confirmation
        window.location.href = 'orders.html';
    }
};

document.addEventListener('DOMContentLoaded', () => {
    CheckoutApp.init();
});
