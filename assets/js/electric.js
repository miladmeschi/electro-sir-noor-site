/* ==========================================================================
   افکت پس‌زمینه الکتریکی — نسخه سبک و بدون وابستگی
   همان رفتار قبلی پروژه: مدارهای آرام، رعد و برق گاه‌به‌گاه، جرقه زیر ماوس
   + احترام به prefers-reduced-motion و توقف هنگام مخفی بودن تب
   ========================================================================== */
(function () {
    'use strict';

    var canvas = document.getElementById('electricCanvas');
    if (!canvas || !canvas.getContext) return;

    var reduceMotion = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
    if (reduceMotion) return; // پس‌زمینه ساده می‌ماند، بدون انیمیشن

    var ctx = canvas.getContext('2d');
    var w = 0, h = 0;
    var mouseX = -1000, mouseY = -1000;
    var bolts = [], sparks = [], circuits = [];
    var running = true, rafId = null;
    var isTouch = window.matchMedia('(hover: none)').matches;

    function rand(min, max) { return min + Math.random() * (max - min); }

    function resizeCanvas() {
        var dpr = Math.min(window.devicePixelRatio || 1, 2);
        w = window.innerWidth;
        h = window.innerHeight;
        canvas.width = Math.floor(w * dpr);
        canvas.height = Math.floor(h * dpr);
        canvas.style.width = w + 'px';
        canvas.style.height = h + 'px';
        ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
        initCircuits();
    }

    function initCircuits() {
        circuits = [];
        var count = w < 600 ? 5 : (w < 1100 ? 8 : 11);
        for (var i = 0; i < count; i++) {
            circuits.push({
                x: Math.random() * w,
                y: Math.random() * h,
                length: rand(60, 165),
                angle: Math.random() * Math.PI * 2,
                speed: rand(0.003, 0.013),
                opacity: rand(0.05, 0.16),
                color: Math.random() > 0.5 ? '0, 150, 255' : '255, 200, 0'
            });
        }
    }

    function LightningBolt(sx, sy, ex, ey, life) {
        this.sx = sx; this.sy = sy; this.ex = ex; this.ey = ey;
        this.life = life || 20;
        this.maxLife = this.life;
        this.points = this.genPoints();
    }
    LightningBolt.prototype.genPoints = function () {
        var pts = [{ x: this.sx, y: this.sy }];
        var segs = 8 + Math.floor(Math.random() * 8);
        for (var i = 1; i < segs; i++) {
            var t = i / segs;
            var bx = this.sx + (this.ex - this.sx) * t;
            var by = this.sy + (this.ey - this.sy) * t;
            var off = (Math.random() - 0.5) * 25;
            pts.push({ x: bx + off, y: by + off });
        }
        pts.push({ x: this.ex, y: this.ey });
        return pts;
    };
    LightningBolt.prototype.draw = function (c) {
        var a = this.life / this.maxLife;
        c.save();
        c.shadowColor = 'rgba(150, 220, 255, 0.9)';
        c.shadowBlur = 18 * a;
        c.strokeStyle = 'rgba(200, 230, 255, ' + a + ')';
        c.lineWidth = 2.5 * a;
        c.beginPath();
        c.moveTo(this.points[0].x, this.points[0].y);
        for (var i = 1; i < this.points.length; i++) c.lineTo(this.points[i].x, this.points[i].y);
        c.stroke();
        c.shadowBlur = 8 * a;
        c.strokeStyle = 'rgba(255, 255, 255, ' + (a * 1.2) + ')';
        c.lineWidth = 1.2 * a;
        c.stroke();
        c.restore();
    };
    LightningBolt.prototype.update = function () { this.life--; return this.life > 0; };

    function Spark(x, y, vx, vy, life) {
        this.x = x; this.y = y; this.vx = vx; this.vy = vy;
        this.life = life || 30;
        this.maxLife = this.life;
        this.size = rand(1.5, 4);
    }
    Spark.prototype.draw = function (c) {
        var a = this.life / this.maxLife;
        c.save();
        c.shadowColor = 'rgba(255, 220, 50, 1)';
        c.shadowBlur = 6 * a;
        c.fillStyle = 'rgba(255, 240, 100, ' + a + ')';
        c.beginPath();
        c.arc(this.x, this.y, this.size * a, 0, Math.PI * 2);
        c.fill();
        c.restore();
    };
    Spark.prototype.update = function () {
        this.x += this.vx; this.y += this.vy;
        this.vx *= 0.98; this.vy *= 0.98;
        this.life--;
        return this.life > 0;
    };

    function spawnBolt() {
        var sx = Math.random() * w;
        var sy = Math.random() * h * 0.4;
        bolts.push(new LightningBolt(
            sx, sy,
            sx + (Math.random() - 0.5) * 200,
            sy + rand(60, 210),
            rand(15, 35)
        ));
    }

    function spawnSparks(x, y, n) {
        n = n || 5;
        for (var i = 0; i < n; i++) {
            var a = Math.random() * Math.PI * 2;
            var s = rand(0.8, 3.8);
            sparks.push(new Spark(
                x + (Math.random() - 0.5) * 20,
                y + (Math.random() - 0.5) * 20,
                Math.cos(a) * s, Math.sin(a) * s,
                rand(18, 43)
            ));
        }
    }

    function frame() {
        if (!running) return;
        ctx.clearRect(0, 0, w, h);

        for (var ci = 0; ci < circuits.length; ci++) {
            var c = circuits[ci];
            c.angle += c.speed;
            var ex = c.x + Math.cos(c.angle) * c.length;
            var ey = c.y + Math.sin(c.angle) * c.length;
            ctx.save();
            ctx.strokeStyle = 'rgba(' + c.color + ', ' + c.opacity + ')';
            ctx.lineWidth = 1;
            ctx.shadowColor = 'rgba(' + c.color + ', ' + (c.opacity * 2) + ')';
            ctx.shadowBlur = 6;
            ctx.beginPath();
            ctx.moveTo(c.x, c.y);
            ctx.lineTo(ex, ey);
            ctx.stroke();
            ctx.fillStyle = 'rgba(' + c.color + ', ' + (c.opacity * 1.5) + ')';
            ctx.beginPath();
            ctx.arc(ex, ey, 2, 0, Math.PI * 2);
            ctx.fill();
            ctx.restore();
        }

        bolts = bolts.filter(function (b) { b.draw(ctx); return b.update(); });
        sparks = sparks.filter(function (s) { s.draw(ctx); return s.update(); });

        if (Math.random() < 0.03) spawnBolt();
        if (mouseX > 0 && mouseY > 0 && Math.random() < 0.4) spawnSparks(mouseX, mouseY, 2);

        rafId = requestAnimationFrame(frame);
    }

    /* --- تعامل با ماوس: جرقه + رعد + چرخش سه‌بعدی ملایم کارت هیرو --- */
    var heroCard = document.getElementById('heroCard');
    var tiltEnabled = !isTouch && heroCard;

    document.addEventListener('mousemove', function (e) {
        mouseX = e.clientX;
        mouseY = e.clientY;

        if (tiltEnabled) {
            var rect = heroCard.getBoundingClientRect();
            var cx = rect.left + rect.width / 2;
            var cy = rect.top + rect.height / 2;
            // ضریب‌ها ملایم‌تر شده‌اند: از 3.5 به 1.2 و translateZ از 6px به 3px
            var ry = ((mouseX - cx) / (rect.width / 2)) * 1.2;
            var rx = ((mouseY - cy) / (rect.height / 2)) * -1.2;
            heroCard.style.transform =
                'perspective(1200px) rotateX(' + rx.toFixed(2) + 'deg) rotateY(' + ry.toFixed(2) + 'deg) translateZ(3px)';
        }

        if (Math.random() < 0.07) {
            bolts.push(new LightningBolt(
                mouseX + (Math.random() - 0.5) * 150,
                mouseY - 80,
                mouseX, mouseY, 12
            ));
        }
    }, { passive: true });

    document.addEventListener('mouseleave', function () {
        mouseX = -1000; mouseY = -1000;
        if (tiltEnabled) heroCard.style.transform = '';
    });

    document.addEventListener('click', function (e) {
        spawnSparks(e.clientX, e.clientY, 10);
    }, { passive: true });

    window.addEventListener('resize', debounce(resizeCanvas, 180));

    document.addEventListener('visibilitychange', function () {
        if (document.hidden) {
            running = false;
            if (rafId) cancelAnimationFrame(rafId);
        } else if (!running) {
            running = true;
            frame();
        }
    });

    function debounce(fn, wait) {
        var t;
        return function () {
            clearTimeout(t);
            t = setTimeout(fn, wait);
        };
    }

    resizeCanvas();
    frame();
})();