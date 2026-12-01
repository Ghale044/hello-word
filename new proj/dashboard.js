/* NutriPlan – Dashboard (uses shared helpers from app.js) */

function getRecs(p, force) {
  var recs = store.get("recs", null);
  if (!recs || force) {
    var old = recs || {}, usage = {};
    recs = {};
    MEALS.forEach(function (m) { var id = pickMeal(m, p, usage, old[m] ? [old[m]] : []); recs[m] = id; if (id) usage[id] = 1; });
    store.set("recs", recs);
  }
  return recs;
}

function initPage() {
  var p = prefsOrDefault(), saved = getPrefs();
  $("#dash-welcome").textContent = saved ? "Welcome back, " + saved.name + "!" : "Welcome to NutriPlan!";
  $("#dash-sub").innerHTML = saved ? "Here are today’s meals picked for your " + (saved.diet === "unrestricted" ? "" : saved.diet + " ") + "preferences." : "Showing general suggestions.";
  $("#dash-banner").innerHTML = noProfileBanner();
  rerender = function () {
    var plan = ensurePlan(), recs = getRecs(p);
    $("#dash-stats").innerHTML =
      stat("Cooking for", p.people + (p.people > 1 ? " people" : " person"), "stat-people") +
      stat("Weekly budget", money(p.budget), "stat-budget") +
      stat("Plan est. cost", money(planCost(plan, p.people)), "stat-plan-cost") +
      stat("Safe recipes", safeRecipes(p).length + " / " + RECIPES.length, "stat-safe");
    $("#dash-recs").innerHTML = MEALS.map(function (m) {
      var r = byId(recs[m]);
      return r ? recipeCard(r, { label: cap(m) }) : '<div class="card empty">No safe ' + m + " recipe found.</div>";
    }).join("");
    var favs = getFavs().map(byId).filter(Boolean);
    $("#dash-favs").innerHTML = favs.length ? favs.map(function (r) { return recipeCard(r); }).join("") :
      '<div class="empty" data-testid="favs-empty">No favourites yet. Tap ♡ on any recipe to save it here.</div>';
    $("#dash-week").innerHTML = '<table class="week-table" data-testid="week-overview"><thead><tr><th>Day</th>' + MEALS.map(function (m) { return "<th>" + cap(m) + "</th>"; }).join("") +
      "</tr></thead><tbody>" + plan.days.map(function (d, i) {
        return "<tr><td><b>" + DAYS[i].slice(0, 3) + "</b></td>" + MEALS.map(function (m) {
          var r = byId(d[m]); return "<td>" + (r ? '<button class="link-btn" data-view="' + r.id + '">' + esc(r.name) + "</button>" : "—") + "</td>";
        }).join("") + "</tr>";
      }).join("") + "</tbody></table>";
  };
  $("#regen-btn").addEventListener("click", function () { getRecs(p, true); rerender(); toast("New recommendations ready"); });
  rerender();
}
function stat(label, value, id) { return '<div class="card stat" data-testid="' + id + '"><span class="muted small">' + label + "</span><b>" + value + "</b></div>"; }
