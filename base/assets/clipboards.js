// ---- DOM refs (shared) ----
const popup = document.querySelector('.popup');
const popupContent = document.querySelector('.popup-content');
const success = document.querySelector('.success-checkmark');

// ====== ROUTING (editor vs receipt vs landing) ======

const EDITOR_STORAGE_KEY = 'vp_editor_unlocked';
const EDITOR_UNLOCK_PARAM = 'admin_edit';
const EDITOR_UNLOCK_VALUE = 'calculator_vmo_211205';
// Підпис поточного ключа — зберігається в localStorage. Якщо змінити PARAM або VALUE
// вище — всі попередньо розблоковані браузери побачать невідповідність і будуть знову
// показувати landing, доки користувач не пройде через свіже URL-розблокування.
const EDITOR_SIGNATURE = `${EDITOR_UNLOCK_PARAM}=${EDITOR_UNLOCK_VALUE}`;

(function route() {
    const tokenFromUrl = getTokenFromUrl();
    if (tokenFromUrl) {
        initReceiptMode(tokenFromUrl);
        return;
    }

    const params = new URLSearchParams(window.location.search);
    const unlockParamValid = params.get(EDITOR_UNLOCK_PARAM) === EDITOR_UNLOCK_VALUE;
    const storedSignature = localStorage.getItem(EDITOR_STORAGE_KEY);
    const unlocked = storedSignature === EDITOR_SIGNATURE;

    if (unlockParamValid || unlocked) {
        if (unlockParamValid) {
            localStorage.setItem(EDITOR_STORAGE_KEY, EDITOR_SIGNATURE);
            // Прибираємо ?admin_edit з адресного рядка, щоб не світити його далі
            history.replaceState(null, '', window.location.pathname);
        }
        initEditorMode();
        return;
    }

    // Якщо підпис є, але не співпадає (ключ змінили) — прибираємо застарілий
    if (storedSignature && storedSignature !== EDITOR_SIGNATURE) {
        localStorage.removeItem(EDITOR_STORAGE_KEY);
    }

    initLandingMode();
})();

// ====== EDITOR MODE ======

function initEditorMode() {
    document.getElementById('landingView').hidden = true;
    receiptView.hidden = true;
    editorView.hidden = false;

    document.getElementById('generateBtn').addEventListener('click', handleGenerateLink);
    document.getElementById('imageBtn').addEventListener('click', handleGenerateImage);
    document.getElementById('previewBtn').addEventListener('click', openPreviewModal);
    document.getElementById('previewClose').addEventListener('click', closePreviewModal);
    document.getElementById('previewCopyLinkBtn').addEventListener('click', () => {
        closePreviewModal();
        handleGenerateLink();
    });
    document.getElementById('previewCopyImageBtn').addEventListener('click', () => {
        closePreviewModal();
        handleGenerateImage();
    });

    document.querySelectorAll('.preview-tab').forEach(tab => {
        tab.addEventListener('click', () => switchPreviewTab(tab.dataset.tab));
    });

    // Закриття по бекдропу та по Esc
    document.getElementById('previewModal').addEventListener('click', e => {
        if (e.target.id === 'previewModal') closePreviewModal();
    });
    document.addEventListener('keydown', e => {
        if (e.key === 'Escape' && !document.getElementById('previewModal').hidden) closePreviewModal();
    });
}

// ====== PREVIEW MODAL ======

let lastPreviewToken = null;

function openPreviewModal() {
    const counts = readCounts();
    const { totalCount, totalSum } = calcTotals(counts);
    const modal = document.getElementById('previewModal');

    if (totalCount === 0) {
        lastPreviewToken = null;
        renderPreviewEmpty();
        setPreviewActionsDisabled(true);
        modal.hidden = false;
        requestAnimationFrame(() => modal.classList.add('is-open'));
        return;
    }

    // Беремо потенційний наступний номер чека (НЕ інкрементуємо лічильник — це лише прев'ю)
    const tentativeNumber = (parseInt(localStorage.getItem('vp_chek_number') || '0', 10) || 0) + 1;
    const timestamp = Date.now();

    lastPreviewToken = { counts, totalSum, chekNumber: tentativeNumber, timestamp };

    setPreviewActionsDisabled(false);
    renderPreviewSite(lastPreviewToken);
    switchPreviewTab('site');

    modal.hidden = false;
    requestAnimationFrame(() => modal.classList.add('is-open'));
}

