// Copies the web app (../index.html) into the iPhone app as a JS module,
// so Bookfellow opens instantly and its screens ship inside the app.
const fs = require("fs");
const path = require("path");
const src = path.join(__dirname, "..", "..", "index.html");
const out = path.join(__dirname, "..", "web-bundle.js");
const html = fs.readFileSync(src, "utf8");
fs.writeFileSync(out, "// Generated from index.html by scripts/bundle-web.js. Don't edit.\nexport default " + JSON.stringify(html) + ";\n");
console.log("Bundled web app: " + Math.round(html.length / 1024) + " KB");
