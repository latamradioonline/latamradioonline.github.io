/* Social links managed as site_content records, isolated from other admin sections. */
(() => {
  const SUPABASE_URL = "https://syvdtvbuvdjazbulgngp.supabase.co";
  const SUPABASE_ANON_KEY = "sb_publishable_pREbQ7wkjSj9Ln8iUWmljg_3qOUfFoT";
  const client = window.supabase?.createClient(SUPABASE_URL, SUPABASE_ANON_KEY);
  const content = document.querySelector("#admin-content");
  const dialog = document.querySelector("#content-dialog");
  const form = document.querySelector("#content-form");
  const fields = document.querySelector("#dialog-fields");
  const status = document.querySelector("#dialog-status");
  let editingId = null;

  if (!client || !content || !dialog || !form || !fields) return;

  const escapeHTML = value => String(value ?? "").replace(/[&<>"']/g, char => ({
    "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;"
  })[char]);
  const safeUrl = value => {
    try {
      const url = new URL(value);
      return ["https:", "http:"].includes(url.protocol) ? url.href : "";
    } catch { return ""; }
  };
  const isSocialTab = () => document.querySelector("[data-tab='social']")?.classList.contains("active");

  async function renderSocial() {
    if (!isSocialTab()) return;
    content.innerHTML = `<div class="admin-section-heading"><div><h2>↗ Social</h2><p>Gestiona los enlaces que aparecen en la sección pública Social.</p></div></div><div class="admin-panel-inner"><button type="button" class="button red" id="add-social-link">＋ Añadir social</button><div class="admin-list" id="social-content-list"><p>Cargando…</p></div></div>`;
    content.querySelector("#add-social-link").addEventListener("click", () => openEditor());

    const list = content.querySelector("#social-content-list");
    const { data, error } = await client.from("site_content")
      .select("id,title,media_url,published,sort_order,created_at")
      .eq("section", "social")
      .order("sort_order")
      .order("created_at", { ascending: false });
    if (!isSocialTab() || !list.isConnected) return;
    if (error) {
      list.innerHTML = `<p class="admin-error">No se pudieron cargar los enlaces: ${escapeHTML(error.message)}</p>`;
      return;
    }
    list.replaceChildren();
    if (!data?.length) {
      list.innerHTML = "<div class='admin-empty'><span>↗</span><p>Aún no hay enlaces sociales.</p></div>";
      return;
    }
    data.forEach(item => {
      const row = document.createElement("article");
      row.className = "admin-item";
      const info = document.createElement("div");
      info.className = "admin-item-info";
      const title = document.createElement("h3");
      title.textContent = item.title || "Sin nombre";
      const link = document.createElement("p");
      link.textContent = item.media_url || "";
      info.append(title, link);
      const actions = document.createElement("div");
      actions.className = "admin-item-actions";
      actions.innerHTML = `<button type="button" class="admin-icon-button" data-social-edit="${escapeHTML(item.id)}" aria-label="Editar ${escapeHTML(item.title)}" title="Editar">✎</button><button type="button" class="admin-icon-button danger" data-social-delete="${escapeHTML(item.id)}" aria-label="Eliminar ${escapeHTML(item.title)}" title="Eliminar">×</button>`;
      row.append(info, actions);
      list.append(row);
    });
  }

  async function openEditor(id = null) {
    editingId = id;
    let item = {};
    if (id) {
      const { data, error } = await client.from("site_content").select("id,title,media_url").eq("id", id).eq("section", "social").single();
      if (error) { window.alert(`No se pudo abrir el enlace: ${error.message}`); return; }
      item = data;
    }
    fields.innerHTML = `<p class="kicker">${id ? "EDITAR" : "NUEVO"} · SOCIAL</p><h2>${id ? "Editar social" : "Añadir social"}</h2><div class="admin-form-grid"><label>Nombre del social<input name="title" type="text" required maxlength="160" value="${escapeHTML(item.title || "")}"></label><label>Link a la página<input name="media_url" type="url" required placeholder="https://…" value="${escapeHTML(item.media_url || "")}"></label></div>`;
    status.textContent = "";
    dialog.showModal();
    fields.querySelector("[name='title']").focus();
  }

  document.addEventListener("click", event => {
    const tab = event.target.closest("[data-tab='social']");
    if (tab) setTimeout(renderSocial, 0);
  });

  content.addEventListener("click", async event => {
    if (!isSocialTab()) return;
    const edit = event.target.closest("[data-social-edit]");
    if (edit) { event.stopImmediatePropagation(); await openEditor(edit.dataset.socialEdit); return; }
    const remove = event.target.closest("[data-social-delete]");
    if (remove) {
      event.stopImmediatePropagation();
      if (!window.confirm("¿Eliminar este enlace social?")) return;
      remove.disabled = true;
      const { error } = await client.from("site_content").delete().eq("id", remove.dataset.socialDelete).eq("section", "social");
      if (error) window.alert(`No se pudo eliminar: ${error.message}`);
      await renderSocial();
    }
  }, true);

  form.addEventListener("submit", async event => {
    if (!isSocialTab() || !fields.querySelector("[name='title']")) return;
    event.preventDefault();
    event.stopImmediatePropagation();
    const title = form.elements.title.value.trim();
    const media_url = safeUrl(form.elements.media_url.value.trim());
    if (!title || !media_url) {
      status.textContent = "Escribe un nombre y un enlace HTTP o HTTPS válido.";
      status.classList.add("is-error");
      return;
    }
    const save = document.querySelector("#save-content");
    save.disabled = true;
    status.classList.remove("is-error");
    status.textContent = "Guardando…";
    const record = { title, media_url, section: "social", published: true };
    const query = editingId
      ? client.from("site_content").update(record).eq("id", editingId).eq("section", "social")
      : client.from("site_content").insert({ ...record, sort_order: 0 });
    const { error } = await query;
    save.disabled = false;
    if (error) { status.textContent = `No se pudo guardar: ${error.message}`; status.classList.add("is-error"); return; }
    dialog.close();
    editingId = null;
    await renderSocial();
  }, true);

  renderSocial();
})();
