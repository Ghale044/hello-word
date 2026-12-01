/* NutriPlan – Profile (uses shared helpers from app.js) */

function initPage() {
  var form = $("#profile-form"), p = getPrefs();
  if (!p) $("#profile-banner").innerHTML = '<div class="alert" data-testid="profile-new-banner">No preferences saved yet – fill in the form below or use the <a href="onboarding.html">guided questionnaire</a>.</div>';
  var u = currentUser();
  $("#account-info").innerHTML = '<div class="card section-card" data-testid="account-card"><h3 style="margin:0 0 4px">Account</h3><p class="muted small" style="margin:0">Signed in as <b data-testid="account-email">' +
    esc(u.email) + "</b>. Accounts are stored only in this browser.</p></div>";
  var sections = prefSections(p || Object.assign({}, DEFAULT_PREFS, { name: u.name }));
  form.innerHTML = sections.map(function (s) { return '<fieldset class="card section-card"><legend>' + s.title + "</legend>" + s.html + "</fieldset>"; }).join("") +
    '<div class="form-nav"><button type="submit" class="btn btn-primary" data-testid="profile-save-btn">Save preferences</button>' +
    '<button type="button" class="btn btn-ghost" id="reset-btn" data-testid="profile-reset-btn">Reset all data</button></div>';
  var allKeys = [].concat.apply([], sections.map(function (s) { return s.keys; }));
  form.addEventListener("submit", function (e) {
    e.preventDefault();
    var np = readPrefs(form);
    if (!showErrors(form, validatePrefs(np, allKeys))) { toast("Please fix the highlighted fields"); return; }
    savePrefs(np); renderNav(); $("#profile-banner").innerHTML = "";
    toast("Preferences saved – your meal plan has been refreshed");
  });
  $("#reset-btn").addEventListener("click", function () {
    if (!confirm("Delete your preferences, plans, favourites and shopping list from this browser?")) return;
    ["prefs", "plan", "recs", "favs", "shop", "savedPlans", "pantry"].forEach(function (k) { store.remove(k); });
    window.location.href = "onboarding.html";
  });
}
