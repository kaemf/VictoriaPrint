function updateTotals() {
    const color = parseInt(colorInput.value) || 0;
    const bw1 = parseInt(bw1Input.value) || 0;
    const bw2 = parseInt(bw2Input.value) || 0;

    const colorTotal = color * multipliers.color;
    const bw1Total = bw1 * multipliers.bw1;
    const bw2Total = bw2 * multipliers.bw2;
    const grandTotal = colorTotal + bw1Total + bw2Total;
    const totalCount = color + bw1 + bw2;

    document.querySelector('.count > .color').textContent = color;
    document.querySelector('.count > .bw1').textContent = bw1;
    document.querySelector('.count > .bw2').textContent = bw2;
    document.querySelector('.count > .total-value').textContent = totalCount;

    document.querySelector(".total-price > .color").textContent = `${colorTotal} грн`;
    document.querySelector(".total-price > .bw1").textContent = `${bw1Total} грн`;
    document.querySelector(".total-price > .bw2").textContent = `${bw2Total} грн`;
    document.querySelector(".total-price > .total-value").textContent = `${grandTotal} грн`;
}

colorInput.addEventListener("input", updateTotals);
bw1Input.addEventListener("input", updateTotals);
bw2Input.addEventListener("input", updateTotals);
