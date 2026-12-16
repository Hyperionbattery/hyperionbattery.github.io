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
            if (event.key === "Escape") closeModal();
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

// Scrollytelling: one night in the cart barn, driven by scroll position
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
    const uLine = story.querySelector(".unmanaged-line");
    const uArea = story.querySelector(".unmanaged-area");
    const mLine = story.querySelector(".managed-line");
    const mArea = story.querySelector(".managed-area");
    const cursor = story.querySelector(".cursor");

    // Illustrative model: 10 carts, each charger draws 1 unit, service limit 6 units
    const LEAD = 2, HOURS = 13, DT = 0.05, SAMPLES = Math.round(HOURS / DT);
    const LIMIT = 6, CAP = 5, RATE = 0.2;
    const START = [0.2, 0.3, 0.15, 0.25, 0.35, 0.2, 0.1, 0.3, 0.22, 0.18];

    function simulate(cap) {
        const soc = START.slice();
        const out = { soc: [], state: [], load: [] };
        for (let k = 0; k <= SAMPLES; k++) {
            const active = [];
            for (let i = 0; i < soc.length && active.length < cap; i++) {
                if (soc[i] < 1) active.push(i);
            }
            out.soc.push(soc.slice());
            out.load.push(active.length);
            out.state.push(soc.map((s, i) => (s >= 1 ? "full" : active.includes(i) ? "charging" : "waiting")));
            active.forEach((i) => { soc[i] = Math.min(1, soc[i] + RATE * DT); });
        }
        return out;
    }
    const unmanaged = simulate(START.length);
    const managed = simulate(CAP);

    // The chart starts at 4 pm (LEAD hours before the 6 pm plug-in) and ends at 7 am
    const xAt = (k) => 70 + (LEAD + k * DT) * (610 / (LEAD + HOURS));
    const yAt = (load) => 500 - load * 16;
    function paths(sim, k) {
        if (k < 0) return ["", ""];
        let d = "M70 500 L" + xAt(0).toFixed(1) + " 500";
        for (let j = 0; j <= k; j++) d += " L" + xAt(j).toFixed(1) + " " + yAt(sim.load[j]);
        return [d, d + " L" + xAt(k).toFixed(1) + " 500 L70 500 Z"];
    }
    function draw(line, area, sim, k) {
        const [d, a] = paths(sim, k);
        line.setAttribute("d", d);
        area.setAttribute("d", a);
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

        const sim = step === 1 ? unmanaged : managed;
        let k = 0;
        if (step === 1 || step === 2) k = Math.round(clamp(p * 1.25) * SAMPLES);
        if (step >= 3) k = SAMPLES;

        bays.forEach((b, i) => {
            const plugged = step >= 1;
            const st = plugged ? sim.state[k][i] : "";
            b.classList.toggle("plugged", plugged);
            b.classList.toggle("charging", st === "charging");
            b.classList.toggle("waiting", st === "waiting");
            b.classList.toggle("full", st === "full" && step < 4);
            b.classList.toggle("give", step === 4);
            const soc = plugged ? sim.soc[k][i] : START[i];
            fills[i].setAttribute("width", (24 * soc).toFixed(2));
        });

        // Before 6 pm the barn is idle: a flat line runs from 4 pm toward plug-in
        const lead = step === 0 ? clamp(p * 1.6) * LEAD : LEAD;
        const cursorX = step === 0 ? 70 + lead * (610 / (LEAD + HOURS)) : xAt(k);
        if (step === 0) {
            uLine.setAttribute("d", lead > 0 ? "M70 500 L" + cursorX.toFixed(1) + " 500" : "");
            uArea.setAttribute("d", "");
        } else {
            draw(uLine, uArea, unmanaged, step === 1 ? k : SAMPLES);
        }
        draw(mLine, mArea, managed, step === 2 ? k : step >= 3 ? SAMPLES : -1);
        cursor.style.opacity = step <= 2 ? 1 : 0;
        cursor.setAttribute("x1", cursorX);
        cursor.setAttribute("x2", cursorX);

        clock.textContent = step === 4 ? "Next" : formatClock(step === 0 ? lead - LEAD : k * DT);
        if (step === 0) setStatus("Fleet heading in", "");
        else if (step === 1) {
            const peaked = unmanaged.load.slice(0, k + 1).some((l) => l > LIMIT);
            if (sim.load[k] > LIMIT) setStatus("Over the service limit", "bad");
            else if (peaked) setStatus("Peak already over the limit", "warm");
            else setStatus("Plugging in", "");
        } else if (step === 2) setStatus(managed.load[k] > 0 ? "Under the limit, taking turns" : "Done, well under the limit", "good");
        else if (step === 3) setStatus("Every cart ready", "good");
        else setStatus("Carts power the clubhouse", "warm");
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
