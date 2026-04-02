// Smooth scroll untuk navigation links
document.querySelectorAll('a[href^="#"]').forEach(anchor => {
    anchor.addEventListener('click', function (e) {
        e.preventDefault();
        const target = document.querySelector(this.getAttribute('href'));
        if (target) {
            target.scrollIntoView({
                behavior: 'smooth',
                block: 'start'
            });
        }
    });
});

// Button interactions
document.querySelectorAll('.hero-button, .cta-button, .nav-button').forEach(button => {
    button.addEventListener('click', function () {
        console.log('Button clicked:', this.textContent);
    });
});

// Intersection Observer untuk animasi saat scroll
const observerOptions = {
    threshold: 0.1,
    rootMargin: '0px 0px -100px 0px'
};

const observer = new IntersectionObserver((entries) => {
    entries.forEach(entry => {
        if (entry.isIntersecting) {
            entry.target.style.opacity = '1';
            entry.target.style.transform = 'translateY(0)';
        }
    });
}, observerOptions);

// Observe sections
document.querySelectorAll('.hero, .info-section, .partner, #layanan').forEach(el => {
    el.style.opacity = '0';
    el.style.transform = 'translateY(20px)';
    el.style.transition = 'all 0.6s ease';
    observer.observe(el);
});

// Navbar scroll handling
const navbar = document.querySelector('.navbar');
if (navbar) {
    window.addEventListener('scroll', () => {
        if (window.scrollY > 50) {
            navbar.classList.add('scrolled');
        } else {
            navbar.classList.remove('scrolled');
        }
    });
}

const cards = document.querySelectorAll('.carousel-card');
        const container = document.getElementById('carouselContainer');
        let activeIndex = 1; 

        // Fungsi yang dipanggil saat card diklik
        function moveCarousel(index) {
            activeIndex = index;
            updateCarousel();
        }

        function updateCarousel() {
            cards.forEach((card, index) => {
                card.className = 'carousel-card'; // Reset semua class
                
                if (index === activeIndex) {
                    card.classList.add('active');
                } else if (index === activeIndex - 1 || (activeIndex === 0 && index === cards.length - 1)) {
                    card.classList.add('prev');
                } else if (index === activeIndex + 1 || (activeIndex === cards.length - 1 && index === 0)) {
                    card.classList.add('next');
                }
            });
        }

        // Logic Swipe untuk HP tetap dipertahankan
        let touchStartX = 0;
        let touchEndX = 0;

        container.addEventListener('touchstart', e => {
            touchStartX = e.changedTouches[0].screenX;
        }, {passive: true});

        container.addEventListener('touchend', e => {
            touchEndX = e.changedTouches[0].screenX;
            handleSwipe();
        }, {passive: true});

        function handleSwipe() {
            const threshold = 40; 
            if (touchStartX - touchEndX > threshold) {
                // Geser Kiri
                activeIndex = (activeIndex + 1) % cards.length;
                updateCarousel();
            } else if (touchEndX - touchStartX > threshold) {
                // Geser Kanan
                activeIndex = (activeIndex - 1 + cards.length) % cards.length;
                updateCarousel();
            }
        }

// Parallax effect untuk hero section
window.addEventListener('scroll', () => {
    const scrolled = window.pageYOffset;
    const heroContent = document.querySelector('.hero-content');
    if (heroContent) {
        heroContent.style.transform = `translateY(${scrolled * 0.3}px)`;
    }
});

// Add loading animation
window.addEventListener('load', () => {
    document.body.style.opacity = '1';
});

document.body.style.opacity = '0';
document.body.style.transition = 'opacity 0.5s ease';

// Mobile menu toggle logic
const navHamburger = document.getElementById('navHamburger');
const navMobile = document.getElementById('navMobile');
const navClose = document.getElementById('navClose');

if (navHamburger && navMobile && navClose) {
    navHamburger.addEventListener('click', () => {
        if (navMobile.classList.contains('open')) {
            closeMobileNav();
        } else {
            navMobile.classList.add('open');
            navHamburger.classList.add('active'); // Add active state for X animation
            document.body.style.overflow = 'hidden'; // Prevent scrolling when menu is open
        }
    });

    navClose.addEventListener('click', closeMobileNav);
}

function closeMobileNav() {
    if (navMobile) {
        navMobile.classList.remove('open');
        if (navHamburger) navHamburger.classList.remove('active'); // Reset hamburger icon
        document.body.style.overflow = 'auto'; // Restore scrolling
    }
}

// Smooth scroll behavior
document.documentElement.style.scrollBehavior = 'smooth';

