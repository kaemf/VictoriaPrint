// ---- DOM refs (editor mode) ----
const colorInput = document.querySelector('.colorInput');
const bw1Input = document.querySelector('.bw1Input');
const bw2Input = document.querySelector('.bw2Input');

const liveCount = document.getElementById('liveCount');
const liveSum = document.getElementById('liveSum');

const editorView = document.getElementById('editorView');
const receiptView = document.getElementById('receiptView');

const ITEMS = [
    { key: 'color', label: 'Колір',         price: multipliers.color, input: () => colorInput },
    { key: 'bw1',   label: 'Ч/Б одностор.', price: multipliers.bw1,   input: () => bw1Input },
    { key: 'bw2',   label: 'Ч/Б двостор.',  price: multipliers.bw2,   input: () => bw2Input }
];

function readCounts() {
    return {
        color: parseInt(colorInput.value, 10) || 0,
        bw1:   parseInt(bw1Input.value, 10)   || 0,
        bw2:   parseInt(bw2Input.value, 10)   || 0
    };
}

function calcTotals(counts) {
    const lines = [
        { key: 'color', label: 'Колір',         count: counts.color, price: multipliers.color },
        { key: 'bw1',   label: 'Ч/Б одностор.', count: counts.bw1,   price: multipliers.bw1 },
        { key: 'bw2',   label: 'Ч/Б двостор.',  count: counts.bw2,   price: multipliers.bw2 }
    ].map(l => ({ ...l, sum: l.count * l.price }));

    const totalCount = lines.reduce((s, l) => s + l.count, 0);
    const totalSum   = lines.reduce((s, l) => s + l.sum, 0);

    return { lines, totalCount, totalSum };
}

function updateLiveTotal() {
    const { totalCount, totalSum } = calcTotals(readCounts());
    liveCount.textContent = totalCount;
    liveSum.textContent = `${totalSum} грн`;
}

// ---- Render row blocks (used by frame + receipt view) ----

function renderRows(container, lines) {
    container.innerHTML = '';
    lines.filter(l => l.count > 0).forEach(l => {
        const row = document.createElement('div');
        row.className = 'row';
        row.innerHTML = `
            <span class="row-label">${l.label}</span>
            <span class="row-calc">${l.count} × ${l.price} грн</span>
            <span class="row-sum">${l.sum} грн</span>
        `;
        container.appendChild(row);
    });

    if (lines.every(l => l.count === 0)) {
        const empty = document.createElement('div');
        empty.className = 'row row-empty';
        empty.textContent = '— нічого не введено —';
        container.appendChild(empty);
    }
}

// ---- Update the hidden frame (for image generation) ----

function updateFrame(counts, chekNumber, timestamp) {
    const { lines, totalSum } = calcTotals(counts);
    renderRows(document.getElementById('frameRows'), lines);
    document.getElementById('frameTotal').textContent = `${totalSum} грн`;
    document.getElementById('frameNumber').textContent = `№ ${String(chekNumber).padStart(4, '0')}`;
    document.getElementById('frameDate').textContent = formatDate(timestamp);
}

// ---- Clear / reset ----

function clearAll() {
    colorInput.value = '';
    bw1Input.value = '';
    bw2Input.value = '';
    updateLiveTotal();
    colorInput.focus();
}

// ---- Bind ----

if (colorInput && bw1Input && bw2Input) {
    [colorInput, bw1Input, bw2Input].forEach(inp => {
        inp.addEventListener('input', updateLiveTotal);
        inp.addEventListener('keydown', e => {
            if (e.key === 'Enter') {
                e.preventDefault();
                document.getElementById('generateBtn').click();
            }
        });
    });

    const clearBtn = document.getElementById('clearBtn');
    if (clearBtn) clearBtn.addEventListener('click', clearAll);

    updateLiveTotal();
}
