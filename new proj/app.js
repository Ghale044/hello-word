/* NutriPlan – shared app logic (vanilla JS, localStorage only) */

/* ---------- Helpers ---------- */
var FALLBACK_IMG = "data:image/svg+xml;charset=UTF-8," + encodeURIComponent(
  '<svg xmlns="http://www.w3.org/2000/svg" width="800" height="500"><rect width="100%" height="100%" fill="#EAF3EC"/>' +
  '<circle cx="400" cy="230" r="90" fill="none" stroke="#245C3A" stroke-width="10"/><circle cx="400" cy="230" r="55" fill="#245C3A" opacity=".15"/>' +
  '<text x="400" y="380" font-family="sans-serif" font-size="30" fill="#245C3A" text-anchor="middle">NutriPlan</text></svg>');

/* Keys are saved per signed-in user: np_<userId>_<key>. "users" and "session" are shared. */
var GLOBAL_KEYS = ["users", "session"];
function lsKey(k) {
  if (GLOBAL_KEYS.indexOf(k) > -1) return "np_" + k;
  var s = localStorage.getItem("np_session");
  return "np_" + (s ? JSON.parse(s) + "_" : "") + k;
}
var store = {
  get: function (k, d) { try { var v = localStorage.getItem(lsKey(k)); return v ? JSON.parse(v) : d; } catch (e) { return d; } },
  set: function (k, v) { localStorage.setItem(lsKey(k), JSON.stringify(v)); },
  remove: function (k) { localStorage.removeItem(lsKey(k)); }
};

