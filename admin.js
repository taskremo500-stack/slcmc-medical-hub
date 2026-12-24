import { supabase, ADMIN_USER_ID } from "./supabase-client.js";

const loginPanel = document.querySelector("#adminLoginPanel");
const uploadPanel = document.querySelector("#adminUploadPanel");
const marketAdminPanel = document.querySelector("#marketAdminPanel");
const communityAdminPanel = document.querySelector("#communityAdminPanel");
const communityAdminList = document.querySelector("#communityAdminList");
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
  if (marketAdminPanel) marketAdminPanel.hidden = false;
  if (communityAdminPanel) communityAdminPanel.hidden = false;
  refreshMarketplaceAdmin();
  refreshCommunityMessages();
}
function showSignedOut() {
  loginPanel.hidden = false;
  uploadPanel.hidden = true;
  if (marketAdminPanel) marketAdminPanel.hidden = true;
  if (communityAdminPanel) communityAdminPanel.hidden = true;
  fileList.replaceChildren();
  communityAdminList?.replaceChildren();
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

// Marketplace administration: upload image, publish listing, and remove published items.
const marketAdminForm = document.querySelector("#marketAdminForm");
const marketAdminStatus = document.querySelector("#marketAdminStatus");
const marketAdminList = document.querySelector("#marketAdminList");
const marketAdminPhoto = document.querySelector("#marketAdminPhoto");
const marketAdminPreview = document.querySelector("#marketAdminPhotoPreview");
const MARKET_BUCKET = "marketplace-images";
function marketAdminMessage(message, isError = false) {
  marketAdminStatus.textContent = message;
  marketAdminStatus.classList.toggle("status-error", isError);
}
marketAdminPhoto?.addEventListener("change", () => {
  const photo = marketAdminPhoto.files?.[0];
  if (!photo) { marketAdminPreview.hidden = true; marketAdminPreview.removeAttribute("src"); return; }
  if (!["image/jpeg", "image/png", "image/webp"].includes(photo.type) || photo.size > 5 * 1024 * 1024) {
    marketAdminPhoto.value = "";
    marketAdminPreview.hidden = true;
    return marketAdminMessage("Choose a JPG, PNG or WebP image no larger than 5 MB.", true);
  }
  marketAdminPreview.src = URL.createObjectURL(photo);
  marketAdminPreview.hidden = false;
});
async function refreshMarketplaceAdmin() {
  if (!marketAdminList) return;
  marketAdminList.replaceChildren();
  const { data, error } = await supabase.from("marketplace_listings").select("*").order("created_at", { ascending: false });
  if (error) { marketAdminList.textContent = error.message; return; }
  if (!data?.length) { marketAdminList.textContent = "No published marketplace items yet."; return; }
  for (const item of data) {
    const row = document.createElement("div");
    row.className = "admin-file-row";
    const label = document.createElement("span");
    label.textContent = item.name + " — KSh " + Number(item.price).toLocaleString("en-KE");
    const remove = document.createElement("button");
    remove.type = "button"; remove.className = "admin-delete-button"; remove.textContent = "Delete";
    remove.addEventListener("click", async () => {
      if (!confirm("Delete this marketplace listing?")) return;
      const { error: deleteError } = await supabase.from("marketplace_listings").delete().eq("id", item.id);
      if (deleteError) return marketAdminMessage(deleteError.message, true);
      if (item.image_path) await supabase.storage.from(MARKET_BUCKET).remove([item.image_path]);
      marketAdminMessage("Marketplace listing deleted.");
      await refreshMarketplaceAdmin();
    });
    row.append(label, remove); marketAdminList.append(row);
  }
}
marketAdminForm?.addEventListener("submit", async event => {
  event.preventDefault();
  const { data: { user } } = await supabase.auth.getUser();
  if (user?.id !== ADMIN_USER_ID) return marketAdminMessage("Administrator sign-in required.", true);
  const photo = marketAdminPhoto.files?.[0];
  if (!photo || !["image/jpeg", "image/png", "image/webp"].includes(photo.type) || photo.size > 5 * 1024 * 1024)
    return marketAdminMessage("Choose a JPG, PNG or WebP image no larger than 5 MB.", true);
  const name = document.querySelector("#marketAdminName").value.trim();
  const price = Number(document.querySelector("#marketAdminPrice").value);
  if (!name || !Number.isFinite(price) || price < 0) return marketAdminMessage("Enter a valid item name and price.", true);
  const submit = marketAdminForm.querySelector('button[type="submit"]');
  submit.disabled = true; marketAdminMessage("Uploading photo and publishing listing…");
  const ext = photo.type === "image/png" ? "png" : photo.type === "image/webp" ? "webp" : "jpg";
  const imagePath = Date.now() + "-" + safeName(name) + "." + ext;
  const { error: uploadError } = await supabase.storage.from(MARKET_BUCKET).upload(imagePath, photo, { contentType: photo.type, upsert: false, cacheControl: "3600" });
  if (uploadError) { submit.disabled = false; return marketAdminMessage(uploadError.message, true); }
  const { data: imageData } = supabase.storage.from(MARKET_BUCKET).getPublicUrl(imagePath);
  const payload = {
    name, price, category: document.querySelector("#marketAdminCategory").value,
    condition: document.querySelector("#marketAdminCondition").value,
    description: document.querySelector("#marketAdminDescription").value.trim(),
    seller_contact: document.querySelector("#marketAdminContact").value.trim() || null,
    image_path: imagePath, image_url: imageData.publicUrl
  };
  const { error: insertError } = await supabase.from("marketplace_listings").insert(payload);
  submit.disabled = false;
  if (insertError) {
    await supabase.storage.from(MARKET_BUCKET).remove([imagePath]);
    return marketAdminMessage(insertError.message, true);
  }
  marketAdminForm.reset(); marketAdminPreview.hidden = true; marketAdminPreview.removeAttribute("src");
  marketAdminMessage("Published successfully. The item is now available on the Marketplace page.");
  await refreshMarketplaceAdmin();
});


// Administrator-only community message moderation.
async function refreshCommunityMessages() {
  if (!communityAdminList) return;
  communityAdminList.replaceChildren();
  const { data, error } = await supabase.from("community_messages")
    .select("id, sender_name, message_text, voice_path, attachment_path, attachment_name, created_at")
    .order("created_at", { ascending: false }).limit(100);
  if (error) { communityAdminList.textContent = error.message; return; }
  if (!data?.length) { communityAdminList.textContent = "No community messages yet."; return; }
  for (const item of data) {
    const row = document.createElement("div"); row.className = "admin-file-row";
    const label = document.createElement("span");
    const preview = item.message_text || (item.voice_path ? "[Voice note]" : "[PDF attachment]");
    label.textContent = (item.sender_name || "Student") + " · " + preview.slice(0, 110) + " · " + new Date(item.created_at).toLocaleString();
    const remove = document.createElement("button"); remove.type = "button"; remove.className = "admin-delete-button"; remove.textContent = "Delete message";
    remove.addEventListener("click", async () => {
      if (!confirm("Permanently delete this community message and its attached voice/PDF file?")) return;
      const { data: { user } } = await supabase.auth.getUser();
      if (user?.id !== ADMIN_USER_ID) return setStatus("Administrator sign-in required.", true);
      const { error: deleteError } = await supabase.from("community_messages").delete().eq("id", item.id);
      if (deleteError) return setStatus(deleteError.message, true);
      const paths = [];
      if (item.voice_path) paths.push({ bucket: "community-voice-notes", path: item.voice_path });
      if (item.attachment_path) paths.push({ bucket: "community-study-files", path: item.attachment_path });
      for (const file of paths) await supabase.storage.from(file.bucket).remove([file.path]);
      setStatus("Community message deleted.");
      await refreshCommunityMessages();
    });
    row.append(label, remove); communityAdminList.append(row);
  }
}
