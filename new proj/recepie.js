/* NutriPlan – Recipe library + ingredient finder (uses shared helpers from app.js) */

var STAPLES = ["salt", "water", "vegetable oil", "olive oil", "black pepper"];
function initPage() {
  var p = getPrefs();
  $("#f-cuisine").innerHTML = '<option value="">All cuisines</option>' + CUISINES.map(function (c) { return "<option>" + c + "</option>"; }).join("");
  if (p) { $("#f-diet").value = p.diet; } else { $("#safe-wrap").style.display = "none"; }
  rerender = function () {
    var q = $("#f-search").value.trim().toLowerCase(), c = $("#f-cuisine").value, d = $("#f-diet").value, m = $("#f-meal").value, safe = p && $("#f-safe").checked;
    var list = RECIPES.filter(function (r) {
      if (q && r.name.toLowerCase().indexOf(q) === -1 && !r.ingredients.some(function (x) { return x[0].indexOf(q) > -1; })) return false;
      if (c && r.cuisine !== c) return false;
      if (d && !dietOk(r, d)) return false;
      if (m && r.meals.indexOf(m) === -1) return false;
      if (safe && !isSafe(r, p)) return false;
      return true;
    });
    $("#recipe-count").textContent = list.length + " recipe" + (list.length === 1 ? "" : "s");
    $("#recipe-grid").innerHTML = list.length ? list.map(function (r) { return recipeCard(r); }).join("") : '<div class="empty" data-testid="recipes-empty">No recipes match these filters.</div>';
    renderFinder();
  };
  ["#f-search", "#f-cuisine", "#f-diet", "#f-meal", "#f-safe"].forEach(function (s) { $(s).addEventListener("input", rerender); });
  $("#f-reset").addEventListener("click", function () { $("#f-search").value = ""; $("#f-cuisine").value = ""; $("#f-diet").value = ""; $("#f-meal").value = ""; rerender(); });

  var have = store.get("pantry", []);
  function renderFinder() {
    $("#pantry-chips").innerHTML = have.map(function (h, i) { return '<span class="tag">' + esc(h) + ' <button data-rm="' + i + '" aria-label="Remove" data-testid="pantry-remove-' + i + '">×</button></span>'; }).join("");
    if (!have.length) { $("#finder-results").innerHTML = '<p class="muted" data-testid="finder-empty">Add a few ingredients you already have to see matching recipes.</p>'; return; }
    var pool = p ? safeRecipes(p) : RECIPES;
    var results = pool.map(function (r) {
      var needed = r.ingredients.map(function (x) { return x[0]; }).filter(function (n) { return STAPLES.indexOf(n) === -1; });
      var matched = needed.filter(function (n) { return have.some(function (h) { return n.indexOf(h) > -1 || h.indexOf(n) > -1; }); });
      return { r: r, matched: matched, missing: needed.filter(function (n) { return matched.indexOf(n) === -1; }) };
    }).filter(function (x) { return x.matched.length; })
      .sort(function (a, b) { return a.missing.length - b.missing.length || b.matched.length - a.matched.length; }).slice(0, 6);
    $("#finder-results").innerHTML = results.length ? '<div class="grid grid-3">' + results.map(function (x) {
      return recipeCard(x.r, { extra: '<p class="small match"><b>' + x.matched.length + " matched</b> · " + (x.missing.length ? x.missing.length + " more needed: " + esc(x.missing.join(", ")) : "you have everything!") + "</p>" });
    }).join("") + "</div>" : '<p class="muted" data-testid="finder-none">No recipes use those ingredients yet. Try something like rice, eggs or tomato.</p>';
  }
  $("#finder-form").addEventListener("submit", function (e) {
    e.preventDefault();
    var input = $("#finder-input"), vals = input.value.split(",").map(function (s) { return s.trim().toLowerCase(); }).filter(Boolean);
    if (!vals.length) { $("#finder-error").textContent = "Type at least one ingredient."; return; }
    $("#finder-error").textContent = "";
    vals.forEach(function (v) { if (have.indexOf(v) === -1) have.push(v); });
    input.value = ""; store.set("pantry", have); renderFinder();
  });
  $("#pantry-chips").addEventListener("click", function (e) { var b = e.target.closest("[data-rm]"); if (b) { have.splice(+b.getAttribute("data-rm"), 1); store.set("pantry", have); renderFinder(); } });
  $("#finder-clear").addEventListener("click", function () { have = []; store.set("pantry", have); renderFinder(); });
  rerender();
}
