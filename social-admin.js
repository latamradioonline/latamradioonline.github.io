/* Social link manager for the admin panel. */
(() => {
  const SUPABASE_URL = "https://syvdtvbuvdjazbulgngp.supabase.co";
  const SUPABASE_ANON_KEY = "sb_publishable_pREbQ7wkjSj9Ln8iUWmljg_3qOUfFoT";
  const client = window.supabase?.createClient(SUPABASE_URL, SUPABASE_ANON_KEY);
  const content = document.querySelector("#admin-content");
  const tabs = document.querySelector(".admin-tabs");

  const safeUrl = value => {
    try {
      const url = new URL(String(value || "").trim());
      return ["https:", "http:"].includes(url.protocol) ? url.href : "";
    } catch {
      return "";
    }
  };

  async function renderSocialManager() {
    if (!client || !content || document.querySelector("[data-tab='social']")?.classList.contains("active") !== true) return;

    content.innerHTML = "<p>Cargando enlaces sociales…</p>";
    try {
      const { data, error } = await client.from("site_settings").select("settings").eq("id", 1).maybeSingle();
      if (error) throw error;

      const settings = data?.settings || {};
      const links = Array.isArray(settings.social_links) ? settings.social_links : [];
      content.innerHTML = `<div class="admin-section-heading"><div><h2>↗ Redes Sociales y enlaces</h2><p>Gestiona nombre, enlace e icona opzionale dei profili.</p></div><button type="button" class="button red" id="social-open-editor">Modifica enlaces</button></div><dialog id="social-dialog" class="admin-dialog"><form id="social-links-form"><button type="button" class="admin-dialog-close" aria-label="Cerrar">×</button><div><h2>Redes Sociales y enlaces</h2><p>Añade enlaces, nombres e iconos opcionales (emoji o URL de imagen).</p><div id="social-link-rows" class="social-admin-rows"></div><button type="button" class="button outline" id="social-add-link">＋ Añadir enlace</button></div><p class="admin-status" role="status"></p><div class="admin-dialog-actions"><button type="button" class="button outline" id="social-cancel">Cancelar</button><button type="submit" class="button red">Guardar cambios</button></div></form></dialog>`;

      const dialog = content.querySelector("#social-dialog");
      const rows = content.querySelector("#social-link-rows");
      const addRow = (item = {}) => {
        const row = document.createElement("div");
        row.className = "social-admin-row";
        const fields = [
          ["Nombre", "social_title", item.title || item.label || "", "Instagram"],
          ["Enlace", "social_url", item.url || "", "https://…"],
          ["Icona (opzionale)", "social_icon", item.icon || item.icon_url || "", "Emoji o URL de imagen"]
        ];
        for (const [labelText, name, value, placeholder] of fields) {
          const label = document.createElement("label");
          label.append(document.createTextNode(labelText));
          const input = document.createElement("input");
          input.name = name;
          input.value = value;
          input.placeholder = placeholder;
          input.maxLength = name === "social_title" ? 80 : 500;
          if (name === "social_title" || name === "social_url") input.required = true;
          if (name === "social_url") input.type = "url";
          label.append(input);
          row.append(label);
        }
        const remove = document.createElement("button");
        remove.type = "button";
        remove.className = "button outline social-remove-link";
        remove.textContent = "Quitar";
        row.append(remove);
        rows.append(row);
      };

      links.forEach(addRow);
      content.querySelector("#social-open-editor").addEventListener("click", () => dialog.showModal());
      content.querySelector("#social-cancel").addEventListener("click", () => dialog.close());
      content.querySelector("#social-add-link").addEventListener("click", () => {
        addRow();
        rows.lastElementChild.querySelector("input")?.focus();
      });
      rows.addEventListener("click", event => {
        const remove = event.target.closest(".social-remove-link");
        if (remove) remove.closest(".social-admin-row").remove();
      });
      content.querySelector("#social-links-form").addEventListener("submit", async event => {
        event.preventDefault();
        const form = event.currentTarget;
        const status = form.querySelector(".admin-status");
        const save = form.querySelector('button[type="submit"]');
        const next = [];
        for (const row of rows.querySelectorAll(".social-admin-row")) {
          const title = row.querySelector('[name="social_title"]').value.trim();
          const url = safeUrl(row.querySelector('[name="social_url"]').value);
          const iconValue = row.querySelector('[name="social_icon"]').value.trim();
          const iconUrl = iconValue ? safeUrl(iconValue) : "";
          if (!title || !url) {
            status.textContent = "Cada enlace necesita un nombre y una URL válida.";
            status.classList.add("is-error");
            return;
          }
          if (iconValue && /^https?:\/\//i.test(iconValue) && !iconUrl) {
            status.textContent = "La URL de la icona debe ser HTTP o HTTPS.";
            status.classList.add("is-error");
            return;
          }
          next.push({ title, label: title, url, ...(iconValue ? { icon: iconUrl || iconValue } : {}) });
        }

        save.disabled = true;
        status.textContent = "Guardando…";
        status.classList.remove("is-error");
        try {
          const { error } = await client.from("site_settings").upsert({
            id: 1,
            settings: { ...settings, social_links: next },
            updated_at: new Date().toISOString()
          });
          if (error) throw error;
          status.textContent = "Cambios guardados.";
          dialog.close();
        } catch (error) {
          status.textContent = `No se pudieron guardar los cambios: ${error.message}`;
          status.classList.add("is-error");
        } finally {
          save.disabled = false;
        }
      });
    } catch (error) {
      content.innerHTML = `<p class="admin-error">No se pudieron cargar los enlaces: ${String(error.message || error)}</p>`;
    }
  }

  window.renderSocialManager = renderSocialManager;
  if (!content || !tabs) return;

  // admin.js renders the social tab through its generic settings form. Re-render
  // this tab with its own manager after tab changes and if that generic render wins a race.
  const renderIfSocial = () => {
    if (document.querySelector("[data-tab='social']")?.classList.contains("active") && !content.querySelector("#social-open-editor")) {
      renderSocialManager();
    }
  };
  new MutationObserver(renderIfSocial).observe(tabs, { attributes: true, subtree: true, attributeFilter: ["class"] });
  new MutationObserver(renderIfSocial).observe(content, { childList: true });
  renderIfSocial();
})();
