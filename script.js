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


// Study library search, course and resource-type filters.
const resourceSearch = document.querySelector("#resourceSearch");
const resourceCourse = document.querySelector("#resourceCourse");
const resourceType = document.querySelector("#resourceType");
const resourceTopic = document.querySelector("#resourceTopic");
const resourceReset = document.querySelector("#resourceReset");
const resourceEmpty = document.querySelector("#resourceEmpty");
const resourceCards = [...document.querySelectorAll(".resource-card[data-title]")];
const resourceCount = document.querySelector("#resourceCount");
function filterResources() {
  const term = (resourceSearch?.value || "").trim().toLowerCase();
  const course = resourceCourse?.value || "all";
  const type = resourceType?.value || "all";
  const topic = resourceTopic?.value || "all";
  let visible = 0;
  resourceCards.forEach(card => {
    const searchableText = (card.dataset.title + " " + card.textContent).toLowerCase();
    const matchesTerm = searchableText.includes(term);
    const matchesCourse = course === "all" || card.dataset.course === course;
    const matchesType = type === "all" || card.dataset.type === type;
    const matchesTopic = topic === "all" || card.dataset.topic === topic;
    const match = matchesTerm && matchesCourse && matchesType && matchesTopic;
    card.hidden = !match;
    if (match) visible++;
  });
  if (resourceCount) resourceCount.textContent = visible + " sample resource" + (visible === 1 ? "" : "s") + " shown. Real learning files will be added after review.";
}
resourceSearch?.addEventListener("input", filterResources);
resourceCourse?.addEventListener("change", filterResources);
resourceType?.addEventListener("change", filterResources);
resourceTopic?.addEventListener("change", filterResources);
resourceReset?.addEventListener("click", () => {
  if (resourceSearch) resourceSearch.value = "";
  if (resourceCourse) resourceCourse.value = "all";
  if (resourceType) resourceType.value = "all";
  if (resourceTopic) resourceTopic.value = "all";
  filterResources();
});

// OSCE checklist progress.
const checklist = document.querySelector("#osceChecklist");
const osceProgress = document.querySelector("#osceProgress");
const osceCount = document.querySelector("#osceCount");
function updateOsceProgress() {
  if (!checklist) return;
  const boxes = [...checklist.querySelectorAll('input[type="checkbox"]')];
  const completed = boxes.filter(box => box.checked).length;
  if (osceProgress) osceProgress.style.width = (completed / boxes.length * 100) + "%";
  const progressTrack = osceProgress?.parentElement;
  if (progressTrack) progressTrack.setAttribute("aria-valuenow", String(completed));
  if (osceCount) osceCount.textContent = completed + " of " + boxes.length + " steps completed";
}
checklist?.addEventListener("change", updateOsceProgress);

// Marketplace preview: student listings are stored in this browser only.
const marketForm = document.querySelector("#marketForm");
const marketGrid = document.querySelector("#marketListingGrid");
const marketSearch = document.querySelector("#marketSearch");
const marketCategory = document.querySelector("#marketCategory");
const marketCount = document.querySelector("#marketResultsCount");
const marketEmpty = document.querySelector("#marketNoResults");
const marketFormStatus = document.querySelector("#marketFormStatus");
const marketFormPanel = document.querySelector("#marketForm");
const marketShowForm = document.querySelector("#showListingForm");
const marketHideForm = document.querySelector("#hideListingForm");
const marketStorageKey = "slcmc-marketplace-listings-v1";
let savedMarketListings = [];
try {
  savedMarketListings = JSON.parse(localStorage.getItem(marketStorageKey) || "[]");
  if (!Array.isArray(savedMarketListings)) savedMarketListings = [];
} catch (_) { savedMarketListings = []; }

