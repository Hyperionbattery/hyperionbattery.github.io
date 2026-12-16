function setMenu(open) {
    document.querySelector('.nav-links').classList.toggle('active', open);
    document.querySelector('.navbar').classList.toggle('menu-open', open);
    const button = document.querySelector('.hamburger');
    if (button) button.setAttribute('aria-expanded', open ? 'true' : 'false');
}

function toggleMenu() {
    setMenu(!document.querySelector('.nav-links').classList.contains('active'));
}

function closeMenu() {
    setMenu(false);
}

// Nav turns solid once the page scrolls past the top of the hero
document.addEventListener("DOMContentLoaded", function () {
    const nav = document.querySelector(".navbar");
    if (!nav) return;
    const update = () => nav.classList.toggle("scrolled", window.scrollY > 40);
    update();
    window.addEventListener("scroll", update, { passive: true });
});

document.addEventListener("DOMContentLoaded", function () {
    // Privacy policy modal
    const modal = document.getElementById("privacyModal");
    if (modal) {
        let opener = null;
        const closeBtn = modal.querySelector(".close-btn");
        const closeModal = () => {
            if (modal.style.display !== "flex") return;
            modal.style.display = "none";
            if (opener) opener.focus();
        };
        document.querySelectorAll(".privacy-link").forEach((link) => {
            link.addEventListener("click", (event) => {
                event.preventDefault();
                opener = link;
                modal.style.display = "flex";
                (closeBtn || modal.querySelector(".modal-content")).focus();
            });
        });
        if (closeBtn) closeBtn.addEventListener("click", closeModal);
        window.addEventListener("click", (event) => {
            if (event.target === modal) closeModal();
        });
        document.addEventListener("keydown", (event) => {
            if (modal.style.display !== "flex") return;
            if (event.key === "Escape") closeModal();
            if (event.key === "Tab") {
                // The close button is the dialog's only control, so keep focus on it
                event.preventDefault();
                (closeBtn || modal.querySelector(".modal-content")).focus();
            }
        });
    }

    // Play the animation only while it is on screen
    const video = document.getElementById("scrollVideo");
    if (video && "IntersectionObserver" in window) {
        const observer = new IntersectionObserver(
            (entries) => {
                entries.forEach((entry) => {
                    if (entry.isIntersecting) {
                        video.play().catch(() => {});
                    } else {
                        video.pause();
                    }
                });
            },
            { threshold: 0.5 }
        );
        observer.observe(video);
    }

    // Slideshow gallery
    const gallery = document.querySelector(".gallery");
    const slides = document.querySelectorAll(".gallery-item");
    if (!gallery || slides.length === 0) {
        return;
    }

    let index = 0;
    let interval = null;

    function showSlide(i) {
        slides.forEach((slide, n) => slide.classList.toggle("active", n === i));
    }

    function nextSlide() {
        index = (index + 1) % slides.length;
        showSlide(index);
    }

    function prevSlide() {
        index = (index - 1 + slides.length) % slides.length;
        showSlide(index);
    }

    function resetTimer() {
        clearInterval(interval);
        interval = setInterval(nextSlide, 6000);
    }

    const nextBtn = gallery.querySelector(".next");
    const prevBtn = gallery.querySelector(".prev");
    if (nextBtn) {
        nextBtn.addEventListener("click", () => { nextSlide(); resetTimer(); });
    }
    if (prevBtn) {
        prevBtn.addEventListener("click", () => { prevSlide(); resetTimer(); });
    }

    // Touch swipe support for mobile
    let startX = 0;
    gallery.addEventListener("touchstart", (e) => {
        startX = e.touches[0].clientX;
    });
    gallery.addEventListener("touchend", (e) => {
        const endX = e.changedTouches[0].clientX;
        if (startX > endX + 50) nextSlide();
        if (startX < endX - 50) prevSlide();
        resetTimer();
    });

    showSlide(index);
    resetTimer();
});