function setPreviewActionsDisabled(disabled) {
    ['previewCopyLinkBtn', 'previewCopyImageBtn'].forEach(id => {
        const el = document.getElementById(id);
        if (el) el.disabled = disabled;
    });
}

function closePreviewModal() {
    const modal = document.getElementById('previewModal');
    modal.classList.remove('is-open');
    setTimeout(() => { modal.hidden = true; }, 200);
}

function switchPreviewTab(tabKey) {
    document.querySelectorAll('.preview-tab').forEach(t => {
        t.classList.toggle('is-active', t.dataset.tab === tabKey);
    });
    document.querySelectorAll('.preview-pane').forEach(p => {
        p.hidden = p.dataset.pane !== tabKey;
    });
    if (tabKey === 'image' && lastPreviewToken) {
        renderPreviewImage(lastPreviewToken);
    }
}

function renderPreviewEmpty() {
    const emptyHtml = `<div class="preview-empty">Введи кількість сторінок у формі — тут з'явиться прев'ю чека.</div>`;
    document.getElementById('previewSitePane').innerHTML = emptyHtml;
    document.getElementById('previewImagePane').innerHTML = emptyHtml;
    document.getElementById('previewSitePane').hidden = false;
    document.getElementById('previewImagePane').hidden = true;
    document.querySelectorAll('.preview-tab').forEach(t => t.classList.toggle('is-active', t.dataset.tab === 'site'));
}

function renderPreviewSite(data) {
    const { lines, totalSum } = calcTotals(data.counts);
    const monoLink = buildMonoLink({ total: totalSum, chekNumber: data.chekNumber });

    const rowsHtml = lines.filter(l => l.count > 0).map(l => `
        <div class="row">
            <span class="row-label">${l.label}</span>
            <span class="row-calc">${l.count} × ${l.price} грн</span>
            <span class="row-sum">${l.sum} грн</span>
        </div>
    `).join('');

    document.getElementById('previewSitePane').innerHTML = `
        <div class="preview-receipt">
            <div class="receipt-meta-row">
                <span class="receipt-number">Чек № ${String(data.chekNumber).padStart(4, '0')}</span>
                <span class="receipt-date">${formatDate(data.timestamp)}</span>
            </div>
            <div class="receipt-rows">${rowsHtml}</div>
            <div class="receipt-total-block">
                <div class="receipt-total-label">До сплати</div>
                <div class="receipt-total-sum">${totalSum} грн</div>
            </div>
            <button class="btn-primary btn-pay" type="button" data-mono-link="${monoLink}" onclick="openExternal(this.dataset.monoLink)">
                Оплатити ${totalSum} грн
            </button>
            <div class="receipt-note">
                <p>📍 9-й поверх, ліве, 145</p>
            </div>
        </div>
    `;
}

async function renderPreviewImage(data) {
    const imgPane = document.getElementById('previewImagePane');
    imgPane.innerHTML = `<div class="preview-empty">Готуємо картинку...</div>`;

    updateFrame(data.counts, data.chekNumber, data.timestamp);
    await new Promise(r => requestAnimationFrame(r));
    await new Promise(r => setTimeout(r, 50));

    const canvas = await html2canvas(document.getElementById('targetElement'), {
        backgroundColor: null,
        scale: 1
    });

    // Blob URL замість dataURL — html2canvas видає 1400×1300+ canvas,
    // toDataURL на такому розмірі генерить ~2МБ base64 і блокує main thread на кілька секунд.
    canvas.toBlob(blob => {
        const url = URL.createObjectURL(blob);
        imgPane.innerHTML = `
            <div class="preview-image-wrap">
                <img src="${url}" alt="Чек">
                <p class="preview-image-hint">Так чек виглядатиме як зображення (для копіювання в Telegram)</p>
            </div>
        `;
    }, 'image/png');
}

