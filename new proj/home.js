/* NutriPlan – Home page (uses shared helpers from app.js) */

function initPage() {
  if (currentUser()) {
    $("#hero-cta").innerHTML = '<a href="dashboard.html" class="btn btn-primary btn-lg" data-testid="hero-dashboard-btn">Go to your dashboard</a>' +
      '<a href="meal-planner.html" class="btn btn-ghost btn-lg" data-testid="hero-planner-btn">View meal plan</a>';
  }
  var picks = RECIPES.filter(function (r, i) { return i % 5 === 0; }).slice(0, 3);
  rerender = function () { $("#home-recipes").innerHTML = picks.map(function (r) { return recipeCard(r); }).join(""); };
  rerender();
}