function marketCategoryName(value) {
  return ({books:"BOOKS & NOTES",uniforms:"UNIFORMS",equipment:"CLINICAL EQUIPMENT",electronics:"ELECTRONICS",other:"OTHER"})[value] || "OTHER";
}
function renderSavedMarketListings() {
  if (!marketGrid) return;
  marketGrid.querySelectorAll("[data-user-listing]").forEach(card => card.remove());
  savedMarketListings.forEach(item => {
    const card = document.createElement("article");
    card.className = "market-item-card";
    card.dataset.userListing = "true";
    card.dataset.category = item.category;
    card.dataset.search = (item.name + " " + item.description + " " + item.category).toLowerCase();
    const visual = document.createElement("div");
    visual.className = "market-item-visual";
    const symbol = document.createElement("span");
    symbol.textContent = ({books:"📚",uniforms:"🥼",equipment:"🩺",electronics:"💻",other:"＋"})[item.category] || "＋";
    const category = document.createElement("small");
    category.textContent = marketCategoryName(item.category);
    visual.append(symbol, category);
    const body = document.createElement("div");
    body.className = "market-item-content";
    const condition = document.createElement("span");
    condition.className = "market-item-condition";
    condition.textContent = item.condition;
    const title = document.createElement("h3");
    title.textContent = item.name;
    const description = document.createElement("p");
    description.textContent = item.description || "Student listing";
    const bottom = document.createElement("div");
    bottom.className = "market-item-bottom";
    const price = document.createElement("strong");
    price.textContent = "KSh " + Number(item.price).toLocaleString("en-KE");
    const note = document.createElement("span");
    note.textContent = "Saved on this device";
    bottom.append(price, note);
    body.append(condition, title, description, bottom);
    card.append(visual, body);
    marketGrid.append(card);
  });
}
function filterMarketListings() {
  if (!marketGrid) return;
  const term = (marketSearch?.value || "").trim().toLowerCase();
  const category = marketCategory?.value || "all";
  let shown = 0;
  marketGrid.querySelectorAll(".market-item-card").forEach(card => {
    const searchable = ((card.dataset.search || "") + " " + card.textContent).toLowerCase();
    const match = (!term || searchable.includes(term)) && (category === "all" || card.dataset.category === category);
    card.hidden = !match;
    if (match) shown++;
  });
  if (marketCount) marketCount.textContent = "Showing " + shown + " listing" + (shown === 1 ? "" : "s");
  if (marketEmpty) marketEmpty.hidden = shown !== 0;
  document.querySelectorAll("[data-market-category]").forEach(button => {
    const active = button.dataset.marketCategory === category;
    button.classList.toggle("active", active);
    button.setAttribute("aria-pressed", String(active));
  });
}
marketSearch?.addEventListener("input", filterMarketListings);
marketCategory?.addEventListener("change", filterMarketListings);
document.querySelectorAll("[data-market-category]").forEach(button => button.addEventListener("click", () => {
  if (marketCategory) marketCategory.value = button.dataset.marketCategory;
  filterMarketListings();
}));
marketShowForm?.addEventListener("click", () => {
  marketFormPanel?.classList.remove("market-form-collapsed");
  marketFormPanel?.scrollIntoView({behavior:"smooth",block:"center"});
  document.querySelector("#itemName")?.focus({preventScroll:true});
});
marketHideForm?.addEventListener("click", () => marketFormPanel?.classList.add("market-form-collapsed"));
marketForm?.addEventListener("submit", event => {
  event.preventDefault();
  const name = document.querySelector("#itemName")?.value.trim();
  const price = Number(document.querySelector("#itemPrice")?.value);
  const condition = document.querySelector("#itemCondition")?.value;
  const category = document.querySelector("#itemCategory")?.value;
  const description = document.querySelector("#itemDescription")?.value.trim();
  if (!name || !Number.isFinite(price) || price < 0) return;
  savedMarketListings.unshift({name,price,condition,category,description});
  try {
    localStorage.setItem(marketStorageKey, JSON.stringify(savedMarketListings));
    if (marketFormStatus) marketFormStatus.textContent = "Your listing has been saved on this device.";
  } catch (_) {
    savedMarketListings.shift();
    if (marketFormStatus) marketFormStatus.textContent = "This browser could not save the listing. Please check your browser storage settings.";
    return;
  }
  marketForm.reset();
  renderSavedMarketListings();
  filterMarketListings();
});
renderSavedMarketListings();
filterMarketListings();

// Community preview: posts are visible only until this page is refreshed.
const postForm = document.querySelector("#postForm");
const postList = document.querySelector("#postList");
postForm?.addEventListener("submit", event => {
  event.preventDefault();
  const topic = document.querySelector("#postTopic").value;
  const message = document.querySelector("#postText").value.trim();
  if (!message) return;
  const card = document.createElement("article");
  card.className = "post-card";
  const tag = document.createElement("span");
  tag.className = "resource-tag";
  tag.textContent = topic.toUpperCase();
  const body = document.createElement("p");
  body.textContent = message;
  const note = document.createElement("small");
  note.textContent = "Your local preview post";
  card.append(tag, body, note);
  postList.prepend(card);
  postForm.reset();
});


