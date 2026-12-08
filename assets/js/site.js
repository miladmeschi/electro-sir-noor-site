/* ==========================================================================
   تعاملات سایت الکترو سیر نور
   هیچ کتابخانه‌ای لازم نیست — فقط چند رفتار ساده و سبک.
   ========================================================================== */
(function () {
    'use strict';

    /* ----------------------------------------------------------------------
       تنظیمات تماس — فقط همین دو مقدار را عوض کنید
       ---------------------------------------------------------------------- */
    var CONFIG = {
        whatsapp: '989110000000',        // بدون + و بدون ۰؛ مثال: 989121234567
        telegram: 'electro_sir_noor'     // بدون @
    };

    var FA_DIGITS = ['۰', '۱', '۲', '۳', '۴', '۵', '۶', '۷', '۸', '۹'];
    function faNum(value) {
        return String(value).replace(/\d/g, function (d) { return FA_DIGITS[+d]; });
    }

    var reduceMotion = window.matchMedia('(prefers-reduced-motion: reduce)').matches;

    /* ----------------------------------------------------------------------
       سال شمسی در فوتر
       ---------------------------------------------------------------------- */
    var yearEl = document.getElementById('year');
    if (yearEl) {
        try {
            yearEl.textContent = new Intl.DateTimeFormat('fa-IR-u-ca-persian', { year: 'numeric' })
                .format(new Date())
                .replace(/[^۰-۹0-9]/g, '');
        } catch (err) {
            /* اگر مرورگر پشتیبانی نکرد، مقدار پیش‌فرض HTML می‌ماند */
        }
    }

    /* ----------------------------------------------------------------------
       هدر: تغییر حالت پس از اسکرول
       ---------------------------------------------------------------------- */
    var header = document.getElementById('siteHeader');
    function onScrollHeader() {
        if (!header) return;
        header.classList.toggle('is-scrolled', window.scrollY > 24);
    }
    window.addEventListener('scroll', onScrollHeader, { passive: true });
    onScrollHeader();

    /* ----------------------------------------------------------------------
       منوی موبایل
       ---------------------------------------------------------------------- */
    var navToggle = document.getElementById('navToggle');
    var nav = document.getElementById('siteNav');

    function closeNav() {
        if (!nav || !navToggle) return;
        nav.classList.remove('is-open');
        navToggle.setAttribute('aria-expanded', 'false');
    }
    function openNav() {
        if (!nav || !navToggle) return;
        nav.classList.add('is-open');
        navToggle.setAttribute('aria-expanded', 'true');
    }

    if (navToggle && nav) {
        navToggle.addEventListener('click', function () {
            if (nav.classList.contains('is-open')) closeNav();
            else openNav();
        });

        nav.addEventListener('click', function (e) {
            if (e.target.closest('a')) closeNav();
        });

        document.addEventListener('keydown', function (e) {
            if (e.key === 'Escape') closeNav();
        });

        document.addEventListener('click', function (e) {
            if (!nav.classList.contains('is-open')) return;
            if (nav.contains(e.target) || navToggle.contains(e.target)) return;
            closeNav();
        });
    }

    /* ----------------------------------------------------------------------
       فعال‌کردن لینک منو مطابق بخش دیده‌شده
       ---------------------------------------------------------------------- */
    var navLinks = nav ? Array.prototype.slice.call(nav.querySelectorAll('a[href^="#"]')) : [];
    if (navLinks.length && 'IntersectionObserver' in window) {
        var linkBySection = {};
        navLinks.forEach(function (a) {
            var id = a.getAttribute('href').slice(1);
            if (id) linkBySection[id] = a;
        });

        var spy = new IntersectionObserver(function (entries) {
            entries.forEach(function (entry) {
                if (!entry.isIntersecting) return;
                var active = linkBySection[entry.target.id];
                if (!active) return;
                navLinks.forEach(function (a) { a.classList.remove('is-active'); });
                active.classList.add('is-active');
            });
        }, { rootMargin: '-45% 0px -50% 0px', threshold: 0 });

        Object.keys(linkBySection).forEach(function (id) {
            var section = document.getElementById(id);
            if (section) spy.observe(section);
        });
    }

    /* ----------------------------------------------------------------------
       انیمیشن ورود بخش‌ها با اسکرول
       ---------------------------------------------------------------------- */
    var revealItems = document.querySelectorAll('.reveal');
    if (revealItems.length) {
        if (reduceMotion || !('IntersectionObserver' in window)) {
            revealItems.forEach(function (el) { el.classList.add('is-visible'); });
        } else {
            var revealObserver = new IntersectionObserver(function (entries, observer) {
                entries.forEach(function (entry) {
                    if (!entry.isIntersecting) return;
                    entry.target.classList.add('is-visible');
                    observer.unobserve(entry.target);
                });
            }, { threshold: 0.12, rootMargin: '0px 0px -40px 0px' });

            revealItems.forEach(function (el, i) {
                el.style.transitionDelay = (Math.min(i % 4, 3) * 70) + 'ms';
                revealObserver.observe(el);
            });
        }
    }

    /* ----------------------------------------------------------------------
       شمارنده آمار
       ---------------------------------------------------------------------- */
    var counters = document.querySelectorAll('[data-count]');
    function animateCounter(el) {
        var target = parseInt(el.getAttribute('data-count'), 10);
        var suffix = el.getAttribute('data-suffix') || '';
        if (isNaN(target)) return;

        if (reduceMotion) {
            el.textContent = faNum(target) + suffix;
            return;
        }

        var duration = 1400;
        var start = null;

        function step(ts) {
            if (start === null) start = ts;
            var progress = Math.min((ts - start) / duration, 1);
            var eased = 1 - Math.pow(1 - progress, 3); // easeOutCubic
            el.textContent = faNum(Math.round(target * eased)) + suffix;
            if (progress < 1) requestAnimationFrame(step);
        }
        requestAnimationFrame(step);
    }

    if (counters.length) {
        if (!('IntersectionObserver' in window)) {
            counters.forEach(animateCounter);
        } else {
            var counterObserver = new IntersectionObserver(function (entries, observer) {
                entries.forEach(function (entry) {
                    if (!entry.isIntersecting) return;
                    animateCounter(entry.target);
                    observer.unobserve(entry.target);
                });
            }, { threshold: 0.5 });
            counters.forEach(function (el) { counterObserver.observe(el); });
        }
    }

    /* ----------------------------------------------------------------------
       فرم درخواست بازدید → ساخت پیام واتساپ (بدون بک‌اند)
       ---------------------------------------------------------------------- */
    var form = document.getElementById('quoteForm');
    if (form) {
        form.addEventListener('submit', function (e) {
            e.preventDefault();

            if (!form.checkValidity()) {
                form.reportValidity();
                return;
            }

            var name = (document.getElementById('name').value || '').trim();
            var phone = (document.getElementById('phone').value || '').trim();
            var service = (document.getElementById('service').value || '').trim();
            var message = (document.getElementById('message').value || '').trim();

            var lines = [
                'سلام، از سایت الکترو سیر نور درخواست بازدید دارم.',
                '',
                'نام: ' + name,
                'تلفن: ' + phone,
                'نوع خدمت: ' + service
            ];
            if (message) lines.push('توضیح: ' + message);

            var url = 'https://wa.me/' + CONFIG.whatsapp + '?text=' + encodeURIComponent(lines.join('\n'));

            var win = window.open(url, '_blank', 'noopener');
            if (!win) window.location.href = url; // اگر پنجره جدید مسدود شد
        });
    }

    /* ----------------------------------------------------------------------
       ثبت نظر مشتری — امتیاز ستاره‌ای + ارسال پیام در واتساپ
       ---------------------------------------------------------------------- */
    var ratingInput = document.getElementById('ratingInput');
    var ratingCaption = document.getElementById('ratingCaption');
    var reviewForm = document.getElementById('reviewForm');
    var rating = 0;

    function paintRating(value) {
        rating = value;
        var stars = ratingInput.querySelectorAll('.star-btn');
        Array.prototype.forEach.call(stars, function (btn) {
            var v = parseInt(btn.getAttribute('data-value'), 10);
            btn.classList.toggle('is-on', v <= value);
            btn.setAttribute('aria-checked', v === value ? 'true' : 'false');
        });
        if (ratingCaption) {
            ratingCaption.classList.remove('is-error');
            ratingCaption.textContent = value
                ? 'امتیاز شما: ' + faNum(value) + ' از ۵'
                : 'امتیازی انتخاب نشده';
        }
    }

    if (ratingInput) {
        ratingInput.addEventListener('click', function (e) {
            var btn = e.target.closest('.star-btn');
            if (!btn) return;
            paintRating(parseInt(btn.getAttribute('data-value'), 10));
        });

        ratingInput.addEventListener('keydown', function (e) {
            var keys = ['ArrowUp', 'ArrowDown', 'ArrowLeft', 'ArrowRight', 'Home', 'End'];
            if (keys.indexOf(e.key) === -1) return;
            e.preventDefault();

            var next = rating || 1;
            if (e.key === 'ArrowUp' || e.key === 'ArrowLeft') next = Math.min(5, next + 1);
            else if (e.key === 'ArrowDown' || e.key === 'ArrowRight') next = Math.max(1, next - 1);
            else if (e.key === 'Home') next = 1;
            else if (e.key === 'End') next = 5;

            paintRating(next);
        });
    }

    if (reviewForm) {
        reviewForm.addEventListener('submit', function (e) {
            e.preventDefault();

            if (!rating) {
                ratingCaption.textContent = 'لطفاً ابتدا امتیاز خود را انتخاب کنید';
                ratingCaption.classList.add('is-error');
                if (ratingInput) ratingInput.querySelector('.star-btn').focus();
                return;
            }

            if (!reviewForm.checkValidity()) {
                reviewForm.reportValidity();
                return;
            }

            var name = (document.getElementById('reviewName').value || '').trim();
            var service = (document.getElementById('reviewService').value || '').trim();
            var text = (document.getElementById('reviewText').value || '').trim();

            var stars = '';
            for (var i = 0; i < 5; i++) stars += i < rating ? '★' : '☆';

            var lines = [
                'سلام، نظر من دربارهٔ الکترو سیر نور:',
                '',
                'امتیاز: ' + stars + ' (' + faNum(rating) + ' از ۵)',
                'نام: ' + name,
                'خدمت: ' + service,
                'نظر: ' + text
            ];

            var url = 'https://wa.me/' + CONFIG.whatsapp + '?text=' + encodeURIComponent(lines.join('\n'));
            var win = window.open(url, '_blank', 'noopener');
            if (!win) window.location.href = url;
        });
    }
})();
