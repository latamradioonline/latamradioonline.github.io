const SUPABASE_URL="https://syvdtvbuvdjazbulgngp.supabase.co";
const SUPABASE_ANON_KEY="sb_publishable_pREbQ7wkjSj9Ln8iUWmljg_3qOUfFoT";
const ADMIN_EMAIL="latamradio345@gmail.com";
const client=window.supabase?.createClient(SUPABASE_URL,SUPABASE_ANON_KEY);
const $=s=>document.querySelector(s),$$=s=>document.querySelectorAll(s);
const validUrl=value=>{try{const u=new URL(value);return ["https:","http:"].includes(u.protocol)?u.href:""}catch{return ""}};
let settings={};
async function loadSettings(){
  if(!client)return;
  const {data}=await client.from("site_settings").select("settings").eq("id",1).maybeSingle();
  settings=data?.settings||{};
  const donateUrl=validUrl(settings.donate_url||"");
  $$('[data-setting-link="donate_url"]').forEach(link=>{
    if(donateUrl){
      link.href=donateUrl;
      link.target="_blank";
      link.rel="noopener noreferrer";
    }
  });
  $$('[data-setting-link]').forEach(a=>{const url=validUrl(settings[a.dataset.settingLink]||"");if(url){a.href=url;a.target="_blank";a.rel="noopener noreferrer";}});
  const audio=$("#audio-stream");if(audio)audio.src=validUrl(settings.stream_url||"");
  const now=$("#now-playing");if(now&&settings.now_playing)now.textContent=settings.now_playing;
  const social=$("#social-links");if(social){social.replaceChildren();(settings.social_links||[]).filter(x=>x.label&&validUrl(x.url)).forEach(x=>{const a=document.createElement("a");a.href=validUrl(x.url);a.target="_blank";a.rel="noopener noreferrer";a.textContent=x.label;social.append(a);});if(!social.children.length)social.textContent="Aún no hay enlaces sociales publicados.";}
}
