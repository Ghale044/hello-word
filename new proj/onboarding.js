/* NutriPlan – Onboarding questionnaire (uses shared helpers from app.js) */

function initPage() {
  var u = currentUser(), sections = prefSections(getPrefs() || Object.assign({}, DEFAULT_PREFS, { name: u ? u.name : "" })), step = 0, form = $("#onboard-form");
  form.innerHTML = sections.map(function (s, i) {
    return '<fieldset class="step' + (i === 0 ? " active" : "") + '" data-step="' + i + '"><legend>' + s.title + "</legend>" + s.html + "</fieldset>";
  }).join("") +
    '<div class="form-nav"><button type="button" class="btn btn-ghost" id="ob-back" data-testid="onboarding-back-btn">Back</button>' +
    '<button type="submit" class="btn btn-primary" id="ob-next" data-testid="onboarding-next-btn">Next</button></div>';
  function show() {
    $$(".step", form).forEach(function (f, i) { f.classList.toggle("active", i === step); });
    $("#ob-back").style.visibility = step ? "visible" : "hidden";
    $("#ob-next").textContent = step === sections.length - 1 ? "Create my plan" : "Next";
    $("#ob-progress-bar").style.width = ((step + 1) / sections.length * 100) + "%";
    $("#ob-step-label").textContent = "Step " + (step + 1) + " of " + sections.length + " · " + sections[step].title;
  }
  $("#ob-back").addEventListener("click", function () { if (step > 0) { step--; show(); } });
  form.addEventListener("submit", function (e) {
    e.preventDefault();
    var p = readPrefs(form);
    if (!showErrors(form, validatePrefs(p, sections[step].keys))) return;
    if (step < sections.length - 1) { step++; show(); window.scrollTo(0, 0); return; }
    savePrefs(p);
    window.location.href = "dashboard.html";
  });
  show();
}
