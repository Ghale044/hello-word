/* NutriPlan – Weekly meal planner (uses shared helpers from app.js) */

function initPage() {
  var p = prefsOrDefault();
  $("#plan-banner").innerHTML = noProfileBanner();
  rerender = function () {
    var plan = ensurePlan();
    $("#plan-cost").textContent = money(planCost(plan, p.people));
    $("#plan-grid").innerHTML = plan.days.map(function (d, di) {
      return '<div class="card day-card" data-testid="day-card-' + di + '"><h3>' + DAYS[di] + "</h3>" + MEALS.map(function (m) {
        var r = byId(d[m]);
        if (!r) return '<div class="slot empty">No safe recipe</div>';
        return '<div class="slot" data-testid="slot-' + di + "-" + m + '"><div class="slot-img">' + imgTag(r) + '</div><div class="slot-info"><span class="slot-meal">' + cap(m) +
          '</span><b class="slot-name" data-testid="slot-name-' + di + "-" + m + '">' + esc(r.name) + '</b><span class="muted small">⏱ ' + r.total + " min · est. " + money(r.cost) + "</span>" +
          '<div class="slot-actions"><button class="link-btn" data-view="' + r.id + '" data-testid="slot-view-' + di + "-" + m + '">View</button>' +
          '<button class="link-btn" data-replace="' + di + "|" + m + '" data-testid="slot-replace-' + di + "-" + m + '">↻ Replace</button></div></div></div>';
      }).join("") + "</div>";
    }).join("");
    var saved = store.get("savedPlans", []);
    $("#saved-plans").innerHTML = saved.length ? saved.map(function (s, i) {
      return '<li class="saved-item" data-testid="saved-plan-' + i + '"><span><b>' + esc(s.name) + '</b> <span class="muted small">est. ' + money(planCost(s.plan, p.people)) + "</span></span>" +
        '<span><button class="btn btn-outline btn-sm" data-load="' + i + '" data-testid="load-plan-' + i + '">Load</button> <button class="btn btn-ghost btn-sm" data-del="' + i + '" data-testid="delete-plan-' + i + '">Delete</button></span></li>';
    }).join("") : '<li class="muted" data-testid="saved-plans-empty">No saved plans yet.</li>';
  };
  $("#plan-grid").addEventListener("click", function (e) {
    var b = e.target.closest("[data-replace]"); if (!b) return;
    var parts = b.getAttribute("data-replace").split("|"), di = +parts[0], m = parts[1];
    var plan = getPlan(), current = plan.days[di][m];
    var id = pickMeal(m, p, planUsage(plan), [current]);
    if (!id || id === current) { toast("No other suitable recipe available"); return; }
    plan.days[di][m] = id; store.set("plan", plan); rerender();
    toast(DAYS[di] + " " + m + " replaced");
  });
  $("#gen-btn").addEventListener("click", function () { store.set("plan", generatePlan(p)); rerender(); toast("New 7-day plan generated"); });
  $("#save-btn").addEventListener("click", function () {
    var saved = store.get("savedPlans", []);
    saved.unshift({ name: "Plan saved " + new Date().toLocaleString([], { dateStyle: "medium", timeStyle: "short" }), plan: getPlan() });
    store.set("savedPlans", saved.slice(0, 6)); rerender(); toast("Plan saved");
  });
  $("#saved-plans").addEventListener("click", function (e) {
    var saved = store.get("savedPlans", []), l = e.target.closest("[data-load]"), d = e.target.closest("[data-del]");
    if (l) { store.set("plan", saved[+l.getAttribute("data-load")].plan); toast("Plan loaded"); }
    if (d) { saved.splice(+d.getAttribute("data-del"), 1); store.set("savedPlans", saved); toast("Plan deleted"); }
    rerender();
  });
  rerender();
}
