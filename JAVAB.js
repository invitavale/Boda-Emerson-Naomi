/* =========================================================
   Boda Emerson & Naomi — lógica de la invitación
   ========================================================= */

// ---------- CONFIGURACIÓN (editar para cada boda) ----------
const FECHA_BODA = '2027-03-20T16:00:00-04:00';
// Lugares por invitación cuando el enlace no trae ?pases= ni ?invitados= (esta boda: 1 persona)
const PASES_POR_DEFECTO = 1;
// Número de WhatsApp que recibe las confirmaciones (solo dígitos, con código de país).
// Ejemplo: '18095551234'. Si queda vacío, el formulario solo muestra el mensaje de gracias.
const RSVP_WHATSAPP = '';
const UBICACIONES = {
    // Casa Dede, Calle Rafael Abreu Licairac 250, Santo Domingo
    ceremony: 'https://maps.app.goo.gl/iWoVJ5UFkkLNQhKLA',
    reception: 'https://maps.app.goo.gl/iWoVJ5UFkkLNQhKLA'
};

let isPlaying = false;
let pasesMax = 0;

// ---------- Intro: hoja de papel que se rasga en dos ----------
// Genera una línea de rasgado natural (ondas + fibras) y recorta las dos mitades con ella.
function crearRuido(semilla) {
    const g = [];
    let r = semilla;
    for (let i = 0; i < 2048; i++) { r = (r * 16807) % 2147483647; g.push((r / 2147483647) * 2 - 1); }
    return function (x) {
        const i = Math.floor(x), f = x - i, t = f * f * (3 - 2 * f);
        return g[((i % 2048) + 2048) % 2048] * (1 - t) + g[(((i + 1) % 2048) + 2048) % 2048] * t;
    };
}
function fbm(n, x, oct) {
    let a = 1, s = 0, fr = 1, tot = 0;
    for (let k = 0; k < oct; k++) { s += a * n(x * fr); tot += a; a *= 0.5; fr *= 2.1; }
    return s / tot;
}
function construirRasgado(hoja) {
    const W = hoja.clientWidth, H = hoja.clientHeight;
    const nG = crearRuido(911), nM = crearRuido(337), nF = crearRuido(5021), nB = crearRuido(77), nC = crearRuido(1999);
    const ys = [], fibA = [], fibB = [], xs = [];
    const amp = Math.min(30, H * 0.035);
    for (let x = -4; x <= W + 4; x += 2.5) {
        const u = x / W;
        const y = H * 0.53 + (u - 0.5) * H * 0.045           // leve inclinación
            + amp * fbm(nG, x / 95, 4)                        // ondas grandes
            + 6 * fbm(nM, x / 21, 3)                          // ondas medianas
            + 1.6 * nF(x / 2.4) + 0.7 * nF(x / 1.1 + 40);     // dientes finos
        xs.push(x); ys.push(y);
        // fibras blancas que asoman en cada borde
        fibA.push(y + 2 + 4.5 * Math.abs(nB(x / 1.7)) + (Math.abs(nC(x / 0.9)) > 0.86 ? 5 : 0));
        fibB.push(y - 1.5 - 3.5 * Math.abs(nC(x / 1.9)));
    }
    const pts = function (arr, rev) {
        const out = arr.map(function (y, i) { return xs[i].toFixed(1) + 'px ' + y.toFixed(1) + 'px'; });
        return (rev ? out.reverse() : out).join(',');
    };
    const set = function (sel, clip) { hoja.querySelector(sel).style.clipPath = clip; };
    set('.intro-arriba .im-papel', 'polygon(-4px -4px,' + (W + 4) + 'px -4px,' + pts(ys, true) + ')');
    set('.intro-arriba .im-fibra', 'polygon(-4px -4px,' + (W + 4) + 'px -4px,' + pts(fibA, true) + ')');
    set('.intro-abajo .im-papel', 'polygon(' + pts(ys, false) + ',' + (W + 4) + 'px ' + (H + 4) + 'px,-4px ' + (H + 4) + 'px)');
    set('.intro-abajo .im-fibra', 'polygon(' + pts(fibB, false) + ',' + (W + 4) + 'px ' + (H + 4) + 'px,-4px ' + (H + 4) + 'px)');
    // las mitades giran desde el extremo derecho del rasgado: se abre primero por la izquierda
    const yDer = ys[ys.length - 1].toFixed(1);
    hoja.querySelectorAll('.intro-mitad').forEach(function (m) { m.style.transformOrigin = W + 'px ' + yDer + 'px'; });
}

