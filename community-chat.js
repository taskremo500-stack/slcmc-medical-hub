import { supabase } from "./supabase-client.js";

const list = document.querySelector("#communityMessages");
const form = document.querySelector("#communityMessageForm");
const messageInput = document.querySelector("#communityMessage");
const nameInput = document.querySelector("#communityName");
const voiceInput = document.querySelector("#communityVoice");
const voiceName = document.querySelector("#communityVoiceName");
const sendButton = document.querySelector("#communitySend");
const statusLine = document.querySelector("#communityStatus");
if (!list || !form) throw new Error("Community chat elements are missing.");

const VOICE_BUCKET = "community-voice-notes";
const MAX_AUDIO_BYTES = 15 * 1024 * 1024;
let sending = false;

function setStatus(message, isError = false) {
  statusLine.textContent = message;
  statusLine.classList.toggle("is-error", isError);
}

function renderMessage(message) {
  const article = document.createElement("article");
  article.className = "community-message";
  article.dataset.messageId = message.id;

  const top = document.createElement("div");
  top.className = "community-message-top";
  const sender = document.createElement("strong");
  sender.textContent = message.sender_name || "SLCMC Student";
  const time = document.createElement("time");
  const date = new Date(message.created_at);
  time.dateTime = date.toISOString();
  time.textContent = date.toLocaleString([], { dateStyle: "medium", timeStyle: "short" });
  top.append(sender, time);

  const content = document.createElement("p");
  content.className = "community-message-text";
  content.textContent = message.message_text || (message.voice_path ? "Voice note" : "");

  article.append(top, content);
  if (message.voice_path) {
    const audio = document.createElement("audio");
    audio.controls = true;
    audio.preload = "none";
    audio.src = supabase.storage.from(VOICE_BUCKET).getPublicUrl(message.voice_path).data.publicUrl;
    audio.className = "community-audio";
    article.append(audio);
  }

  const report = document.createElement("button");
  report.type = "button";
  report.className = "community-report";
  report.textContent = "Report";
  report.addEventListener("click", async () => {
    const reason = window.prompt("Why are you reporting this message?");
    if (!reason?.trim()) return;
    const { error } = await supabase.from("community_reports").insert({
      message_id: message.id,
      reason: reason.trim().slice(0, 500)
    });
    if (error) {
      setStatus("Could not submit the report. Please try again.", true);
    } else {
      report.disabled = true;
      report.textContent = "Reported";
      setStatus("Thank you. Your report has been sent to the moderation team.");
    }
  });
  article.append(report);
  return article;
}

function addMessage(message) {
  if (list.querySelector('[data-message-id="' + message.id + '"]')) return;
  const placeholder = list.querySelector(".community-loading, .community-empty");
  placeholder?.remove();
  list.append(renderMessage(message));
  list.scrollTop = list.scrollHeight;
}

async function loadMessages() {
  const { data, error } = await supabase
    .from("community_messages")
    .select("id, sender_name, message_text, voice_path, created_at")
    .order("created_at", { ascending: true })
    .limit(100);
  if (error) {
    list.replaceChildren();
    setStatus("The shared chat database is not ready yet. The administrator must run community-setup.sql in Supabase.", true);
    return;
  }
  list.replaceChildren();
  if (!data.length) {
    const empty = document.createElement("p");
    empty.className = "community-empty";
    empty.textContent = "No messages yet. Start the academic conversation.";
    list.append(empty);
  } else {
    data.forEach(message => list.append(renderMessage(message)));
  }
  list.scrollTop = list.scrollHeight;
  setStatus("Connected. Messages are shared with the community.");
}

voiceInput?.addEventListener("change", () => {
  const file = voiceInput.files?.[0];
  voiceName.textContent = file ? file.name : "No voice note selected";
  if (file && (!file.type.startsWith("audio/") || file.size > MAX_AUDIO_BYTES)) {
    voiceInput.value = "";
    voiceName.textContent = "No voice note selected";
    setStatus("Choose an audio file smaller than 15 MB.", true);
  }
});

form.addEventListener("submit", async event => {
  event.preventDefault();
  if (sending) return;
  const messageText = messageInput.value.trim();
  const voiceFile = voiceInput.files?.[0] || null;
  if (!messageText && !voiceFile) {
    setStatus("Write a message or choose a voice note.", true);
    return;
  }
  if (voiceFile && (!voiceFile.type.startsWith("audio/") || voiceFile.size > MAX_AUDIO_BYTES)) {
    setStatus("Choose an audio file smaller than 15 MB.", true);
    return;
  }

  sending = true;
  sendButton.disabled = true;
  sendButton.textContent = "Sending…";
  let voicePath = null;
  try {
    if (voiceFile) {
      const extension = (voiceFile.name.split(".").pop() || "audio").toLowerCase().replace(/[^a-z0-9]/g, "").slice(0, 8) || "audio";
      voicePath = "voice/" + crypto.randomUUID() + "." + extension;
      const { error: uploadError } = await supabase.storage.from(VOICE_BUCKET).upload(voicePath, voiceFile, {
        contentType: voiceFile.type,
        upsert: false
      });
      if (uploadError) throw uploadError;
    }

    const { data, error } = await supabase.from("community_messages").insert({
      sender_name: nameInput.value.trim().slice(0, 40) || "SLCMC Student",
      message_text: messageText,
      voice_path: voicePath
    }).select("id, sender_name, message_text, voice_path, created_at").single();
    if (error) throw error;
    addMessage(data);
    messageInput.value = "";
    voiceInput.value = "";
    voiceName.textContent = "No voice note selected";
    setStatus("Your message has been shared.");
  } catch (error) {
    console.error("Community message error:", error);
    setStatus(error.message || "Message could not be sent. Please try again.", true);
  } finally {
    sending = false;
    sendButton.disabled = false;
    sendButton.textContent = "Send message →";
  }
});

supabase.channel("slcmc-community-messages")
  .on("postgres_changes", { event: "INSERT", schema: "public", table: "community_messages" }, payload => {
    addMessage(payload.new);
  })
  .subscribe(status => {
    if (status === "CHANNEL_ERROR" || status === "TIMED_OUT") {
      setStatus("Live updates are temporarily unavailable. Refresh to check for new messages.", true);
    }
  });

loadMessages();