// Scroll-triggered reveals: sections fade up, the charging chart draws itself
document.addEventListener("DOMContentLoaded", function () {
    const targets = document.querySelectorAll(".reveal, .reveal-section .text, .reveal-chart");
    if (!("IntersectionObserver" in window) ||
        window.matchMedia("(prefers-reduced-motion: reduce)").matches) {
        targets.forEach((el) => el.classList.add("in-view"));
        return;
    }
    document.documentElement.classList.add("js-reveal");
    const observer = new IntersectionObserver(
        (entries) => {
            entries.forEach((entry) => {
                if (entry.isIntersecting) {
                    entry.target.classList.add("in-view");
                    observer.unobserve(entry.target);
                }
            });
        },
        { threshold: 0.25 }
    );
    targets.forEach((el) => observer.observe(el));
});

// Lead forms: submit in the background, show a thank-you, and record a GA event
document.addEventListener("DOMContentLoaded", function () {
    document.querySelectorAll("form[data-lead-form]").forEach((form) => {
        form.addEventListener("submit", async (event) => {
            if (!window.fetch || !window.FormData) return; // fall back to a normal post
            event.preventDefault();
            const button = form.querySelector("button[type=submit]");
            const label = button ? button.textContent : "";
            if (button) { button.disabled = true; button.textContent = "Sending..."; }
            try {
                const response = await fetch(form.action, {
                    method: "POST",
                    body: new FormData(form),
                    headers: { Accept: "application/json" },
                });
                if (!response.ok) throw new Error("Form error " + response.status);
                if (typeof gtag === "function") {
                    gtag("event", "generate_lead", { form_name: form.dataset.leadForm });
                }
                const thanks = document.createElement("div");
                thanks.className = "form-thanks";
                thanks.setAttribute("role", "status");
                thanks.setAttribute("tabindex", "-1");
                form.replaceWith(thanks);
                // Fill the live region after it is in the DOM so screen readers announce it
                window.setTimeout(() => {
                    thanks.innerHTML = form.dataset.leadForm === "homeowner"
                        ? "<h3>You're on the list.</h3><p>We'll email you when we're ready for early testers.</p>"
                        : "<h3>Thanks, we got it.</h3><p>Matt will email you within two business days to set up a short call and your free bill review.</p>";
                    thanks.focus();
                }, 100);
            } catch (err) {
                if (button) { button.disabled = false; button.textContent = label; }
                let note = form.querySelector(".form-error");
                if (!note) {
                    note = document.createElement("p");
                    note.className = "form-error";
                    form.appendChild(note);
                }
                note.textContent = "Sorry, that didn't go through. Please try again in a moment.";
            }
        });
    });

    // Sticky mobile button: hide it while a form is on screen
    const sticky = document.querySelector(".sticky-cta");
    if (sticky && "IntersectionObserver" in window) {
        const visible = new Set();
        const watch = new IntersectionObserver((entries) => {
            entries.forEach((e) => (e.isIntersecting ? visible.add(e.target) : visible.delete(e.target)));
            sticky.classList.toggle("hidden", visible.size > 0);
        });
        document.querySelectorAll("form[data-lead-form], #Assessment").forEach((el) => watch.observe(el));
    }
});

