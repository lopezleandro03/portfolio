const themeToggle = document.querySelector(".theme-toggle");
function updateToggle() {
  const next = document.documentElement.dataset.theme === "dark" ? "light" : "dark";
  themeToggle.title = `Switch to ${next} mode`;
  themeToggle.setAttribute("aria-label", themeToggle.title);
}
themeToggle.addEventListener("click", () => {
  preference = document.documentElement.dataset.theme === "dark" ? "light" : "dark";
  try { localStorage.setItem("theme", preference); } catch {}
  applyTheme();
  updateToggle();
});
systemTheme.addEventListener("change", updateToggle);
updateToggle();
themeToggle.hidden = false;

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
