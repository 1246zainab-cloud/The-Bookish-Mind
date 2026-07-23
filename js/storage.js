/* ============================================================
   THE BOOKISH MIND - Storage & Data Management Module
   Handles LocalStorage operations, default data seeding,
   and all CRUD operations for books, cart, wishlist, orders.
   ============================================================ */

const Storage = {

    /* ---------- Initialization ---------- */
    init() {
        if (!this.getBooks()) {
            this.seedBooks();
        }
        if (!this.getCart()) {
            this.setCart([]);
        }
        if (!this.getWishlist()) {
            this.setWishlist([]);
        }
        if (!this.getOrders()) {
            this.setOrders([]);
        }
        if (!this.getCustomers()) {
            this.setCustomers([]);
        }
        if (!this.getSales()) {
            this.setSales({ total: 0, daily: 0, weekly: 0, monthly: 0, annual: 0 });
        }
    },

    /* ============================================================
       BOOKS CRUD
       ============================================================ */
    getBooks() {
        const data = localStorage.getItem('tbm_books');
        return data ? JSON.parse(data) : null;
    },

    setBooks(books) {
        localStorage.setItem('tbm_books', JSON.stringify(books));
    },

    addBook(book) {
        const books = this.getBooks() || [];
        book.id = this.generateId('book');
        book.createdAt = new Date().toISOString();
        books.push(book);
        this.setBooks(books);
        return book;
    },

    updateBook(id, updates) {
        const books = this.getBooks() || [];
        const index = books.findIndex(b => b.id === id);
        if (index !== -1) {
            books[index] = { ...books[index], ...updates };
            this.setBooks(books);
            return books[index];
        }
        return null;
    },

    deleteBook(id) {
        let books = this.getBooks() || [];
        books = books.filter(b => b.id !== id);
        this.setBooks(books);
        return true;
    },

    getBookById(id) {
        const books = this.getBooks() || [];
        return books.find(b => b.id === id) || null;
    },

    getBooksByCategory(category) {
        const books = this.getBooks() || [];
        return books.filter(b => b.category === category);
    },

    searchBooks(query) {
        const books = this.getBooks() || [];
        const q = query.toLowerCase().trim();
        return books.filter(b =>
            b.title.toLowerCase().includes(q) ||
            b.author.toLowerCase().includes(q) ||
            b.publisher.toLowerCase().includes(q) ||
            b.category.toLowerCase().includes(q) ||
            b.genre.toLowerCase().includes(q) ||
            b.language.toLowerCase().includes(q) ||
            b.isbn.includes(q)
        );
    },

    filterBooks(filters) {
        let books = this.getBooks() || [];

        if (filters.category) {
            books = books.filter(b => b.category === filters.category);
        }
        if (filters.genre) {
            books = books.filter(b => b.genre === filters.genre);
        }
        if (filters.language) {
            books = books.filter(b => b.language === filters.language);
        }
        if (filters.author) {
            books = books.filter(b =>
                b.author.toLowerCase().includes(filters.author.toLowerCase())
            );
        }
        if (filters.minPrice !== undefined) {
            books = books.filter(b => (b.discountPrice || b.price) >= filters.minPrice);
        }
        if (filters.maxPrice !== undefined) {
            books = books.filter(b => (b.discountPrice || b.price) <= filters.maxPrice);
        }
        if (filters.featured) {
            books = books.filter(b => b.featured === true);
        }
        if (filters.bestSeller) {
            books = books.filter(b => b.bestSeller === true);
        }
        if (filters.newArrival) {
            books = books.filter(b => b.newArrival === true);
        }
        if (filters.inStock !== undefined) {
            books = books.filter(b => b.inStock === filters.inStock);
        }

        return books;
    },

    /* ============================================================
       CART MANAGEMENT
       ============================================================ */
    getCart() {
        const data = localStorage.getItem('tbm_cart');
        return data ? JSON.parse(data) : [];
    },

    setCart(cart) {
        localStorage.setItem('tbm_cart', JSON.stringify(cart));
        this.updateCartBadge();
        // Dispatch custom event for cart updates
        window.dispatchEvent(new CustomEvent('cartUpdated'));
    },

    addToCart(bookId, quantity = 1) {
        const cart = this.getCart();
        const existing = cart.find(item => item.bookId === bookId);

        if (existing) {
            existing.quantity += quantity;
        } else {
            cart.push({ bookId, quantity });
        }

        this.setCart(cart);
        return cart;
    },

    removeFromCart(bookId) {
        let cart = this.getCart();
        cart = cart.filter(item => item.bookId !== bookId);
        this.setCart(cart);
        return cart;
    },

    updateCartQuantity(bookId, quantity) {
        const cart = this.getCart();
        const item = cart.find(i => i.bookId === bookId);
        if (item) {
            if (quantity <= 0) {
                return this.removeFromCart(bookId);
            }
            item.quantity = quantity;
            this.setCart(cart);
        }
        return cart;
    },

    clearCart() {
        this.setCart([]);
        return [];
    },

    getCartTotal() {
        const cart = this.getCart();
        const books = this.getBooks() || [];
        let subtotal = 0;
        let discount = 0;

        cart.forEach(item => {
            const book = books.find(b => b.id === item.bookId);
            if (book) {
                const price = book.discountPrice || book.price;
                subtotal += price * item.quantity;
                if (book.discountPrice) {
                    discount += (book.price - book.discountPrice) * item.quantity;
                }
            }
        });

        return { subtotal, discount };
    },

    getCartCount() {
        const cart = this.getCart();
        return cart.reduce((sum, item) => sum + item.quantity, 0);
    },

    updateCartBadge() {
        const count = this.getCartCount();
        document.querySelectorAll('.cart-badge-count').forEach(el => {
            el.textContent = count;
            el.style.display = count > 0 ? 'flex' : 'none';
        });
    },

    /* ============================================================
       WISHLIST MANAGEMENT
       ============================================================ */
    getWishlist() {
        const data = localStorage.getItem('tbm_wishlist');
        return data ? JSON.parse(data) : [];
    },

    setWishlist(wishlist) {
        localStorage.setItem('tbm_wishlist', JSON.stringify(wishlist));
        this.updateWishlistBadge();
        window.dispatchEvent(new CustomEvent('wishlistUpdated'));
    },

    toggleWishlist(bookId) {
        const wishlist = this.getWishlist();
        const index = wishlist.indexOf(bookId);
        if (index === -1) {
            wishlist.push(bookId);
            this.setWishlist(wishlist);
            return { added: true, wishlist };
        } else {
            wishlist.splice(index, 1);
            this.setWishlist(wishlist);
            return { added: false, wishlist };
        }
    },

    isInWishlist(bookId) {
        const wishlist = this.getWishlist();
        return wishlist.includes(bookId);
    },

    removeFromWishlist(bookId) {
        let wishlist = this.getWishlist();
        wishlist = wishlist.filter(id => id !== bookId);
        this.setWishlist(wishlist);
        return wishlist;
    },

    getWishlistCount() {
        return this.getWishlist().length;
    },

    updateWishlistBadge() {
        const count = this.getWishlistCount();
        document.querySelectorAll('.wishlist-badge-count').forEach(el => {
            el.textContent = count;
            el.style.display = count > 0 ? 'flex' : 'none';
        });
    },

    /* ============================================================
       ORDER MANAGEMENT
       ============================================================ */
    getOrders() {
        const data = localStorage.getItem('tbm_orders');
        return data ? JSON.parse(data) : [];
    },

    setOrders(orders) {
        localStorage.setItem('tbm_orders', JSON.stringify(orders));
    },

    addOrder(order) {
        const orders = this.getOrders();
        order.id = this.generateId('order');
        order.orderDate = new Date().toISOString();
        order.status = 'pending';
        orders.push(order);
        this.setOrders(orders);
        return order;
    },

    updateOrderStatus(orderId, status) {
        const orders = this.getOrders();
        const order = orders.find(o => o.id === orderId);
        if (order) {
            order.status = status;
            this.setOrders(orders);
        }
        return order;
    },

    getOrderById(orderId) {
        const orders = this.getOrders();
        return orders.find(o => o.id === orderId) || null;
    },

    /* ============================================================
       CUSTOMER MANAGEMENT
       ============================================================ */
    getCustomers() {
        const data = localStorage.getItem('tbm_customers');
        return data ? JSON.parse(data) : [];
    },

    setCustomers(customers) {
        localStorage.setItem('tbm_customers', JSON.stringify(customers));
    },

    addCustomer(customer) {
        const customers = this.getCustomers();
        customer.id = this.generateId('cust');
        customer.registeredAt = new Date().toISOString();
        customers.push(customer);
        this.setCustomers(customers);
        return customer;
    },

    /* ============================================================
       SALES & REPORTING
       ============================================================ */
    getSales() {
        const data = localStorage.getItem('tbm_sales');
        return data ? JSON.parse(data) : { total: 0, daily: 0, weekly: 0, monthly: 0, annual: 0 };
    },

    setSales(sales) {
        localStorage.setItem('tbm_sales', JSON.stringify(sales));
    },

    recordSale(amount) {
        const sales = this.getSales();
        sales.total += amount;
        sales.daily += amount;
        sales.weekly += amount;
        sales.monthly += amount;
        sales.annual += amount;
        this.setSales(sales);
    },

    /* ============================================================
       COUPON MANAGEMENT
       ============================================================ */
    getCoupons() {
        const data = localStorage.getItem('tbm_coupons');
        return data ? JSON.parse(data) : this.getDefaultCoupons();
    },

    getDefaultCoupons() {
        return [
            { code: 'WELCOME10', discount: 10, type: 'percentage', minAmount: 500, active: true },
            { code: 'BOOKISH20', discount: 20, type: 'percentage', minAmount: 1000, active: true },
            { code: 'FREESHIP', discount: 0, type: 'freeshipping', minAmount: 1500, active: true },
            { code: 'SAVE50', discount: 50, type: 'flat', minAmount: 2000, active: true },
        ];
    },

    validateCoupon(code, orderAmount) {
        const coupons = this.getCoupons();
        const coupon = coupons.find(c =>
            c.code.toUpperCase() === code.toUpperCase() && c.active
        );

        if (!coupon) return { valid: false, message: 'Invalid coupon code.' };
        if (orderAmount < coupon.minAmount) {
            return { valid: false, message: `Minimum order amount of Rs. ${coupon.minAmount} required.` };
        }

        let discount = 0;
        if (coupon.type === 'percentage') {
            discount = (orderAmount * coupon.discount) / 100;
        } else if (coupon.type === 'flat') {
            discount = coupon.discount;
        } else if (coupon.type === 'freeshipping') {
            discount = 0; // Shipping will be free
        }

        return { valid: true, discount, type: coupon.type, coupon: coupon.code };
    },

    /* ============================================================
       SHIPPING OPTIONS
       ============================================================ */
    getShippingOptions() {
        return [
            {
                id: 'standard',
                name: 'Standard Delivery',
                description: 'Delivered within 5-7 business days',
                price: 149,
                estimatedDays: '5-7 Days',
                icon: '📦'
            },
            {
                id: 'express',
                name: 'Express Delivery',
                description: 'Delivered within 2-3 business days',
                price: 349,
                estimatedDays: '2-3 Days',
                icon: '🚚'
            },
            {
                id: 'same-day',
                name: 'Same-Day Delivery',
                description: 'Delivered within 24 hours (within city)',
                price: 599,
                estimatedDays: '24 Hours',
                icon: '⚡'
            }
        ];
    },

    /* ============================================================
       TAX CALCULATION
       ============================================================ */
    getTaxRate() {
        return 0.05; // 5% tax
    },

    calculateTax(amount) {
        return amount * this.getTaxRate();
    },

    /* ============================================================
       HELPER FUNCTIONS
       ============================================================ */
    generateId(prefix) {
        const timestamp = Date.now().toString(36);
        const random = Math.random().toString(36).substr(2, 5);
        return `${prefix}_${timestamp}${random}`;
    },

    formatPrice(amount) {
        return `Rs. ${Number(amount).toLocaleString('en-PK')}`;
    },

    formatDate(dateString) {
        const date = new Date(dateString);
        return date.toLocaleDateString('en-PK', {
            year: 'numeric',
            month: 'long',
            day: 'numeric'
        });
    },

    /**
     * Get the best available image URL for a book.
     * Returns real image if available, otherwise generates a beautiful SVG placeholder.
     */
    getBookImageUrl(book) {
        // Use real image if available
        if (book && book.images && book.images.length > 0 && book.images[0]) {
            return book.images[0];
        }
        // Generate beautiful SVG placeholder
        return this._generatePlaceholderSVG(book);
    },

    /**
     * Generate an attractive SVG book cover placeholder with gradient background,
     * title initial, book title, and author name.
     */
    _generatePlaceholderSVG(book) {
        if (!book) return this.getDefaultImage();

        const colors = this._getCategoryColors(book.category);
        const letter = book.title ? book.title.charAt(0).toUpperCase() : '?';
        const title = book.title ? book.title.substring(0, 28) : 'Unknown Title';
        const author = book.author || 'Unknown Author';

        // Sanitize text for SVG (strip problematic XML characters)
        const sanitizeForSvg = (str) => String(str).replace(/[<>&"']/g, '');

        const safeTitle = sanitizeForSvg(title);
        const safeAuthor = sanitizeForSvg(author);
        const safeLetter = sanitizeForSvg(letter);

        const svg = `<svg xmlns="http://www.w3.org/2000/svg" width="300" height="400" viewBox="0 0 300 400">
  <defs>
    <linearGradient id="bg" x1="0%" y1="0%" x2="100%" y2="100%">
      <stop offset="0%" stop-color="${colors[0]}"/>
      <stop offset="100%" stop-color="${colors[1]}"/>
    </linearGradient>
    <linearGradient id="sh" x1="0%" y1="100%" x2="0%" y2="0%">
      <stop offset="0%" stop-color="rgba(0,0,0,0.25)"/>
      <stop offset="100%" stop-color="rgba(0,0,0,0)"/>
    </linearGradient>
  </defs>
  <rect width="300" height="400" fill="url(#bg)" rx="8"/>
  <rect width="300" height="200" fill="url(#sh)" rx="8"/>
  <circle cx="150" cy="120" r="52" fill="rgba(255,255,255,0.18)"/>
  <text x="150" y="143" text-anchor="middle" fill="#fff" font-size="52" font-weight="700" font-family="-apple-system,BlinkMacSystemFont,Segoe UI,Roboto,sans-serif">${safeLetter}</text>
  <text x="150" y="255" text-anchor="middle" fill="#fff" font-size="17" font-weight="600" font-family="-apple-system,BlinkMacSystemFont,Segoe UI,Roboto,sans-serif">${safeTitle}</text>
  <text x="150" y="282" text-anchor="middle" fill="rgba(255,255,255,0.8)" font-size="12" font-family="-apple-system,BlinkMacSystemFont,Segoe UI,Roboto,sans-serif">${safeAuthor}</text>
  <rect x="110" y="330" width="80" height="24" rx="12" fill="rgba(255,255,255,0.12)"/>
  <text x="150" y="347" text-anchor="middle" fill="rgba(255,255,255,0.85)" font-size="9" font-family="-apple-system,BlinkMacSystemFont,Segoe UI,Roboto,sans-serif" letter-spacing="2">BOOK</text>
</svg>`;

        return 'data:image/svg+xml,' + encodeURIComponent(svg);
    },

    /**
     * Get gradient colors based on book category for the SVG placeholder.
     */
    _getCategoryColors(category) {
        const palette = {
            'Fiction': ['#4F46E5', '#7C3AED'],
            'Romantic': ['#EC4899', '#F43F5E'],
            'Fantasy': ['#0EA5E9', '#06B6D4'],
            'Science Fiction': ['#1E3A5F', '#3B82F6'],
            'Mystery': ['#1F2937', '#4B5563'],
            'Self-Help': ['#059669', '#10B981'],
            'Biography': ['#8B5CF6', '#A78BFA'],
            'History': ['#92400E', '#D97706'],
            "Children's Books": ['#F97316', '#FB923C'],
            'Informative': ['#1E40AF', '#3B82F6'],
            'Non-Fiction': ['#7C2D12', '#9A3412'],
            'Thriller': ['#111827', '#374151'],
            'Comedy': ['#CA8A04', '#EAB308'],
            'Adventure': ['#0F766E', '#14B8A6'],
            'Classic': ['#1E3A5F', '#475569'],
            'Horror': ['#1C1917', '#44403C'],
            'Dramatic': ['#831843', '#DB2777'],
            'Personal Development': ['#065F46', '#059669'],
            'Finance': ['#0F766E', '#2DD4BF'],
            'Strategy': ['#451A03', '#92400E'],
            'Memoir': ['#6D28D9', '#8B5CF6'],
            'Psychological Thriller': ['#1C1917', '#57534E'],
            'Thriller': ['#1F2937', '#6B7280'],
            'Epic Fantasy': ['#312E81', '#6366F1'],
            'Coming-of-Age': ['#7C2D12', '#EA580C'],
            'Romance': ['#BE185D', '#F472B6'],
            'Non-Fiction': ['#78350F', '#B45309'],
            'Personal Development': ['#047857', '#34D399'],
            'default': ['#4F46E5', '#7C3AED']
        };
        return palette[category] || palette['default'];
    },

    getDefaultImage() {
        return 'data:image/svg+xml,' + encodeURIComponent(
            '<svg xmlns="http://www.w3.org/2000/svg" width="300" height="400" viewBox="0 0 300 400"><defs><linearGradient id="bg" x1="0%" y1="0%" x2="100%" y2="100%"><stop offset="0%" stop-color="#9CA3AF"/><stop offset="100%" stop-color="#6B7280"/></linearGradient></defs><rect width="300" height="400" fill="url(#bg)" rx="8"/><text x="150" y="200" text-anchor="middle" fill="rgba(255,255,255,0.6)" font-size="14" font-family="sans-serif">No Cover</text></svg>'
        );
    },

    /* ============================================================
       DEFAULT BOOK SEED DATA
       ============================================================ */
    seedBooks() {
        const books = [
            {
                id: 'book_001',
                title: 'The Great Gatsby',
                author: 'F. Scott Fitzgerald',
                publisher: 'Scribner',
                isbn: '9780743273565',
                language: 'English',
                publicationDate: '1925-04-10',
                edition: 'First Edition',
                category: 'Fiction',
                genre: 'Classic',
                description: 'A story of the mysteriously wealthy Jay Gatsby and his love for the beautiful Daisy Buchanan, of lavish parties on Long Island at a time when the New York Times noted "makes your eyes pop out."',
                pages: 180,
                stock: 25,
                price: 1299,
                discountPrice: 999,
                featured: true,
                bestSeller: true,
                newArrival: false,
                inStock: true,
                images: ['https://covers.openlibrary.org/b/isbn/9780743273565-L.jpg'],
                previewVideo: '',
                rating: 4.7,
                reviewCount: 245,
                salesCount: 1520
            },
            {
                id: 'book_002',
                title: 'To Kill a Mockingbird',
                author: 'Harper Lee',
                publisher: 'J.B. Lippincott & Co.',
                isbn: '9780061120084',
                language: 'English',
                publicationDate: '1960-07-11',
                edition: 'First Edition',
                category: 'Fiction',
                genre: 'Classic',
                description: 'The unforgettable novel of a childhood in a sleepy Southern town and the crisis of conscience that rocked it.',
                pages: 281,
                stock: 30,
                price: 1499,
                discountPrice: 1199,
                featured: true,
                bestSeller: true,
                newArrival: false,
                inStock: true,
                images: ['https://covers.openlibrary.org/b/isbn/9780061120084-L.jpg'],
                previewVideo: '',
                rating: 4.8,
                reviewCount: 312,
                salesCount: 2100
            },
            {
                id: 'book_003',
                title: 'The Alchemist',
                author: 'Paulo Coelho',
                publisher: 'HarperOne',
                isbn: '9780062315007',
                language: 'English',
                publicationDate: '1988-01-01',
                edition: '25th Anniversary Edition',
                category: 'Fiction',
                genre: 'Adventure',
                description: 'A magical story about following your dreams. The Alchemist is the inspirational story of a young Spanish shepherd who journeys to the pyramids of Egypt in search of treasure.',
                pages: 197,
                stock: 50,
                price: 1099,
                discountPrice: 849,
                featured: true,
                bestSeller: true,
                newArrival: false,
                inStock: true,
                images: ['https://covers.openlibrary.org/b/isbn/9780062315007-L.jpg'],
                previewVideo: '',
                rating: 4.6,
                reviewCount: 420,
                salesCount: 3500
            },
            {
                id: 'book_004',
                title: 'Atomic Habits',
                author: 'James Clear',
                publisher: 'Avery',
                isbn: '9780735211292',
                language: 'English',
                publicationDate: '2018-10-16',
                edition: 'First Edition',
                category: 'Self-Help',
                genre: 'Personal Development',
                description: 'No matter your goals, Atomic Habits offers a proven framework for improving every day. James Clear reveals practical strategies that will teach you exactly how to form good habits, break bad ones, and master the tiny behaviors that lead to remarkable results.',
                pages: 320,
                stock: 45,
                price: 1599,
                discountPrice: 1249,
                featured: true,
                bestSeller: true,
                newArrival: false,
                inStock: true,
                images: ['https://covers.openlibrary.org/b/isbn/9780735211292-L.jpg'],
                previewVideo: '',
                rating: 4.9,
                reviewCount: 580,
                salesCount: 5000
            },
            {
                id: 'book_005',
                title: 'Pride and Prejudice',
                author: 'Jane Austen',
                publisher: 'T. Egerton',
                isbn: '9780141439518',
                language: 'English',
                publicationDate: '1813-01-28',
                edition: 'Penguin Classics',
                category: 'Romantic',
                genre: 'Romance',
                description: 'When Elizabeth Bennet first meets eligible bachelor Fitzwilliam Darcy, she thinks him arrogant and conceited; he is indifferent to her good looks and lively mind. When she later discovers that Darcy has intervened in her troubled family affairs, she begins to wonder whether first impressions are always right.',
                pages: 432,
                stock: 20,
                price: 899,
                discountPrice: 699,
                featured: false,
                bestSeller: true,
                newArrival: false,
                inStock: true,
                images: ['https://covers.openlibrary.org/b/isbn/9780141439518-L.jpg'],
                previewVideo: '',
                rating: 4.7,
                reviewCount: 310,
                salesCount: 2800
            },
            {
                id: 'book_006',
                title: 'The Hobbit',
                author: 'J.R.R. Tolkien',
                publisher: 'George Allen & Unwin',
                isbn: '9780547928227',
                language: 'English',
                publicationDate: '1937-09-21',
                edition: '75th Anniversary Edition',
                category: 'Fantasy',
                genre: 'Epic Fantasy',
                description: 'Bilbo Baggins is a hobbit who enjoys a comfortable, unambitious life, rarely traveling any farther than his pantry or cellar. But his contentment is disturbed when the wizard Gandalf and a company of dwarves arrive on his doorstep one day to whisk him away on an adventure.',
                pages: 310,
                stock: 35,
                price: 1399,
                discountPrice: 1099,
                featured: true,
                bestSeller: true,
                newArrival: false,
                inStock: true,
                images: ['https://covers.openlibrary.org/b/isbn/9780547928227-L.jpg'],
                previewVideo: '',
                rating: 4.8,
                reviewCount: 490,
                salesCount: 4200
            },
            {
                id: 'book_007',
                title: 'The Da Vinci Code',
                author: 'Dan Brown',
                publisher: 'Doubleday',
                isbn: '9780385504201',
                language: 'English',
                publicationDate: '2003-03-18',
                edition: 'First Edition',
                category: 'Mystery',
                genre: 'Thriller',
                description: 'While in Paris, Harvard symbologist Robert Langdon is awakened by a phone call in the dead of the night. The elderly curator of the Louvre has been murdered inside the museum, his body covered in baffling codes.',
                pages: 489,
                stock: 40,
                price: 1199,
                discountPrice: 949,
                featured: false,
                bestSeller: true,
                newArrival: false,
                inStock: true,
                images: ['https://covers.openlibrary.org/b/isbn/9780385504201-L.jpg'],
                previewVideo: '',
                rating: 4.4,
                reviewCount: 380,
                salesCount: 3100
            },
            {
                id: 'book_008',
                title: 'Sapiens: A Brief History of Humankind',
                author: 'Yuval Noah Harari',
                publisher: 'Harper',
                isbn: '9780062316097',
                language: 'English',
                publicationDate: '2011-01-01',
                edition: 'First Edition',
                category: 'History',
                genre: 'Non-Fiction',
                description: 'A thrilling account of humankind\'s extraordinary history—from the Stone Age to the Silicon Age—and our journey from insignificant apes to rulers of the world.',
                pages: 443,
                stock: 28,
                price: 1499,
                discountPrice: 1199,
                featured: false,
                bestSeller: false,
                newArrival: false,
                inStock: true,
                images: ['https://covers.openlibrary.org/b/isbn/9780062316097-L.jpg'],
                previewVideo: '',
                rating: 4.6,
                reviewCount: 260,
                salesCount: 1900
            },
            {
                id: 'book_009',
                title: 'The Silent Patient',
                author: 'Alex Michaelides',
                publisher: 'Celadon Books',
                isbn: '9781250301697',
                language: 'English',
                publicationDate: '2019-02-05',
                edition: 'First Edition',
                category: 'Mystery',
                genre: 'Psychological Thriller',
                description: 'Alicia Berenson\'s life is seemingly perfect. A famous painter married to an in-demand fashion photographer, she lives in a grand house in one of London\'s most desirable areas. One evening her husband Gabriel returns home late from work, and Alicia shoots him five times in the face. She never speaks another word.',
                pages: 325,
                stock: 55,
                price: 999,
                discountPrice: 749,
                featured: false,
                bestSeller: false,
                newArrival: true,
                inStock: true,
                images: ['https://covers.openlibrary.org/b/isbn/9781250301697-L.jpg'],
                previewVideo: '',
                rating: 4.5,
                reviewCount: 180,
                salesCount: 950
            },
            {
                id: 'book_010',
                title: 'The 48 Laws of Power',
                author: 'Robert Greene',
                publisher: 'Viking Press',
                isbn: '9780140280197',
                language: 'English',
                publicationDate: '1998-09-01',
                edition: 'First Edition',
                category: 'Self-Help',
                genre: 'Personal Development',
                description: 'Amoral, cunning, ruthless, and instructive, this multi-million-copy New York Times bestseller is the definitive manual for anyone interested in gaining, observing, or defending against ultimate control.',
                pages: 452,
                stock: 38,
                price: 1699,
                discountPrice: 1299,
                featured: false,
                bestSeller: true,
                newArrival: false,
                inStock: true,
                images: ['https://covers.openlibrary.org/b/isbn/9780140280197-L.jpg'],
                previewVideo: '',
                rating: 4.5,
                reviewCount: 340,
                salesCount: 2700
            },
            {
                id: 'book_011',
                title: 'Dune',
                author: 'Frank Herbert',
                publisher: 'Chilton Books',
                isbn: '9780441172719',
                language: 'English',
                publicationDate: '1965-08-01',
                edition: 'First Edition',
                category: 'Science Fiction',
                genre: 'Science Fiction',
                description: 'Set on the desert planet Arrakis, Dune is the story of the boy Paul Atreides, heir to a noble family tasked with ruling an inhospitable world where the only thing of value is the "spice" melange.',
                pages: 688,
                stock: 22,
                price: 1599,
                discountPrice: 1249,
                featured: false,
                bestSeller: false,
                newArrival: false,
                inStock: true,
                images: ['https://covers.openlibrary.org/b/isbn/9780441172719-L.jpg'],
                previewVideo: '',
                rating: 4.7,
                reviewCount: 290,
                salesCount: 1800
            },
            {
                id: 'book_012',
                title: 'The Catcher in the Rye',
                author: 'J.D. Salinger',
                publisher: 'Little, Brown and Company',
                isbn: '9780316769488',
                language: 'English',
                publicationDate: '1951-07-16',
                edition: 'First Edition',
                category: 'Fiction',
                genre: 'Coming-of-Age',
                description: 'The hero-narrator of this novel, Holden Caulfield, is an ancient child of sixteen, a native New Yorker, who has been expelled from an exclusive prep school for academic failure.',
                pages: 234,
                stock: 18,
                price: 1099,
                discountPrice: 849,
                featured: false,
                bestSeller: false,
                newArrival: false,
                inStock: true,
                images: ['https://covers.openlibrary.org/b/isbn/9780316769488-L.jpg'],
                previewVideo: '',
                rating: 4.3,
                reviewCount: 220,
                salesCount: 1600
            },
            {
                id: 'book_013',
                title: 'Think and Grow Rich',
                author: 'Napoleon Hill',
                publisher: 'The Ralston Society',
                isbn: '9781585424337',
                language: 'English',
                publicationDate: '1937-01-01',
                edition: 'Original Edition',
                category: 'Self-Help',
                genre: 'Personal Development',
                description: 'Think and Grow Rich is a motivational personal development and self-help book written by Napoleon Hill and inspired by a suggestion from business magnate and later-philanthropist Andrew Carnegie.',
                pages: 233,
                stock: 42,
                price: 799,
                discountPrice: 599,
                featured: false,
                bestSeller: true,
                newArrival: false,
                inStock: true,
                images: ['https://covers.openlibrary.org/b/isbn/9781585424337-L.jpg'],
                previewVideo: '',
                rating: 4.6,
                reviewCount: 450,
                salesCount: 3800
            },
            {
                id: 'book_014',
                title: 'The Psychology of Money',
                author: 'Morgan Housel',
                publisher: 'Harriman House',
                isbn: '9780857197689',
                language: 'English',
                publicationDate: '2020-09-08',
                edition: 'First Edition',
                category: 'Informative',
                genre: 'Finance',
                description: 'Doing well with money isn\'t necessarily about what you know. It\'s about how you behave. And behavior is hard to teach, even to really smart people.',
                pages: 256,
                stock: 60,
                price: 1299,
                discountPrice: 999,
                featured: false,
                bestSeller: false,
                newArrival: true,
                inStock: true,
                images: ['https://covers.openlibrary.org/b/isbn/9780857197689-L.jpg'],
                previewVideo: '',
                rating: 4.8,
                reviewCount: 150,
                salesCount: 800
            },
            {
                id: 'book_015',
                title: 'Educated',
                author: 'Tara Westover',
                publisher: 'Random House',
                isbn: '9780399590504',
                language: 'English',
                publicationDate: '2018-02-20',
                edition: 'First Edition',
                category: 'Biography',
                genre: 'Memoir',
                description: 'An unforgettable memoir about a young girl who, kept out of school, leaves her survivalist family and goes on to earn a PhD from Cambridge University.',
                pages: 334,
                stock: 20,
                price: 1399,
                discountPrice: 1099,
                featured: false,
                bestSeller: false,
                newArrival: true,
                inStock: true,
                images: ['https://covers.openlibrary.org/b/isbn/9780399590504-L.jpg'],
                previewVideo: '',
                rating: 4.7,
                reviewCount: 200,
                salesCount: 1100
            },
            {
                id: 'book_016',
                title: 'Harry Potter and the Sorcerer\'s Stone',
                author: 'J.K. Rowling',
                publisher: 'Bloomsbury',
                isbn: '9780747532699',
                language: 'English',
                publicationDate: '1997-06-26',
                edition: 'First Edition',
                category: 'Fantasy',
                genre: 'Fantasy',
                description: 'Harry Potter has never even heard of Hogwarts when the letters start dropping on the doormat at number four, Privet Drive. Addressed in green ink on yellowish parchment with a purple seal, they are swiftly confiscated by his grisly aunt and uncle.',
                pages: 309,
                stock: 65,
                price: 1499,
                discountPrice: 1199,
                featured: true,
                bestSeller: true,
                newArrival: false,
                inStock: true,
                images: ['https://covers.openlibrary.org/b/isbn/9780747532699-L.jpg'],
                previewVideo: '',
                rating: 4.9,
                reviewCount: 850,
                salesCount: 7800
            },
            {
                id: 'book_017',
                title: 'The Art of War',
                author: 'Sun Tzu',
                publisher: 'Various',
                isbn: '9781590302255',
                language: 'English',
                publicationDate: '~5th Century BC',
                edition: 'Deluxe Edition',
                category: 'Informative',
                genre: 'Strategy',
                description: 'The Art of War is an ancient Chinese military treatise that is attributed to the Chinese military strategist Sun Tzu. The work is composed of 13 chapters, each devoted to an aspect of warfare and how it applies to military strategy and tactics.',
                pages: 68,
                stock: 30,
                price: 599,
                discountPrice: 449,
                featured: false,
                bestSeller: true,
                newArrival: false,
                inStock: true,
                images: ['https://covers.openlibrary.org/b/isbn/9781590302255-L.jpg'],
                previewVideo: '',
                rating: 4.5,
                reviewCount: 380,
                salesCount: 4500
            },
            {
                id: 'book_018',
                title: 'The Lion, the Witch and the Wardrobe',
                author: 'C.S. Lewis',
                publisher: 'Geoffrey Bles',
                isbn: '9780064471046',
                language: 'English',
                publicationDate: '1950-10-16',
                edition: 'Illustrated Edition',
                category: 'Children\'s Books',
                genre: 'Fantasy',
                description: 'Four adventurous siblings—Peter, Susan, Edmund, and Lucy Pevensie—step through a wardrobe door and into the land of Narnia, a land frozen in eternal winter and enslaved by the power of the White Witch.',
                pages: 206,
                stock: 35,
                price: 899,
                discountPrice: 699,
                featured: false,
                bestSeller: false,
                newArrival: false,
                inStock: true,
                images: [],
                previewVideo: '',
                rating: 4.7,
                reviewCount: 280,
                salesCount: 2200
            },
            {
                id: 'book_019',
                title: 'Becoming',
                author: 'Michelle Obama',
                publisher: 'Crown Publishing',
                isbn: '9781524763138',
                language: 'English',
                publicationDate: '2018-11-13',
                edition: 'First Edition',
                category: 'Biography',
                genre: 'Memoir',
                description: 'In her memoir, former First Lady Michelle Obama chronicles the experiences that have shaped her—from her childhood on the South Side of Chicago to her years as an executive, to her time in the world\'s most famous house.',
                pages: 448,
                stock: 25,
                price: 1699,
                discountPrice: 1349,
                featured: false,
                bestSeller: false,
                newArrival: false,
                inStock: true,
                images: [],
                previewVideo: '',
                rating: 4.8,
                reviewCount: 320,
                salesCount: 2400
            },
            {
                id: 'book_020',
                title: 'The Subtle Art of Not Giving a F*ck',
                author: 'Mark Manson',
                publisher: 'HarperOne',
                isbn: '9780062457714',
                language: 'English',
                publicationDate: '2016-09-13',
                edition: 'First Edition',
                category: 'Self-Help',
                genre: 'Personal Development',
                description: 'A generation-defining self-help guide that shows us that sometimes turning our back on conventional life wisdom is the way to a better life.',
                pages: 224,
                stock: 48,
                price: 1199,
                discountPrice: 949,
                featured: false,
                bestSeller: true,
                newArrival: false,
                inStock: true,
                images: [],
                previewVideo: '',
                rating: 4.4,
                reviewCount: 410,
                salesCount: 3200
            }
        ];

        this.setBooks(books);
        console.log(`[Storage] Seeded ${books.length} default books.`);
    }
};

// Initialize storage on page load
document.addEventListener('DOMContentLoaded', () => {
    Storage.init();
});

