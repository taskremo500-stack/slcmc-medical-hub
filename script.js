const menuToggle = document.querySelector("#menuToggle");
const mainNav = document.querySelector("#mainNav");
if (menuToggle && mainNav) {
  menuToggle.addEventListener("click", () => {
    const isOpen = mainNav.classList.toggle("open");
    menuToggle.setAttribute("aria-expanded", String(isOpen));
  });
  mainNav.querySelectorAll("a").forEach(link => link.addEventListener("click", () => {
    mainNav.classList.remove("open");
    menuToggle.setAttribute("aria-expanded", "false");
  }));
}

const year = document.querySelector("#year");
if (year) year.textContent = new Date().getFullYear();

const form = document.querySelector("#interestForm");
if (form) {
  form.addEventListener("submit", event => {
    event.preventDefault();
    const data = new FormData(form);
    const lines = [
      "SLCMC Medical Hub feedback",
      "Name: " + (data.get("name") || "Not provided"),
      "Email: " + (data.get("email") || "Not provided"),
      "Most wanted feature: " + data.get("interest"),
      "Suggestion: " + (data.get("idea") || "None")
    ];
    const message = lines.join("\n");
    const status = document.querySelector("#formMessage");
    if (navigator.clipboard && navigator.clipboard.writeText) {
      navigator.clipboard.writeText(message).then(() => {
        status.textContent = "Feedback copied. You can now paste it into a message to the site team.";
      }).catch(() => {
        status.textContent = message;
      });
    } else {
      status.textContent = message;
    }
  });
}
