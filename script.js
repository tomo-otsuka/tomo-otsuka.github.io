(function () {
    'use strict';

    const prefersReducedMotion = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
    const isFinePointer = window.matchMedia('(pointer: fine)').matches;

    // ──────────────────────────────────────────────
    // Theme Manager (Light / Dark + 'T' shortcut)
    // ──────────────────────────────────────────────
    const themeToggle = document.getElementById('theme-toggle');
    const themeMeta = document.querySelector('meta[name="theme-color"]');
    let onThemeChangeCallback = null;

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
        if (typeof onThemeChangeCallback === 'function') {
            onThemeChangeCallback();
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
    // Time-of-day Greeting
    // ──────────────────────────────────────────────
    const greetingEl = document.getElementById('greeting');
    if (greetingEl) {
        const hour = new Date().getHours();
        let greeting = 'Good evening';
        if (hour >= 5 && hour < 12) {
            greeting = 'Good morning';
        } else if (hour >= 12 && hour < 18) {
            greeting = 'Good afternoon';
        }
        greetingEl.textContent = greeting;
    }

    // ──────────────────────────────────────────────
    // Editorial Tagline Cycler
    // ──────────────────────────────────────────────
    const phrases = [
        'products that build connections.',
        'tools that distill complexity into clarity.',
        'systems that protect what matters.',
        'games that bring people together.',
        'experiences that feel effortless.'
    ];

    const phraseEl = document.getElementById('tagline-phrase');
    const cyclerBtn = document.getElementById('tagline-cycler');
    const dotButtons = Array.from(document.querySelectorAll('#tagline-dots .tagline-dot'));

    let phraseIndex = 0;
    let cycleTimer = null;
    let swapTimer = null;
    let isPaused = false;

    function updateDots(activeIdx) {
        dotButtons.forEach((dot, idx) => {
            dot.classList.toggle('active', idx === activeIdx);
        });
    }

    function setPhrase(nextIdx) {
        if (!phraseEl) return;
        const normalized = ((nextIdx % phrases.length) + phrases.length) % phrases.length;
        if (normalized === phraseIndex) return;

        phraseIndex = normalized;
        updateDots(phraseIndex);

        if (prefersReducedMotion) {
            phraseEl.textContent = phrases[phraseIndex];
            return;
        }

        clearTimeout(swapTimer);
        phraseEl.classList.remove('is-entering');
        phraseEl.classList.add('is-exiting');

        swapTimer = setTimeout(() => {
            phraseEl.textContent = phrases[phraseIndex];
            phraseEl.classList.remove('is-exiting');
            phraseEl.classList.add('is-entering');

            requestAnimationFrame(() => {
                requestAnimationFrame(() => {
                    phraseEl.classList.remove('is-entering');
                });
            });
        }, 210);
    }

    function startAutoCycle() {
        if (prefersReducedMotion) return;
        clearInterval(cycleTimer);
        cycleTimer = setInterval(() => {
            if (!isPaused) {
                setPhrase(phraseIndex + 1);
            }
        }, 3600);
    }

    if (cyclerBtn && phraseEl) {
        cyclerBtn.addEventListener('click', () => {
            setPhrase(phraseIndex + 1);
            startAutoCycle();
        });

        const heroFocus = cyclerBtn.closest('.hero-focus');
        if (heroFocus) {
            heroFocus.addEventListener('mouseenter', () => {
                isPaused = true;
            });
            heroFocus.addEventListener('mouseleave', () => {
                isPaused = false;
            });
            heroFocus.addEventListener('focusin', () => {
                isPaused = true;
            });
            heroFocus.addEventListener('focusout', () => {
                isPaused = false;
            });
        }

        dotButtons.forEach((dot) => {
            dot.addEventListener('click', () => {
                const idx = Number(dot.dataset.index);
                if (!Number.isNaN(idx)) {
                    setPhrase(idx);
                    startAutoCycle();
                }
            });
        });

        startAutoCycle();
    }

    // ──────────────────────────────────────────────
    // Magnetic Ink Compass Field (Zero Idle CPU)
    // ──────────────────────────────────────────────
    const compassCanvas = document.getElementById('compass-canvas');
    const compassFrame = document.getElementById('compass-frame');

    if (compassCanvas && compassFrame) {
        const ctx = compassCanvas.getContext('2d');
        const GRID = 7;
        const REST_ANGLE = -Math.PI / 4;
        const ACCENT_CELLS = new Set(['1,5', '3,3', '5,1']);
        const needles = [];
        const ripples = [];

        for (let row = 0; row < GRID; row++) {
            for (let col = 0; col < GRID; col++) {
                needles.push({
                    row,
                    col,
                    angle: REST_ANGLE,
                    targetAngle: REST_ANGLE,
                    energy: 0,
                    isAccent: ACCENT_CELLS.has(`${row},${col}`)
                });
            }
        }

        let width = 0;
        let height = 0;
        let pointerX = null;
        let pointerY = null;
        let rafId = null;
        let isFieldVisible = true;

        function getPalette() {
            const isDark = document.documentElement.dataset.theme === 'dark';
            return isDark
                ? { ink: '244, 239, 230', accent: '235, 122, 94' }
                : { ink: '26, 24, 21', accent: '196, 69, 43' };
        }

        function resizeCompass() {
            const rect = compassFrame.getBoundingClientRect();
            const styles = getComputedStyle(compassFrame);
            const padX = parseFloat(styles.paddingLeft) + parseFloat(styles.paddingRight);
            const padY = parseFloat(styles.paddingTop) + parseFloat(styles.paddingBottom);
            width = Math.max(180, rect.width - padX);
            height = Math.max(180, rect.height - padY);

            const dpr = Math.min(window.devicePixelRatio || 1, 2);
            compassCanvas.width = Math.round(width * dpr);
            compassCanvas.height = Math.round(height * dpr);
            ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
            drawCompassFrame();
        }

        function shortestAngleDelta(from, to) {
            let diff = ((to - from + Math.PI) % (Math.PI * 2)) - Math.PI;
            if (diff < -Math.PI) diff += Math.PI * 2;
            return diff;
        }

        function drawCompassFrame() {
            if (!ctx || width <= 0 || height <= 0) return;
            ctx.clearRect(0, 0, width, height);

            const palette = getPalette();
            const padding = width * 0.1;
            const spanX = width - padding * 2;
            const spanY = height - padding * 2;
            const stepX = spanX / (GRID - 1);
            const stepY = spanY / (GRID - 1);
            const needleLen = Math.min(stepX, stepY) * 0.52;

            // Draw gentle expanding ripples
            for (let i = 0; i < ripples.length; i++) {
                const r = ripples[i];
                ctx.beginPath();
                ctx.arc(r.x, r.y, r.radius, 0, Math.PI * 2);
                ctx.strokeStyle = `rgba(${palette.accent}, ${r.alpha.toFixed(3)})`;
                ctx.lineWidth = 1.2;
                ctx.stroke();
            }

            // Draw needles
            ctx.lineCap = 'round';
            for (let i = 0; i < needles.length; i++) {
                const n = needles[i];
                const cx = padding + n.col * stepX;
                const cy = padding + n.row * stepY;
                const half = needleLen * (0.5 + n.energy * 0.14);
                const dx = Math.cos(n.angle) * half;
                const dy = Math.sin(n.angle) * half;

                ctx.beginPath();
                ctx.moveTo(cx - dx, cy - dy);
                ctx.lineTo(cx + dx, cy + dy);

                if (n.isAccent) {
                    const alpha = 0.72 + n.energy * 0.28;
                    ctx.strokeStyle = `rgba(${palette.accent}, ${alpha.toFixed(3)})`;
                    ctx.lineWidth = 2.1;
                } else {
                    const alpha = 0.24 + n.energy * 0.56;
                    ctx.strokeStyle = `rgba(${palette.ink}, ${alpha.toFixed(3)})`;
                    ctx.lineWidth = 1.45;
                }
                ctx.stroke();

                // Tiny pivot dot
                ctx.beginPath();
                ctx.arc(cx, cy, n.isAccent ? 1.8 : 1.15, 0, Math.PI * 2);
                ctx.fillStyle = n.isAccent
                    ? `rgba(${palette.accent}, 0.85)`
                    : `rgba(${palette.ink}, ${(0.18 + n.energy * 0.35).toFixed(3)})`;
                ctx.fill();
            }
        }

        function tickCompass() {
            rafId = null;
            if (!isFieldVisible || prefersReducedMotion) return;

            const padding = width * 0.1;
            const spanX = width - padding * 2;
            const spanY = height - padding * 2;
            const stepX = spanX / (GRID - 1);
            const stepY = spanY / (GRID - 1);
            const influenceRadius = width * 0.68;

            // Advance ripples
            for (let i = ripples.length - 1; i >= 0; i--) {
                const r = ripples[i];
                r.radius += 5.5;
                r.alpha *= 0.94;
                if (r.alpha < 0.02 || r.radius > width * 1.4) {
                    ripples.splice(i, 1);
                }
            }

            let needsAnotherFrame = ripples.length > 0;

            for (let i = 0; i < needles.length; i++) {
                const n = needles[i];
                const cx = padding + n.col * stepX;
                const cy = padding + n.row * stepY;

                let desiredAngle = REST_ANGLE;
                let desiredEnergy = 0;

                if (pointerX !== null && pointerY !== null) {
                    const dx = pointerX - cx;
                    const dy = pointerY - cy;
                    const dist = Math.hypot(dx, dy);
                    if (dist < influenceRadius) {
                        const weight = 1 - dist / influenceRadius;
                        const pointerAngle = Math.atan2(dy, dx);
                        desiredAngle = REST_ANGLE + shortestAngleDelta(REST_ANGLE, pointerAngle) * (0.35 + weight * 0.65);
                        desiredEnergy = Math.max(desiredEnergy, weight);
                    }
                }

                // Ripple wave deflection
                for (let j = 0; j < ripples.length; j++) {
                    const r = ripples[j];
                    const distFromCenter = Math.hypot(cx - r.x, cy - r.y);
                    const bandDist = Math.abs(distFromCenter - r.radius);
                    if (bandDist < 42) {
                        const waveStrength = (1 - bandDist / 42) * Math.min(1, r.alpha * 2.2);
                        desiredAngle += Math.sin(waveStrength * Math.PI) * 0.95;
                        desiredEnergy = Math.max(desiredEnergy, waveStrength);
                    }
                }

                const delta = shortestAngleDelta(n.angle, desiredAngle);
                n.angle += delta * 0.18;
                n.energy += (desiredEnergy - n.energy) * 0.18;

                if (Math.abs(delta) > 0.004 || Math.abs(desiredEnergy - n.energy) > 0.005 || n.energy > 0.01) {
                    needsAnotherFrame = true;
                } else {
                    n.angle = desiredAngle;
                    n.energy = desiredEnergy;
                }
            }

            drawCompassFrame();

            if (needsAnotherFrame) {
                rafId = requestAnimationFrame(tickCompass);
            }
        }

        function wakeCompass() {
            if (prefersReducedMotion || !isFieldVisible || rafId !== null) return;
            rafId = requestAnimationFrame(tickCompass);
        }

        if (!prefersReducedMotion) {
            window.addEventListener(
                'pointermove',
                (e) => {
                    if (!isFieldVisible) return;
                    const rect = compassCanvas.getBoundingClientRect();
                    pointerX = e.clientX - rect.left;
                    pointerY = e.clientY - rect.top;
                    wakeCompass();
                },
                { passive: true }
            );

            document.addEventListener('pointerleave', () => {
                pointerX = null;
                pointerY = null;
                wakeCompass();
            });

            compassFrame.addEventListener('click', (e) => {
                const rect = compassCanvas.getBoundingClientRect();
                const x = e.clientX - rect.left;
                const y = e.clientY - rect.top;
                ripples.push({ x, y, radius: 6, alpha: 0.55 });
                wakeCompass();
            });
        }

        if ('IntersectionObserver' in window) {
            const fieldObserver = new IntersectionObserver(
                (entries) => {
                    isFieldVisible = entries[0].isIntersecting;
                    if (isFieldVisible) {
                        drawCompassFrame();
                    }
                },
                { threshold: 0 }
            );
            fieldObserver.observe(compassFrame);
        }

        onThemeChangeCallback = () => {
            drawCompassFrame();
        };

        window.addEventListener('resize', resizeCompass);
        resizeCompass();
    }

    // ──────────────────────────────────────────────
    // Scroll Progress & Navbar State
    // ──────────────────────────────────────────────
    const navbar = document.getElementById('navbar');
    const scrollProgress = document.getElementById('scroll-progress');

    let scrollTicking = false;
    function onScroll() {
        if (scrollTicking) return;
        scrollTicking = true;
        requestAnimationFrame(() => {
            const y = window.scrollY;
            if (navbar) {
                navbar.classList.toggle('scrolled', y > 32);
            }
            if (scrollProgress) {
                const docHeight = document.documentElement.scrollHeight - window.innerHeight;
                const pct = docHeight > 0 ? Math.min(100, (y / docHeight) * 100) : 0;
                scrollProgress.style.width = `${pct}%`;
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
