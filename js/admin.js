/* ============================================================
   THE BOOKISH MIND - Admin Dashboard Script
   Handles admin login, dashboard operations, product CRUD,
   order management, customer management, and sales reports.
   ============================================================ */

const AdminApp = {
  init() {
    this.checkAuth();
    this.setupSidebar();
    this.setupLogout();
    this.loadDashboard();
    this.setupProductForm();
    this.setupProductManagement();
    this.setupOrderManagement();
    this.setupCustomerManagement();
    console.log('[AdminApp] Initialized.');
  },

  /* ============================================================
     AUTHENTICATION
     ============================================================ */
  checkAuth() {
    const isAdmin = sessionStorage.getItem('tbm_admin') === 'true';
    const onLoginPage = window.location.pathname.includes('admin.html');
    const onDashboard = window.location.pathname.includes('dashboard.html');

    if (onLoginPage && isAdmin) {
      window.location.href = 'dashboard.html';
      return;
    }

    if (onDashboard && !isAdmin) {
      window.location.href = 'admin.html';
      return;
    }
  },

  login(email, password) {
    // Simple admin login (demo purposes)
    if (email === 'admin@bookishmind.com' && password === 'admin123') {
      sessionStorage.setItem('tbm_admin', 'true');
      sessionStorage.setItem('tbm_admin_name', 'Administrator');
      window.location.href = 'dashboard.html';
      return { success: true };
    }
    return { success: false, message: 'Invalid email or password.' };
  },

  setupLogout() {
    const logoutBtn = document.getElementById('admin-logout');
    if (logoutBtn) {
      logoutBtn.addEventListener('click', (e) => {
        e.preventDefault();
        sessionStorage.removeItem('tbm_admin');
        sessionStorage.removeItem('tbm_admin_name');
        window.location.href = 'admin.html';
      });
    }
  },

  /* ============================================================
     SIDEBAR
     ============================================================ */
  setupSidebar() {
    const toggleBtn = document.querySelector('.admin-toggle-sidebar');
    const sidebar = document.querySelector('.admin-sidebar');

    if (toggleBtn && sidebar) {
      toggleBtn.addEventListener('click', () => {
        sidebar.classList.toggle('open');
      });

      // Close sidebar on nav item click (mobile)
      sidebar.querySelectorAll('.nav-item').forEach(item => {
        item.addEventListener('click', () => {
          if (window.innerWidth <= 768) {
            sidebar.classList.remove('open');
          }
        });
      });
    }

    // Set active sidebar item
    const currentPage = window.location.pathname.split('/').pop() || 'dashboard.html';
    sidebar.querySelectorAll('.nav-item').forEach(item => {
      const href = item.dataset.page || '';
      if (currentPage.includes(href) || (currentPage === 'dashboard.html' && href === 'dashboard')) {
        item.classList.add('active');
      }
    });
  },

  /* ============================================================
     DASHBOARD
     ============================================================ */
  loadDashboard() {
    const statsContainer = document.querySelector('.stats-grid');
    if (!statsContainer) return;

    const books = Storage.getBooks() || [];
    const orders = Storage.getOrders() || [];
    const customers = Storage.getCustomers() || [];
    const sales = Storage.getSales() || { total: 0, daily: 0, weekly: 0, monthly: 0, annual: 0 };

    // Calculate stats
    const totalBooks = books.length;
    const totalOrders = orders.length;
    const totalCustomers = customers.length;
    const totalRevenue = sales.total || books.reduce((sum, b) => sum + (b.salesCount || 0) * (b.discountPrice || b.price || 0), 0);
    const pendingOrders = orders.filter(o => o.status === 'pending').length;
    const lowStock = books.filter(b => b.stock <= 5 && b.stock > 0).length;
    const outOfStock = books.filter(b => !b.inStock).length;

    statsContainer.innerHTML = `
      <div class="stat-card">
        <div class="stat-icon gold"><i class="fas fa-book"></i></div>
        <div class="stat-info">
          <h3>${totalBooks}</h3>
          <p>Total Books</p>
        </div>
        <span class="stat-change up">+${books.filter(b => b.newArrival).length} new</span>
      </div>
      <div class="stat-card">
        <div class="stat-icon green"><i class="fas fa-shopping-cart"></i></div>
        <div class="stat-info">
          <h3>${totalOrders}</h3>
          <p>Total Orders</p>
        </div>
        <span class="stat-change ${pendingOrders > 0 ? 'up' : ''}">${pendingOrders} pending</span>
      </div>
      <div class="stat-card">
        <div class="stat-icon blue"><i class="fas fa-users"></i></div>
        <div class="stat-info">
          <h3>${totalCustomers}</h3>
          <p>Customers</p>
        </div>
        <span class="stat-change up">Active</span>
      </div>
      <div class="stat-card">
        <div class="stat-icon orange"><i class="fas fa-chart-line"></i></div>
        <div class="stat-info">
          <h3>${Storage.formatPrice(totalRevenue)}</h3>
          <p>Total Revenue</p>
        </div>
        <span class="stat-change up">${sales.daily > 0 ? Storage.formatPrice(sales.daily) : 'Rs. 0'} today</span>
      </div>
      <div class="stat-card">
        <div class="stat-icon red"><i class="fas fa-exclamation-triangle"></i></div>
        <div class="stat-info">
          <h3>${lowStock}</h3>
          <p>Low Stock Items</p>
        </div>
        <span class="stat-change down">${outOfStock} out of stock</span>
      </div>
      <div class="stat-card">
        <div class="stat-icon gold"><i class="fas fa-star"></i></div>
        <div class="stat-info">
          <h3>${books.filter(b => b.bestSeller).length}</h3>
          <p>Best Sellers</p>
        </div>
        <span class="stat-change up">Top rated</span>
      </div>
    `;

    // Load recent orders table
    this.loadRecentOrders();
    // Load activity log
    this.loadActivityLog();
  },

  loadRecentOrders() {
    const tbody = document.getElementById('recent-orders-table');
    if (!tbody) return;

    const orders = Storage.getOrders() || [];
    const recentOrders = orders.slice(-5).reverse();

    if (recentOrders.length === 0) {
      tbody.innerHTML = '<tr><td colspan="6" style="text-align:center;padding:2rem;color:var(--color-medium-gray);">No orders yet.</td></tr>';
      return;
    }

    tbody.innerHTML = recentOrders.map(order => `
      <tr>
        <td>#${order.id}</td>
        <td>${order.customerName || 'Guest'}</td>
        <td>${Storage.formatDate(order.orderDate)}</td>
        <td>${Storage.formatPrice(order.total || 0)}</td>
        <td><span class="status-badge ${order.status}">${order.status.charAt(0).toUpperCase() + order.status.slice(1)}</span></td>
        <td>
          <div class="action-btns">
            <button class="action-btn view" onclick="AdminApp.viewOrder('${order.id}')" title="View"><i class="fas fa-eye"></i></button>
            <button class="action-btn edit" onclick="AdminApp.updateOrderStatus('${order.id}', 'processing')" title="Process"><i class="fas fa-check"></i></button>
          </div>
        </td>
      </tr>
    `).join('');
  },

  loadActivityLog() {
    const container = document.getElementById('activity-list');
    if (!container) return;

    const orders = Storage.getOrders() || [];
    const activities = [];

    orders.forEach(o => {
      activities.push({
        type: 'order',
        text: `New order <strong>#${o.id}</strong> placed by ${o.customerName || 'Guest'}`,
        time: o.orderDate,
        icon: 'order'
      });
    });

    // Add some system activities
    activities.push({
      type: 'system',
      text: 'Admin dashboard loaded successfully',
      time: new Date().toISOString(),
      icon: 'product'
    });

    activities.sort((a, b) => new Date(b.time) - new Date(a.time));

    const recent = activities.slice(0, 8);

    if (recent.length === 0) {
      container.innerHTML = '<p style="color:var(--color-medium-gray);padding:1rem;text-align:center;">No recent activity.</p>';
      return;
    }

    container.innerHTML = recent.map(a => `
      <div class="activity-item">
        <div class="activity-icon ${a.icon}">
          <i class="fas ${a.type === 'order' ? 'fa-shopping-bag' : 'fa-cog'}"></i>
        </div>
        <div class="activity-details">
          <p class="activity-text">${a.text}</p>
          <span class="activity-time">${this.timeAgo(a.time)}</span>
        </div>
      </div>
    `).join('');
  },

  timeAgo(dateString) {
    const now = new Date();
    const date = new Date(dateString);
    const seconds = Math.floor((now - date) / 1000);

    if (seconds < 60) return 'Just now';
    const minutes = Math.floor(seconds / 60);
    if (minutes < 60) return `${minutes}m ago`;
    const hours = Math.floor(minutes / 60);
    if (hours < 24) return `${hours}h ago`;
    const days = Math.floor(hours / 24);
    if (days < 7) return `${days}d ago`;
    return Storage.formatDate(dateString);
  },

  /* ============================================================
     PRODUCT MANAGEMENT
     ============================================================ */
  setupProductManagement() {
    this.loadProductsTable();
  },

  loadProductsTable() {
    const tbody = document.getElementById('products-table');
    if (!tbody) return;

    const books = Storage.getBooks() || [];
    const searchInput = document.getElementById('admin-product-search');

    let filteredBooks = books;

    if (searchInput) {
      searchInput.addEventListener('input', () => {
        const query = searchInput.value.toLowerCase().trim();
        filteredBooks = books.filter(b =>
          b.title.toLowerCase().includes(query) ||
          b.author.toLowerCase().includes(query) ||
          b.category.toLowerCase().includes(query)
        );
        this.renderProductsTable(tbody, filteredBooks);
      });
    }

    this.renderProductsTable(tbody, filteredBooks);
  },

  renderProductsTable(tbody, books) {
    if (books.length === 0) {
      tbody.innerHTML = '<tr><td colspan="8" style="text-align:center;padding:2rem;color:var(--color-medium-gray);">No products found.</td></tr>';
      return;
    }

    tbody.innerHTML = books.map(book => `
      <tr>
        <td>
          <div class="product-cell">
            <img src="${Storage.getBookImageUrl(book)}" alt="${book.title}" style="width:40px;height:50px;object-fit:cover;border-radius:4px;">
            <div>
              <strong>${book.title}</strong><br>
              <small style="color:var(--color-medium-gray);">${book.author}</small>
            </div>
          </div>
        </td>
        <td>${book.category}</td>
        <td>${Storage.formatPrice(book.discountPrice || book.price)}</td>
        <td>${book.stock}</td>
        <td>${book.salesCount || 0}</td>
        <td>
          <span class="status-badge ${book.inStock ? 'delivered' : 'cancelled'}">
            ${book.inStock ? 'In Stock' : 'Out of Stock'}
          </span>
        </td>
        <td>
          <div class="action-btns">
            <button class="action-btn edit" onclick="AdminApp.editProduct('${book.id}')" title="Edit"><i class="fas fa-edit"></i></button>
            <button class="action-btn delete" onclick="AdminApp.deleteProduct('${book.id}')" title="Delete"><i class="fas fa-trash"></i></button>
            <button class="action-btn view" onclick="window.open('book-details.html?id=${book.id}','_blank')" title="View"><i class="fas fa-external-link-alt"></i></button>
          </div>
        </td>
      </tr>
    `).join('');
  },

  /* ============================================================
     PRODUCT FORM (Add / Edit)
     ============================================================ */
  setupProductForm() {
    const form = document.getElementById('product-form');
    if (!form) return;

    form.addEventListener('submit', (e) => {
      e.preventDefault();

      const formData = new FormData(form);
      const bookData = {
        title: formData.get('title'),
        author: formData.get('author'),
        publisher: formData.get('publisher') || 'Unknown',
        isbn: formData.get('isbn') || '',
        language: formData.get('language') || 'English',
        publicationDate: formData.get('publicationDate') || '',
        edition: formData.get('edition') || '',
        category: formData.get('category'),
        genre: formData.get('genre') || '',
        description: formData.get('description'),
        pages: parseInt(formData.get('pages')) || 0,
        stock: parseInt(formData.get('stock')) || 0,
        price: parseFloat(formData.get('price')) || 0,
        discountPrice: parseFloat(formData.get('discountPrice')) || null,
        featured: formData.get('featured') === 'on',
        bestSeller: formData.get('bestSeller') === 'on',
        newArrival: formData.get('newArrival') === 'on',
        inStock: formData.get('inStock') === 'on' || formData.get('inStock') === 'true',
        images: [],
        previewVideo: '',
        rating: 0,
        reviewCount: 0,
        salesCount: 0
      };

      // Handle image file inputs
      const imageFiles = formData.getAll('images');
      if (imageFiles && imageFiles.length > 0) {
        // In real app, upload to server. For demo, we store placeholder.
        bookData.images = [Storage.getBookImageUrl(bookData)];
      }

      const editId = form.dataset.editId;
      if (editId) {
        Storage.updateBook(editId, bookData);
        App.showNotification('Product updated successfully!', 'success');
        delete form.dataset.editId;
      } else {
        Storage.addBook(bookData);
        App.showNotification('Product added successfully!', 'success');
      }

      form.reset();
      document.getElementById('form-title').textContent = 'Add New Product';
      document.getElementById('form-submit-btn').textContent = 'Add Product';
      this.loadProductsTable();
    });
  },

  editProduct(id) {
    const book = Storage.getBookById(id);
    if (!book) return;

    const form = document.getElementById('product-form');
    if (!form) return;

    // Scroll to form
    form.scrollIntoView({ behavior: 'smooth' });

    // Fill form
    form.querySelector('[name="title"]').value = book.title;
    form.querySelector('[name="author"]').value = book.author;
    form.querySelector('[name="publisher"]').value = book.publisher || '';
    form.querySelector('[name="isbn"]').value = book.isbn || '';
    form.querySelector('[name="language"]').value = book.language || 'English';
    form.querySelector('[name="publicationDate"]').value = book.publicationDate || '';
    form.querySelector('[name="edition"]').value = book.edition || '';
    form.querySelector('[name="category"]').value = book.category;
    form.querySelector('[name="genre"]').value = book.genre || '';
    form.querySelector('[name="description"]').value = book.description;
    form.querySelector('[name="pages"]').value = book.pages || 0;
    form.querySelector('[name="stock"]').value = book.stock || 0;
    form.querySelector('[name="price"]').value = book.price || 0;
    form.querySelector('[name="discountPrice"]').value = book.discountPrice || '';
    form.querySelector('[name="featured"]').checked = book.featured || false;
    form.querySelector('[name="bestSeller"]').checked = book.bestSeller || false;
    form.querySelector('[name="newArrival"]').checked = book.newArrival || false;
    form.querySelector('[name="inStock"]').checked = book.inStock !== false;

    form.dataset.editId = id;
    document.getElementById('form-title').textContent = 'Edit Product';
    document.getElementById('form-submit-btn').textContent = 'Update Product';
  },

  deleteProduct(id) {
    if (confirm('Are you sure you want to delete this product? This action cannot be undone.')) {
      Storage.deleteBook(id);
      App.showNotification('Product deleted successfully.', 'info');
      this.loadProductsTable();
    }
  },

  /* ============================================================
     ORDER MANAGEMENT
     ============================================================ */
  setupOrderManagement() {
    this.loadAllOrders();
  },

  loadAllOrders() {
    const tbody = document.getElementById('all-orders-table');
    if (!tbody) return;

    const orders = Storage.getOrders() || [];
    const statusFilter = document.getElementById('order-status-filter');

    let filteredOrders = orders;

    if (statusFilter) {
      statusFilter.addEventListener('change', () => {
        const status = statusFilter.value;
        if (status) {
          filteredOrders = orders.filter(o => o.status === status);
        } else {
          filteredOrders = orders;
        }
        this.renderOrdersTable(tbody, filteredOrders);
      });
    }

    // Search input
    const searchInput = document.getElementById('order-search');
    if (searchInput) {
      searchInput.addEventListener('input', () => {
        const q = searchInput.value.toLowerCase().trim();
        filteredOrders = orders.filter(o =>
          o.id.toLowerCase().includes(q) ||
          (o.customerName || '').toLowerCase().includes(q)
        );
        this.renderOrdersTable(tbody, filteredOrders);
      });
    }

    this.renderOrdersTable(tbody, filteredOrders);
  },

  renderOrdersTable(tbody, orders) {
    const sorted = [...orders].reverse();

    if (sorted.length === 0) {
      tbody.innerHTML = '<tr><td colspan="7" style="text-align:center;padding:2rem;color:var(--color-medium-gray);">No orders found.</td></tr>';
      return;
    }

    tbody.innerHTML = sorted.map(order => `
      <tr>
        <td>#${order.id}</td>
        <td>${order.customerName || 'Guest'}</td>
        <td>${Storage.formatDate(order.orderDate)}</td>
        <td>${Storage.formatPrice(order.total || 0)}</td>
        <td>${order.paymentMethod || 'N/A'}</td>
        <td><span class="status-badge ${order.status}">${order.status.charAt(0).toUpperCase() + order.status.slice(1)}</span></td>
        <td>
          <div class="action-btns">
            <button class="action-btn view" onclick="AdminApp.viewOrder('${order.id}')" title="View"><i class="fas fa-eye"></i></button>
            ${order.status === 'pending' ? `
              <button class="action-btn edit" onclick="AdminApp.updateOrderStatus('${order.id}', 'processing')" title="Accept"><i class="fas fa-check"></i></button>
              <button class="action-btn delete" onclick="AdminApp.updateOrderStatus('${order.id}', 'cancelled')" title="Reject"><i class="fas fa-times"></i></button>
            ` : ''}
            ${order.status === 'processing' ? `
              <button class="action-btn edit" onclick="AdminApp.updateOrderStatus('${order.id}', 'shipped')" title="Ship"><i class="fas fa-truck"></i></button>
            ` : ''}
            ${order.status === 'shipped' ? `
              <button class="action-btn edit" onclick="AdminApp.updateOrderStatus('${order.id}', 'delivered')" title="Deliver"><i class="fas fa-check-double"></i></button>
            ` : ''}
          </div>
        </td>
      </tr>
    `).join('');
  },

  viewOrder(orderId) {
    const order = Storage.getOrderById(orderId);
    if (!order) return;

    const orderDetails = `
      <div style="padding:1rem;">
        <h3 style="margin-bottom:1rem;">Order #${order.id}</h3>
        <p><strong>Customer:</strong> ${order.customerName || 'Guest'}</p>
        <p><strong>Email:</strong> ${order.customerEmail || 'N/A'}</p>
        <p><strong>Phone:</strong> ${order.customerPhone || 'N/A'}</p>
        <p><strong>Address:</strong> ${order.shippingAddress || 'N/A'}</p>
        <p><strong>Shipping Method:</strong> ${order.shippingMethod || 'N/A'}</p>
        <p><strong>Payment Method:</strong> ${order.paymentMethod || 'N/A'}</p>
        <p><strong>Order Date:</strong> ${Storage.formatDate(order.orderDate)}</p>
        <p><strong>Status:</strong> ${order.status}</p>
        <hr style="margin:1rem 0;border-color:var(--color-border);">
        <h4>Items:</h4>
        ${(order.items || []).map(item => `
          <p>${item.title} × ${item.quantity} - ${Storage.formatPrice(item.price * item.quantity)}</p>
        `).join('')}
        <hr style="margin:1rem 0;border-color:var(--color-border);">
        <p><strong>Subtotal:</strong> ${Storage.formatPrice(order.subtotal || 0)}</p>
        <p><strong>Shipping:</strong> ${Storage.formatPrice(order.shipping || 0)}</p>
        <p><strong>Discount:</strong> -${Storage.formatPrice(order.discount || 0)}</p>
        <p><strong>Tax:</strong> ${Storage.formatPrice(order.tax || 0)}</p>
        <p style="font-size:1.2rem;font-weight:800;"><strong>Total:</strong> ${Storage.formatPrice(order.total || 0)}</p>
      </div>
    `;

    // Show in a modal
    const modal = document.querySelector('.modal-overlay');
    const modalContent = modal ? modal.querySelector('.modal-content') : null;
    if (modal && modalContent) {
      modalContent.innerHTML = orderDetails;
      modal.classList.add('active');
      modal.addEventListener('click', (e) => {
        if (e.target === modal) modal.classList.remove('active');
      });
    }
  },

  updateOrderStatus(orderId, status) {
    if (!confirm(`Mark this order as "${status}"?`)) return;
    Storage.updateOrderStatus(orderId, status);
    App.showNotification(`Order #${orderId} updated to ${status}.`, 'success');
    this.loadAllOrders();
  },

  /* ============================================================
     CUSTOMER MANAGEMENT
     ============================================================ */
  setupCustomerManagement() {
    const tbody = document.getElementById('customers-table');
    if (!tbody) return;

    const customers = Storage.getCustomers() || [];

    if (customers.length === 0) {
      tbody.innerHTML = '<tr><td colspan="6" style="text-align:center;padding:2rem;color:var(--color-medium-gray);">No customers registered yet.</td></tr>';
      return;
    }

    tbody.innerHTML = customers.map(c => `
      <tr>
        <td>${c.id}</td>
        <td>${c.name || 'N/A'}</td>
        <td>${c.email || 'N/A'}</td>
        <td>${c.phone || 'N/A'}</td>
        <td>${Storage.formatDate(c.registeredAt)}</td>
        <td>
          <div class="action-btns">
            <button class="action-btn view" title="View Orders"><i class="fas fa-eye"></i></button>
          </div>
        </td>
      </tr>
    `).join('');
  },

  /* ============================================================
     SALES REPORTS
     ============================================================ */
  loadSalesReport() {
    const container = document.getElementById('sales-report-container');
    if (!container) return;

    const sales = Storage.getSales() || { total: 0, daily: 0, weekly: 0, monthly: 0, annual: 0 };
    const orders = Storage.getOrders() || [];
    const books = Storage.getBooks() || [];

    const completedOrders = orders.filter(o => o.status === 'delivered');
    const pendingOrders = orders.filter(o => o.status === 'pending' || o.status === 'processing');
    const cancelledOrders = orders.filter(o => o.status === 'cancelled');

    const bestSellers = [...books].sort((a, b) => (b.salesCount || 0) - (a.salesCount || 0)).slice(0, 5);

    container.innerHTML = `
      <div class="stats-grid" style="margin-bottom:var(--space-xl);">
        <div class="stat-card">
          <div class="stat-icon green"><i class="fas fa-check-circle"></i></div>
          <div class="stat-info">
            <h3>${completedOrders.length}</h3>
            <p>Completed Orders</p>
          </div>
        </div>
        <div class="stat-card">
          <div class="stat-icon orange"><i class="fas fa-clock"></i></div>
          <div class="stat-info">
            <h3>${pendingOrders.length}</h3>
            <p>Pending Orders</p>
          </div>
        </div>
        <div class="stat-card">
          <div class="stat-icon red"><i class="fas fa-ban"></i></div>
          <div class="stat-info">
            <h3>${cancelledOrders.length}</h3>
            <p>Cancelled Orders</p>
          </div>
        </div>
        <div class="stat-card">
          <div class="stat-icon gold"><i class="fas fa-trophy"></i></div>
          <div class="stat-info">
            <h3>${bestSellers[0] ? bestSellers[0].title : 'N/A'}</h3>
            <p>Best Selling Book</p>
          </div>
        </div>
      </div>

      <div class="admin-form-section">
        <h2>Sales Revenue</h2>
        <div class="stats-grid" style="margin-bottom:0;">
          <div class="stat-card">
            <div class="stat-info">
              <h3>${Storage.formatPrice(sales.daily)}</h3>
              <p>Daily Sales</p>
            </div>
          </div>
          <div class="stat-card">
            <div class="stat-info">
              <h3>${Storage.formatPrice(sales.weekly)}</h3>
              <p>Weekly Sales</p>
            </div>
          </div>
          <div class="stat-card">
            <div class="stat-info">
              <h3>${Storage.formatPrice(sales.monthly)}</h3>
              <p>Monthly Sales</p>
            </div>
          </div>
          <div class="stat-card">
            <div class="stat-info">
              <h3>${Storage.formatPrice(sales.annual)}</h3>
              <p>Annual Sales</p>
            </div>
          </div>
        </div>
      </div>

      <div class="admin-form-section">
        <h2>Best Selling Books</h2>
        <table class="admin-table">
          <thead>
            <tr>
              <th>Book</th>
              <th>Author</th>
              <th>Sales</th>
              <th>Revenue</th>
            </tr>
          </thead>
          <tbody>
            ${bestSellers.map(book => `
              <tr>
                <td><div class="product-cell"><strong>${book.title}</strong></div></td>
                <td>${book.author}</td>
                <td>${book.salesCount || 0}</td>
                <td>${Storage.formatPrice((book.salesCount || 0) * (book.discountPrice || book.price || 0))}</td>
              </tr>
            `).join('')}
          </tbody>
        </table>
      </div>

      <div class="admin-form-section">
        <h2>Low Stock Alerts</h2>
        <table class="admin-table">
          <thead>
            <tr>
              <th>Book</th>
              <th>Stock</th>
              <th>Status</th>
            </tr>
          </thead>
          <tbody>
            ${books.filter(b => b.stock <= 10).map(book => `
              <tr>
                <td><div class="product-cell"><strong>${book.title}</strong></div></td>
                <td>${book.stock}</td>
                <td><span class="status-badge ${book.stock === 0 ? 'cancelled' : 'pending'}">${book.stock === 0 ? 'Out of Stock' : 'Low Stock'}</span></td>
              </tr>
            `).join('')}
          </tbody>
        </table>
      </div>
    `;
  }
};

// Initialize when DOM is ready
document.addEventListener('DOMContentLoaded', () => {
  AdminApp.init();
});
