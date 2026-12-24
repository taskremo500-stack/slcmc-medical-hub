import { supabase, ADMIN_USER_ID } from "./supabase-client.js";

const loginPanel = document.querySelector("#adminLoginPanel");
const uploadPanel = document.querySelector("#adminUploadPanel");
const loginForm = document.querySelector("#adminLoginForm");
const uploadForm = document.querySelector("#adminUploadForm");
const statusBox = document.querySelector("#adminStatus");
const fileList = document.querySelector("#adminFileList");
const logoutButton = document.querySelector("#adminLogout");
const courseSelect = document.querySelector("#adminCourse");
const blockSelect = document.querySelector("#adminBlock");
const blockField = document.querySelector("#nursingBlockField");
const fileInput = document.querySelector("#pdfFile");

function setStatus(message, isError = false) {
  statusBox.textContent = message;
  statusBox.classList.toggle("status-error", isError);
}
function safeName(name) {
  return name.normalize("NFKD").replace(/[^\w.-]+/g, "-").replace(/^-+|-+$/g, "").slice(0, 100) || "lecture-notes.pdf";
}
function selectedFolder() {
  return courseSelect.value === "nursing"
    ? "block-" + blockSelect.value
    : courseSelect.value;
}
function showSignedIn() {
  loginPanel.hidden = true;
  uploadPanel.hidden = false;
}
function showSignedOut() {
  loginPanel.hidden = false;
  uploadPanel.hidden = true;
  fileList.replaceChildren();
}
async function checkSession() {
  const { data: { session } } = await supabase.auth.getSession();
  if (session?.user?.id === ADMIN_USER_ID) {
    showSignedIn();
    await refreshFiles();
  } else {
    if (session) await supabase.auth.signOut();
    showSignedOut();
  }
}

loginForm.addEventListener("submit", async event => {
  event.preventDefault();
  const submit = loginForm.querySelector("button[type=submit]");
  submit.disabled = true;
  setStatus("Signing in…");
  const email = document.querySelector("#adminEmail").value.trim();
  const password = document.querySelector("#adminPassword").value;
  const { data, error } = await supabase.auth.signInWithPassword({ email, password });
  submit.disabled = false;
  if (error) return setStatus(error.message, true);
  if (data.user?.id !== ADMIN_USER_ID) {
    await supabase.auth.signOut();
    return setStatus("This account is not authorised as the SLCMC administrator.", true);
  }
  setStatus("Signed in successfully.");
  showSignedIn();
  await refreshFiles();
});

logoutButton.addEventListener("click", async () => {
  await supabase.auth.signOut();
  showSignedOut();
  setStatus("You have signed out.");
});

uploadForm.addEventListener("submit", async event => {
  event.preventDefault();
  const { data: { user } } = await supabase.auth.getUser();
  if (user?.id !== ADMIN_USER_ID) {
    await supabase.auth.signOut();
    showSignedOut();
    return setStatus("Administrator sign-in required.", true);
  }
  const file = fileInput.files[0];
  const folder = selectedFolder();
  const courseLabel = courseSelect.options[courseSelect.selectedIndex].text;
  if (!file) return setStatus("Choose a PDF first.", true);
  if (file.type !== "application/pdf" && !file.name.toLowerCase().endsWith(".pdf")) {
    return setStatus("Please choose a PDF file only.", true);
  }
  if (file.size > 50 * 1024 * 1024) return setStatus("This PDF is larger than the 50 MB upload limit.", true);
  const path = folder + "/" + Date.now() + "-" + safeName(file.name);
  const button = uploadForm.querySelector("button[type=submit]");
  button.disabled = true;
  setStatus("Uploading PDF… please wait.");
  const { error } = await supabase.storage.from("nursing-documents").upload(path, file, {
    contentType: "application/pdf",
    upsert: false,
    cacheControl: "3600"
  });
  button.disabled = false;
  if (error) return setStatus(error.message, true);
  uploadForm.reset();
  blockField.hidden = courseSelect.value !== "nursing";
  setStatus("PDF uploaded to " + courseLabel + (courseSelect.value === "nursing" ? " Block " + blockSelect.value : "") + ".");
  await refreshFiles();
});

async function refreshFiles() {
  fileList.replaceChildren();
  const folder = selectedFolder();
  const { data, error } = await supabase.storage.from("nursing-documents").list(folder, {
    limit: 100,
    sortBy: { column: "name", order: "asc" }
  });
  if (error) return setStatus(error.message, true);
  if (!data?.length) {
    const empty = document.createElement("p");
    empty.className = "admin-empty";
    empty.textContent = "No PDFs uploaded here yet.";
    fileList.append(empty);
    return;
  }
  for (const file of data.filter(item => item.id)) {
    const path = folder + "/" + file.name;
    const row = document.createElement("div");
    row.className = "admin-file-row";
    const name = document.createElement("span");
    name.textContent = file.name.replace(/^\d+-/, "");
    const remove = document.createElement("button");
    remove.type = "button";
    remove.className = "admin-delete-button";
    remove.textContent = "Delete";
    remove.addEventListener("click", async () => {
      if (!confirm("Delete this PDF? This cannot be undone.")) return;
      const { error: deleteError } = await supabase.storage.from("nursing-documents").remove([path]);
      if (deleteError) return setStatus(deleteError.message, true);
      setStatus("PDF deleted.");
      await refreshFiles();
    });
    row.append(name, remove);
    fileList.append(row);
  }
}
function updateCourseControls() {
  blockField.hidden = courseSelect.value !== "nursing";
  refreshFiles();
}
courseSelect.addEventListener("change", updateCourseControls);
blockSelect.addEventListener("change", refreshFiles);
supabase.auth.onAuthStateChange((_event, session) => {
  if (!session) showSignedOut();
});
checkSession().catch(error => setStatus(error.message, true));