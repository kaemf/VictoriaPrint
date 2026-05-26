// Mono-банка Вікторії: https://send.monobank.ua/jar/2EXSiwpzxL
const MONO_JAR_URL = 'https://send.monobank.ua/jar/2EXSiwpzxL';
// Картка для перекладів менше 10 грн (Mono jar має мінімум 10)
const MONO_CARD_NUMBER = '4441 1111 3053 2686';

const multipliers = {
    color: 6,
    bw1: 3,
    bw2: 4
};

// База для дати в токені — від цієї дати рахуємо дні
const DATE_EPOCH = new Date(2025, 0, 1).getTime();
const DAY_MS = 86400000;

const TOKEN_KEY = 'vp_secret_2026';

// ---- Token encode/decode (XOR + base64url) ----

function packParts(parts) {
    return parts.join('.');
}

function unpackParts(raw) {
    return raw.split('.').map(Number);
}

function xorString(str, key) {
    let out = '';
    for (let i = 0; i < str.length; i++) {
        out += String.fromCharCode(str.charCodeAt(i) ^ key.charCodeAt(i % key.length));
    }
    return out;
}

function toBase64Url(str) {
    return btoa(str).replace(/=+$/g, '').replace(/\+/g, '-').replace(/\//g, '_');
}

function fromBase64Url(str) {
    const padded = str.replace(/-/g, '+').replace(/_/g, '/');
    return atob(padded);
}

function encodeToken(data) {
    const days = Math.floor((data.timestamp - DATE_EPOCH) / DAY_MS);
    const raw = packParts([data.color, data.bw1, data.bw2, data.n, days]);
    return toBase64Url(xorString(raw, TOKEN_KEY));
}

function decodeToken(token) {
    try {
        const raw = xorString(fromBase64Url(token), TOKEN_KEY);
        const [color, bw1, bw2, n, days] = unpackParts(raw);
        if ([color, bw1, bw2, n, days].some(v => Number.isNaN(v))) return null;
        return {
            color, bw1, bw2, n,
            timestamp: DATE_EPOCH + days * DAY_MS
        };
    } catch (e) {
        return null;
    }
}

// ---- Receipt counter (localStorage) ----

function nextChekNumber() {
    const current = parseInt(localStorage.getItem('vp_chek_number') || '0', 10);
    const next = current + 1;
    localStorage.setItem('vp_chek_number', String(next));
    return next;
}

// ---- Mono payment link ----

function buildMonoLink({ total, chekNumber }) {
    // Mono-сторінка send.monobank.ua читає з URL:
    //   ?a= або ?amount=  — встановлює суму та робить поле readonly
    //   ?t= або ?text=    — встановлює коментар та робить поле readonly
    // Підтвердження — у source їхнього /js/index.js. Не публічна доку, але стабільно працює.
    const a = encodeURIComponent(String(total));
    const t = encodeURIComponent(`Чек №${chekNumber} · ${total} грн`);
    return `${MONO_JAR_URL}?a=${a}&t=${t}`;
}

// ---- Date formatting ----

function formatDate(timestamp) {
    const d = new Date(timestamp);
    const pad = n => String(n).padStart(2, '0');
    return `${pad(d.getDate())}.${pad(d.getMonth() + 1)}.${d.getFullYear()}`;
}

// ---- Mode detection ----

function getTokenFromUrl() {
    return new URLSearchParams(window.location.search).get('t');
}
