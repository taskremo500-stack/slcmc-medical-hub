import { supabase } from "./supabase-client.js";

const list = document.querySelector("#communityMessages");
const form = document.querySelector("#communityMessageForm");
const messageInput = document.querySelector("#communityMessage");
const nameInput = document.querySelector("#communityName");
const sendButton = document.querySelector("#communitySend");
const attachmentInput = document.querySelector("#communityAttachment");
const attachmentName = document.querySelector("#communityAttachmentName");
const statusLine = document.querySelector("#communityStatus");
const recordButton = document.querySelector("#communityRecord");
const recordLabel = document.querySelector("#communityRecordLabel");
const recordingPanel = document.querySelector("#communityRecordingPanel");
const recordingTime = document.querySelector("#communityRecordingTime");
const discardButton = document.querySelector("#communityDiscardVoice");
const voicePreview = document.querySelector("#communityVoicePreview");
const previewAudio = document.querySelector("#communityPreviewAudio");
const removeVoiceButton = document.querySelector("#communityRemoveVoice");
if (!list || !form) throw new Error("Community chat elements are missing.");

const VOICE_BUCKET = "community-voice-notes";
const MAX_AUDIO_BYTES = 15 * 1024 * 1024;
const FILE_BUCKET = "community-study-files";
const MAX_PDF_BYTES = 15 * 1024 * 1024;
let sending = false;
let mediaRecorder = null;
let mediaStream = null;
let audioChunks = [];
let recordedVoice = null;
let previewUrl = null;
let recordingStartedAt = 0;
let recordingInterval = null;
let discardCurrentRecording = false;

