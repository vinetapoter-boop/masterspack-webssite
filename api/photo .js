// Photo d'un produit enregistrée depuis l'application.
// Le site demande déjà /photos/catalogue/MP-0001.jpg : s'il n'y a pas de fichier dans le dossier, vercel.json envoie ici.
const SB_URL = "https://fwawakvdmdiizuregtcu.supabase.co";
const SB_KEY = "sb_publishable_-NKF-FnoepvB-9JowKhP1w_u-BhtWlK";       // clé publique (la même que dans la page du site)

module.exports = async (req, res) => {
  const absente = () => { res.setHeader("Cache-Control", "public, s-maxage=60"); res.status(404).send("Pas de photo"); };
  try {
    const id = parseInt(req.query && req.query.id, 10);
    if (!id || id < 1) { return absente(); }
    const r = await fetch(SB_URL + "/rest/v1/rpc/photo_pack", {
      method: "POST", headers: { "Content-Type": "application/json", apikey: SB_KEY }, body: JSON.stringify({ p_id: id })
    });
    if (!r.ok) { return absente(); }
    const t = await r.json();
    const m = /^data:image\/jpeg;base64,([A-Za-z0-9+/=]+)$/.exec(typeof t === "string" ? t : "");
    if (!m) { return absente(); }
    res.setHeader("Content-Type", "image/jpeg");
    res.setHeader("Cache-Control", "public, max-age=300, s-maxage=300, stale-while-revalidate=600");
    res.status(200).send(Buffer.from(m[1], "base64"));
  } catch (e) {
    absente();
  }
};
