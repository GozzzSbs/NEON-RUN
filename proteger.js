// Fabrique jeu.js : tout le jeu dans une portée privée.
// Après chaque modification d'un .js :  npm i acorn acorn-walk terser  puis  node proteger.js
const fs = require("fs"), acorn = require("acorn"), walk = require("acorn-walk"), { minify } = require("terser");
const lire = f => fs.readFileSync(f, "utf8").replace(/\r/g, "");
let html = lire(fs.existsSync("index.source.html") ? "index.source.html" : "index.html");
if (!fs.existsSync("index.source.html")) fs.writeFileSync("index.source.html", html);
const balise = /<script src="((?!https?:|chargement)[^"?]+\.js)(\?[^"]*)?"><\/script>\s*/g;
const fichiers = [...html.matchAll(balise)].map(m => m[1]);

const duel = lire("duel.js");
const codes = fichiers.map(f => {
    let c = lire(f);
    if (f === "amis.js") c = c.replace(/var script = el\("script"\);\s*script\.src = "duel\.js";\s*document\.body\.appendChild\(script\);/, "lancerDuel();");
    return c;
});
// duel.js passe dans la même boîte (window[name] ne marche plus sur des fonctions privées)
const noms4 = ["spawnObjects", "addExtraCoins", "spawnLavaSegment", "spawnBoss"];
const duelPrive = duel.replace("var old = window[name];", "var old = lireFn(i);")
    .replace("window[name] = function () {", "ecrireFn(i, function () {")
    .replace(/finally \{ Math\.random = random; \}\s*\};/, "finally { Math.random = random; }\n        });");
codes.push(`function lireFn(i){return [${noms4}][i];}
function ecrireFn(i,f){${noms4.map((n, i) => `if(i===${i})${n}=f;`).join("")}}
function lancerDuel(){\n${duelPrive}\n}`);
let tout = codes.join("\n;\n");

const chargeur = lire("chargement.js");
const arbre = acorn.parse(tout, { ecmaVersion: "latest" });
const declares = new Set();
for (const n of arbre.body) {
    if (n.id) declares.add(n.id.name);
    if (n.type === "VariableDeclaration") n.declarations.forEach(d => d.id.name && declares.add(d.id.name));
}
const prives = new Set(), trous = [];
walk.full(arbre, n => {
    if (n.type === "MemberExpression" && !n.computed && n.object.name === "window") {
        const p = n.property.name;
        const ecrit = new RegExp("window\\." + p + "\\s*=[^=]").test(tout);
        if ((ecrit || declares.has(p)) && !chargeur.includes(p) && !(p in {onload:1,onerror:1,onresize:1,location:1})) {
            prives.add(p); trous.push(n.object);
        }
    }
});
trous.sort((a, b) => b.start - a.start).forEach(n => tout = tout.slice(0, n.start) + "__n" + tout.slice(n.end));

// fonctions appelées par les onclick="..." : les seules visibles depuis l'extérieur
const appels = new Set();
for (const m of (html + tout).matchAll(/\bon(?:click|change|input|error|load)=\\?(["'])(.*?)\1/g))
    for (const a of m[2].matchAll(/(?<![.\w])([A-Za-z_$][\w$]*)\s*\(/g))
        if (declares.has(a[1]) || prives.has(a[1])) appels.add(a[1]);

const ajout = [...prives].filter(p => !declares.has(p));
const boite = `(function(){
${ajout.length ? "var " + ajout.join(",") + ";" : ""}
var __n={${[...prives].map(p => `get ${p}(){return ${p}},set ${p}(v){${[...declares].includes(p) || ajout.includes(p) ? p + "=v" : ""}}`).join(",")}};
${[...appels].map(a => `Object.defineProperty(window,"${a}",{value:function(){return ${a}.apply(this,arguments)}});`).join("\n")}
${tout}
})();`;
minify(boite, { compress: false, mangle: { toplevel: true }, format: { comments: false } }).then(r => {
    fs.writeFileSync("jeu.js", r.code);
    let mis = false;
    fs.writeFileSync("index.html", html.replace(balise, () => mis ? "" : (mis = true, `<script src="jeu.js?v=${Date.now()}"></script>\n`)));
    console.log(fichiers.length + 1, "fichiers réunis ; visibles :", [...appels].join(" "), "\nprivés window:", [...prives].join(" "));
});
