import { supabase } from "./supabase-client.js";

const form = document.querySelector("#marketForm");
const status = document.querySelector("#marketFormStatus");
const submitButton = form?.querySelector('button[type="submit"]');
const WHATSAPP_NUMBER = "254181780796";
const BUCKET = "marketplace-submissions";
const MAX_SIZE = 5 * 1024 * 1024;
const ALLOWED_TYPES = ["image/jpeg", "image/png", "image/webp"];

function showStatus(message, isError = false) {
  if (!status) return;
  status.textContent = message;
  status.classList.toggle("status-error", isError);
}

form?.addEventListener("submit", async event => {
  event.preventDefault();
  const name = document.querySelector("#itemName")?.value.trim();
  const price = Number(document.querySelector("#itemPrice")?.value);
  const condition = document.querySelector("#itemCondition")?.value;
  const category = document.querySelector("#itemCategory")?.value;
  const description = document.querySelector("#itemDescription")?.value.trim();
  const photo = document.querySelector("#itemPhoto")?.files?.[0];

  if (!name || !Number.isFinite(price) || price < 0 || !photo) {
    showStatus("Please complete the form and choose an item photo.", true);
    return;
  }
  if (!ALLOWED_TYPES.includes(photo.type) || photo.size > MAX_SIZE) {
    showStatus("Choose a JPG, PNG or WebP photo no larger than 5 MB.", true);
    return;
  }

  submitButton.disabled = true;
  showStatus("Uploading your photo securely… please wait.");
  try {
    const extension = photo.type === "image/png" ? "png" : photo.type === "image/webp" ? "webp" : "jpg";
    const objectPath = "submissions/" + crypto.randomUUID() + "." + extension;
    const { error: uploadError } = await supabase.storage.from(BUCKET).upload(objectPath, photo, {
      contentType: photo.type,
      upsert: false,
      cacheControl: "3600"
    });
    if (uploadError) throw uploadError;

    const { data } = supabase.storage.from(BUCKET).getPublicUrl(objectPath);
    const message = [
      "SLCMC MEDICAL HUB — MARKETPLACE ITEM SUBMISSION",
      "Item: " + name,
      "Price: KSh " + price.toLocaleString("en-KE"),
      "Condition: " + condition,
      "Category: " + category,
      "Description: " + (description || "Not provided"),
      "Item photo: " + data.publicUrl,
      "",
      "Please review this item for approval. It must not be published until approved."
    ].join("\n");
    showStatus("Photo uploaded. Opening WhatsApp with your item details and photo link…");
    window.location.href = "https://wa.me/" + WHATSAPP_NUMBER + "?text=" + encodeURIComponent(message);
  } catch (error) {
    console.error("Marketplace submission upload failed:", error);
    showStatus("The photo could not be uploaded. Please try again. " + (error.message || ""), true);
    submitButton.disabled = false;
  }
});