function setupIntroEnvelope() {
    const overlay = document.getElementById('introOverlay');
    if (!overlay) { enterInvitation(); return; }
    let opened = false;
    document.documentElement.style.overflow = 'hidden';
    window.scrollTo(0, 0);
    const hoja = overlay.querySelector('.intro-hoja');
    if (hoja) {
        construirRasgado(hoja);
        window.addEventListener('resize', function () { if (!opened) construirRasgado(hoja); });
    }

    function open() {
        if (opened) return;
        opened = true;
        startMusic();
        overlay.classList.add('is-opening');
        setTimeout(enterInvitation, 700);
        setTimeout(function () {
            document.documentElement.style.overflow = '';
            overlay.remove();
        }, 3400);
    }
    overlay.addEventListener('click', open);
    overlay.addEventListener('keydown', function (e) { if (e.key === 'Enter' || e.key === ' ') open(); });
    overlay.tabIndex = 0;
}

function enterInvitation() {
    document.body.classList.add('invite-enter', 'hero-revealed');
    const mp = document.getElementById('musicPlayer');
    if (mp) mp.style.display = 'block';
}

// ---------- Música ----------
function startMusic() {
    const music = document.getElementById('bgMusic');
    if (!music) return;
    music.volume = 0.85;
    const p = music.play();
    if (p && p.then) p.catch(function () { isPlaying = false; updateMusicIcon(); });
}

function setupMusic() {
    const music = document.getElementById('bgMusic');
    const toggle = document.getElementById('musicToggle');
    updateMusicIcon();
    if (!music) return;
    music.addEventListener('play', function () { isPlaying = true; updateMusicIcon(); });
    music.addEventListener('pause', function () { isPlaying = false; updateMusicIcon(); });
    if (toggle) toggle.addEventListener('click', function () {
        if (music.paused) music.play().catch(function () {}); else music.pause();
    });
    let wasPlaying = false;
    document.addEventListener('visibilitychange', function () {
        if (document.hidden) { wasPlaying = !music.paused; music.pause(); }
        else if (wasPlaying) music.play().catch(function () {});
    });
}

function updateMusicIcon() {
    const icon = document.getElementById('volumeIcon');
    if (!icon) return;
    icon.innerHTML = '<polygon points="11 5 6 9 2 9 2 15 6 15 11 19 11 5" fill="#fff"></polygon>' + (isPlaying
        ? '<path d="M19.07 4.93a10 10 0 0 1 0 14.14M15.54 8.46a5 5 0 0 1 0 7.08" stroke="#fff" stroke-width="2" fill="none"></path>'
        : '<path d="M22 9l-6 6M16 9l6 6" stroke="#fff" stroke-width="2"></path>');
}

// ---------- Cuenta regresiva ----------
function initializeCountdown() {
    const target = new Date(FECHA_BODA).getTime();
    const ids = ['days', 'hours', 'minutes', 'seconds'];
    function tick() {
        const d = Math.max(0, target - Date.now());
        const vals = [
            Math.floor(d / 86400000),
            Math.floor((d % 86400000) / 3600000),
            Math.floor((d % 3600000) / 60000),
            Math.floor((d % 60000) / 1000)
        ];
        ids.forEach(function (id, i) {
            const el = document.getElementById(id);
            if (el) el.textContent = String(vals[i]).padStart(2, '0');
        });
    }
    tick();
    setInterval(tick, 1000);
}

