import { supabase } from "@/integrations/supabase/client";
import { isAllowedPixelHost, isOfficialPixelId, OFFICIAL_PIXEL_ID } from "./meta-rules";
import { trackMetaPageView } from "./meta-events";

// Injects the Meta Pixel only if: the visitor accepted "Marketing" (checked by the caller), the site is
// a ALNA domain (never lovable.dev, localhost or previews) and the ID saved in Admin is the official one.
// The PageView for the first page is sent here; later page changes are sent by the router (see __root.tsx).
let injected = false;

export async function injectMetaPixelIfConfigured() {
  if (injected) return;
  if (!isAllowedPixelHost(window.location.hostname, import.meta.env.DEV)) return;
  try {
    const { data } = await supabase
      .from("site_settings")
      .select("meta_pixel_id")
      .eq("id", "default")
      .maybeSingle();
    if (!isOfficialPixelId(data?.meta_pixel_id)) return;
    injected = true;

    // Código base oficial do Meta Pixel (fbevents.js). O PageView não entra aqui: é enviado abaixo.
    const inline = document.createElement("script");
    inline.text = `!function(f,b,e,v,n,t,s){if(f.fbq)return;n=f.fbq=function(){n.callMethod?
      n.callMethod.apply(n,arguments):n.queue.push(arguments)};if(!f._fbq)f._fbq=n;
      n.push=n;n.loaded=!0;n.version='2.0';n.queue=[];t=b.createElement(e);t.async=!0;
      t.src=v;s=b.getElementsByTagName(e)[0];s.parentNode.insertBefore(t,s)}(window,
      document,'script','https://connect.facebook.net/en_US/fbevents.js');
      fbq('init','${OFFICIAL_PIXEL_ID}');`;
    document.head.appendChild(inline);
    trackMetaPageView(window.location.pathname);
  } catch {
    // Pixel é best-effort — nunca pode quebrar a página.
  }
}