// ====== LANDING MODE ======

function initLandingMode() {
    editorView.hidden = true;
    receiptView.hidden = true;
    document.getElementById('landingView').hidden = false;
}

function buildReceiptData() {
    const counts = readCounts();
    const { totalSum, totalCount } = calcTotals(counts);
    if (totalCount === 0) return null;

    const chekNumber = nextChekNumber();
    const timestamp = Date.now();

    return {
        counts,
        totalSum,
        totalCount,
        chekNumber,
        timestamp,
        token: encodeToken({
            color: counts.color,
            bw1: counts.bw1,
            bw2: counts.bw2,
            n: chekNumber,
            timestamp
        })
    };
}

function buildReceiptUrl(token) {
    const base = window.location.origin + window.location.pathname;
    return `${base}?t=${token}`;
}

function handleGenerateLink() {
    const data = buildReceiptData();
    if (!data) {
        flashEmptyHint();
        return;
    }

    const url = buildReceiptUrl(data.token);

    // 1) СИНХРОННО кладемо в буфер у тому ж event-loop tick що й click —
    //    критично для iOS Safari/Chrome (user-gesture не переживає await).
    const clipboardPromise = copyTextToClipboard(url);

    // 2) На мобілці паралельно показуємо системний share-sheet (Telegram, WhatsApp і т.д.).
    //    Це не блокує clipboard — буфер вже отримав посилання вище.
    if (navigator.share && isMobileDevice()) {
        navigator.share({
            title: `Чек №${data.chekNumber}`,
            text: `Чек №${data.chekNumber} · ${data.totalSum} грн`,
            url
        }).catch(() => { /* AbortError або непідтримка — мовчки */ });
    }

    // 3) UI-фідбек за результатом clipboard
    clipboardPromise.then(ok => {
        if (ok) showSuccessPopup();
        else showLinkFallback(url);
    });
}

function handleGenerateImage() {
    const data = buildReceiptData();
    if (!data) {
        flashEmptyHint();
        return;
    }

    updateFrame(data.counts, data.chekNumber, data.timestamp);

    // КРИТИЧНО для iOS: clipboard.write треба викликати в gesture-tick.
    // Тому замість blob використовуємо Promise<Blob> — браузер чекає його resolve
    // зберігаючи gesture-context. ClipboardItem це коректно вміє.
    const blobPromise = renderFrameToBlob();

    // 1) На мобілці пробуємо Web Share з файлом — найкращий UX (одразу в Telegram)
    if (isMobileDevice() && navigator.share && navigator.canShare) {
        blobPromise.then(blob => {
            const file = new File([blob], `chek-${data.chekNumber}.png`, { type: 'image/png' });
            if (navigator.canShare({ files: [file] })) {
                navigator.share({
                    files: [file],
                    title: `Чек №${data.chekNumber}`,
                    text: `Чек №${data.chekNumber} · ${data.totalSum} грн`
                }).catch(err => {
                    if (err.name === 'AbortError') return;
                    showImagePreviewFromBlob(blob);
                });
            } else {
                showImagePreviewFromBlob(blob);
            }
        });
        return;
    }

    // 2) Десктоп: clipboard.write з ClipboardItem.
    //    Передаємо Promise<Blob> — gesture зберігається доки промис не resolve.
    if (navigator.clipboard && window.ClipboardItem) {
        try {
            const item = new ClipboardItem({ 'image/png': blobPromise });
            navigator.clipboard.write([item]).then(
                () => showSuccessPopup(),
                () => blobPromise.then(showImagePreviewFromBlob)
            );
            return;
        } catch (_) {}
    }

    // 3) Фолбек — показуємо картинку в попапі, юзер сейвить вручну
    blobPromise.then(showImagePreviewFromBlob);
}

function renderFrameToBlob() {
    const element = document.getElementById('targetElement');
    return new Promise(resolve => requestAnimationFrame(async () => {
        const canvas = await html2canvas(element, { backgroundColor: null, scale: 1 });
        canvas.toBlob(blob => resolve(blob), 'image/png');
    }));
}