// ---------- Galería (deslizar, flechas y avance automático) ----------
function initializeGallery() {
    const track = document.getElementById('galTrack');
    if (!track) return;
    const slides = track.children;
    const total = slides.length;
    const actual = document.getElementById('galActual');
    const totalEl = document.getElementById('galTotal');
    if (totalEl) totalEl.textContent = total;

    function index() { return Math.round(track.scrollLeft / track.clientWidth); }
    function go(i) {
        i = (i + total) % total;
        track.scrollTo({ left: i * track.clientWidth });
    }
    let raf;
    track.addEventListener('scroll', function () {
        cancelAnimationFrame(raf);
        raf = requestAnimationFrame(function () { if (actual) actual.textContent = index() + 1; });
    });

    let paused = false, resumeT;
    function pause() { paused = true; clearTimeout(resumeT); resumeT = setTimeout(function () { paused = false; }, 7000); }
    document.querySelector('.gal-prev').addEventListener('click', function () { pause(); go(index() - 1); });
    document.querySelector('.gal-next').addEventListener('click', function () { pause(); go(index() + 1); });
    track.addEventListener('touchstart', pause, { passive: true });
    track.addEventListener('pointerdown', pause);

    let visible = false;
    if ('IntersectionObserver' in window) {
        new IntersectionObserver(function (e) { visible = e[0].isIntersecting; }, { threshold: 0.4 }).observe(track);
    }
    setInterval(function () { if (visible && !paused && !document.hidden) go(index() + 1); }, 3500);
}

// ---------- Invitados / pases desde el enlace ----------
// Formatos: ?invitados=Juan Arias,Yerianny Arias   ·   ?familia=Arias&pases=4   ·   ?pases=2
function initializeGuests() {
    const params = new URLSearchParams(window.location.search);
    const invitados = (params.get('invitados') || '').split(',').map(function (n) { return n.trim(); }).filter(Boolean);
    const familia = (params.get('familia') || '').trim();
    let pases = parseInt(params.get('pases'), 10);
    if (!(pases > 0)) pases = invitados.length || PASES_POR_DEFECTO;
    if (!pases) return;

    pasesMax = pases;
    document.getElementById('pasesNum').textContent = pases;
    document.getElementById('pasesArco').hidden = false;
    if (pases === 1) document.querySelector('.pases-pie').innerHTML = 'Lugar en su<br>honor';

    const nombres = invitados.length ? invitados.join(' · ') : (familia ? 'Familia ' + familia : '');
    if (nombres) {
        const el = document.getElementById('pasesNombres');
        el.textContent = nombres;
        el.hidden = false;
        const nombreInput = document.getElementById('rNombre');
        if (nombreInput && !nombreInput.value) nombreInput.value = invitados[0] || ('Familia ' + familia);
    }
    const personas = document.getElementById('rPersonas');
    if (personas && pases === 1) {
        // Invitación personal: no se pregunta el número de personas
        personas.value = 1;
        document.getElementById('campoPersonas').classList.add('is-hidden');
    } else if (personas) {
        personas.max = pases;
        personas.placeholder = '(Máximo ' + pases + (pases === 1 ? ' persona)' : ' personas)');
    }
}

