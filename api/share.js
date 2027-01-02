const SUPABASE_URL = "https://srlqsqgryudkcnujisek.supabase.co";
const SUPABASE_KEY = "sb_publishable_JKTOMDWCgjEBtT51xUL1Ww_0bypYP6A";
const SITE_URL = "https://wgmain.vercel.app";
const DEFAULT_IMAGE = `${SITE_URL}/og-image.jpg`;

function escapeHtml(str) {
  return String(str || "")
    .replace(/&/g, "&amp;")
    .replace(/</g, "&lt;")
    .replace(/>/g, "&gt;")
    .replace(/"/g, "&quot;")
    .replace(/'/g, "&#39;");
}

function safeHttpUrl(url) {
  try {
    const u = new URL(String(url || "").trim());
    if (u.protocol === "https:" || u.protocol === "http:") return u.href;
  } catch {}
  return "";
}

export default async function handler(req, res) {
  const rawId = req.query?.game;
  const gameId = Array.isArray(rawId) ? rawId[0] : String(rawId || "").trim();

  let title = "오락실 - 무료 인디 웹게임 허브";
  let description = "설치 없이 브라우저에서 바로 즐기는 인디 무료 웹게임 포털.";
  let image = DEFAULT_IMAGE;
  let redirectUrl = `${SITE_URL}/`;

  if (gameId) {
    redirectUrl = `${SITE_URL}/?game=${encodeURIComponent(gameId)}`;
    try {
      const apiUrl = `${SUPABASE_URL}/rest/v1/portal_games?id=eq.${encodeURIComponent(gameId)}&status=eq.approved&select=id,title,description,thumbnail_url&limit=1`;
      const resp = await fetch(apiUrl, {
        headers: {
          apikey: SUPABASE_KEY,
          Authorization: `Bearer ${SUPABASE_KEY}`
        }
      });
      if (resp.ok) {
        const rows = await resp.json();
        const game = Array.isArray(rows) ? rows[0] : null;
        if (game) {
          title = `${game.title || "게임"} - 오락실`;
          description = (game.description || "").trim() || `오락실에서 "${game.title}" 무료로 바로 플레이해 보세요!`;
          image = safeHttpUrl(game.thumbnail_url) || DEFAULT_IMAGE;
        }
      }
    } catch {}
  }

  const shareUrl = gameId ? `${SITE_URL}/api/share?game=${encodeURIComponent(gameId)}` : `${SITE_URL}/`;
  const escTitle = escapeHtml(title);
  const escDesc = escapeHtml(description.slice(0, 160));
  const escImg = escapeHtml(image);
  const escShareUrl = escapeHtml(shareUrl);
  const escRedirect = escapeHtml(redirectUrl);

  res.setHeader("Content-Type", "text/html; charset=utf-8");
  res.setHeader("Cache-Control", "s-maxage=300, stale-while-revalidate=600");
  res.status(200).send(`<!DOCTYPE html>
<html lang="ko">
<head>
  <meta charset="UTF-8" />
  <meta name="viewport" content="width=device-width, initial-scale=1.0" />
  <title>${escTitle}</title>
  <meta name="description" content="${escDesc}" />
  <meta name="robots" content="noindex, follow" />
  <link rel="canonical" href="${escRedirect}" />
  <meta property="og:type" content="website" />
  <meta property="og:site_name" content="오락실" />
  <meta property="og:title" content="${escTitle}" />
  <meta property="og:description" content="${escDesc}" />
  <meta property="og:image" content="${escImg}" />
  <meta property="og:url" content="${escShareUrl}" />
  <meta name="twitter:card" content="summary_large_image" />
  <meta name="twitter:title" content="${escTitle}" />
  <meta name="twitter:description" content="${escDesc}" />
  <meta name="twitter:image" content="${escImg}" />
  <meta http-equiv="refresh" content="0;url=${escRedirect}" />
</head>
<body style="background:#0b0f19;color:#eef2ff;font-family:sans-serif;padding:24px;text-align:center;">
  <p>오락실로 이동 중입니다...</p>
  <p><a href="${escRedirect}" style="color:#60a5fa;">바로 이동하기</a></p>
  <script>window.location.replace(${JSON.stringify(redirectUrl)});</script>
</body>
</html>`);
}
