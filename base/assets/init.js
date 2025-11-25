const colorInput = document.querySelector(".colorInput"),
    bw1Input = document.querySelector(".bw1Input"),
    bw2Input = document.querySelector(".bw2Input"),
    popup = document.querySelector(".popup"),
    popupContent = document.querySelector(".popup-content"),
    success = document.querySelector(".success-checkmark");

const multipliers = {
    color: 6,
    bw1: 3,
    bw2: 4
}

const date = new Date();