// Scrollytelling: one night at the course, driven by scroll position
document.addEventListener("DOMContentLoaded", function () {
    const story = document.querySelector(".story");
    if (!story) return;

    const steps = Array.from(story.querySelectorAll(".story-step"));
    const bays = Array.from(story.querySelectorAll(".bay"));
    const carts = bays.map((b) => b.querySelector(".cart-move"));
    const fills = bays.map((b) => b.querySelector(".batt-fill"));
    const bayX = bays.map((_, i) => 40 + i * 51);
    const clock = story.querySelector(".hud-clock");
    const status = story.querySelector(".hud-status");
    const el = (sel) => story.querySelector(sel);
    const uLine = el(".unmanaged-line"), uArea = el(".unmanaged-area");
    const mLine = el(".managed-line"), mArea = el(".managed-area");
    const bArea = el(".base-area"), vLine = el(".v2g-chart-line"), cursor = el(".cursor");

    // Illustrative model, arbitrary units. t is hours after 6 pm; the chart runs 4 pm to 7 am.
    const T0 = -2, T1 = 13, DT = 0.05;
    const N = Math.round((T1 - T0) / DT);
    const PLUG = Math.round(-T0 / DT);              // index of 6 pm
    const OFFPEAK = Math.round((3 - T0) / DT);      // index of 9 pm, when peak pricing ends
    const PEAK = 3.0, CAP = 2.9, CHARGER = 0.4, RATE = 0.25;
    const START = [0.2, 0.3, 0.15, 0.25, 0.35, 0.2, 0.1, 0.3, 0.22, 0.18];
    const tAt = (i) => T0 + i * DT;

    function clubhouse(t) {
        const evening = 2.6 + 0.4 * Math.exp(-Math.pow((t - 1) / 1.2, 2));
        if (t < 3) return evening;
        if (t < 4.5) return evening - (evening - 1) * ((t - 3) / 1.5);
        if (t < 11) return 1;
        return 1 + 0.6 * (t - 11);
    }
    const base = Array.from({ length: N + 1 }, (_, i) => clubhouse(tAt(i)));

    function simulate(managed) {
        const soc = START.slice();
        const out = { soc: [], state: [], total: [] };
        for (let i = 0; i <= N; i++) {
            // Power available for chargers; managed charging also throttles one charger to fill the gap
            let room = 0;
            if (i >= PLUG) room = !managed ? Infinity : i < OFFPEAK ? 0 : Math.max(0, CAP - base[i]);
            const draw = soc.map(() => 0);
            for (let c = 0; c < soc.length && room > 0; c++) {
                if (soc[c] >= 1) continue;
                draw[c] = Math.min(CHARGER, room);
                room -= draw[c];
            }
            out.soc.push(soc.slice());
            out.total.push(base[i] + draw.reduce((a, b) => a + b, 0));
            out.state.push(soc.map((s, c) => (s >= 1 ? "full" : draw[c] > 0 ? "charging" : "waiting")));
            draw.forEach((d, c) => { soc[c] = Math.min(1, soc[c] + RATE * DT * (d / CHARGER)); });
        }
        return out;
    }
    const unmanaged = simulate(false);
    const managed = simulate(true);
    const v2g = base.map((b, i) => (i >= PLUG && i < OFFPEAK ? b - 0.9 * Math.sin(Math.PI * (i - PLUG) / (OFFPEAK - PLUG)) : b));

    const xAt = (i) => 70 + i * (610 / N);
    const yAt = (v) => 500 - v * 22;
    function line(vals, from, to) {
        if (to < from) return "";
        let d = "M" + xAt(from).toFixed(1) + " " + yAt(base[from]).toFixed(1) + " L" + xAt(from).toFixed(1) + " " + yAt(vals[from]).toFixed(1);
        for (let i = from + 1; i <= to; i++) d += " L" + xAt(i).toFixed(1) + " " + yAt(vals[i]).toFixed(1);
        return d;
    }
    function area(vals, to) {
        if (to < 1) return "";
        return line(vals, 0, to) + " L" + xAt(to).toFixed(1) + " 500 L70 500 Z";
    }
    function formatClock(t) {
        const minutes = Math.round((18 + t) * 6) * 10;
        const h24 = Math.floor(minutes / 60) % 24;
        const m = minutes % 60;
        const h12 = h24 % 12 === 0 ? 12 : h24 % 12;
        return h12 + ":" + String(m).padStart(2, "0") + (h24 < 12 ? " AM" : " PM");
    }
    const clamp = (v) => Math.max(0, Math.min(1, v));
    const ease = (v) => 1 - Math.pow(1 - v, 3);
    const lerp = (a, b, p) => Math.round(a + (b - a) * clamp(p * 1.25));

    function setStatus(text, tone) {
        status.textContent = text;
        status.className = "hud-status" + (tone ? " " + tone : "");
    }

    let lastKey = "";
    function render(step, p) {
        const key = step + ":" + p.toFixed(3);
        if (key === lastKey) return;
        lastKey = key;

        story.dataset.step = step;
        story.classList.toggle("ghost-unmanaged", step >= 2);
        steps.forEach((s, i) => s.classList.toggle("is-active", i === step));

        // Carts drive in during the first step
        const arrival = step === 0 ? clamp(p * 1.6) : 1;
        carts.forEach((c, i) => {
            const a = ease(clamp((arrival - i * 0.05) / 0.55));
            c.setAttribute("transform", "translate(" + ((1 - a) * (780 - bayX[i])).toFixed(1) + " 0)");
        });

        // Where the clock is (sample index) for this step
        let now;
        if (step === 0) now = lerp(0, PLUG, p);
        else if (step === 1) now = lerp(PLUG, N, p);
        else if (step === 2) now = lerp(PLUG, OFFPEAK, p);
        else if (step === 3) now = lerp(OFFPEAK, N, p);
        else now = N;

        const sim = step === 1 ? unmanaged : managed;
        bays.forEach((b, i) => {
            const plugged = step >= 1 && now >= PLUG;
            const st = plugged ? sim.state[now][i] : "";
            b.classList.toggle("plugged", plugged);
            b.classList.toggle("charging", st === "charging");
            b.classList.toggle("waiting", st === "waiting");
            b.classList.toggle("full", st === "full" && step < 5);
            b.classList.toggle("give", step === 5);
            fills[i].setAttribute("width", (24 * (plugged ? sim.soc[now][i] : START[i])).toFixed(2));
        });

        const baseTo = step <= 1 ? now : N;
        bArea.setAttribute("d", area(base, baseTo));
        const uTo = step === 0 ? -1 : step === 1 ? now : N;
        uLine.setAttribute("d", uTo >= PLUG ? line(unmanaged.total, PLUG, uTo) : "");
        uArea.setAttribute("d", uTo >= PLUG ? area(unmanaged.total, uTo) : "");
        const mTo = step < 2 ? -1 : step <= 3 ? now : N;
        mLine.setAttribute("d", mTo >= PLUG ? line(managed.total, PLUG, mTo) : "");
        mArea.setAttribute("d", mTo >= PLUG ? area(managed.total, mTo) : "");
        vLine.setAttribute("d", step === 5 ? line(v2g, PLUG, OFFPEAK + 10) : "");

        cursor.style.opacity = step <= 3 ? 1 : 0;
        cursor.setAttribute("x1", xAt(now));
        cursor.setAttribute("x2", xAt(now));
        clock.textContent = step === 5 ? "Next" : formatClock(tAt(now));

        if (step === 0) setStatus("Clubhouse load, peak prices", "");
        else if (step === 1) {
            const over = unmanaged.total[now] > PEAK + 0.01;
            const peaked = unmanaged.total.slice(0, now + 1).some((v) => v > PEAK + 0.01);
            if (over) setStatus(now < OFFPEAK ? "New peak, at peak prices" : "New course peak", "bad");
            else if (peaked) setStatus("This month's peak is already set", "warm");
            else setStatus("Plugging in", "");
        } else if (step === 2) setStatus("Waiting out peak prices", "warm");
        else if (step === 3) setStatus(managed.total[now] > base[now] + 0.01 ? "Charging under the usual peak" : "Done, no new peak", "good");
        else if (step === 4) setStatus("Every cart ready, no new peak", "good");
        else setStatus("Carts trim the evening peak", "warm");
    }

    let ticking = false;
    function update() {
        ticking = false;
        const vh = window.innerHeight;
        const trigger = vh * (window.matchMedia("(max-width: 960px)").matches ? 0.8 : 0.55);
        let active = 0, local = 0;
        steps.forEach((s, i) => {
            const r = s.getBoundingClientRect();
            if (r.top < trigger) {
                active = i;
                local = clamp((trigger - r.top) / r.height);
            }
        });
        render(active, local);
    }
    function onScroll() {
        if (!ticking) { ticking = true; window.requestAnimationFrame(update); }
    }
    window.addEventListener("scroll", onScroll, { passive: true });
    window.addEventListener("resize", onScroll);
    update();
});
