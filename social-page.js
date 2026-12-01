const SUPABASE_URL = "https://syvdtvbuvdjazbulgngp.supabase.co";
const SUPABASE_ANON_KEY = "sb_publishable_pREbQ7wkjSj9Ln8iUWmljg_3qOUfFoT";
const client = window.supabase?.createClient(SUPABASE_URL, SUPABASE_ANON_KEY);
const target = document.querySelector("#social-page-links");

const safeUrl = value => {
  try {
    const url = new URL(value);
    return ["https:", "http:"].includes(url.protocol) ? url.href : "";
  } catch { return ""; }
};

async function loadSocialLinks() {
  if (!client || !target) return;
  const { data, error } = await client.from("site_content")
    .select("title,media_url,created_at")
    .eq("section", "social")
    .eq("published", true)
    .order("sort_order")
    .order("created_at", { ascending: false });

  if (error) {
    target.innerHTML = '<p class="public-content-error">No se pudieron cargar los enlaces.</p>';
    return;
  }
  target.replaceChildren();
  const links = (data || []).map(item => ({
    title: String(item.title || "").trim(),
    url: safeUrl(item.media_url)
  })).filter(item => item.title && item.url);
  if (!links.length) {
    target.innerHTML = "<p>Aún no hay enlaces publicados.</p>";
    return;
  }

  links.forEach(item => {
    const card = document.createElement("article");
    card.className = "public-content-card";
    const body = document.createElement("div");
    body.className = "public-content-card-body";
    const title = document.createElement("h2");
    title.textContent = item.title;
    const link = document.createElement("a");
    link.className = "button red";
    link.href = item.url;
    link.target = "_blank";
    link.rel = "noopener noreferrer";
    link.textContent = `Visitar ${item.title}`;
    body.append(title, link);
    card.append(body);
    target.append(card);
  });
}

loadSocialLinks();
