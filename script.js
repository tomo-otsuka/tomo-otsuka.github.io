(function () {
    'use strict';

    const prefersReducedMotion = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
    const isFinePointer = window.matchMedia('(pointer: fine)').matches;

    // ──────────────────────────────────────────────
    // Theme Manager (Light / Dark + 'T' shortcut)
    // ──────────────────────────────────────────────
    const themeToggle = document.getElementById('theme-toggle');
    const themeMeta = document.querySelector('meta[name="theme-color"]');

    function getStoredTheme() {
        try {
            const val = localStorage.getItem('theme');
            return val === 'dark' || val === 'light' ? val : null;
        } catch (e) {
            return null;
        }
    }

    function saveTheme(theme) {
        try {
            localStorage.setItem('theme', theme);
        } catch (e) {
            // Storage may be unavailable in private browsing
        }
    }

    function applyTheme(theme) {
        document.documentElement.dataset.theme = theme;
        if (themeMeta) {
            themeMeta.setAttribute('content', theme === 'dark' ? '#121110' : '#FAF7F2');
        }
        if (themeToggle) {
            const nextLabel = theme === 'dark' ? 'Switch to light mode' : 'Switch to dark mode';
            themeToggle.setAttribute('aria-label', nextLabel);
        }
    }

    function toggleTheme() {
        const current = document.documentElement.dataset.theme === 'dark' ? 'dark' : 'light';
        const next = current === 'dark' ? 'light' : 'dark';
        applyTheme(next);
        saveTheme(next);
    }

    applyTheme(document.documentElement.dataset.theme === 'dark' ? 'dark' : 'light');

    if (themeToggle) {
        themeToggle.addEventListener('click', toggleTheme);
    }

    const colorSchemeQuery = window.matchMedia('(prefers-color-scheme: dark)');
    if (colorSchemeQuery.addEventListener) {
        colorSchemeQuery.addEventListener('change', (e) => {
            if (!getStoredTheme()) {
                applyTheme(e.matches ? 'dark' : 'light');
            }
        });
    }

    document.addEventListener('keydown', (e) => {
        if (e.key !== 't' && e.key !== 'T') return;
        if (e.metaKey || e.ctrlKey || e.altKey) return;
        const target = e.target;
        if (
            target &&
            (target.tagName === 'INPUT' ||
                target.tagName === 'TEXTAREA' ||
                target.tagName === 'SELECT' ||
                target.isContentEditable)
        ) {
            return;
        }
        toggleTheme();
    });

    // ──────────────────────────────────────────────
    // Navbar Scrolled State
    // ──────────────────────────────────────────────
    const navbar = document.getElementById('navbar');

    let scrollTicking = false;
    function onScroll() {
        if (scrollTicking) return;
        scrollTicking = true;
        requestAnimationFrame(() => {
            if (navbar) {
                navbar.classList.toggle('scrolled', window.scrollY > 32);
            }
            scrollTicking = false;
        });
    }

    window.addEventListener('scroll', onScroll, { passive: true });
    onScroll();

    // ──────────────────────────────────────────────
    // Scrollspy for Active Nav Links
    // ──────────────────────────────────────────────
    const navAnchors = Array.from(document.querySelectorAll('.nav-links a[data-section]'));
    const sections = navAnchors
        .map((a) => document.getElementById(a.dataset.section))
        .filter(Boolean);

    if (sections.length > 0 && 'IntersectionObserver' in window) {
        const spyObserver = new IntersectionObserver(
            (entries) => {
                entries.forEach((entry) => {
                    if (entry.isIntersecting) {
                        const id = entry.target.id;
                        navAnchors.forEach((a) => {
                            a.classList.toggle('active', a.dataset.section === id);
                        });
                    }
                });
            },
            {
                rootMargin: '-32% 0px -52% 0px',
                threshold: 0
            }
        );

        sections.forEach((sec) => spyObserver.observe(sec));
    }

    // ──────────────────────────────────────────────
    // Pointer Sheen on Project Cards
    // ──────────────────────────────────────────────
    if (!prefersReducedMotion && isFinePointer) {
        const cards = document.querySelectorAll('.project-card');
        cards.forEach((card) => {
            card.addEventListener('pointermove', (e) => {
                const rect = card.getBoundingClientRect();
                const x = e.clientX - rect.left;
                const y = e.clientY - rect.top;
                card.style.setProperty('--mx', `${x}px`);
                card.style.setProperty('--my', `${y}px`);
            });
        });
    }

    // ──────────────────────────────────────────────
    // Scroll Reveal
    // ──────────────────────────────────────────────
    const revealItems = document.querySelectorAll('.reveal');
    if (prefersReducedMotion || !('IntersectionObserver' in window)) {
        revealItems.forEach((el) => el.classList.add('visible'));
    } else {
        const revealObserver = new IntersectionObserver(
            (entries) => {
                entries.forEach((entry) => {
                    if (entry.isIntersecting) {
                        entry.target.classList.add('visible');
                        revealObserver.unobserve(entry.target);
                    }
                });
            },
            {
                threshold: 0.12,
                rootMargin: '0px 0px -36px 0px'
            }
        );

        revealItems.forEach((el) => revealObserver.observe(el));
    }

    // ──────────────────────────────────────────────
    // Accessible Mobile Menu
    // ──────────────────────────────────────────────
    const hamburger = document.getElementById('hamburger');
    const navLinks = document.getElementById('nav-links');
    const navScrim = document.getElementById('nav-scrim');

    if (hamburger && navLinks) {
        const drawerLinks = Array.from(navLinks.querySelectorAll('a'));
        const firstLink = drawerLinks[0];
        const lastLink = drawerLinks[drawerLinks.length - 1];

        function openMenu() {
            hamburger.classList.add('active');
            navLinks.classList.add('active');
            if (navScrim) navScrim.classList.add('active');
            hamburger.setAttribute('aria-expanded', 'true');
            document.body.style.overflow = 'hidden';
            if (firstLink) firstLink.focus();
        }

        function closeMenu(returnFocus) {
            hamburger.classList.remove('active');
            navLinks.classList.remove('active');
            if (navScrim) navScrim.classList.remove('active');
            hamburger.setAttribute('aria-expanded', 'false');
            document.body.style.overflow = '';
            if (returnFocus) hamburger.focus();
        }

        hamburger.addEventListener('click', () => {
            const isOpen = hamburger.getAttribute('aria-expanded') === 'true';
            if (isOpen) {
                closeMenu(false);
            } else {
                openMenu();
            }
        });

        if (navScrim) {
            navScrim.addEventListener('click', () => closeMenu(false));
        }

        drawerLinks.forEach((link) => {
            link.addEventListener('click', () => closeMenu(false));
        });

        document.addEventListener('keydown', (e) => {
            if (e.key === 'Escape' && hamburger.getAttribute('aria-expanded') === 'true') {
                closeMenu(true);
            }
        });

        navLinks.addEventListener('keydown', (e) => {
            if (hamburger.getAttribute('aria-expanded') !== 'true' || e.key !== 'Tab') return;
            if (e.shiftKey && document.activeElement === firstLink) {
                e.preventDefault();
                hamburger.focus();
            } else if (!e.shiftKey && document.activeElement === lastLink) {
                e.preventDefault();
                hamburger.focus();
            }
        });
    }

    // ──────────────────────────────────────────────
    // Smooth Anchor Scroll & Back to Top
    // ──────────────────────────────────────────────
    document.querySelectorAll('a[href^="#"]').forEach((anchor) => {
        anchor.addEventListener('click', (e) => {
            const href = anchor.getAttribute('href');
            if (!href || href === '#') return;
            const target = document.querySelector(href);
            if (target) {
                e.preventDefault();
                target.scrollIntoView({
                    behavior: prefersReducedMotion ? 'auto' : 'smooth',
                    block: 'start'
                });
            }
        });
    });

    const backToTop = document.getElementById('back-to-top');
    if (backToTop) {
        backToTop.addEventListener('click', () => {
            window.scrollTo({
                top: 0,
                behavior: prefersReducedMotion ? 'auto' : 'smooth'
            });
        });
    }
})();