function setStatus(message, isError = false) {
  statusLine.textContent = message;
  statusLine.classList.toggle("is-error", isError);
}
function formatDuration(seconds) {
  return String(Math.floor(seconds / 60)).padStart(2, "0") + ":" + String(seconds % 60).padStart(2, "0");
}
function stopTracks() {
  mediaStream?.getTracks().forEach(track => track.stop());
  mediaStream = null;
}
function clearRecordingTimer() {
  if (recordingInterval) clearInterval(recordingInterval);
  recordingInterval = null;
}
function clearVoicePreview() {
  recordedVoice = null;
  if (previewUrl) URL.revokeObjectURL(previewUrl);
  previewUrl = null;
  previewAudio.pause();
  previewAudio.removeAttribute("src");
  voicePreview.hidden = true;
}
function showRecordedVoice(blob) {
  if (!blob || !blob.size) {
    setStatus("No audio was captured. Please try recording again.", true);
    return;
  }
  if (blob.size > MAX_AUDIO_BYTES) {
    setStatus("That recording is larger than 15 MB. Please record a shorter note.", true);
    return;
  }
  recordedVoice = new File([blob], "voice-note." + (blob.type.includes("mp4") ? "m4a" : blob.type.includes("ogg") ? "ogg" : "webm"), { type: blob.type || "audio/webm" });
  previewUrl = URL.createObjectURL(recordedVoice);
  previewAudio.src = previewUrl;
  voicePreview.hidden = false;
  setStatus("Voice note ready. Listen before sending, or record again.");
}
async function startRecording() {
  if (!navigator.mediaDevices?.getUserMedia || !window.MediaRecorder) {
    setStatus("Voice recording is not supported by this browser. Try the latest Chrome or Safari.", true);
    return;
  }
  try {
    clearVoicePreview();
    mediaStream = await navigator.mediaDevices.getUserMedia({ audio: true });
    const mimeChoices = ["audio/webm;codecs=opus", "audio/webm", "audio/mp4", "audio/ogg;codecs=opus"];
    const mimeType = mimeChoices.find(type => MediaRecorder.isTypeSupported(type));
    mediaRecorder = new MediaRecorder(mediaStream, mimeType ? { mimeType } : undefined);
    audioChunks = [];
    discardCurrentRecording = false;
    mediaRecorder.addEventListener("dataavailable", event => {
      if (event.data && event.data.size) audioChunks.push(event.data);
    });
    mediaRecorder.addEventListener("stop", () => {
      const blob = new Blob(audioChunks, { type: mediaRecorder.mimeType || "audio/webm" });
      stopTracks();
      if (!discardCurrentRecording) showRecordedVoice(blob);
      else audioChunks = [];
      recordButton.classList.remove("is-recording");
      recordLabel.textContent = "Record again";
      recordingPanel.hidden = true;
    }, { once: true });
    mediaRecorder.start(250);
    recordingStartedAt = Date.now();
    recordingPanel.hidden = false;
    recordingTime.textContent = "00:00";
    recordButton.classList.add("is-recording");
    recordLabel.textContent = "Stop recording";
    setStatus("Recording. Tap Stop recording when you are finished.");
    recordingInterval = setInterval(() => {
      const elapsed = Math.floor((Date.now() - recordingStartedAt) / 1000);
      recordingTime.textContent = formatDuration(elapsed);
      if (elapsed >= 180) stopRecording();
    }, 250);
  } catch (error) {
    stopTracks();
    setStatus(error.name === "NotAllowedError" ? "Microphone permission was denied. Allow microphone access in your browser settings." : "Could not start the microphone. Check that your microphone is connected.", true);
  }
}
function stopRecording() {
  if (mediaRecorder && mediaRecorder.state === "recording") {
    clearRecordingTimer();
    mediaRecorder.stop();
  }
}
function discardRecording() {
  discardCurrentRecording = true;
  if (mediaRecorder?.state === "recording") {
    mediaRecorder.onstop = null;
    mediaRecorder.stop();
  }
  clearRecordingTimer();
  stopTracks();
  audioChunks = [];
  recordingPanel.hidden = true;
  recordButton.classList.remove("is-recording");
  recordLabel.textContent = "Record voice";
  clearVoicePreview();
  setStatus("Voice recording discarded.");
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
  article.append(top);
  if (message.message_text) {
    const content = document.createElement("p");
    content.className = "community-message-text";
    content.textContent = message.message_text;
    article.append(content);
  }
  if (message.attachment_path) {
    const link = document.createElement("a");
    link.className = "community-attachment-link";
    link.href = supabase.storage.from(FILE_BUCKET).getPublicUrl(message.attachment_path).data.publicUrl;
    link.target = "_blank"; link.rel = "noopener";
    link.textContent = "📄 " + (message.attachment_name || "Open shared PDF");
    article.append(link);
  }
  if (message.voice_path) {
    const voice = document.createElement("div");
    voice.className = "community-message-voice";
    const icon = document.createElement("span");
    icon.textContent = "🎙";
    icon.setAttribute("aria-hidden", "true");
    const audio = document.createElement("audio");
    audio.controls = true;
    audio.preload = "none";
    audio.src = supabase.storage.from(VOICE_BUCKET).getPublicUrl(message.voice_path).data.publicUrl;
    voice.append(icon, audio);
    article.append(voice);
  }
  const report = document.createElement("button");
  report.type = "button";
  report.className = "community-report";
  report.textContent = "Report";
  report.addEventListener("click", async () => {
    const reason = window.prompt("Why are you reporting this message?");
    if (!reason?.trim()) return;
    const { error } = await supabase.from("community_reports").insert({ message_id: message.id, reason: reason.trim().slice(0, 500) });
    if (error) setStatus("Could not submit the report. Please try again.", true);
    else { report.disabled = true; report.textContent = "Reported"; setStatus("Thank you. Your report has been sent."); }
  });
  article.append(report);
  return article;
}
function addMessage(message) {
  if (list.querySelector('[data-message-id="' + message.id + '"]')) return;
  list.querySelector(".community-loading, .community-empty")?.remove();
  list.append(renderMessage(message));
  list.scrollTop = list.scrollHeight;
}
async function loadMessages() {
  const { data, error } = await supabase.from("community_messages")
    .select("id, sender_name, message_text, voice_path, attachment_path, attachment_name, created_at")
    .order("created_at", { ascending: true }).limit(100);
  if (error) {
    list.replaceChildren();
    setStatus("Chat database setup is still needed. Run community-setup.sql in Supabase.", true);
    return;
  }
  list.replaceChildren();
  if (!data.length) {
    const empty = document.createElement("p");
    empty.className = "community-empty";
    empty.textContent = "No messages yet. Say hello and start the conversation.";
    list.append(empty);
  } else data.forEach(message => list.append(renderMessage(message)));
  list.scrollTop = list.scrollHeight;
  setStatus("Connected · New messages appear here automatically.");
}

