import { supabase } from "./supabase-client.js";

const block = document.body.dataset.nursingBlock;
const list = document.querySelector("#nursingResourceList");
if (block && list) {
  const { data, error } = await supabase.storage.from("nursing-documents").list("block-" + block, {
    limit: 100,
    sortBy: { column: "name", order: "asc" }
  });
  list.replaceChildren();
  if (error) {
    const message = document.createElement("p");
    message.textContent = "Learning materials could not be loaded right now. Please try again later.";
    list.append(message);
  } else {
    const files = (data || []).filter(item => item.id);
    if (!files.length) {
      const empty = document.createElement("div");
      empty.className = "nursing-empty-icon";
      empty.textContent = "📚";
      const heading = document.createElement("h2");
      heading.textContent = "No documents added yet";
      const note = document.createElement("p");
      note.textContent = "This page is ready for Block " + block + " notes, lecture slides, revision guides and past papers.";
      list.append(empty, heading, note);
    } else {
      const grid = document.createElement("div");
      grid.className = "nursing-document-grid";
      for (const file of files) {
        const path = "block-" + block + "/" + file.name;
        const { data: signed, error: signedError } = await supabase.storage.from("nursing-documents").createSignedUrl(path, 3600);
        if (signedError || !signed?.signedUrl) continue;
        const card = document.createElement("article");
        card.className = "nursing-document-card";
        const icon = document.createElement("span");
        icon.className = "resource-tag";
        icon.textContent = "PDF DOCUMENT";
        const title = document.createElement("h3");
        title.textContent = file.name.replace(/^\d+-/, "").replace(/\.pdf$/i, "").replace(/[-_]/g, " ");
        const link = document.createElement("a");
        link.href = signed.signedUrl;
        link.target = "_blank";
        link.rel = "noopener";
        link.textContent = "Open / download PDF →";
        card.append(icon, title, link);
        grid.append(card);
      }
      list.append(grid);
    }
  }
}
