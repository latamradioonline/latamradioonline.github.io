/* Podcast audio uploads for the existing site-content Supabase bucket. */
(() => {
  const SUPABASE_URL = "https://syvdtvbuvdjazbulgngp.supabase.co";
  const SUPABASE_ANON_KEY = "sb_publishable_pREbQ7wkjSj9Ln8iUWmljg_3qOUfFoT";
  const BUCKET = "site-content";
  const ADMIN_EMAIL = "latamradio345@gmail.com";
  const MAX_AUDIO_SIZE = 100 * 1024 * 1024;
  const MIME_EXTENSIONS = {
    "audio/mpeg": "mp3",
    "audio/mp4": "m4a",
    "audio/aac": "aac",
    "audio/ogg": "ogg",
    "audio/wav": "wav",
    "audio/webm": "webm",
    "audio/flac": "flac"
  };
  const client = window.supabase?.createClient(SUPABASE_URL, SUPABASE_ANON_KEY);
  const dialog = document.querySelector("#content-dialog");
  const form = document.querySelector("#content-form");
  const fields = document.querySelector("#dialog-fields");
  let editingId = null;

  if (!client || !dialog || !form || !fields) return;

  const currentSection = () => document.querySelector("[data-tab].active")?.dataset.tab || "news";

  function addAudioUploader() {
    if (currentSection() !== "podcast" || !fields.querySelector(".admin-form-grid") || fields.querySelector("[name='podcast_audio_file']")) return;

    const label = document.createElement("label");
    label.innerHTML = 'Carpeta de audio <input name="podcast_audio_file" type="file" accept="audio/mpeg,audio/mp4,audio/aac,audio/ogg,audio/wav,audio/webm,audio/flac"><small class="field-help">Sube un archivo MP3, M4A, AAC, OGG, WAV, WebM o FLAC (máximo 100 MB). Si no seleccionas un archivo, se conservará la URL de audio existente.</small>';
    const grid = fields.querySelector(".admin-form-grid");
    const mediaField = grid.querySelector("[name='media_url']")?.closest("label");
    if (mediaField) {
      mediaField.querySelector("input")?.setAttribute("placeholder", "https://… (opcional si cargas un audio)");
      mediaField.after(label);
    } else {
      grid.append(label);
    }

    const picker = label.querySelector("input[type='file']");
    picker.addEventListener("change", () => {
      const file = picker.files?.[0];
      if (!file) return;
      if (!MIME_EXTENSIONS[file.type] || file.size > MAX_AUDIO_SIZE) {
        picker.value = "";
        alert("Elige un audio MP3, M4A, AAC, OGG, WAV, WebM o FLAC de hasta 100 MB.");
      }
    });
  }

  const observer = new MutationObserver(addAudioUploader);
  observer.observe(fields, { childList: true, subtree: true });
  document.querySelector("#admin-content")?.addEventListener("click", event => {
    const action = event.target.closest("[data-action]");
    if (action?.dataset.action === "edit") editingId = action.dataset.id;
  }, true);
  document.querySelectorAll("[data-tab]").forEach(tab => tab.addEventListener("click", () => { editingId = null; }));
  document.querySelector("#add-content")?.addEventListener("click", () => { editingId = null; });

  form.addEventListener("submit", async event => {
    if (currentSection() !== "podcast") return;
    const file = form.elements.podcast_audio_file?.files?.[0];
    if (!file) return; // Keep the existing URL-based save flow unchanged.

    event.preventDefault();
    event.stopImmediatePropagation();
    const saveButton = document.querySelector("#save-content");
    const status = document.querySelector("#dialog-status");
    const setStatus = message => { if (status) status.textContent = message; };
    const extension = MIME_EXTENSIONS[file.type];
    if (!extension || file.size > MAX_AUDIO_SIZE) {
      setStatus("Elige un audio compatible de hasta 100 MB.");
      return;
    }

    saveButton.disabled = true;
    setStatus("Subiendo audio y guardando episodio…");
    let uploadedPath = "";
    try {
      const { data: authData, error: authError } = await client.auth.getUser();
      if (authError || authData.user?.email?.toLowerCase() !== ADMIN_EMAIL) {
        throw new Error("Inicia sesión con la cuenta administradora para subir audio.");
      }

      uploadedPath = `podcast/audio/${crypto.randomUUID()}.${extension}`;
      const { error: uploadError } = await client.storage.from(BUCKET).upload(uploadedPath, file, {
        contentType: file.type,
        upsert: false
      });
      if (uploadError) throw uploadError;

      const record = {};
      new FormData(form).forEach((value, key) => {
        if (key === "podcast_audio_file" || value instanceof File) return;
        if (key === "published" || key === "destacada") return;
        record[key] = typeof value === "string" ? value.trim() : value;
      });
      form.querySelectorAll('input[type="checkbox"]').forEach(input => { record[input.name] = input.checked; });
      const { data: publicData } = client.storage.from(BUCKET).getPublicUrl(uploadedPath);
      record.media_url = publicData.publicUrl;
      record.section = "podcast";
      record.sort_order = Number(record.sort_order) || 0;
      if (!record.title) throw new Error("El título es obligatorio.");

      const query = editingId
        ? client.from("site_content").update(record).eq("id", editingId)
        : client.from("site_content").insert(record);
      const { error } = await query;
      if (error) throw error;

      dialog.close();
      editingId = null;
      document.querySelector("[data-tab='podcast']")?.click();
    } catch (error) {
      if (uploadedPath) await client.storage.from(BUCKET).remove([uploadedPath]);
      setStatus(`No se pudo guardar el audio: ${error.message}`);
    } finally {
      saveButton.disabled = false;
    }
  }, true);
})();