function showImagePreviewFromBlob(blob) {
    const url = URL.createObjectURL(blob);
    const img = new Image();
    img.onload = () => {
        const canvas = document.createElement('canvas');
        canvas.width = img.naturalWidth;
        canvas.height = img.naturalHeight;
        canvas.getContext('2d').drawImage(img, 0, 0);
        URL.revokeObjectURL(url);
        showImagePreview(canvas);
    };
    img.src = url;
}

function flashEmptyHint() {
    const hint = document.getElementById('liveSum');
    if (!hint) return;
    hint.classList.add('flash');
    setTimeout(() => hint.classList.remove('flash'), 600);
}

// ====== RECEIPT MODE ======

function initReceiptMode(token) {
    const data = decodeToken(token);
    if (!data) {
        renderInvalidToken();
        return;
    }

    document.getElementById('landingView').hidden = true;
    editorView.hidden = true;
    receiptView.hidden = false;

    const counts = { color: data.color, bw1: data.bw1, bw2: data.bw2 };
    const { lines, totalSum } = calcTotals(counts);

    document.getElementById('receiptNumber').textContent = `Чек № ${String(data.n).padStart(4, '0')}`;
    document.getElementById('receiptDate').textContent = formatDate(data.timestamp);
    document.getElementById('receiptDateTitle').textContent = `Чек від ${formatDate(data.timestamp)}`;
    document.getElementById('receiptTotal').textContent = `${totalSum} грн`;
    document.getElementById('payAmount').textContent = `${totalSum} грн`;

    renderRows(document.getElementById('receiptRows'), lines);

    const payBlock = document.getElementById('payBlock');
    const cashOnlyBlock = document.getElementById('cashOnlyBlock');

    if (totalSum < 10) {
        // Mono jar має мінімальну суму 10 грн — пропонуємо картку або готівку
        payBlock.hidden = true;
        cashOnlyBlock.hidden = false;

        document.getElementById('cardNumberDisplay').textContent = `💳 ${MONO_CARD_NUMBER}`;
        const copyCardBtn = document.getElementById('copyCardBtn');
        copyCardBtn.addEventListener('click', () => {
            // Карта без пробілів — щоб одразу можна було вставити в банківський додаток.
            // Викликаємо clipboard СИНХРОННО (без await) — критично для iOS Safari.
            const label = copyCardBtn.querySelector('.copy-label');
            const orig = label.textContent;
            copyTextToClipboard(MONO_CARD_NUMBER.replace(/\s/g, '')).then(ok => {
                label.textContent = ok ? 'Скопійовано ✓' : 'Не вдалось';
                copyCardBtn.classList.toggle('is-copied', ok);
                setTimeout(() => {
                    label.textContent = orig;
                    copyCardBtn.classList.remove('is-copied');
                }, 1600);
            });
        });
        return;
    }

    payBlock.hidden = false;
    cashOnlyBlock.hidden = true;

    const payBtn = document.getElementById('payBtn');
    const monoLink = buildMonoLink({ total: totalSum, chekNumber: data.n });

    payBtn.addEventListener('click', () => openExternal(monoLink));
}

function openExternal(url) {
    // Відкриваємо через синтетичний anchor — браузер обробляє це як справжній клік
    // користувача по посиланню, з rel=noreferrer не передається наш домен як referer
    // (інколи зовнішні сайти підвисають на referer з localhost / нестандартних доменів).
    const a = document.createElement('a');
    a.href = url;
    a.target = '_blank';
    a.rel = 'noopener noreferrer';
    a.style.display = 'none';
    document.body.appendChild(a);
    a.click();
    setTimeout(() => a.remove(), 0);
}

function copyTextToClipboard(text) {
    // iOS Safari/Chrome потребує щоб виклик clipboard.writeText стався у тому ж
    // event loop tick що й click handler — інакше user-gesture context зникає.
    // Тому викликаємо синхронно, а promise повертаємо без await.
    const str = String(text);

    // 1) Modern API — найкращий шлях
    if (navigator.clipboard && navigator.clipboard.writeText) {
        return navigator.clipboard.writeText(str)
            .then(() => true)
            .catch(() => legacyCopy(str));
    }

    // 2) Legacy fallback
    return Promise.resolve(legacyCopy(str));
}