// Highlight the page currently being viewed in the shared navigation.
const currentPage = (window.location.pathname.split("/").pop() || "index.html").toLowerCase();
document.querySelectorAll("#mainNav a[href]").forEach(link => {
  const targetPage = link.getAttribute("href").split("#")[0].toLowerCase();
  const isCurrent = targetPage === currentPage;
  if (isCurrent) {
    link.classList.add("active");
    link.setAttribute("aria-current", "page");
  } else {
    link.classList.remove("active");
    link.removeAttribute("aria-current");
  }
});

/* Search the clinical procedures library and jump directly to a selected guide. */
const procedureSearch = document.querySelector("#procedureSearch");
const procedureClear = document.querySelector("#procedureClear");
const procedureEntries = [...document.querySelectorAll(".procedure-directory .procedure-entry")];
const procedureSections = [...document.querySelectorAll(".procedure-directory[id]")];
const procedureCount = document.querySelector("#procedureCount");
const procedureSearchResults = document.querySelector("#procedureSearchResults");

procedureEntries.forEach((entry, index) => {
  if (!entry.id) entry.id = "procedure-guide-" + (index + 1);
});

function filterProcedures() {
  if (!procedureSearch) return;
  const term = procedureSearch.value.trim().toLowerCase();
  let visible = 0;
  const matches = [];

  procedureEntries.forEach(entry => {
    const searchable = ((entry.dataset.search || "") + " " + entry.textContent).toLowerCase();
    const match = !term || searchable.includes(term);
    entry.hidden = !match;
    if (match) {
      visible++;
      if (term) matches.push(entry);
    }
  });

  procedureSections.forEach(section => {
    const list = section.querySelector(".procedure-list");
    if (list) section.hidden = term.length > 0 && ![...list.querySelectorAll(".procedure-entry")].some(item => !item.hidden);
  });

  if (procedureCount) {
    procedureCount.textContent = term
      ? (visible + " matching procedure guide" + (visible === 1 ? "" : "s") + " found. Select a result to open it.")
      : "Browse all 88 checklist guides and supplementary topics";
  }

  if (procedureSearchResults) {
    procedureSearchResults.replaceChildren();
    procedureSearchResults.hidden = !term;
    if (term && matches.length) {
      matches.forEach(entry => {
        const button = document.createElement("button");
        button.type = "button";
        button.className = "procedure-search-result";
        const title = entry.querySelector("summary strong")?.textContent?.trim() || "Open procedure guide";
        const number = entry.querySelector(".procedure-number")?.textContent?.trim() || "";
        const meta = entry.querySelector("summary small")?.textContent?.trim() || "";
        const heading = document.createElement("strong");
        heading.textContent = title;
        const detail = document.createElement("small");
        detail.textContent = [number, meta].filter(Boolean).join(" · ");
        button.append(heading, detail);
        button.addEventListener("click", () => {
          const details = entry.querySelector("details");
          if (details) details.open = true;
          entry.scrollIntoView({ behavior: "smooth", block: "start" });
          history.replaceState(null, "", "#" + entry.id);
          procedureSearchResults.hidden = true;
        });
        procedureSearchResults.append(button);
      });
    } else if (term) {
      const empty = document.createElement("p");
      empty.className = "procedure-search-empty";
      empty.textContent = "No matching procedures found. Try another word, such as oxygen, NG tube, wound dressing or IV therapy.";
      procedureSearchResults.append(empty);
    }
  }
}

procedureSearch?.addEventListener("input", filterProcedures);
procedureClear?.addEventListener("click", () => {
  if (procedureSearch) {
    procedureSearch.value = "";
    filterProcedures();
    procedureSearch.focus();
  }
});
document.querySelectorAll(".chapter-card[href^='#']").forEach(card => card.addEventListener("click", event => {
  const target = document.querySelector(card.getAttribute("href"));
  if (target) {
    event.preventDefault();
    target.scrollIntoView({ behavior: "smooth", block: "start" });
    history.replaceState(null, "", card.getAttribute("href"));
  }
}));
