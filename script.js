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

// Marketplace preview: listings are held in this page only and are not shared.
const marketForm = document.querySelector("#marketForm");
const listingGrid = document.querySelector("#listingGrid");
marketForm?.addEventListener("submit", event => {
  event.preventDefault();
  const name = document.querySelector("#itemName").value.trim();
  const price = Number(document.querySelector("#itemPrice").value);
  const condition = document.querySelector("#itemCondition").value;
  if (!name || !Number.isFinite(price) || price < 0) return;
  const card = document.createElement("article");
  card.className = "listing-card";
  const tag = document.createElement("span");
  tag.className = "resource-tag";
  tag.textContent = "YOUR PREVIEW";
  const title = document.createElement("h3");
  title.textContent = name;
  const details = document.createElement("p");
  details.textContent = condition + " · Local preview only";
  const amount = document.createElement("strong");
  amount.textContent = "KSh " + price.toLocaleString("en-KE");
  card.append(tag, title, details, amount);
  listingGrid.prepend(card);
  marketForm.reset();
});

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

/* Search the clinical procedures library and keep chapter sections tidy. */
const procedureSearch = document.querySelector("#procedureSearch");
const procedureClear = document.querySelector("#procedureClear");
const procedureEntries = [...document.querySelectorAll(".procedure-directory .procedure-entry")];
const procedureSections = [...document.querySelectorAll(".procedure-directory[id]")];
const procedureCount = document.querySelector("#procedureCount");
function filterProcedures() {
  if (!procedureSearch) return;
  const term = procedureSearch.value.trim().toLowerCase();
  let visible = 0;
  procedureEntries.forEach(entry => {
    const match = !term || ((entry.dataset.search || "") + " " + entry.textContent).toLowerCase().includes(term);
    entry.hidden = !match;
    if (match) visible++;
    if (term && match) { const detail = entry.querySelector("details"); if (detail) detail.open = true; }
  });
  procedureSections.forEach(section => {
    const list = section.querySelector(".procedure-list");
    if (list) section.hidden = term.length > 0 && ![...list.querySelectorAll(".procedure-entry")].some(item => !item.hidden);
  });
  if (procedureCount) procedureCount.textContent = term ? ("Showing " + visible + " matching guides") : "Browse all 88 checklist guides and supplementary topics";
}
procedureSearch?.addEventListener("input", filterProcedures);
procedureClear?.addEventListener("click", () => { if (procedureSearch) { procedureSearch.value = ""; filterProcedures(); procedureSearch.focus(); } });
document.querySelectorAll(".chapter-card[href^='#']").forEach(card => card.addEventListener("click", event => {
  const target = document.querySelector(card.getAttribute("href"));
  if (target) { event.preventDefault(); target.scrollIntoView({behavior:"smooth",block:"start"}); history.replaceState(null,"",card.getAttribute("href")); }
}));