/* ---------- Browser-only accounts (demo security: data lives in this browser only) ---------- */
var DEMO_USER = { id: "u_demo", name: "Demo User", email: "demo@nutriplan.com", hash: "8a05f6209174257b038bb25e7ae3034bf31bbbbb479883b4df1c2b0cb17fd936" };
function getUsers() {
  var u = store.get("users", []);
  if (!u.some(function (x) { return x.email === DEMO_USER.email; })) { u.push(DEMO_USER); store.set("users", u); }
  return u;
}
function currentUser() {
  var id = store.get("session", null);
  return id ? getUsers().find(function (u) { return u.id === id; }) || null : null;
}
function hashPassword(email, password) {
  if (!window.crypto || !crypto.subtle) return Promise.reject(new Error("Your browser does not support secure hashing. Please use a modern browser."));
  return crypto.subtle.digest("SHA-256", new TextEncoder().encode(email + ":" + password)).then(function (buf) {
    return Array.prototype.map.call(new Uint8Array(buf), function (b) { return ("0" + b.toString(16)).slice(-2); }).join("");
  });
}
var EMAIL_RE = /^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/;
function nextUrl(fallback) {
  var n = new URLSearchParams(location.search).get("next");
  return n && /^[a-z-]+\.html$/.test(n) ? n : fallback;
}
function logout() { store.remove("session"); location.href = "index.html"; }
function $(s, el) { return (el || document).querySelector(s); }
function $$(s, el) { return Array.prototype.slice.call((el || document).querySelectorAll(s)); }
function esc(s) { return String(s).replace(/[&<>"']/g, function (c) { return { "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" }[c]; }); }
function money(n) { return "£" + n.toFixed(2); }
function cap(s) { return s.charAt(0).toUpperCase() + s.slice(1); }
function byId(id) { return RECIPES.find(function (r) { return r.id === id; }); }

RECIPES.forEach(function (r) {
  r.cost = r.ingredients.reduce(function (s, x) { return s + x[4]; }, 0);
  r.total = r.prep + r.cook;
});

function toast(msg) {
  var t = $("#toast");
  if (!t) { t = document.createElement("div"); t.id = "toast"; t.className = "toast"; t.setAttribute("data-testid", "toast"); document.body.appendChild(t); }
  t.textContent = msg; t.classList.add("show");
  clearTimeout(t._timer); t._timer = setTimeout(function () { t.classList.remove("show"); }, 2400);
}

/* ---------- Preferences ---------- */
var DIET_RANK = { vegan: 0, vegetarian: 1, pescatarian: 2, meat: 3 };
var DIET_LIMIT = { vegan: 0, vegetarian: 1, pescatarian: 2, unrestricted: 3 };
var DIET_LABELS = { vegan: ["Vegan", "Vegetarian"], vegetarian: ["Vegetarian"], pescatarian: ["Pescatarian"], meat: ["Contains meat"] };
var DEFAULT_PREFS = { name: "", diet: "unrestricted", allergies: [], disliked: [], cuisines: [], experience: "intermediate", time: 45, budget: 50, people: 1 };

function getPrefs() { return store.get("prefs", null); }
function prefsOrDefault() { return getPrefs() || DEFAULT_PREFS; }

/* ---------- Recommendation engine (rule based) ---------- */
function dietOk(r, diet) { return DIET_RANK[r.type] <= DIET_LIMIT[diet]; }
function isSafe(r, p) {
  // 1. Allergies always come first – a recipe with a declared allergen is never shown.
  if (r.allergens.some(function (a) { return p.allergies.indexOf(a) > -1; })) return false;
  if (!dietOk(r, p.diet)) return false;
  if (p.disliked.some(function (d) { return r.ingredients.some(function (x) { return x[0].toLowerCase().indexOf(d) > -1; }); })) return false;
  return true;
}
function scoreRecipe(r, p, usage) {
  var s = Math.random() * 8;
  if (p.cuisines.indexOf(r.cuisine) > -1) s += 30;
  var diff = { Easy: 0, Medium: 1, Hard: 2 }[r.difficulty];
  var lvl = { beginner: 0, intermediate: 1, advanced: 2 }[p.experience];
  s += diff > lvl ? -20 * (diff - lvl) : 5;
  s += r.total <= p.time ? 10 : -Math.min(25, (r.total - p.time) / 2);
  var perMeal = p.budget / (p.people * 21);
  s += r.cost <= perMeal ? 10 : -Math.min(20, (r.cost - perMeal) * 8);
  s -= (usage[r.id] || 0) * 18; // reduce repetition
  return s;
}
function safeRecipes(p) { return RECIPES.filter(function (r) { return isSafe(r, p); }); }
function pickMeal(meal, p, usage, exclude) {
  var pool = safeRecipes(p).filter(function (r) { return (exclude || []).indexOf(r.id) === -1; });
  var typed = pool.filter(function (r) { return r.meals.indexOf(meal) > -1; });
  if (!typed.length) typed = pool;
  if (!typed.length) return null;
  var best = null, bestScore = -Infinity;
  typed.forEach(function (r) { var sc = scoreRecipe(r, p, usage || {}); if (sc > bestScore) { bestScore = sc; best = r; } });
  return best.id;
}
function generatePlan(p) {
  var usage = {}, prev = {};
  var days = DAYS.map(function () {
    var day = {};
    MEALS.forEach(function (m) {
      var id = pickMeal(m, p, usage, prev[m] ? [prev[m]] : []);
      day[m] = id; prev[m] = id;
      if (id) usage[id] = (usage[id] || 0) + 1;
    });
    return day;
  });
  return { days: days, created: new Date().toISOString() };
}
function planUsage(plan) {
  var u = {};
  plan.days.forEach(function (d) { MEALS.forEach(function (m) { if (d[m]) u[d[m]] = (u[d[m]] || 0) + 1; }); });
  return u;
}
function getPlan() { return store.get("plan", null); }
function ensurePlan() {
  var plan = getPlan();
  if (!plan) { plan = generatePlan(prefsOrDefault()); store.set("plan", plan); }
  return plan;
}
function planCost(plan, people) {
  var t = 0;
  plan.days.forEach(function (d) { MEALS.forEach(function (m) { var r = byId(d[m]); if (r) t += r.cost * people; }); });
  return t;
}

/* ---------- Favourites ---------- */
function getFavs() { return store.get("favs", []); }
function toggleFav(id) {
  var f = getFavs(), i = f.indexOf(id);
  if (i > -1) { f.splice(i, 1); toast("Removed from favourites"); } else { f.push(id); toast("Added to favourites"); }
  store.set("favs", f);
}

/* ---------- Shared UI ---------- */
var NAV = [["index.html", "Home", "home"], ["dashboard.html", "Dashboard", "dashboard"], ["meal-planner.html", "Meal Planner", "planner"],
  ["recipes.html", "Recipes", "recipes"], ["shopping-list.html", "Shopping List", "shopping"], ["profile.html", "Profile", "profile"]];

function renderNav() {
  var page = document.body.getAttribute("data-page");
  var links = NAV.map(function (n) {
    return '<a href="' + n[0] + '" class="nav-link' + (page === n[2] ? " active" : "") + '" data-testid="nav-' + n[2] + '">' + n[1] + "</a>";
  }).join("");
  var user = currentUser();
  var cta = user
    ? '<span class="nav-user small muted" data-testid="nav-user-name">Hi, ' + esc(user.name.split(" ")[0]) + '</span><button class="btn btn-ghost btn-sm" id="logout-btn" data-testid="nav-logout-btn">Log out</button>'
    : '<a href="login.html" class="nav-link' + (page === "login" ? " active" : "") + '" data-testid="nav-login">Log in</a><a href="signup.html" class="btn btn-primary btn-sm" data-testid="nav-signup">Sign up</a>';
  $("#site-header").innerHTML =
    '<div class="container nav-inner"><a href="index.html" class="logo" data-testid="nav-logo"><span class="logo-mark">N</span>NutriPlan</a>' +
    '<button class="nav-toggle" aria-label="Open menu" data-testid="nav-toggle"><span></span><span></span><span></span></button>' +
    '<nav class="nav-links" id="nav-links">' + links + cta + "</nav></div>";
  $(".nav-toggle").addEventListener("click", function () { $("#nav-links").classList.toggle("open"); });
  if (user) $("#logout-btn").addEventListener("click", logout);
  var f = $("#site-footer");
  if (f) f.innerHTML = '<div class="container footer-inner"><div><a href="index.html" class="logo"><span class="logo-mark">N</span>NutriPlan</a>' +
    '<p class="muted small">Personalised weekly meal planning. All prices are estimates for planning purposes only.</p></div>' +
    '<p class="muted small">NutriPlan offers general meal ideas, not medical or dietary advice.</p></div>';
}

function imgTag(r, cls) {
  return '<img class="' + (cls || "") + '" src="' + r.image + '" alt="' + esc(r.name) + '" loading="lazy" onerror="this.onerror=null;this.src=FALLBACK_IMG">';
}
function dietBadges(r) {
  return DIET_LABELS[r.type].map(function (l) { return '<span class="badge badge-diet">' + l + "</span>"; }).join("");
}
function recipeCard(r, opts) {
  opts = opts || {};
  var fav = getFavs().indexOf(r.id) > -1;
  return '<article class="card recipe-card" data-testid="recipe-card-' + r.id + '">' +
    '<div class="card-img">' + imgTag(r) +
    '<button class="fav-btn' + (fav ? " on" : "") + '" data-fav="' + r.id + '" aria-label="Toggle favourite" data-testid="fav-btn-' + r.id + '">' + (fav ? "♥" : "♡") + "</button>" +
    (opts.label ? '<span class="meal-label">' + opts.label + "</span>" : "") + "</div>" +
    '<div class="card-body"><div class="badges"><span class="badge">' + r.cuisine + "</span>" + dietBadges(r) + "</div>" +
    '<h3 class="card-title">' + esc(r.name) + "</h3>" +
    '<div class="meta"><span>⏱ ' + r.total + ' min</span><span>' + r.difficulty + '</span><span class="price" title="Estimated price">est. ' + money(r.cost) + "/serving</span></div>" +
    (opts.extra || "") +
    '<div class="card-actions"><button class="btn btn-outline btn-sm" data-view="' + r.id + '" data-testid="view-recipe-' + r.id + '">View recipe</button>' + (opts.actions || "") + "</div>" +
    "</div></article>";
}

function showRecipe(id) {
  var r = byId(id); if (!r) return;
  var p = getPrefs();
  var warn = p && !isSafe(r, p) ? '<div class="alert alert-warn" data-testid="recipe-warning">This recipe does not match your saved preferences or allergies.</div>' : "";
  var m = $("#modal");
  if (!m) { m = document.createElement("div"); m.id = "modal"; m.className = "modal"; document.body.appendChild(m); }
  m.innerHTML = '<div class="modal-box" role="dialog" aria-modal="true" data-testid="recipe-modal">' +
    '<button class="modal-close" data-close aria-label="Close" data-testid="recipe-modal-close">×</button>' +
    imgTag(r, "modal-img") + '<div class="modal-body">' + warn +
    '<div class="badges"><span class="badge">' + r.cuisine + "</span>" + dietBadges(r) + "</div>" +
    '<h2 data-testid="recipe-modal-title">' + esc(r.name) + "</h2>" +
    '<div class="stat-row"><div><b>' + r.prep + ' min</b><span>Prep</span></div><div><b>' + r.cook + ' min</b><span>Cook</span></div><div><b>' + r.difficulty +
    '</b><span>Difficulty</span></div><div><b>' + money(r.cost) + '</b><span>Est. cost / serving</span></div></div>' +
    '<p class="small"><b>Allergens:</b> ' + (r.allergens.length ? r.allergens.map(cap).join(", ") : "None of the 8 tracked allergens") + "</p>" +
    '<div class="modal-cols"><div><h4>Ingredients <span class="muted small">(per serving)</span></h4><ul class="ing-list">' +
    r.ingredients.map(function (x) { return "<li>" + x[1] + " " + x[2] + " " + esc(x[0]) + "</li>"; }).join("") + "</ul></div>" +
    "<div><h4>Method</h4><ol class=\"steps\">" + r.steps.map(function (s) { return "<li>" + esc(s) + "</li>"; }).join("") + "</ol></div></div>" +
    '<p class="muted small">Prices are estimates based on typical UK supermarket prices.</p></div></div>';
  m.classList.add("open");
}

/* Global click delegation for view / favourite / close */
var rerender = function () {};
document.addEventListener("click", function (e) {
  var v = e.target.closest("[data-view]");
  if (v) { showRecipe(v.getAttribute("data-view")); return; }
  var f = e.target.closest("[data-fav]");
  if (f) { toggleFav(f.getAttribute("data-fav")); rerender(); return; }
  if (e.target.closest("[data-close]") || e.target.id === "modal") $("#modal").classList.remove("open");
});
document.addEventListener("keydown", function (e) { if (e.key === "Escape" && $("#modal")) $("#modal").classList.remove("open"); });

function noProfileBanner() {
  return getPrefs() ? "" : '<div class="alert" data-testid="no-profile-banner">You have not set your preferences yet, so suggestions are general. <a href="onboarding.html">Complete the 2-minute questionnaire</a> for personalised meals.</div>';
}

/* ---------- Preference form (shared by onboarding + profile) ---------- */
function chip(name, value, label, checked, type) {
  return '<label class="chip"><input type="' + (type || "checkbox") + '" name="' + name + '" value="' + value + '"' + (checked ? " checked" : "") +
    ' data-testid="' + name + "-" + value + '"><span>' + label + "</span></label>";
}
function err(f) { return '<p class="field-error" data-err="' + f + '" data-testid="error-' + f + '"></p>'; }
function prefSections(p) {
  p = p || DEFAULT_PREFS;
  return [
    { title: "About you", keys: ["name", "people"], html:
      '<div class="field"><label for="f-name">Your name</label><input id="f-name" name="name" type="text" maxlength="40" value="' + esc(p.name) + '" placeholder="e.g. Asha" data-testid="input-name">' + err("name") + "</div>" +
      '<div class="field"><label for="f-people">Number of people you cook for</label><input id="f-people" name="people" type="number" min="1" max="12" value="' + p.people + '" data-testid="input-people">' + err("people") + "</div>" },
    { title: "Diet & allergies", keys: ["diet"], html:
      '<div class="field"><label>Dietary preference</label><div class="chips">' +
      [["unrestricted", "Unrestricted"], ["vegetarian", "Vegetarian"], ["vegan", "Vegan"], ["pescatarian", "Pescatarian"]].map(function (d) { return chip("diet", d[0], d[1], p.diet === d[0], "radio"); }).join("") +
      "</div>" + err("diet") + "</div>" +
      '<div class="field"><label>Food allergies <span class="muted small">(recipes containing these are always excluded)</span></label><div class="chips">' +
      ALLERGENS.map(function (a) { return chip("allergies", a, cap(a), p.allergies.indexOf(a) > -1); }).join("") + "</div></div>" },
    { title: "Tastes", keys: ["cuisines"], html:
      '<div class="field"><label>Favourite cuisines <span class="muted small">(choose at least one)</span></label><div class="chips">' +
      CUISINES.map(function (c) { return chip("cuisines", c, c, p.cuisines.indexOf(c) > -1); }).join("") + "</div>" + err("cuisines") + "</div>" +
      '<div class="field"><label for="f-disliked">Disliked ingredients <span class="muted small">(comma separated, optional)</span></label><input id="f-disliked" name="disliked" type="text" value="' +
      esc(p.disliked.join(", ")) + '" placeholder="e.g. mushrooms, olives" data-testid="input-disliked"></div>' },
    { title: "Cooking & budget", keys: ["experience", "time", "budget"], html:
      '<div class="field"><label>Cooking experience</label><div class="chips">' +
      [["beginner", "Beginner"], ["intermediate", "Intermediate"], ["advanced", "Advanced"]].map(function (d) { return chip("experience", d[0], d[1], p.experience === d[0], "radio"); }).join("") +
      "</div>" + err("experience") + "</div>" +
      '<div class="field"><label for="f-time">Available cooking time per meal</label><select id="f-time" name="time" data-testid="input-time">' +
      [15, 30, 45, 60, 90].map(function (t) { return '<option value="' + t + '"' + (+p.time === t ? " selected" : "") + ">Up to " + t + " minutes</option>"; }).join("") +
      "</select>" + err("time") + "</div>" +
      '<div class="field"><label for="f-budget">Weekly food budget (£, whole household)</label><input id="f-budget" name="budget" type="number" min="10" max="1000" step="1" value="' + p.budget + '" data-testid="input-budget">' + err("budget") + "</div>" }
  ];
}
function readPrefs(form) {
  var fd = new FormData(form);
  return {
    name: (fd.get("name") || "").toString().trim(),
    people: parseInt(fd.get("people"), 10),
    diet: fd.get("diet") || "",
    allergies: fd.getAll("allergies"),
    cuisines: fd.getAll("cuisines"),
    disliked: (fd.get("disliked") || "").toString().split(",").map(function (s) { return s.trim().toLowerCase(); }).filter(Boolean),
    experience: fd.get("experience") || "",
    time: parseInt(fd.get("time"), 10),
    budget: parseFloat(fd.get("budget"))
  };
}
function validatePrefs(p, keys) {
  var e = {};
  if (keys.indexOf("name") > -1 && (p.name.length < 2 || !/^[\p{L} .'-]+$/u.test(p.name))) e.name = "Please enter your name (at least 2 letters).";
  if (keys.indexOf("people") > -1 && (!(p.people >= 1 && p.people <= 12))) e.people = "Enter a number of people between 1 and 12.";
  if (keys.indexOf("diet") > -1 && !DIET_LIMIT.hasOwnProperty(p.diet)) e.diet = "Please choose a dietary preference.";
  if (keys.indexOf("cuisines") > -1 && !p.cuisines.length) e.cuisines = "Pick at least one favourite cuisine.";
  if (keys.indexOf("experience") > -1 && !p.experience) e.experience = "Please choose your cooking experience.";
  if (keys.indexOf("time") > -1 && !(p.time > 0)) e.time = "Please choose your available time.";
  if (keys.indexOf("budget") > -1 && !(p.budget >= 10 && p.budget <= 1000)) e.budget = "Enter a weekly budget between £10 and £1000.";
  return e;
}
function showErrors(form, errors) {
  $$("[data-err]", form).forEach(function (el) { el.textContent = errors[el.getAttribute("data-err")] || ""; });
  return Object.keys(errors).length === 0;
}
function savePrefs(p) {
  store.set("prefs", p);
  store.set("plan", generatePlan(p)); // fresh plan that respects new preferences
  store.remove("recs");
}

/* ---------- Boot ---------- */
document.addEventListener("DOMContentLoaded", function () {
  var page = document.body.getAttribute("data-page");
  var PROTECTED = { onboarding: "onboarding.html", dashboard: "dashboard.html", planner: "meal-planner.html", shopping: "shopping-list.html", profile: "profile.html" };
  if (PROTECTED[page] && !currentUser()) { location.replace("login.html?next=" + PROTECTED[page]); return; }
  renderNav();
  // Each page loads its own script (e.g. dashboard.js) which defines initPage().
  if (typeof initPage === "function") initPage();
});
