/* synchro.js : si ce navigateur a perdu sa session, on redemande la connexion (sinon il affiche une vieille progression) */
(async function () {
  if (typeof supabaseClient === "undefined" || !supabaseClient || !localStorage.getItem("neonPlayerPseudo")) return;
  var s = await supabaseClient.auth.getSession();
  if (s.error || (s.data && s.data.session) || !navigator.onLine) return;
  localStorage.removeItem("neonPlayerPseudo");
  location.reload();
})();