function legacyCopy(text) {
    try {
        const ta = document.createElement('textarea');
        ta.value = text;
        ta.setAttribute('readonly', '');
        ta.style.cssText = 'position:fixed;top:0;left:0;width:1px;height:1px;opacity:0;';
        document.body.appendChild(ta);
        // iOS: треба selectionRange + select, не просто ta.select()
        ta.focus();
        ta.select();
        ta.setSelectionRange(0, ta.value.length);
        const ok = document.execCommand('copy');
        document.body.removeChild(ta);
        return ok;
    } catch (_) {
        return false;
    }
}

// Залишаю старий нейм як alias для зворотної сумісності з рештою коду
function copyAmountToClipboard(text) { return copyTextToClipboard(text); }

function renderInvalidToken() {
    document.getElementById('landingView').hidden = true;
    editorView.hidden = true;
    receiptView.hidden = false;
    receiptView.innerHTML = `
        <main class="app-main">
            <section class="receipt-card">
                <h1 class="hero-title">Посилання недійсне</h1>
                <p class="hero-description">Схоже, посилання пошкоджене. Попроси нове у Вікторії 🫶</p>
            </section>
        </main>
    `;
}

// ====== POPUP HELPERS ======

function isMobileDevice() {
    return /Android|iPhone|iPad|iPod|webOS|BlackBerry|IEMobile|Opera Mini/i.test(navigator.userAgent);
}

function showSuccessPopup() {
    popup.style.opacity = 1;
    popup.style.visibility = 'visible';
    popupContent.style.transform = 'scale(1)';
    popupContent.style.opacity = 1;
    success.style.display = 'block';

    setTimeout(() => {
        popupContent.style.transform = 'scale(0)';
        popupContent.style.opacity = 0;
        success.style.display = 'none';
    }, 1100);
    setTimeout(() => {
        popup.style.opacity = 0;
        popup.style.visibility = 'hidden';
    }, 1200);
}

function showImagePreview(canvas) {
    const dataUrl = canvas.toDataURL('image/png');
    popupContent.innerHTML = `
        <div class="preview-wrap">
            <img src="${dataUrl}" alt="Чек" class="preview-img">
            <p class="preview-hint">Утримай зображення і обери <strong>«Зберегти»</strong></p>
            <button class="btn-primary" onclick="closePreview()">Закрити</button>
        </div>
    `;
    popup.style.opacity = 1;
    popup.style.visibility = 'visible';
    popupContent.style.transform = 'scale(1)';
    popupContent.style.opacity = 1;
}

function showLinkFallback(url) {
    popupContent.innerHTML = `
        <div class="preview-wrap">
            <p class="preview-hint">Скопіюй посилання вручну:</p>
            <input class="link-fallback" type="text" readonly value="${url}">
            <button class="btn-primary" onclick="closePreview()">Закрити</button>
        </div>
    `;
    popup.style.opacity = 1;
    popup.style.visibility = 'visible';
    popupContent.style.transform = 'scale(1)';
    popupContent.style.opacity = 1;
    setTimeout(() => {
        const inp = popupContent.querySelector('.link-fallback');
        if (inp) { inp.select(); inp.setSelectionRange(0, 9999); }
    }, 100);
}

function closePreview() {
    popupContent.style.transform = 'scale(0)';
    popupContent.style.opacity = 0;
    setTimeout(() => {
        popup.style.opacity = 0;
        popup.style.visibility = 'hidden';
        popupContent.innerHTML = `
            <div class="success-checkmark">
                <div class="check-icon">
                  <span class="icon-line line-tip"></span>
                  <span class="icon-line line-long"></span>
                  <div class="icon-circle"></div>
                  <div class="icon-fix"></div>
                </div>
            </div>
        `;
    }, 200);
}