// ---------- Confirmación de asistencia ----------
function initializeRSVP() {
    const form = document.getElementById('rsvpForm');
    if (!form) return;
    const asiste = document.getElementById('rAsiste');
    const campoPersonas = document.getElementById('campoPersonas');
    const error = document.getElementById('rsvpError');
    asiste.addEventListener('change', function () {
        campoPersonas.classList.toggle('is-hidden', asiste.value === 'no' || pasesMax === 1);
    });

    form.addEventListener('submit', function (e) {
        e.preventDefault();
        error.textContent = '';
        const nombre = document.getElementById('rNombre').value.trim();
        const tel = document.getElementById('rTel').value.trim();
        const va = asiste.value === 'si';
        const personas = pasesMax === 1 ? 1 : parseInt(document.getElementById('rPersonas').value, 10);
        const mensaje = document.getElementById('rMensaje').value.trim();

        if (!nombre) { error.textContent = 'Por favor escribe tu nombre.'; return; }
        if (va && !(personas > 0)) { error.textContent = 'Indica cuántas personas asistirán.'; return; }
        if (va && pasesMax && personas > pasesMax) {
            error.textContent = 'Tienes ' + pasesMax + (pasesMax === 1 ? ' lugar reservado.' : ' lugares reservados.');
            return;
        }

        const lineas = [
            '*Confirmación de asistencia · Boda Emerson & Naomi*',
            'Nombre: ' + nombre,
            tel ? 'Teléfono: ' + tel : '',
            va ? '✅ Sí asistiré · Personas: ' + personas : '❌ No podré asistir',
            mensaje ? 'Mensaje: ' + mensaje : ''
        ].filter(Boolean).join('\n');

        if (RSVP_WHATSAPP) {
            window.open('https://wa.me/' + RSVP_WHATSAPP + '?text=' + encodeURIComponent(lineas), '_blank', 'noopener');
        }
        showToast(va ? '¡Gracias por confirmar! Te esperamos.' : 'Gracias por avisarnos. ¡Te extrañaremos!');
        form.reset();
        campoPersonas.classList.toggle('is-hidden', pasesMax === 1);
    });
}

// ---------- Copiar cuenta bancaria ----------
function initializeCopy() {
    document.querySelectorAll('[data-copy]').forEach(function (btn) {
        btn.addEventListener('click', function () {
            const text = btn.dataset.copy;
            const ok = function () { showToast('Número de cuenta copiado'); };
            if (navigator.clipboard && window.isSecureContext) {
                navigator.clipboard.writeText(text).then(ok, function () { fallbackCopy(text); ok(); });
            } else { fallbackCopy(text); ok(); }
        });
    });
}
function fallbackCopy(text) {
    const ta = document.createElement('textarea');
    ta.value = text; ta.setAttribute('readonly', ''); ta.style.position = 'fixed'; ta.style.opacity = '0';
    document.body.appendChild(ta); ta.select();
    try { document.execCommand('copy'); } catch (_) {}
    document.body.removeChild(ta);
}

// ---------- Aparición suave al hacer scroll ----------
function setupScrollReveal() {
    if (!('IntersectionObserver' in window)) return;
    const items = document.querySelectorAll('.content .sec > *, .content .vestimenta > *, .content .arco > *');
    const io = new IntersectionObserver(function (entries) {
        entries.forEach(function (entry) {
            if (entry.isIntersecting) { entry.target.classList.add('is-visible'); io.unobserve(entry.target); }
        });
    }, { threshold: 0.12, rootMargin: '0px 0px -6% 0px' });
    items.forEach(function (el) {
        if (el.classList.contains('arco') || el.classList.contains('vestimenta')) return; // sus hijos se animan
        el.classList.add('reveal');
        io.observe(el);
    });
}

// ---------- Botones ----------
function openLocation(key) {
    const url = UBICACIONES[key];
    if (url) window.open(url, '_blank', 'noopener');
}
function showDressCode() { if (window.openDressCodeModal) window.openDressCodeModal(); }

let toastT;
function showToast(msg) {
    const t = document.getElementById('toast');
    if (!t) return;
    t.textContent = msg;
    t.classList.add('show');
    clearTimeout(toastT);
    toastT = setTimeout(function () { t.classList.remove('show'); }, 3200);
}

document.addEventListener('DOMContentLoaded', function () {
    initializeCountdown();
    initializeGallery();
    initializeGuests();
    initializeRSVP();
    initializeCopy();
    setupIntroEnvelope();
    setupMusic();
    setupScrollReveal();
});
