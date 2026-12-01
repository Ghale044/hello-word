/* NutriPlan – Shopping list (uses shared helpers from app.js) */

function fmtQty(q, u) {
  if (u === "g" && q >= 1000) return (q / 1000).toFixed(2).replace(/\.?0+$/, "") + " kg";
  if (u === "ml" && q >= 1000) return (q / 1000).toFixed(2).replace(/\.?0+$/, "") + " L";
  return (Math.round(q * 100) / 100) + " " + u;
}
function buildShopping(plan, people) {
  var map = {};
  plan.days.forEach(function (d) {
    MEALS.forEach(function (m) {
      var r = byId(d[m]); if (!r) return;
      r.ingredients.forEach(function (x) {
        var key = (x[0] + "|" + x[2]).toLowerCase();
        if (!map[key]) map[key] = { key: key, name: x[0], qty: 0, unit: x[2], cat: x[3], cost: 0 };
        map[key].qty += x[1] * people; map[key].cost += x[4] * people;
      });
    });
  });
  return Object.keys(map).map(function (k) { return map[k]; });
}
function initPage() {
  var p = prefsOrDefault();
  $("#shop-banner").innerHTML = noProfileBanner();
  $("#c-cat").innerHTML = [FV, GR, MF, DE, PS, "Other"].map(function (c) { return "<option>" + c + "</option>"; }).join("");
  rerender = function () {
    var shop = store.get("shop", { checked: {}, custom: [] });
    var items = buildShopping(ensurePlan(), p.people).concat(shop.custom.map(function (c) { return { key: c.key, name: c.name, qty: null, qtyText: c.qty, cat: c.cat, cost: c.cost, custom: true }; }));
    var cats = {}, total = 0, left = 0, done = 0;
    items.forEach(function (it) {
      (cats[it.cat] = cats[it.cat] || []).push(it); total += it.cost;
      if (shop.checked[it.key]) done++; else left += it.cost;
    });
    $("#shop-total").textContent = money(total);
    $("#shop-left").textContent = money(left);
    $("#shop-progress").textContent = done + " / " + items.length + " items";
    $("#shop-bar").style.width = (items.length ? done / items.length * 100 : 0) + "%";
    $("#shop-list").innerHTML = Object.keys(cats).sort().map(function (c) {
      return '<div class="card shop-group" data-testid="shop-group-' + c.replace(/\W+/g, "-").toLowerCase() + '"><h3>' + c + ' <span class="muted small">(' + cats[c].length + ")</span></h3><ul>" +
        cats[c].sort(function (a, b) { return a.name.localeCompare(b.name); }).map(function (it) {
          var id = "it-" + it.key.replace(/\W+/g, "-");
          return '<li class="shop-item' + (shop.checked[it.key] ? " done" : "") + '"><label><input type="checkbox" data-check="' + esc(it.key) + '"' + (shop.checked[it.key] ? " checked" : "") +
            ' data-testid="check-' + id + '"><span class="shop-name">' + esc(it.name) + '</span></label><span class="shop-qty">' + (it.custom ? esc(it.qtyText || "") : fmtQty(it.qty, it.unit)) +
            '</span><span class="price small">est. ' + money(it.cost) + "</span>" +
            (it.custom ? '<button class="link-btn" data-remove="' + esc(it.key) + '" aria-label="Remove" data-testid="remove-' + id + '">×</button>' : "") + "</li>";
        }).join("") + "</ul></div>";
    }).join("") || '<div class="empty">Your list is empty.</div>';
  };
  function update(fn) { var s = store.get("shop", { checked: {}, custom: [] }); fn(s); store.set("shop", s); rerender(); }
  $("#shop-list").addEventListener("change", function (e) {
    var k = e.target.getAttribute("data-check"); if (k === null) return;
    update(function (s) { if (e.target.checked) s.checked[k] = true; else delete s.checked[k]; });
  });
  $("#shop-list").addEventListener("click", function (e) {
    var b = e.target.closest("[data-remove]"); if (!b) return;
    var k = b.getAttribute("data-remove");
    update(function (s) { s.custom = s.custom.filter(function (c) { return c.key !== k; }); delete s.checked[k]; });
    toast("Item removed");
  });
  $("#custom-form").addEventListener("submit", function (e) {
    e.preventDefault();
    var name = $("#c-name").value.trim(), qty = $("#c-qty").value.trim(), cost = parseFloat($("#c-cost").value || "0");
    if (name.length < 2) { $("#custom-error").textContent = "Enter an item name (at least 2 characters)."; return; }
    if (isNaN(cost) || cost < 0 || cost > 500) { $("#custom-error").textContent = "Estimated cost must be between £0 and £500."; return; }
    $("#custom-error").textContent = "";
    update(function (s) { s.custom.push({ key: "custom|" + Date.now(), name: name, qty: qty, cat: $("#c-cat").value, cost: cost }); });
    e.target.reset(); toast("Item added");
  });
  $("#uncheck-btn").addEventListener("click", function () { update(function (s) { s.checked = {}; }); toast("All ticks cleared"); });
  rerender();
}
