/* diamants.js : le solde de diamants est tenu par Supabase (diamants-serveur.sql).
   Le navigateur annonce « récompense gagnée » ou « achat » ; le serveur fixe les montants. */
(function () {
  "use strict";
  var CLE = "diamantsFile", solde = null, occupe = false;
  function file() { try { return JSON.parse(localStorage.getItem(CLE)) || []; } catch (e) { return []; } }
  function garder(f) { localStorage.setItem(CLE, JSON.stringify(f)); }
  function moi() { return localStorage.getItem("neonOwner"); }
  function attente() {
    return file().reduce(function (t, o) { return o.u !== moi() ? t : t + (o.s === "depense" ? -o.m : o.m); }, 0);
  }
  function afficher() {
    if (solde === null) return;
    var v = String(Math.max(0, solde + attente()));
    if (localStorage.getItem("neonDiamonds") !== v) localStorage.setItem("neonDiamonds", v);
    if (typeof updateShopWallet === "function") updateShopWallet();
  }
  async function envoyer() {
    if (occupe || typeof supabaseClient === "undefined" || !supabaseClient || !moi()) return;
    occupe = true;
    try {
      var s = await supabaseClient.auth.getSession();
      var user = s.data && s.data.session && s.data.session.user;
      if (!user || user.id !== moi()) { solde = null; return; }
      var o;
      while ((o = file().find(function (x) { return x.u === user.id; }))) {
        var r = await supabaseClient.rpc("neon_diamants", { p_source: o.s, p_ref: o.r, p_montant: o.m, p_op: o.id });
        if (r.error) return; // hors ligne ou SQL pas encore installé : on réessaiera
        solde = r.data;
        garder(file().filter(function (x) { return x.id !== o.id; }));
      }
      var res = await supabaseClient.rpc("neon_diamants", {});
      if (!res.error) { solde = res.data; afficher(); }
    } catch (e) { console.warn("Diamants :", e); }
    finally { occupe = false; }
  }
  function ajouter(source, ref, montant) {
    if (!moi()) return;
    var f = file();
    f.push({ id: crypto.randomUUID(), u: moi(), s: source, r: String(ref), m: montant });
    garder(f);
    envoyer();
  }
  window.neonDiamants = {
    gagner: ajouter,
    depenser: function (prix) { ajouter("depense", "", prix); },
    peut: function (prix) { return solde === null || solde + attente() >= prix; }
  };
  setInterval(envoyer, 60000);
  setTimeout(envoyer, 1500);
})();