// Horizontal scroll functionality for Partner section
const partnerContent = document.querySelector('.partner-body-content');
if (partnerContent) {
    let isDown = false;
    let startX;
    let scrollLeft;

    partnerContent.addEventListener('mousedown', (e) => {
        isDown = true;
        partnerContent.style.cursor = 'grabbing';
        startX = e.pageX - partnerContent.offsetLeft;
        scrollLeft = partnerContent.scrollLeft;
    });

    partnerContent.addEventListener('mouseleave', () => {
        isDown = false;
        partnerContent.style.cursor = 'grab';
    });

    partnerContent.addEventListener('mouseup', () => {
        isDown = false;
        partnerContent.style.cursor = 'grab';
    });

    partnerContent.addEventListener('mousemove', (e) => {
        if (!isDown) return;
        e.preventDefault();
        const x = e.pageX - partnerContent.offsetLeft;
        const walk = (x - startX) * 2;
        partnerContent.scrollLeft = scrollLeft - walk;
    });

    // Set cursor style
    partnerContent.style.cursor = 'grab';

    // Hide scroll indicator when scrolled
    partnerContent.addEventListener('scroll', () => {
        const scrollIndicator = document.querySelector('.scroll-indicator');
        if (scrollIndicator) {
            if (partnerContent.scrollLeft > 50) {
                scrollIndicator.style.opacity = '0';
            } else {
                scrollIndicator.style.opacity = '0.6';
            }
        }
    });
}

// --- 3D Our Work Carousel Logic ---
const carouselTrack = document.querySelector('.carousel-track');
const carouselCards = Array.from(document.querySelectorAll('.carousel-card'));

if (carouselTrack && carouselCards.length > 0) {
    // We only have 3 cards. Center index will be 0, 1, or 2.
    // Initial state: index 1 (OnMenu) is center.
    let centerIndex = 1;
    const totalCards = carouselCards.length;

    function updateCarousel() {
        carouselCards.forEach((card, index) => {
            // Calculate position relative to centerIndex
            // index 0: centerIndex=1 -> -1 (prev)
            // index 1: centerIndex=1 -> 0 (active)
            // index 2: centerIndex=1 -> 1 (next)
            
            const diff = index - centerIndex;
            let cardClass = '';
            
            if (diff === 0) cardClass = 'card-3'; // active
            else if (diff === -1) cardClass = 'card-2'; // prev
            else if (diff === 1) cardClass = 'card-4'; // next
            else if (diff === -2) cardClass = 'card-1'; // far prev
            else if (diff === 2) cardClass = 'card-5'; // far next
            else if (diff < -2) cardClass = 'card-1';
            else if (diff > 2) cardClass = 'card-5';

            card.className = `carousel-card ${cardClass}`;
        });
    }

    function slideLeft() {
        if (centerIndex < totalCards - 1) {
            centerIndex++;
            updateCarousel();
        }
    }

    function slideRight() {
        if (centerIndex > 0) {
            centerIndex--;
            updateCarousel();
        }
    }

    // Touch/Drag Support
    let startX = 0;
    let isDragging = false;

    carouselTrack.addEventListener('mousedown', (e) => {
        isDragging = true;
        startX = e.pageX;
        carouselTrack.style.cursor = 'grabbing';
    });

    carouselTrack.addEventListener('mouseup', () => {
        isDragging = false;
        carouselTrack.style.cursor = 'grab';
    });

    carouselTrack.addEventListener('mouseleave', () => {
        isDragging = false;
        carouselTrack.style.cursor = 'grab';
    });

    carouselTrack.addEventListener('mousemove', (e) => {
        if (!isDragging) return;
        const x = e.pageX;
        const diff = x - startX;

        // Threshold for sliding
        if (diff > 50) {
            slideRight();
            isDragging = false; // stop dragging after one transition
        } else if (diff < -50) {
            slideLeft();
            isDragging = false;
        }
    });

    // Touch events for mobile
    carouselTrack.addEventListener('touchstart', (e) => {
        startX = e.touches[0].clientX;
    });

    carouselTrack.addEventListener('touchend', (e) => {
        const endX = e.changedTouches[0].clientX;
        const diff = endX - startX;
        if (diff > 50) {
            slideRight();
        } else if (diff < -50) {
            slideLeft();
        }
    });

    // Click events on cards to center them
    carouselCards.forEach((card, index) => {
        card.addEventListener('click', () => {
            if (centerIndex !== index) {
                centerIndex = index;
                updateCarousel();
            }
        });
    });

    // Set initial state
    updateCarousel();

    // Set default cursor style
    carouselTrack.style.cursor = 'grab';
}
