const canvas = document.querySelector("#contours");
const context = canvas.getContext("2d");

function drawContours() {
  const { width, height } = canvas.getBoundingClientRect();
  const ratio = Math.min(window.devicePixelRatio || 1, 2);
  canvas.width = Math.round(width * ratio);
  canvas.height = Math.round(height * ratio);
  context.setTransform(ratio, 0, 0, ratio, 0, 0);

  const scale = Math.min(width, height);
  const gradient = context.createLinearGradient(0, height, width, 0);
  gradient.addColorStop(0, "#72665a");
  gradient.addColorStop(0.46, "#e3774d");
  gradient.addColorStop(0.73, "#eab38a");
  gradient.addColorStop(1, "#c66d59");

  context.strokeStyle = gradient;
  context.lineWidth = 0.85;
  for (let ring = 0; ring < 41; ring++) {
    const distance = ring / 40;
    context.beginPath();
    context.globalAlpha = 0.86 - distance * 0.34;
    for (let step = 0; step <= 240; step++) {
      const angle = step / 240 * Math.PI * 2;
      const ripple = 1 + 0.23 * Math.sin(angle * 3 + distance * 3)
        + 0.15 * Math.cos(angle * 5 - distance * 3)
        + 0.07 * Math.sin(angle * 8 + distance * 6);
      const radius = scale * (0.041 + distance * 0.39) * ripple;
      const x = width * 0.51 + Math.cos(angle) * radius * 1.16 + Math.sin(distance * 5) * scale * 0.08;
      const y = height * 0.49 + Math.sin(angle) * radius + Math.cos(distance * 6) * scale * 0.095;
      if (step === 0) context.moveTo(x, y);
      else context.lineTo(x, y);
    }
    context.closePath();
    context.stroke();
  }
}

if (context) {
  drawContours();
  new ResizeObserver(drawContours).observe(canvas);
}

const careerMap = document.querySelector(".career-map");
let activeCity;
let closeTimer;

function closeCity() {
  clearTimeout(closeTimer);
  if (!activeCity) return;
  document.getElementById(activeCity.getAttribute("aria-describedby")).hidden = true;
  activeCity.classList.remove("active");
  activeCity = null;
}

function showCity(button) {
  closeCity();
  activeCity = button;
  button.classList.add("active");
  const tip = document.getElementById(button.getAttribute("aria-describedby"));
  tip.hidden = false;
  const rect = button.getBoundingClientRect();
  const above = rect.top > tip.offsetHeight + 16;
  const top = above ? rect.top - tip.offsetHeight - 6 : rect.bottom + 6;
  tip.style.top = (top - careerMap.getBoundingClientRect().top) + "px";
}

for (const button of careerMap.querySelectorAll("button")) {
  button.addEventListener("pointerenter", event => {
    if (event.pointerType === "mouse") showCity(button);
  });
  button.addEventListener("focus", () => {
    if (button.matches(":focus-visible")) showCity(button);
  });
  button.addEventListener("blur", closeCity);
  button.addEventListener("click", event => {
    if (button === activeCity && event.pointerType === "touch") closeCity();
    else showCity(button);
  });
}

careerMap.addEventListener("pointerout", event => {
  if (event.pointerType === "mouse" && event.target.closest("button, .map-tip")) {
    closeTimer = setTimeout(closeCity, 150);
  }
});
careerMap.addEventListener("pointerover", event => {
  if (event.target.closest("button, .map-tip")) clearTimeout(closeTimer);
});
document.addEventListener("pointerdown", event => {
  if (!event.target.closest(".career-map button, .map-tip")) closeCity();
});
document.addEventListener("keydown", event => {
  if (event.key === "Escape") closeCity();
});
