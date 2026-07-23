/* ============================================================
   THE BOOKISH MIND - Main Application Script
   Handles navigation, header, hero slider, common UI
   interactions, and global page initialization.
   ============================================================ */

const App = {
    init() {
        this.setupNavigation();
        this.setupHeroSlider();
        this.setupSearch();
        this.setupNewsletter();
        this.setupNotifications();
        this.setupSmoothScroll();
        this.updateCartBadge();
        this.updateWishlistBadge();
        this.renderFeaturedBooks();
        this.renderNewArrivals();
        this.renderBestSellers();
        this.renderCategories();
        this.renderTestimonials();
        console.log('[App] Initialized successfully.');
    },

    /* ============================================================
       NAVIGATION
       ============================================================ */
    setupNavigation() {
        const hamburger = document.querySelector('.hamburger');
        const navList = document.querySelector('.nav-list');

        if (hamburger && navList) {
            hamburger.addEventListener('click', () => {
                hamburger.classList.toggle('active');
                navList.classList.toggle('open');
            });

            // Close menu on link click (mobile)
            navList.querySelectorAll('.nav-link').forEach(link => {
                link.addEventListener('click', () => {
                    hamburger.classList.remove('active');
                    navList.classList.remove('open');
                });
            });
        }

        // Header scroll effect
        const header = document.querySelector('.header');
        if (header) {
            window.addEventListener('scroll', () => {
                header.classList.toggle('scrolled', window.scrollY > 50);
            });
        }

        // Set active nav link based on current page
        this.setActiveNavLink();
    },

    setActiveNavLink() {
        const currentPage = window.location.pathname.split('/').pop() || 'index.html';
        document.querySelectorAll('.nav-link').forEach(link => {
            const href = link.getAttribute('href');
            if (href === currentPage) {
                link.classList.add('active');
            } else {
                link.classList.remove('active');
            }
        });
    },

    /* ============================================================
       HERO SLIDER
       ============================================================ */
    setupHeroSlider() {
        const slides = document.querySelectorAll('.hero-slide');
        if (slides.length === 0) return;

        let currentSlide = 0;
        const totalSlides = slides.length;

        // Show first slide
        slides[0].classList.add('active');

        // Auto slide every 5 seconds
        setInterval(() => {
            slides[currentSlide].classList.remove('active');
            currentSlide = (currentSlide + 1) % totalSlides;
            slides[currentSlide].classList.add('active');
        }, 5000);
    },

    /* ============================================================
       SEARCH FUNCTIONALITY
       ============================================================ */
    setupSearch() {
        const searchForm = document.querySelector('.search-box');
        if (!searchForm) return;

        const input = searchForm.querySelector('input');
        const button = searchForm.querySelector('button');

        const performSearch = () => {
            const query = input.value.trim();
            if (query.length > 0) {
                window.location.href = `books.html?search=${encodeURIComponent(query)}`;
            }
        };

        button.addEventListener('click', performSearch);
        input.addEventListener('keypress', (e) => {
            if (e.key === 'Enter') performSearch();
        });
    },

    /* ============================================================
       NEWSLETTER
       ============================================================ */
    setupNewsletter() {
        const form = document.querySelector('.newsletter-form');
        if (!form) return;

        form.addEventListener('submit', (e) => {
            e.preventDefault();
            const input = form.querySelector('input');
            const email = input.value.trim();

            if (email && this.isValidEmail(email)) {
                App.showNotification('Successfully subscribed to our newsletter!', 'success');
                input.value = '';
                // Save subscriber locally
                const subscribers = JSON.parse(localStorage.getItem('tbm_subscribers') || '[]');
                subscribers.push({ email, subscribedAt: new Date().toISOString() });
                localStorage.setItem('tbm_subscribers', JSON.stringify(subscribers));
            } else {
                App.showNotification('Please enter a valid email address.', 'error');
            }
        });
    },

    isValidEmail(email) {
        return /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email);
    },

    /* ============================================================
       NOTIFICATIONS (Toast Messages)
       ============================================================ */
    setupNotifications() {
        // Create notification container if it doesn't exist
        if (!document.querySelector('.notification')) {
            const notif = document.createElement('div');
            notif.className = 'notification';
            notif.id = 'global-notification';
            document.body.appendChild(notif);
        }
    },

    showNotification(message, type = 'info', duration = 3000) {
        const notif = document.getElementById('global-notification');
        if (!notif) return;

        // Clear any existing timeout
        if (notif._timeout) clearTimeout(notif._timeout);

        notif.textContent = message;
        notif.className = `notification ${type}`;
        notif.classList.add('show');

        notif._timeout = setTimeout(() => {
            notif.classList.remove('show');
        }, duration);
    },

    /* ============================================================
       SMOOTH SCROLL
       ============================================================ */
    setupSmoothScroll() {
        document.querySelectorAll('a[href^="#"]').forEach(anchor => {
            anchor.addEventListener('click', function (e) {
                const targetId = this.getAttribute('href');
                if (targetId === '#') return;

                const target = document.querySelector(targetId);
                if (target) {
                    e.preventDefault();
                    const headerOffset = 80;
                    const elementPosition = target.getBoundingClientRect().top;
                    const offsetPosition = elementPosition + window.pageYOffset - headerOffset;

                    window.scrollTo({
                        top: offsetPosition,
                        behavior: 'smooth'
                    });
                }
            });
        });
    },

    /* ============================================================
       RENDER FEATURED BOOKS ON HOMEPAGE
       ============================================================ */
    renderFeaturedBooks() {
        const container = document.getElementById('featured-books-container');
        if (!container) return;

        const books = Storage.filterBooks({ featured: true }).slice(0, 8);
        container.innerHTML = books.map(book => this.createBookCardHTML(book)).join('');
        this.attachBookCardEvents(container);
    },

    renderNewArrivals() {
        const container = document.getElementById('new-arrivals-container');
        if (!container) return;

        const books = Storage.filterBooks({ newArrival: true });
        // If not enough new arrival tagged, get most recent books
        let displayBooks = books.length >= 4 ? books :
            Storage.getBooks().sort((a, b) => new Date(b.createdAt || 0) - new Date(a.createdAt || 0)).slice(0, 8);

        container.innerHTML = displayBooks.map(book => this.createBookCardHTML(book)).join('');
        this.attachBookCardEvents(container);
    },

    renderBestSellers() {
        const container = document.getElementById('bestsellers-container');
        if (!container) return;

        const books = Storage.filterBooks({ bestSeller: true }).slice(0, 8);
        container.innerHTML = books.map(book => this.createBookCardHTML(book)).join('');
        this.attachBookCardEvents(container);
    },

    /* ============================================================
       RENDER CATEGORIES
       ============================================================ */
    renderCategories() {
        const container = document.querySelector('.categories-grid');
        if (!container) return;

        const categories = [
            { name: 'Fiction', icon: '📚', count: 0 },
            { name: 'Romantic', icon: '💕', count: 0 },
            { name: 'Comedy', icon: '😂', count: 0 },
            { name: 'Action', icon: '💥', count: 0 },
            { name: 'Dramatic', icon: '🎭', count: 0 },
            { name: 'Learning', icon: '📖', count: 0 },
            { name: 'Non-Fiction', icon: '📘', count: 0 },
            { name: 'Mystery', icon: '🔍', count: 0 },
            { name: 'Thriller', icon: '🔪', count: 0 },
            { name: 'Science Fiction', icon: '🚀', count: 0 },
            { name: 'Fantasy', icon: '🐉', count: 0 },
            { name: 'Biography', icon: '👤', count: 0 },
            { name: 'History', icon: '🏛️', count: 0 },
            { name: "Children's Books", icon: '🧒', count: 0 },
            { name: 'Self-Help', icon: '💪', count: 0 },
            { name: 'Informative', icon: '📊', count: 0 }
        ];

        const allBooks = Storage.getBooks() || [];

        categories.forEach(cat => {
            cat.count = allBooks.filter(b => b.category === cat.name).length;
        });

        container.innerHTML = categories.map(cat => `
      <a href="books.html?category=${encodeURIComponent(cat.name)}" class="category-card">
        <span class="category-icon">${cat.icon}</span>
        <span class="category-name">${cat.name}</span>
        <span class="category-count">${cat.count} Books</span>
      </a>
    `).join('');
    },

    /* ============================================================
       RENDER TESTIMONIALS
       ============================================================ */
    renderTestimonials() {
        const container = document.querySelector('.testimonial-grid');
        if (!container) return;

        const testimonials = [
            {
                name: 'Sarah Ahmed',
                title: 'Avid Reader',
                avatar: '',
                text: '"The Bookish Mind has completely transformed my reading experience. The quality of books, the fast delivery, and the amazing customer service keep me coming back again and again."',
                rating: 5
            },
            {
                name: 'Ali Khan',
                title: 'Book Collector',
                avatar: '',
                text: '"I love how detailed each book listing is — from preview videos to sample chapters. I can always make an informed purchase. Highly recommended for any book lover!"',
                rating: 5
            },
            {
                name: 'Fatima Zaidi',
                title: 'Literature Student',
                avatar: '',
                text: '"Finding rare editions and classic literature used to be so difficult. The Bookish Mind has an incredible collection and the prices are very reasonable. A true treasure for readers."',
                rating: 4
            }
        ];

        container.innerHTML = testimonials.map(t => `
      <div class="testimonial-card">
        <div class="testimonial-stars">
          ${'<i class="fas fa-star"></i>'.repeat(t.rating)}${'<i class="fas fa-star star-empty"></i>'.repeat(5 - t.rating)}
        </div>
        <p class="testimonial-text">${t.text}</p>
        <div class="testimonial-author">
          <img src="${t.avatar || 'https://via.placeholder.com/48x48?text=' + t.name.charAt(0)}" alt="${t.name}" class="author-avatar">
          <div>
            <div class="author-name">${t.name}</div>
            <div class="author-title">${t.title}</div>
          </div>
        </div>
      </div>
    `).join('');
    },

    /* ============================================================
       BOOK CARD HTML GENERATOR
       ============================================================ */
    createBookCardHTML(book) {
        const inWishlist = Storage.isInWishlist(book.id);
        const price = book.discountPrice || book.price;
        const discountPercent = book.discountPrice
            ? Math.round(((book.price - book.discountPrice) / book.price) * 100)
            : 0;

        return `
      <div class="book-card" data-book-id="${book.id}">
        <div class="book-badges">
          ${book.featured ? '<span class="badge badge-featured">Featured</span>' : ''}
          ${book.bestSeller ? '<span class="badge badge-best-seller">Best Seller</span>' : ''}
          ${book.newArrival ? '<span class="badge badge-new-arrival">New</span>' : ''}
          ${!book.inStock ? '<span class="badge badge-out-of-stock">Out of Stock</span>' : ''}
          ${discountPercent > 0 ? `<span class="badge badge-sale">-${discountPercent}%</span>` : ''}
        </div>
        <div class="book-image-wrapper">
          <img src="${Storage.getBookImageUrl(book)}" alt="${book.title}" class="book-image" loading="lazy">
          <div class="book-actions">
            <button class="book-action-btn wishlist-btn ${inWishlist ? 'active' : ''}" title="${inWishlist ? 'Remove from Wishlist' : 'Add to Wishlist'}">
              <i class="fas ${inWishlist ? 'fa-heart' : 'fa-heart'}"></i>
            </button>
            <button class="book-action-btn quick-view-btn" title="Quick View">
              <i class="fas fa-eye"></i>
            </button>
          </div>
        </div>
        <div class="book-info">
          <div class="book-category">${book.category}</div>
          <a href="book-details.html?id=${book.id}" class="book-title">${book.title}</a>
          <div class="book-author">by ${book.author}</div>
          <div class="book-rating">
            ${this.renderStars(book.rating || 0)}
            <span class="rating-count">(${book.reviewCount || 0})</span>
          </div>
          <div class="book-price">
            <span class="current-price">${Storage.formatPrice(price)}</span>
            ${book.discountPrice ? `<span class="original-price">${Storage.formatPrice(book.price)}</span>` : ''}
            ${discountPercent > 0 ? `<span class="discount-badge">-${discountPercent}%</span>` : ''}
          </div>
          <button class="add-to-cart-btn" ${!book.inStock ? 'disabled' : ''}>
            ${book.inStock ? '<i class="fas fa-shopping-cart"></i> Add to Cart' : 'Out of Stock'}
          </button>
        </div>
      </div>
    `;
    },

    renderStars(rating) {
        const full = Math.floor(rating);
        const half = rating % 1 >= 0.5 ? 1 : 0;
        const empty = 5 - full - half;
        return (
            '<i class="fas fa-star"></i>'.repeat(full) +
            (half ? '<i class="fas fa-star-half-alt"></i>' : '') +
            '<i class="fas fa-star star-empty"></i>'.repeat(empty)
        );
    },

    /* ============================================================
       ATTACH EVENTS TO BOOK CARDS
       ============================================================ */
    attachBookCardEvents(container) {
        // Add to Cart
        container.querySelectorAll('.add-to-cart-btn').forEach(btn => {
            btn.addEventListener('click', (e) => {
                const card = btn.closest('.book-card');
                const bookId = card.dataset.bookId;
                Storage.addToCart(bookId);
                this.showNotification('Book added to cart!', 'success');
            });
        });

        // Wishlist toggle
        container.querySelectorAll('.wishlist-btn').forEach(btn => {
            btn.addEventListener('click', (e) => {
                e.preventDefault();
                const card = btn.closest('.book-card');
                const bookId = card.dataset.bookId;
                const result = Storage.toggleWishlist(bookId);

                if (result.added) {
                    btn.classList.add('active');
                    btn.title = 'Remove from Wishlist';
                    this.showNotification('Added to wishlist!', 'success');
                } else {
                    btn.classList.remove('active');
                    btn.title = 'Add to Wishlist';
                    this.showNotification('Removed from wishlist.', 'info');
                }
            });
        });

        // Quick View
        container.querySelectorAll('.quick-view-btn').forEach(btn => {
            btn.addEventListener('click', (e) => {
                e.preventDefault();
                const card = btn.closest('.book-card');
                const bookId = card.dataset.bookId;
                window.location.href = `book-details.html?id=${bookId}`;
            });
        });
    },

    /* ============================================================
       LOAD BOOKS GRID (for books.html)
       ============================================================ */
    loadBooksGrid(containerId = 'books-grid-container') {
        const container = document.getElementById(containerId);
        if (!container) return;

        const urlParams = new URLSearchParams(window.location.search);
        const searchQuery = urlParams.get('search');
        const categoryFilter = urlParams.get('category');

        let books = Storage.getBooks() || [];

        // Apply search
        if (searchQuery) {
            books = Storage.searchBooks(searchQuery);
            // Update page title
            const titleEl = document.querySelector('.page-header h1');
            if (titleEl) titleEl.textContent = `Search: "${searchQuery}"`;
        }

        // Apply category filter
        if (categoryFilter) {
            books = books.filter(b => b.category === categoryFilter);
            const titleEl = document.querySelector('.page-header h1');
            if (titleEl) titleEl.textContent = categoryFilter;
        }

        // Apply active filters from filter bar
        const filterCategory = document.getElementById('filter-category');
        const filterGenre = document.getElementById('filter-genre');
        const filterLanguage = document.getElementById('filter-language');
        const filterSort = document.getElementById('filter-sort');

        if (filterCategory && filterCategory.value) {
            books = books.filter(b => b.category === filterCategory.value);
        }
        if (filterGenre && filterGenre.value) {
            books = books.filter(b => b.genre === filterGenre.value);
        }
        if (filterLanguage && filterLanguage.value) {
            books = books.filter(b => b.language === filterLanguage.value);
        }

        // Sort
        if (filterSort) {
            switch (filterSort.value) {
                case 'price-low':
                    books.sort((a, b) => (a.discountPrice || a.price) - (b.discountPrice || b.price));
                    break;
                case 'price-high':
                    books.sort((a, b) => (b.discountPrice || b.price) - (a.discountPrice || a.price));
                    break;
                case 'rating':
                    books.sort((a, b) => (b.rating || 0) - (a.rating || 0));
                    break;
                case 'newest':
                    books.sort((a, b) => new Date(b.publicationDate || 0) - new Date(a.publicationDate || 0));
                    break;
                case 'name':
                    books.sort((a, b) => a.title.localeCompare(b.title));
                    break;
                default:
                    books.sort((a, b) => b.salesCount - a.salesCount);
            }
        }

        if (books.length === 0) {
            container.innerHTML = `
        <div class="cart-empty">
          <i class="fas fa-book-open"></i>
          <h2>No Books Found</h2>
          <p>We couldn't find any books matching your criteria. Try adjusting your filters.</p>
          <a href="books.html" class="btn btn-primary">View All Books</a>
        </div>
      `;
            return;
        }

        container.innerHTML = books.map(book => this.createBookCardHTML(book)).join('');
        this.attachBookCardEvents(container);

        // Update result count
        const countEl = document.querySelector('.filter-result-count');
        if (countEl) {
            countEl.textContent = `${books.length} book${books.length !== 1 ? 's' : ''} found`;
        }
    },

    /* ============================================================
       UPDATE BADGES
       ============================================================ */
    updateCartBadge() {
        Storage.updateCartBadge();
    },

    updateWishlistBadge() {
        Storage.updateWishlistBadge();
    }
};

// Initialize on page load
document.addEventListener('DOMContentLoaded', () => {
    App.init();
});
