/* Render public social links from published site_content records. */
(() => {
  const SUPABASE_URL = "https://syvdtvbuvdjazbulgngp.supabase.co";
  const SUPABASE_ANON_KEY = "sb_publishable_pREbQ7wkjSj9Ln8iUWmljg_3qOUfFoT";
  const client = window.supabase?.createClient(SUPABASE_URL, SUPABASE_ANON_KEY);

  const safeUrl = value => {
    try {
      const url = new URL(value);
      return ["https:", "http:"].includes(url.protocol) ? url.href : "";
    } catch { return ""; }
  };

  async function loadPublicSocial() {
    const socialHeading = [...document.querySelectorAll("footer h2")]
      .find(heading => heading.textContent.trim() === "Síguenos");
    const column = socialHeading?.parentElement;
    if (!client || !column) return;

    let container = column.querySelector("#social-links");
    if (!container) {
      container = document.createElement("div");
      container.id = "social-links";
      container.className = "social-links";
      socialHeading.after(container);
    }

    const { data, error } = await client.from("site_content")
      .select("title,media_url")
      .eq("section", "social")
      .eq("published", true)
      .order("sort_order")
      .order("created_at", { ascending: false });
    if (error) return;

    container.replaceChildren();
    (data || []).forEach(item => {
      const href = safeUrl(item.media_url);
      const title = String(item.title || "").trim();
      if (!href || !title) return;
      const link = document.createElement("a");
      link.href = href;
      link.target = "_blank";
      link.rel = "noopener noreferrer";
      link.textContent = title;
      container.append(link);
    });
  }

  document.addEventListener("DOMContentLoaded", loadPublicSocial);
})();
