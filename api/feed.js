// Flux de catalogue pour Meta (Facebook / Instagram) : lit les produits en direct et les publie en CSV.
// Adresse du flux : https://TON-SITE/feed.csv   (voir vercel.json)
const SB_URL = "https://fwawakvdmdiizuregtcu.supabase.co";
const SB_KEY = "sb_publishable_-NKF-FnoepvB-9JowKhP1w_u-BhtWlK";       // clé publique (la même que dans la page du site)
const EXTENSIONS = ["jpg", "png", "webp", "jpeg"];

function csv(v) { v = String(v == null ? "" : v).replace(/\r?\n/g, " "); return /[",]/.test(v) ? '"' + v.replace(/"/g, '""') + '"' : v; }
function nombre(n) { return String(n).replace(".", ","); }

async function photoDe(base, ref) {
  const stock = SB_URL + "/storage/v1/object/public/catalogue/" + ref + ".jpg";   // photo envoyée depuis l'application
  try { const r0 = await fetch(stock, { method: "HEAD" }); if (r0.ok) { return stock; } } catch (e) {}
  for (const ext of EXTENSIONS) {
    const url = base + "/photos/catalogue/" + ref + "." + ext;
    try { const r = await fetch(url, { method: "HEAD" }); if (r.ok) { return url; } } catch (e) {}
  }
  return "";
}

module.exports = async (req, res) => {
  try {
    const host = req.headers["x-forwarded-host"] || req.headers.host;
    const base = "https://" + host;
    const r = await fetch(SB_URL + "/rest/v1/rpc/packs_publics", { method: "POST", headers: { "Content-Type": "application/json", apikey: SB_KEY }, body: "{}" });
    if (!r.ok) { throw new Error("catalogue " + r.status); }
    const produits = (await r.json()) || [];
    const lignes = ["id,title,description,availability,condition,price,link,image_link,brand"];
    const items = await Promise.all(produits.map(async (p) => {
      const ref = "MP-" + String(p.id).padStart(4, "0");
      const image = await photoDe(base, ref);
      return { p, ref, image };
    }));
    for (const { p, ref, image } of items) {
      if (!image) { continue; }                                   // Meta refuse un produit sans photo
      const specs = [];
      if (p.volume_ml) { specs.push(nombre(p.volume_ml) + " ml"); }
      if (p.longueur_cm && p.largeur_cm) { specs.push(nombre(p.longueur_cm) + " x " + nombre(p.largeur_cm) + " cm"); }
      if (p.poids_g) { specs.push(nombre(p.poids_g) + " g"); }
      const contenu = Array.isArray(p.composition) && p.composition.length ? " Contient : " + p.composition.map((c) => c.quantite + " x " + c.article).join(", ") + "." : "";
      const desc = p.nom + (p.categorie && p.nom.toLowerCase().indexOf(p.categorie.toLowerCase()) < 0 ? " - " + p.categorie : "") + (specs.length ? " - " + specs.join(", ") : "") + "." + contenu + " Masters Pack, emballages à Dakar.";
      lignes.push([ref, p.nom, desc, p.stock > 0 ? "in stock" : "out of stock", "new", Math.round(p.prix) + " XOF", base + "/?produit=" + ref, image, "Masters Pack"].map(csv).join(","));
    }
    res.setHeader("Content-Type", "text/csv; charset=utf-8");
    res.setHeader("Cache-Control", "public, s-maxage=900, stale-while-revalidate=3600");
    res.status(200).send(lignes.join("\n") + "\n");
  } catch (e) {
    res.status(500).send("Flux indisponible : " + e.message);
  }
};
