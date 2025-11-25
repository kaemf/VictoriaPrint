async function captureAndCopyToClipboard() {
    const element = document.getElementById("targetElement");
    if (!element) return;

    // Определяем мобильное устройство
    const isMobile = /Android|iPhone|iPad|iPod|webOS|BlackBerry|IEMobile|Opera Mini/i.test(navigator.userAgent);

    const canvas = await html2canvas(element);
    
    canvas.toBlob(async (blob) => {
        try {
            // На десктопе пробуем копировать картинку
            if (!isMobile && navigator.clipboard && window.ClipboardItem) {
                try {
                    await navigator.clipboard.write([
                        new ClipboardItem({ "image/png": blob })
                    ]);
                } catch (clipErr) {
                    console.warn("Clipboard image не сработал, пробуем показать картинку:", clipErr);
                    showImageForMobile(canvas);
                    return;
                }
            } else {
                // На мобильном показываем картинку для сохранения
                showImageForMobile(canvas);
                return;
            }
            
            // Показываем popup успеха (только для десктопа с успешным копированием)
            popup.style.opacity = 1;
            popup.style.visibility = "visible";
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
                popup.style.visibility = "hidden";
            }, 1200);
        } catch (err) {
            console.error("Ошибка копирования:", err);
            // При любой ошибке показываем картинку
            showImageForMobile(canvas);
        }
    });
}

function showImageForMobile(canvas) {
    // Создаём картинку из canvas и показываем в попапе
    const dataUrl = canvas.toDataURL('image/png');
    
    // Очищаем содержимое попапа и показываем картинку
    popupContent.innerHTML = `
        <div style="display: flex; flex-direction: column; align-items: center; width: 100%; gap: 10px;">
            <img src="${dataUrl}" style="width: 100%; height: auto; border-radius: 8px; box-shadow: 0 6px 20px rgba(0,0,0,0.4); border: 1px solid rgba(148,163,184,0.25);" alt="Чек">
            <div style="text-align: center; font-size: 11px; color: #e5e7eb; line-height: 1.3; padding: 0 4px;">
                <p style="margin: 0 0 8px 0; opacity: 0.85;">Зажми картинку і <strong style="color: #bbf7d0;">«Зберегти»</strong></p>
                <button onclick="closePreview()" style="padding: 8px 20px; background: linear-gradient(135deg, #22c55e, #16a34a); color: #022c22; border: none; border-radius: 999px; font-size: 12px; font-weight: 600; cursor: pointer; box-shadow: 0 4px 12px rgba(34,197,94,0.3);">
                    Закрити
                </button>
            </div>
        </div>
    `;

    popup.style.opacity = 1;
    popup.style.visibility = "visible";
    popupContent.style.transform = 'scale(1)';
    popupContent.style.opacity = 1;
}

function closePreview() {
    popupContent.style.transform = 'scale(0)';
    popupContent.style.opacity = 0;
    
    setTimeout(() => {
        popup.style.opacity = 0;
        popup.style.visibility = "hidden";
        
        // Восстанавливаем исходное содержимое попапа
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
