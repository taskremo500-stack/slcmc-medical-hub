import { supabase } from "./supabase-client.js";
const grid = document.querySelector("#marketListingGrid");
const count = document.querySelector("#marketResultsCount");
function cardFor(item) {
  const card = document.createElement("article");
  card.className = "market-item-card market-live-card";
  card.dataset.category = item.category || "other";
  card.dataset.search = [item.name,item.description,item.category,item.condition].join(" ").toLowerCase();
  const img = document.createElement("img");
  img.className = "market-live-photo"; img.src = item.image_url; img.alt = item.name; img.loading = "lazy";
  const body = document.createElement("div"); body.className = "market-item-content";
  const condition = document.createElement("span"); condition.className = "market-item-condition"; condition.textContent = item.condition || "Available";
  const title = document.createElement("h3"); title.textContent = item.name;
  const desc = document.createElement("p"); desc.textContent = item.description || "Contact the seller for details.";
  const bottom = document.createElement("div"); bottom.className = "market-item-bottom";
  const price = document.createElement("strong"); price.textContent = "KSh " + Number(item.price).toLocaleString("en-KE");
  const category = document.createElement("span"); category.textContent = (item.category || "other").replace("-", " ");
  bottom.append(price,category); body.append(condition,title,desc,bottom);
  if (item.seller_contact) {
    const contact = document.createElement("a"); contact.className = "market-live-contact";
    contact.href = "https://wa.me/" + item.seller_contact.replace(/\D/g,"");
    contact.target = "_blank"; contact.rel = "noopener noreferrer"; contact.textContent = "Contact seller on WhatsApp";
    body.append(contact);
  }
  card.append(img,body); return card;
}
async function loadListings() {
  if (!grid) return;
  const {data,error} = await supabase.from("marketplace_listings").select("id,name,price,category,condition,description,seller_contact,image_url,created_at").order("created_at",{ascending:false});
  if (error) { if (count) count.textContent = "Marketplace listings are temporarily unavailable."; console.error(error.message); return; }
  grid.querySelectorAll(".market-live-card").forEach(node => node.remove());
  (data || []).forEach(item => grid.prepend(cardFor(item)));
  document.querySelector("#marketSearch")?.dispatchEvent(new Event("input"));
  if (count && !data?.length) count.textContent = "No administrator-published listings yet. Sample items are shown below.";
}
loadListings();
