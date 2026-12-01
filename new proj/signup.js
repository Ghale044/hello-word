/* NutriPlan – Sign up page (uses shared helpers from app.js) */

function initPage() {
  if (currentUser()) { location.replace("dashboard.html"); return; }
  var form = $("#auth-form"), btn = $("#auth-submit");
  form.addEventListener("submit", function (e) {
    e.preventDefault();
    var name = $("#a-name").value.trim(), email = $("#a-email").value.trim().toLowerCase(), pw = $("#a-password").value, errs = {};
    if (name.length < 2 || !/^[\p{L} .'-]+$/u.test(name)) errs.name = "Please enter your name (at least 2 letters).";
    if (!EMAIL_RE.test(email)) errs.email = "Please enter a valid email address.";
    else if (getUsers().some(function (u) { return u.email === email; })) errs.email = "An account with this email already exists. Try logging in.";
    if (pw.length < 8 || !/[A-Za-z]/.test(pw) || !/\d/.test(pw)) errs.password = "Use at least 8 characters with a letter and a number.";
    if ($("#a-confirm").value !== pw) errs.confirm = "Passwords do not match.";
    $("#auth-error").textContent = "";
    if (!showErrors(form, errs)) return;
    btn.disabled = true;
    hashPassword(email, pw).then(function (hash) {
      var users = getUsers(), user = { id: "u_" + Date.now().toString(36), name: name, email: email, hash: hash };
      users.push(user); store.set("users", users); store.set("session", user.id);
      location.href = "onboarding.html";
    }).catch(function (er) { $("#auth-error").textContent = er.message; btn.disabled = false; });
  });
}