attachmentInput?.addEventListener("change", () => {
  const file = attachmentInput.files?.[0];
  if (attachmentName) attachmentName.textContent = file ? file.name : "PDFs up to 15 MB · Tap to attach study material.";
});
recordButton?.addEventListener("click", () => {
  if (mediaRecorder?.state === "recording") stopRecording();
  else startRecording();
});
discardButton?.addEventListener("click", discardRecording);
removeVoiceButton?.addEventListener("click", () => {
  clearVoicePreview();
  recordLabel.textContent = "Record voice";
  setStatus("Voice note removed.");
});

form.addEventListener("submit", async event => {
  event.preventDefault();
  if (sending) return;
  if (mediaRecorder?.state === "recording") {
    setStatus("Stop your recording before sending.", true);
    return;
  }
  const messageText = messageInput.value.trim();
  const pdfFile = attachmentInput?.files?.[0] || null;
  if (pdfFile && (pdfFile.type !== "application/pdf" || pdfFile.size > MAX_PDF_BYTES)) {
    setStatus("Choose a PDF no larger than 15 MB.", true); return;
  }
  if (!messageText && !recordedVoice && !pdfFile) {
    setStatus("Write a message or record a voice note first.", true);
    return;
  }
  sending = true;
  sendButton.disabled = true;
  sendButton.textContent = "Sending…";
  try {
    let voicePath = null;
    if (recordedVoice) {
      const extension = recordedVoice.type.includes("mp4") ? "m4a" : recordedVoice.type.includes("ogg") ? "ogg" : "webm";
      voicePath = "voice/" + crypto.randomUUID() + "." + extension;
      const { error: uploadError } = await supabase.storage.from(VOICE_BUCKET).upload(voicePath, recordedVoice, {
        contentType: recordedVoice.type,
        upsert: false
      });
      if (uploadError) throw uploadError;
    }
    let attachmentPath = null;
    if (pdfFile) {
      attachmentPath = "files/" + crypto.randomUUID() + ".pdf";
      const { error: pdfError } = await supabase.storage.from(FILE_BUCKET).upload(attachmentPath, pdfFile, { contentType: "application/pdf", upsert: false });
      if (pdfError) throw pdfError;
    }
    const { data, error } = await supabase.from("community_messages").insert({
      sender_name: nameInput.value.trim().slice(0, 40) || "SLCMC Student",
      message_text: messageText,
      voice_path: voicePath,
      attachment_path: attachmentPath,
      attachment_name: pdfFile?.name || null
    }).select("id, sender_name, message_text, voice_path, attachment_path, attachment_name, created_at").single();
    if (error) throw error;
    addMessage(data);
    messageInput.value = "";
    if (attachmentInput) attachmentInput.value = "";
    if (attachmentName) attachmentName.textContent = "PDFs up to 15 MB · Tap to attach study material.";
    clearVoicePreview();
    recordLabel.textContent = "Record voice";
    setStatus("Message sent to the community.");
  } catch (error) {
    console.error("Community send failed:", error);
    setStatus(error.message || "Could not send your message. Please try again.", true);
  } finally {
    sending = false;
    sendButton.disabled = false;
    sendButton.innerHTML = 'Send <span aria-hidden="true">➤</span>';
  }
});

supabase.channel("slcmc-community-messages")
  .on("postgres_changes", { event: "INSERT", schema: "public", table: "community_messages" }, payload => addMessage(payload.new))
  .on("postgres_changes", { event: "DELETE", schema: "public", table: "community_messages" }, payload => {
    const removed = list.querySelector('[data-message-id="' + payload.old.id + '"]');
    removed?.remove();
    if (!list.children.length) {
      const empty = document.createElement("p"); empty.className = "community-empty";
      empty.textContent = "No messages yet. Say hello and start the conversation."; list.append(empty);
    }
  })
  .subscribe(status => {
    if (status === "CHANNEL_ERROR" || status === "TIMED_OUT") setStatus("Live updates are unavailable. Refresh to reconnect.", true);
  });
loadMessages();
