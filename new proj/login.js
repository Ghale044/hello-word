/* NutriPlan – Log in page (uses shared helpers from app.js) */

function initPage() {
  if (currentUser()) { location.replace(nextUrl("dashboard.html")); return; }
  var form = $("#auth-form"), btn = $("#auth-submit");
  form.addEventListener("submit", function (e) {
    e.preventDefault();
    var email = $("#a-email").value.trim().toLowerCase(), pw = $("#a-password").value, errs = {};
    if (!EMAIL_RE.test(email)) errs.email = "Please enter a valid email address.";
    if (!pw) errs.password = "Please enter your password.";
    $("#auth-error").textContent = "";
    if (!showErrors(form, errs)) return;
    btn.disabled = true;
    hashPassword(email, pw).then(function (hash) {
      var found = getUsers().find(function (u) { return u.email === email && u.hash === hash; });
      if (!found) { $("#auth-error").textContent = "Incorrect email or password."; btn.disabled = false; return; }
      store.set("session", found.id);
      location.href = store.get("prefs", null) ? nextUrl("dashboard.html") : "onboarding.html";
    }).catch(function (er) { $("#auth-error").textContent = er.message; btn.disabled = false; });
  });
}
