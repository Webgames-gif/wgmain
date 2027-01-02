// 오락실 v2.0.7 - 동적 sitemap.xml (승인된 게임 목록을 Supabase에서 읽어 자동 생성)
const SUPABASE_URL = "https://srlqsqgryudkcnujisek.supabase.co";
const SUPABASE_KEY = "sb_publishable_JKTOMDWCgjEBtT51xUL1Ww_0bypYP6A";
const SITE_URL = "https://wgmain.vercel.app";

function xmlEscape(str) {
  return String(str || "")
    .replace(/&/g, "&amp;")
    .replace(/</g, "&lt;")
    .replace(/>/g, "&gt;")
    .replace(/"/g, "&quot;")
    .replace(/'/g, "&apos;");
}

function toDate(value) {
  const d = new Date(value);
  return Number.isNaN(d.getTime()) ? null : d.toISOString().slice(0, 10);
}

export default async function handler(req, res) {
  const today = new Date().toISOString().slice(0, 10);
  let games = [];

  try {
    const apiUrl = `${SUPABASE_URL}/rest/v1/portal_games?status=eq.approved&select=id,created_at&order=created_at.desc&limit=1000`;
    const resp = await fetch(apiUrl, {
      headers: { apikey: SUPABASE_KEY, Authorization: `Bearer ${SUPABASE_KEY}` }
    });
    if (resp.ok) {
      const rows = await resp.json();
      if (Array.isArray(rows)) games = rows;
    }
  } catch {
    // 네트워크 실패 시에도 홈 URL만 담긴 사이트맵을 정상 반환
  }

  const latest = games.length ? toDate(games[0].created_at) || today : today;

  const urls = [
    { loc: `${SITE_URL}/`, lastmod: latest, changefreq: "daily", priority: "1.0" },
    { loc: `${SITE_URL}/?lang=en`, lastmod: latest, changefreq: "daily", priority: "0.8" },
    ...games
      .filter((g) => g && g.id)
      .map((g) => ({
        loc: `${SITE_URL}/?game=${encodeURIComponent(String(g.id))}`,
        lastmod: toDate(g.created_at) || today,
        changefreq: "weekly",
        priority: "0.7"
      }))
  ];

  const body =
    `<?xml version="1.0" encoding="UTF-8"?>\n` +
    `<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">\n` +
    urls
      .map(
        (u) =>
          `  <url>\n    <loc>${xmlEscape(u.loc)}</loc>\n    <lastmod>${u.lastmod}</lastmod>\n` +
          `    <changefreq>${u.changefreq}</changefreq>\n    <priority>${u.priority}</priority>\n  </url>`
      )
      .join("\n") +
    `\n</urlset>\n`;

  res.setHeader("Content-Type", "application/xml; charset=utf-8");
  res.setHeader("Cache-Control", "public, s-maxage=3600, stale-while-revalidate=86400");
  res.status(200).send(body);
}