// Site-wide live search: show matching destinations while the visitor types.
(() => {
  const header = document.querySelector(".site-header");
  if (!header || header.querySelector("#siteSearch")) return;
  const destinations = [
    { title: "Home", detail: "SLCMC Medical Hub", url: "index.html", terms: "welcome homepage hub" },
    { title: "Study Library", detail: "Course notes, revision resources and past papers", url: "study.html", terms: "study notes revision past papers resources library" },
    { title: "Clinical Medicine", detail: "Clinical Medicine course resources", url: "clinical-medicine.html", terms: "clinical medicine course notes" },
    { title: "Nursing", detail: "Nursing course resources and blocks", url: "nursing.html", terms: "nursing course notes blocks" },
    { title: "Nursing Block 0", detail: "Nursing learning resources", url: "nursing-block-0.html", terms: "nursing block zero 0" },
    { title: "Nursing Block 1", detail: "Nursing learning resources", url: "nursing-block-1.html", terms: "nursing block one 1" },
    { title: "Nursing Block 2", detail: "Nursing learning resources", url: "nursing-block-2.html", terms: "nursing block two 2" },
    { title: "Nursing Block 3", detail: "Nursing learning resources", url: "nursing-block-3.html", terms: "nursing block three 3" },
    { title: "Nursing Block 4", detail: "Nursing learning resources", url: "nursing-block-4.html", terms: "nursing block four 4" },
    { title: "Nursing Block 5", detail: "Nursing learning resources", url: "nursing-block-5.html", terms: "nursing block five 5" },
    { title: "Theatre Technology", detail: "Theatre Technology course resources", url: "theatre-technology.html", terms: "theatre technology course notes" },
    { title: "Clinical Skills", detail: "OSCE practice and clinical learning", url: "clinical.html", terms: "clinical skills osce practice examination" },
    { title: "Clinical Procedures", detail: "Search step-by-step clinical procedure guides", url: "procedures.html", terms: "procedures checklist clinical skills infection control wound care oxygen medication injection intravenous tubes ng tube" },
    { title: "Marketplace", detail: "Student books, uniforms and essentials", url: "marketplace.html", terms: "marketplace buy sell books uniforms" },
    { title: "Community", detail: "Student discussions and study groups", url: "community.html", terms: "community discussions forum announcements groups" },
    { title: "Opportunities", detail: "Scholarships, internships and research", url: "opportunities.html", terms: "scholarships internship research jobs opportunities" },
    { title: "About the Hub", detail: "About SLCMC Medical Hub and contributing", url: "about.html", terms: "about contact contribute purpose" }
  ];
  const wrap = document.createElement("div");
  wrap.className = "site-search";
  wrap.id = "siteSearch";
  const label = document.createElement("label");
  label.className = "visually-hidden";
  label.htmlFor = "siteSearchInput";
  label.textContent = "Search the Medical Hub";
  const input = document.createElement("input");
  input.id = "siteSearchInput";
  input.type = "search";
  input.placeholder = "Search the hub...";
  input.autocomplete = "off";
  input.setAttribute("role", "combobox");
  input.setAttribute("aria-autocomplete", "list");
  input.setAttribute("aria-expanded", "false");
  input.setAttribute("aria-controls", "siteSearchResults");
  const results = document.createElement("div");
  results.className = "site-search-results";
  results.id = "siteSearchResults";
  results.setAttribute("role", "listbox");
  results.hidden = true;
  wrap.append(label, input, results);
  const cta = header.querySelector(".header-cta");
  header.insertBefore(wrap, cta || null);

  let activeIndex = -1;
  let matches = [];
  function closeResults() {
    results.hidden = true;
    input.setAttribute("aria-expanded", "false");
    input.removeAttribute("aria-activedescendant");
    activeIndex = -1;
  }
  function renderResults() {
    const query = input.value.trim().toLowerCase();
    results.replaceChildren();
    activeIndex = -1;
    if (!query) { closeResults(); return; }
    matches = destinations.filter(item => (item.title + " " + item.detail + " " + item.terms).toLowerCase().includes(query)).slice(0, 7);
    if (!matches.length) {
      const empty = document.createElement("p");
      empty.className = "site-search-empty";
      empty.textContent = "No matching pages found. Try another word.";
      results.append(empty);
    } else {
      matches.forEach((item, index) => {
        const link = document.createElement("a");
        link.className = "site-search-result";
        link.href = item.url;
        link.id = "siteSearchOption" + index;
        link.setAttribute("role", "option");
        const title = document.createElement("strong");
        title.textContent = item.title;
        const detail = document.createElement("small");
        detail.textContent = item.detail;
        link.append(title, detail);
        results.append(link);
      });
    }
    results.hidden = false;
    input.setAttribute("aria-expanded", "true");
  }
  function activate(index) {
    const options = [...results.querySelectorAll(".site-search-result")];
    if (!options.length) return;
    activeIndex = (index + options.length) % options.length;
    options.forEach((option, i) => {
      option.classList.toggle("is-active", i === activeIndex);
      option.setAttribute("aria-selected", String(i === activeIndex));
    });
    input.setAttribute("aria-activedescendant", options[activeIndex].id);
  }
  input.addEventListener("input", renderResults);
  input.addEventListener("keydown", event => {
    if (event.key === "ArrowDown" && !results.hidden) { event.preventDefault(); activate(activeIndex + 1); }
    else if (event.key === "ArrowUp" && !results.hidden) { event.preventDefault(); activate(activeIndex < 0 ? results.querySelectorAll(".site-search-result").length - 1 : activeIndex - 1); }
    else if (event.key === "Enter" && !results.hidden) {
      const options = [...results.querySelectorAll(".site-search-result")];
      if (activeIndex >= 0 && options[activeIndex]) { event.preventDefault(); window.location.href = options[activeIndex].href; }
      else if (options.length === 1) { event.preventDefault(); window.location.href = options[0].href; }
    } else if (event.key === "Escape") closeResults();
  });
  document.addEventListener("click", event => { if (!wrap.contains(event.target)) closeResults(); });
})();
