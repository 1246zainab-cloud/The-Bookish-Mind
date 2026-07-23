/* ============================================================
   THE BOOKISH MIND - Books Listing & Details Module
   Handles the books grid page, filter functionality,
   and the book details page with gallery and reviews.
   ============================================================ */

const BooksApp = {
  init() {
    this.setupFilters();
    this.loadBookDetails();
    console.log('[BooksApp] Initialized.');
  },

  /* ============================================================
     FILTERS (for books.html)
     ============================================================ */
  setupFilters() {
    const filterCategory = document.getElementById('filter-category');
    const filterGenre = document.getElementById('filter-genre');
    const filterLanguage = document.getElementById('filter-language');
    const filterSort = document.getElementById('filter-sort');
    const searchInput = document.querySelector('.search-box input');

    // Populate filter dropdowns dynamically
    this.populateFilters();

    const applyFilters = () => {
      App.loadBooksGrid('books-grid-container');
    };

    // Attach change events
    [filterCategory, filterGenre, filterLanguage, filterSort].forEach(el => {
      if (el) el.addEventListener('change', applyFilters);
    });

    // Search input
    if (searchInput) {
      const searchBtn = searchInput.closest('.search-box')?.querySelector('button');
      if (searchBtn) {
        searchBtn.addEventListener('click', () => {
          const query = searchInput.value.trim();
          if (query) {
            window.location.href = `books.html?search=${encodeURIComponent(query)}`;
          }
        });
      }
      searchInput.addEventListener('keypress', (e) => {
        if (e.key === 'Enter') {
          const query = searchInput.value.trim();
          if (query) {
            window.location.href = `books.html?search=${encodeURIComponent(query)}`;
          }
        }
      });
    }

    // Load initial books
    App.loadBooksGrid('books-grid-container');
  },

  populateFilters() {
    const books = Storage.getBooks() || [];

    // Category filter
    const categoryFilter = document.getElementById('filter-category');
    if (categoryFilter) {
      const categories = [...new Set(books.map(b => b.category))].sort();
      categories.forEach(cat => {
        const option = document.createElement('option');
        option.value = cat;
        option.textContent = cat;
        categoryFilter.appendChild(option);
      });

      // Set from URL params
      const urlParams = new URLSearchParams(window.location.search);
      const categoryParam = urlParams.get('category');
      if (categoryParam) {
        categoryFilter.value = categoryParam;
      }
    }

    // Genre filter
    const genreFilter = document.getElementById('filter-genre');
    if (genreFilter) {
      const genres = [...new Set(books.map(b => b.genre))].sort();
      genres.forEach(genre => {
        const option = document.createElement('option');
        option.value = genre;
        option.textContent = genre;
        genreFilter.appendChild(option);
      });
    }

    // Language filter
    const languageFilter = document.getElementById('filter-language');
    if (languageFilter) {
      const languages = [...new Set(books.map(b => b.language))].sort();
      languages.forEach(lang => {
        const option = document.createElement('option');
        option.value = lang;
        option.textContent = lang;
        languageFilter.appendChild(option);
      });
    }
  },

  /* ============================================================
     BOOK DETAILS PAGE
     ============================================================ */
  loadBookDetails() {
    const container = document.getElementById('book-details-container');
    if (!container) return;

    const urlParams = new URLSearchParams(window.location.search);
    const bookId = urlParams.get('id');

    if (!bookId) {
      container.innerHTML = `
        <div class="cart-empty" style="padding:var(--space-4xl);">
          <i class="fas fa-book-open"></i>
          <h2>Book Not Found</h2>
          <p>No book ID specified. Please browse our collection.</p>
          <a href="books.html" class="btn btn-primary">Browse Books</a>
        </div>
      `;
      return;
    }

    const book = Storage.getBookById(bookId);
    if (!book) {
      container.innerHTML = `
        <div class="cart-empty" style="padding:var(--space-4xl);">
          <i class="fas fa-exclamation-circle"></i>
          <h2>Book Not Found</h2>
          <p>The book you are looking for does not exist or may have been removed.</p>
          <a href="books.html" class="btn btn-primary">Browse Books</a>
        </div>
      `;
      return;
    }

    this.renderBookDetails(book);
    this.renderBookReviews(book);
  },

  renderBookDetails(book) {
    const container = document.getElementById('book-details-container');
    if (!container) return;

    const price = book.discountPrice || book.price;
    const discountPercent = book.discountPrice
      ? Math.round(((book.price - book.discountPrice) / book.price) * 100)
      : 0;

    const mainImage = Storage.getBookImageUrl(book);

    const galleryImages = book.images && book.images.length > 1
      ? book.images
      : [Storage.getBookImageUrl(book)];

    // Build page title
    document.title = `${book.title} - The Bookish Mind`;

    // Update breadcrumb
    const breadcrumbCurrent = document.querySelector('.breadcrumb-inner .current');
    if (breadcrumbCurrent) breadcrumbCurrent.textContent = book.title;

    // Update page header
    const pageTitle = document.querySelector('.page-header h1');
    if (pageTitle) pageTitle.textContent = book.title;

    container.innerHTML = `
      <div class="book-details-grid">
        <!-- Gallery -->
        <div class="gallery">
          <img src="${mainImage}" alt="${book.title}" class="main-image" id="book-main-image">
          <div class="gallery-thumbnails">
            ${galleryImages.map((img, i) => `
              <img src="${img}" alt="${book.title}" class="gallery-thumb ${i === 0 ? 'active' : ''}" data-image="${img}" onclick="BooksApp.switchImage(this)">
            `).join('')}
          </div>
          ${book.previewVideo ? `
            <video controls class="preview-video" style="margin-top:var(--space-md);">
              <source src="${book.previewVideo}" type="video/mp4">
              Your browser does not support the video tag.
            </video>
          ` : '<div style="margin-top:var(--space-md);padding:var(--space-md);background:var(--color-light-cream);border-radius:var(--radius-md);text-align:center;color:var(--color-medium-gray);font-size:0.9rem;"><i class="fas fa-video-slash"></i> No preview video available</div>'}
        </div>

        <!-- Book Info -->
        <div class="book-info-section">
          <div class="book-category">${book.category}</div>
          <h1>${book.title}</h1>
          <div class="book-author">by ${book.author}</div>
          <div class="book-rating">
            ${App.renderStars(book.rating || 0)}
            <span>${book.rating || 'N/A'} (${book.reviewCount || 0} reviews)</span>
          </div>
          <div class="book-price">
            <span class="current">${Storage.formatPrice(price)}</span>
            ${book.discountPrice ? `<span class="original">${Storage.formatPrice(book.price)}</span>` : ''}
            ${discountPercent > 0 ? `<span class="discount">Save ${discountPercent}%</span>` : ''}
          </div>
          <p class="book-description">${book.description || 'No description available.'}</p>

          <!-- Book Meta -->
          <div class="book-meta">
            <div class="meta-item">
              <span class="meta-label">Publisher:</span>
              <span class="meta-value">${book.publisher || 'N/A'}</span>
            </div>
            <div class="meta-item">
              <span class="meta-label">ISBN:</span>
              <span class="meta-value">${book.isbn || 'N/A'}</span>
            </div>
            <div class="meta-item">
              <span class="meta-label">Language:</span>
              <span class="meta-value">${book.language || 'N/A'}</span>
            </div>
            <div class="meta-item">
              <span class="meta-label">Pages:</span>
              <span class="meta-value">${book.pages || 'N/A'}</span>
            </div>
            <div class="meta-item">
              <span class="meta-label">Publication:</span>
              <span class="meta-value">${book.publicationDate || 'N/A'}</span>
            </div>
            <div class="meta-item">
              <span class="meta-label">Genre:</span>
              <span class="meta-value">${book.genre || 'N/A'}</span>
            </div>
            <div class="meta-item">
              <span class="meta-label">Edition:</span>
              <span class="meta-value">${book.edition || 'N/A'}</span>
            </div>
            <div class="meta-item">
              <span class="meta-label">Stock:</span>
              <span class="meta-value">${book.stock || 0} copies</span>
            </div>
          </div>

          <!-- Availability -->
          <div class="book-availability ${book.inStock ? 'in-stock' : 'out-of-stock'}">
            <i class="fas ${book.inStock ? 'fa-check-circle' : 'fa-times-circle'}"></i>
            <span>${book.inStock ? 'In Stock - Ready to Ship' : 'Currently Out of Stock'}</span>
          </div>

          <!-- Actions -->
          <div class="book-actions">
            <div class="quantity-selector">
              <button id="qty-decrease">-</button>
              <input type="number" id="qty-input" value="1" min="1" max="${book.stock || 1}">
              <button id="qty-increase">+</button>
            </div>
            <button class="btn btn-primary btn-lg" id="add-to-cart-detail" ${!book.inStock ? 'disabled' : ''}>
              <i class="fas fa-shopping-cart"></i> Add to Cart
            </button>
            <button class="btn btn-gold-outline btn-lg" id="buy-now-btn" ${!book.inStock ? 'disabled' : ''}>
              <i class="fas fa-bolt"></i> Buy Now
            </button>
            <button class="btn btn-outline btn-lg" id="wishlist-toggle-detail">
              <i class="fas ${Storage.isInWishlist(book.id) ? 'fa-heart' : 'fa-heart'}"></i>
              ${Storage.isInWishlist(book.id) ? 'Remove from Wishlist' : 'Add to Wishlist'}
            </button>
          </div>
        </div>
      </div>
    `;

    // Attach detail page events
    this.attachDetailEvents(book);
  },

  attachDetailEvents(book) {
    // Quantity selector
    const decreaseBtn = document.getElementById('qty-decrease');
    const increaseBtn = document.getElementById('qty-increase');
    const qtyInput = document.getElementById('qty-input');

    if (decreaseBtn && qtyInput) {
      decreaseBtn.addEventListener('click', () => {
        let val = parseInt(qtyInput.value) - 1;
        if (val < 1) val = 1;
        qtyInput.value = val;
      });
    }

    if (increaseBtn && qtyInput) {
      increaseBtn.addEventListener('click', () => {
        let val = parseInt(qtyInput.value) + 1;
        if (val > (book.stock || 99)) val = book.stock || 99;
        qtyInput.value = val;
      });
    }

    // Add to Cart
    const addToCartBtn = document.getElementById('add-to-cart-detail');
    if (addToCartBtn) {
      addToCartBtn.addEventListener('click', () => {
        const qty = parseInt(qtyInput?.value || 1);
        Storage.addToCart(book.id, qty);
        App.showNotification(`"${book.title}" added to cart!`, 'success');
      });
    }

    // Buy Now
    const buyNowBtn = document.getElementById('buy-now-btn');
    if (buyNowBtn) {
      buyNowBtn.addEventListener('click', () => {
        const qty = parseInt(qtyInput?.value || 1);
        Storage.addToCart(book.id, qty);

        // Create minimal checkout data
        const price = book.discountPrice || book.price;
        sessionStorage.setItem('tbm_checkout', JSON.stringify({
          items: [{
            bookId: book.id,
            title: book.title,
            author: book.author,
            quantity: qty,
            price: price,
            originalPrice: book.price,
            image: book.images?.[0] || ''
          }],
          subtotal: price * qty,
          shipping: 149,
          tax: Storage.calculateTax(price * qty),
          discount: 0,
          total: price * qty + 149 + Storage.calculateTax(price * qty),
          coupon: null
        }));

        window.location.href = 'checkout.html';
      });
    }

    // Wishlist toggle
    const wishlistBtn = document.getElementById('wishlist-toggle-detail');
    if (wishlistBtn) {
      wishlistBtn.addEventListener('click', () => {
        const result = Storage.toggleWishlist(book.id);
        if (result.added) {
          wishlistBtn.innerHTML = '<i class="fas fa-heart"></i> Remove from Wishlist';
          App.showNotification('Added to wishlist!', 'success');
        } else {
          wishlistBtn.innerHTML = '<i class="fas fa-heart"></i> Add to Wishlist';
          App.showNotification('Removed from wishlist.', 'info');
        }
      });
    }
  },

  switchImage(thumb) {
    const mainImage = document.getElementById('book-main-image');
    if (!mainImage) return;

    mainImage.src = thumb.dataset.image;
    document.querySelectorAll('.gallery-thumb').forEach(t => t.classList.remove('active'));
    thumb.classList.add('active');
  },

  /* ============================================================
     REVIEWS
     ============================================================ */
  renderBookReviews(book) {
    const container = document.getElementById('book-reviews-container');
    if (!container) return;

    // Generate sample reviews based on book rating
    const sampleReviews = this.generateSampleReviews(book);

    container.innerHTML = `
      <div class="reviews-section">
        <h2>Customer Reviews (${sampleReviews.length})</h2>
        ${sampleReviews.map(review => `
          <div class="review-card">
            <div class="review-header">
              <img src="https://via.placeholder.com/44x44?text=${review.name.charAt(0)}" alt="${review.name}" class="review-avatar">
              <div>
                <div class="review-name">${review.name}</div>
                <div class="review-date">${review.date}</div>
              </div>
              <div style="margin-left:auto;">
                ${'<i class="fas fa-star" style="color:var(--color-gold);font-size:0.85rem;"></i>'.repeat(review.rating)}
              </div>
            </div>
            <p class="review-text">${review.text}</p>
          </div>
        `).join('')}

        <div style="margin-top:var(--space-xl);padding:var(--space-lg);background:var(--color-light-cream);border-radius:var(--radius-lg);">
          <h3 style="margin-bottom:var(--space-md);">Write a Review</h3>
          <div style="margin-bottom:var(--space-md);">
            <label style="font-weight:600;display:block;margin-bottom:var(--space-xs);">Your Rating</label>
            <div class="stars" id="review-stars" style="font-size:1.5rem;cursor:pointer;">
              <i class="fas fa-star" data-rating="1"></i>
              <i class="fas fa-star" data-rating="2"></i>
              <i class="fas fa-star" data-rating="3"></i>
              <i class="fas fa-star" data-rating="4"></i>
              <i class="fas fa-star" data-rating="5"></i>
            </div>
          </div>
          <div class="form-group">
            <label style="font-weight:600;display:block;margin-bottom:var(--space-xs);">Your Name</label>
            <input type="text" id="review-name" placeholder="Enter your name" style="width:100%;padding:0.65rem;border:1px solid var(--color-border);border-radius:var(--radius-sm);">
          </div>
          <div class="form-group">
            <label style="font-weight:600;display:block;margin-bottom:var(--space-xs);">Your Review</label>
            <textarea id="review-text" placeholder="Share your thoughts about this book..." style="width:100%;padding:0.65rem;border:1px solid var(--color-border);border-radius:var(--radius-sm);min-height:100px;resize:vertical;"></textarea>
          </div>
          <button class="btn btn-primary" id="submit-review-btn">Submit Review</button>
        </div>
      </div>
    `;

    // Star rating interaction
    let selectedRating = 0;
    const stars = container.querySelectorAll('#review-stars i');
    stars.forEach(star => {
      star.addEventListener('click', () => {
        selectedRating = parseInt(star.dataset.rating);
        stars.forEach((s, i) => {
          if (i < selectedRating) {
            s.classList.remove('star-empty');
          } else {
            s.classList.add('star-empty');
          }
        });
      });
      star.addEventListener('mouseenter', () => {
        const rating = parseInt(star.dataset.rating);
        stars.forEach((s, i) => {
          if (i < rating) {
            s.style.color = 'var(--color-gold)';
          } else {
            s.style.color = 'var(--color-border)';
          }
        });
      });
      star.addEventListener('mouseleave', () => {
        stars.forEach((s, i) => {
          if (i < selectedRating) {
            s.style.color = 'var(--color-gold)';
          } else {
            s.style.color = 'var(--color-border)';
          }
        });
      });
    });

    // Submit review
    const submitBtn = document.getElementById('submit-review-btn');
    if (submitBtn) {
      submitBtn.addEventListener('click', () => {
        const name = document.getElementById('review-name')?.value.trim();
        const text = document.getElementById('review-text')?.value.trim();

        if (!selectedRating) {
          App.showNotification('Please select a rating.', 'warning');
          return;
        }
        if (!name) {
          App.showNotification('Please enter your name.', 'warning');
          return;
        }
        if (!text) {
          App.showNotification('Please write your review.', 'warning');
          return;
        }

        // Save review
        const reviews = JSON.parse(localStorage.getItem(`tbm_reviews_${book.id}`) || '[]');
        reviews.push({
          name,
          text,
          rating: selectedRating,
          date: new Date().toISOString()
        });
        localStorage.setItem(`tbm_reviews_${book.id}`, JSON.stringify(reviews));

        App.showNotification('Thank you! Your review has been submitted.', 'success');

        // Reset form
        document.getElementById('review-name').value = '';
        document.getElementById('review-text').value = '';
        selectedRating = 0;
        stars.forEach(s => s.classList.add('star-empty'));

        // Re-render reviews
        this.renderBookReviews(book);
      });
    }
  },

  generateSampleReviews(book) {
    // Get saved reviews first
    const savedReviews = JSON.parse(localStorage.getItem(`tbm_reviews_${book.id}`) || '[]');

    // Sample reviews
    const sampleNames = [
      'Ahmed Hassan', 'Fatima Noor', 'Imran Ali', 'Sara Khan',
      'Usman Malik', 'Ayesha Siddiqui', 'Hassan Raza', 'Zainab Ahmed'
    ];

    const sampleTexts = [
      'Absolutely loved this book! The writing style is captivating and the story keeps you engaged from start to finish.',
      'A must-read for anyone interested in this genre. Well-written and thoroughly researched.',
      'I couldn\'t put this book down! The characters are well-developed and the plot is gripping.',
      'Beautifully written with profound insights. This book has changed the way I think about many things.',
      'Excellent quality book. The pages are of good quality and the print is clear and easy to read.',
      'A wonderful addition to my collection. The delivery was fast and the book was in perfect condition.',
      'I highly recommend this book to everyone. It\'s informative, engaging, and thought-provoking.',
      'Great value for money. The book arrived in pristine condition and the content is outstanding.'
    ];

    const sampleReviews = [];
    const numReviews = Math.min(4, sampleNames.length);

    for (let i = 0; i < numReviews; i++) {
      const daysAgo = Math.floor(Math.random() * 60) + 1;
      const date = new Date();
      date.setDate(date.getDate() - daysAgo);

      sampleReviews.push({
        name: sampleNames[i],
        text: sampleTexts[i],
        rating: Math.max(3, Math.min(5, Math.floor((book.rating || 4) + (Math.random() * 1.5 - 0.75)))),
        date: date.toLocaleDateString('en-PK', { year: 'numeric', month: 'long', day: 'numeric' })
      });
    }

    // Combine saved and sample reviews
    const allReviews = [...savedReviews, ...sampleReviews];
    return allReviews;
  }
};

document.addEventListener('DOMContentLoaded', () => {
  BooksApp.init();
});
