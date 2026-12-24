import { supabase } from "./supabase-client.js";
const grid = document.querySelector("#marketListingGrid");
const count = document.querySelector("#marketResultsCount");
const empty = document.querySelector("#marketNoResults");

function whatsappNumber(value) {
  let digits = String(value || "").replace(/\D/g, "");
  if (!digits) return "";
  // Accept Kenyan local format (07…, 01…) or international format (+254…).
  if (digits.startsWith("0")) digits = "254" + digits.slice(1);
  if (digits.startsWith("254")) return digits;
  // If another country code was entered, preserve it rather than guessing.
  return digits;
}
function cardFor(item) {
  const card = document.createElement("article");
  card.className = "market-item-card market-live-card";
  card.dataset.category = item.category || "other";
  card.dataset.search = [item.name,item.description,item.category,item.condition].join(" ").toLowerCase();
  const imageWrap = document.createElement("div"); imageWrap.className = "market-live-image-wrap";
  const img = document.createElement("img");
  img.className = "market-live-photo"; img.src = item.image_url; img.alt = item.name; img.loading = "lazy";
  imageWrap.append(img);
  const body = document.createElement("div"); body.className = "market-item-content";
  const meta = document.createElement("div"); meta.className = "market-live-meta";
  const condition = document.createElement("span"); condition.className = "market-item-condition"; condition.textContent = item.condition || "Available";
  const category = document.createElement("span"); category.className = "market-live-category"; category.textContent = (item.category || "other").replace(/-/g, " ");
  meta.append(condition,category);
  const title = document.createElement("h3"); title.textContent = item.name;
  const desc = document.createElement("p"); desc.textContent = item.description || "Contact the seller for more details.";
  const bottom = document.createElement("div"); bottom.className = "market-item-bottom";
  const price = document.createElement("strong"); price.textContent = "KSh " + Number(item.price).toLocaleString("en-KE");
  const posted = document.createElement("span"); posted.textContent = "SLCMC listing";
  bottom.append(price,posted); body.append(meta,title,desc,bottom);
  const number = whatsappNumber(item.seller_contact);
  if (number) {
    const contact = document.createElement("a"); contact.className = "market-live-contact";
    contact.href = "https://wa.me/" + number;
    contact.target = "_blank"; contact.rel = "noopener noreferrer";
    contact.textContent = "Chat with seller on WhatsApp ↗";
    body.append(contact);
  }
  card.append(imageWrap,body); return card;
}
async function loadListings() {
  if (!grid) return;
  const {data,error} = await supabase.from("marketplace_listings").select("id,name,price,category,condition,description,seller_contact,image_url,created_at").order("created_at",{ascending:false});
  if (error) {
    if (count) count.textContent = "Listings could not load. Please refresh the page.";
    console.error(error.message); return;
  }
  grid.replaceChildren();
  (data || []).forEach(item => grid.append(cardFor(item)));
  document.querySelector("#marketSearch")?.dispatchEvent(new Event("input"));
  if (count && !data?.length) count.textContent = "No items have been published yet. Check back soon.";
  if (empty && !data?.length) { empty.hidden = false; empty.textContent = "No items are available yet. Once the administrator publishes a listing, it will appear here."; }
}
loadListings();
