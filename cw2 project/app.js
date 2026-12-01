// UI layer: shared chrome, recipe cards/modal, and one render function per page.
const $=(s,e=document)=>e.querySelector(s),$$=(s,e=document)=>[...e.querySelectorAll(s)];
const app=$('#app'),page=document.body.dataset.page,P={};
let acts={},rerender=()=>{};
const LEVEL=['','Easy','Medium','Hard'],ALAB={treenuts:'Tree nuts'};
const alab=a=>ALAB[a]||a[0].toUpperCase()+a.slice(1);
const money=n=>'£'+n.toFixed(2);

function toast(m){let t=$('.toast');if(!t){t=document.createElement('div');t.className='toast';t.setAttribute('role','status');document.body.append(t)}
 t.textContent=m;t.classList.add('on');clearTimeout(t.h);t.h=setTimeout(()=>t.classList.remove('on'),3200)}
function empty(h,msg,href,btn){return`<section class="wrap narrow center"><h1>${h}</h1><p class="mute">${msg}</p><a class="btn" href="${href}">${btn}</a></section>`}
function need(){const p=getProfile();if(!p)app.innerHTML=empty('Set up your profile first','NutriPlan needs a few answers about your tastes and allergies to personalise anything.','onboarding.html','Start planning');return p}

// ---- navigation + footer ----
function chrome(){const L=[['index.html','Home'],['index.html#features','Features'],['recipes.html','Recipes'],['meal-planner.html','Meal Planner'],['shopping-list.html','Shopping List'],['index.html#about','About']],has=!!getProfile();
 $('#nav').innerHTML=`<div class="wrap navbar"><a class="logo" href="index.html">🥗 NutriPlan</a><button class="burger" aria-label="Menu" aria-expanded="false">Menu</button>
 <nav>${L.map(([h,t])=>`<a href="${h}" ${h.startsWith(page)?'aria-current="page"':''}>${t}</a>`).join('')}<a class="btn sm" href="${has?'dashboard.html':'onboarding.html'}">${has?'My dashboard':'Get started'}</a>${has?'<a href="profile.html">Profile</a>':''}</nav></div>`;
 $('.burger').onclick=e=>{const o=$('#nav nav').classList.toggle('open');e.target.setAttribute('aria-expanded',o)};
 $('#foot').innerHTML=`<div class="wrap"><div class="row between"><strong>🥗 NutriPlan · Eat Better. Your Way.</strong><span>${[['recipes.html','Recipes'],['meal-planner.html','Planner'],['shopping-list.html','Shopping'],['profile.html','Profile']].map(([h,t])=>`<a href="${h}">${t}</a>`).join(' · ')}</span></div>
 <p class="small">NutriPlan is an educational meal organisation tool, not a medical nutrition service. Recipes and prices are sample data. Always check ingredient labels and cross-contamination; if you have a serious allergy or medical dietary need, consult a qualified professional. Data is saved in this browser only (localStorage) and is not a secure account.</p></div>`}

// ---- recipe card + modal ----
function card(r,extra=''){const f=favs().includes(r.id);
 return`<article class="card"><div class="pic" aria-hidden="true">${r.emoji}</div><div class="cb"><h3>${r.name}</h3><p class="mute">${r.cuisine} · ${r.prep+r.cook} min · ${LEVEL[r.diff]} · ${money(r.cost)}/serving</p>
 <p><span class="tag">${DIETL[r.diet]}</span>${r.allergens.length?`<span class="tag warn">Contains: ${r.allergens.map(alab).join(', ')}</span>`:'<span class="tag">No listed allergens</span>'}</p>${extra}
 <div class="row"><button class="btn sm" data-act="view" data-v="${r.id}">View recipe</button><button class="btn sm ghost" data-act="fav" data-v="${r.id}" data-fav="${r.id}">${f?'♥ Saved':'♡ Save'}</button></div></div></article>`}
function openRecipe(id){const r=byId[id];if(!r)return;const m=document.createElement('div');m.className='modal';m.dataset.act='close';
 m.innerHTML=`<div class="box" role="dialog" aria-modal="true" aria-label="${r.name}"><button class="x" data-act="close" aria-label="Close">×</button><div class="pic big">${r.emoji}</div><h2>${r.name}</h2>
 <p class="mute">${r.cuisine} · Prep ${r.prep} min · Cook ${r.cook} min · ${LEVEL[r.diff]} · Per serving ${money(r.cost)} (sample estimate)</p>
 <p><span class="tag">${DIETL[r.diet]}</span>${r.allergens.map(a=>`<span class="tag warn">${alab(a)}</span>`).join('')}</p>
 <h3>Ingredients <span class="mute small">(1 serving)</span></h3><ul>${r.ings.map(i=>`<li>${i.qty.replace(/(\d)([a-z])/,'$1 $2')} ${i.name}</li>`).join('')}</ul>
 <h3>Method</h3><ol>${r.steps.map(s=>`<li>${s}</li>`).join('')}</ol>
 <p class="small mute">Sample data. Allergens are based on listed ingredients only: check packaging and cross-contamination before eating.</p></div>`;
 document.body.append(m);$('.x',m).focus()}
function toggleFav(id){let f=favs();f=f.includes(id)?f.filter(x=>x!==id):[...f,id];store.set('favs',f);
 $$(`[data-fav="${id}"]`).forEach(b=>b.textContent=f.includes(id)?'♥ Saved':'♡ Save');rerender()}
document.addEventListener('click',e=>{const t=e.target.closest('[data-act]');if(!t)return;const a=t.dataset.act,v=t.dataset.v;
 if(a==='close'){if(e.target===t)t.closest('.modal').remove();return}
 if(a==='view')return openRecipe(+v);if(a==='fav')return toggleFav(+v);acts[a]&&acts[a](v,t)});
document.addEventListener('keydown',e=>{if(e.key==='Escape')$('.modal')?.remove()});

// ---- questionnaire definition (shared by onboarding + profile) ----
const radio=(k,l,o,def)=>({k,l,type:'radio',o,def}),check=(k,l,o,def)=>({k,l,type:'check',o,def});
const entries=o=>Object.entries(o);
const STEPS=[
 {t:'About you',f:[{k:'name',l:'Preferred display name',type:'text',ph:'e.g. Sam'},{k:'people',l:'Number of people eating',type:'number',min:1,max:12,def:1},
  radio('lifestyle','Lifestyle and cooking schedule',[['student','Student with a flexible schedule'],['busy','Busy professional'],['family','Family or shared household'],['relaxed','Plenty of time to cook']],'student')]},
 {t:'Dietary preference',f:[radio('diet','Which best describes how you eat?',[['none','No preference'],['vegetarian','Vegetarian'],['vegan','Vegan'],['pescatarian','Pescatarian']],'none')]},
 {t:'Allergies and intolerances',f:[check('allergies','Select all that apply. These are always excluded.',['peanuts','treenuts','milk','eggs','soy','wheat','fish','shellfish'].map(a=>[a,alab(a)]),[]),
  {k:'otherAllergies',l:'Other allergies (separate with commas)',type:'text',ph:'e.g. sesame, mustard'}]},
 {t:'Favourite cuisines',f:[check('cuisines','Choose any',['Nepali','Indian','British','Italian','Chinese','Mediterranean'].map(x=>[x,x]),[])]},
 {t:'Cooking experience',f:[radio('exp','How confident are you in the kitchen?',[['beginner','Beginner'],['intermediate','Intermediate'],['advanced','Advanced']],'intermediate')]},
 {t:'Available cooking time',f:[radio('time','Time for a typical meal (prep + cooking)',entries(TLAB),'30')]},
 {t:'Weekly food budget',f:[radio('budget','Budget for the whole household',entries(BLAB),'50')]},
 {t:'Food preferences',f:[{k:'fav',l:'Favourite ingredients (commas)',type:'text',ph:'e.g. potato, chickpeas'},{k:'dislike',l:'Disliked ingredients, which will be excluded (commas)',type:'text',ph:'e.g. mushrooms'},
  check('mealTypes','Meals to plan',entries(MEALS),['b','l','d','s']),check('equipment','Cooking equipment',[['hob','Hob'],['oven','Oven'],['microwave','Microwave'],['steamer','Steamer']],['hob','oven']),
  {k:'pantry',l:'Ingredients already at home (optional, commas)',type:'text',ph:'e.g. rice, onion'}]}];
function fld(f,p){const v=p[f.k]??f.def;let h=`<fieldset class="fs"><legend>${f.l}</legend>`;
 if(f.type==='radio')h+=f.o.map(([a,b])=>`<label class="opt"><input type="radio" name="${f.k}" value="${a}" ${v==a?'checked':''}> ${b}</label>`).join('');
 else if(f.type==='check')h+=f.o.map(([a,b])=>`<label class="opt"><input type="checkbox" name="${f.k}" value="${a}" ${(v||[]).includes(a)?'checked':''}> ${b}</label>`).join('');
 else h+=`<input class="inp" name="${f.k}" type="${f.type}" value="${esc(v)}" ${f.min?`min="${f.min}" max="${f.max}"`:''} placeholder="${f.ph||''}" maxlength="80" aria-label="${f.l}">`;
 return h+'</fieldset>'}
function read(f,form){if(f.type==='radio')return form.querySelector(`[name=${f.k}]:checked`)?.value;
 if(f.type==='check')return $$(`[name=${f.k}]:checked`,form).map(x=>x.value);const v=form.elements[f.k].value.trim();return f.type==='number'?parseInt(v,10):v}
function collect(fields,form){const out={},errs=[];
 fields.forEach(f=>{const v=read(f,form);out[f.k]=v;
  if(f.k==='name'&&!v)errs.push('Please enter a display name.');
  else if(f.k==='people'&&!(v>=1&&v<=12))errs.push('Number of people must be between 1 and 12.');
  else if(f.type==='radio'&&!v)errs.push('Please choose an option.');
  else if(f.k==='mealTypes'&&!v.length)errs.push('Choose at least one meal to plan.')});
 return{out,errs}}

// ---- pages ----
P.index=()=>{const feat=[['🎯','Personalised first','Every suggestion starts from your diet, cuisines, time and budget.'],['🛡️','Allergy-first rules','Declared allergens and dislikes are always excluded, whatever the budget.'],['📅','Weekly planner','Seven days of meals with no needless repeats. Swap any meal in one click.'],['🛒','Smart shopping list','Ingredients combined, grouped by aisle and scaled to your household.'],['🥕','Use what you have','Enter what is in your fridge and see what needs the fewest extras.'],['💷','Budget aware','See estimated costs per meal and for the whole week.']];
 app.innerHTML=`<section class="hero"><div class="wrap two"><div><h1>Eat Better. Your Way.</h1><p class="lead">NutriPlan builds meal plans around you: your allergies, favourite cuisines, cooking confidence, time and weekly budget. No generic diets.</p>
 <div class="row"><a class="btn big" href="onboarding.html">Start Planning</a><a class="btn ghost big" href="recipes.html">Browse recipes</a></div></div>
 <div class="tiles" aria-hidden="true">${[14,20,27,29].map(i=>`<div>${byId[i].emoji}<span>${byId[i].name}</span></div>`).join('')}</div></div></section>
 <section class="wrap sec" id="features"><h2>Features</h2><div class="grid">${feat.map(([i,t,d])=>`<div class="panel"><div class="ico">${i}</div><h3>${t}</h3><p class="mute">${d}</p></div>`).join('')}</div></section>
 <section class="band"><div class="wrap"><h2>How it works</h2><ol class="steps"><li><strong>Tell us about you.</strong> A short eight-step questionnaire.</li><li><strong>Get your recommendations.</strong> Rule-based and transparent.</li><li><strong>Plan your week.</strong> Generate, swap and save.</li><li><strong>Shop smart.</strong> One combined list with an estimated cost.</li></ol></div></section>
 <section class="wrap sec"><h2>Featured recipes</h2><div class="grid">${[14,20,21,27].map(i=>card(byId[i])).join('')}</div></section>
 <section class="band"><div class="wrap"><h2>Why choose NutriPlan</h2><div class="grid"><div><h3>Built for students</h3><p class="mute">Affordable UK ingredients and quick, beginner-friendly meals.</p></div><div><h3>International tastes</h3><p class="mute">Nepali, Indian, British, Italian, Chinese and Mediterranean dishes.</p></div><div><h3>Less waste</h3><p class="mute">Plans reuse ingredients across the week.</p></div><div><h3>Private by design</h3><p class="mute">Everything stays in your browser.</p></div></div></div></section>
 <section class="wrap sec narrow" id="about"><h2>About</h2><p>NutriPlan is an educational meal organisation tool. It does not give medical advice, calorie targets or diets for medical conditions. Recipe details and prices are sample data to verify before relying on them, and listed allergens cannot account for cross-contamination or changing product labels.</p></section>`};

P.onboarding=()=>{let step=0,draft=getProfile()||{allergies:[],cuisines:[]};
 const show=()=>{const s=STEPS[step];app.innerHTML=`<section class="wrap narrow"><div class="prog" role="progressbar" aria-valuemin="1" aria-valuemax="${STEPS.length}" aria-valuenow="${step+1}"><div style="width:${(step+1)/STEPS.length*100}%"></div></div>
  <p class="mute">Step ${step+1} of ${STEPS.length}</p><h1>${s.t}</h1><form id="f" novalidate>${s.f.map(f=>fld(f,draft)).join('')}<p class="err" id="err" role="alert"></p>
  <div class="row">${step?'<button type="button" class="btn ghost" id="back">Back</button>':''}<button class="btn">${step==STEPS.length-1?'Finish':'Continue'}</button></div></form></section>`;
  $('#back')&&($('#back').onclick=()=>{Object.assign(draft,collect(s.f,$('#f')).out);step--;show()});
  $('#f').onsubmit=e=>{e.preventDefault();const{out,errs}=collect(s.f,e.target);if(errs.length){$('#err').textContent=errs[0];return}
   Object.assign(draft,out);if(step<STEPS.length-1){step++;show();window.scrollTo(0,0);return}
   if(store.set('profile',draft)){store.set('seed',Date.now());store.set('welcome',1);location.href='dashboard.html'}}};
 show()};

P.dashboard=()=>{const p=need();if(!p)return;rerender=P.dashboard;const rnd=mulberry32(store.get('seed',1)),w=store.get('welcome',0);store.set('welcome',0);
 const sec=p.mealTypes.map(m=>{const{list,relaxed}=rank(p,m,rnd);return`<section><h3>${MEALS[m]}</h3>${!list.length?'<p class="note">No recipes match your allergies and diet for this meal. <a href="profile.html">Adjust your preferences</a>.</p>':(relaxed?'<p class="note">Nothing fits your time limit, so these are the quickest suitable options.</p>':'')+`<div class="grid">${list.slice(0,2).map(x=>card(x.r)).join('')}</div>`}</section>`}).join('');
 const plan=validPlan(store.get('plan',null)),L=store.get('list',{items:[]}),left=(L.items||[]).filter(i=>!i.done).length,fv=favs().map(i=>byId[i]).filter(Boolean);
 app.innerHTML=`<section class="wrap sec"><h1>Welcome${w?'':' back'}, ${esc(p.name)}</h1>${w?'<p class="note">Your profile is saved. Recommendations below follow your preferences.</p>':''}
 <div class="chips"><span>Diet: ${esc(p.diet)}</span><span>${p.people} ${p.people>1?'people':'person'}</span><span>${esc(p.exp)}</span><span>${TLAB[p.time]}</span><span>${BLAB[p.budget]}/week</span>${p.cuisines.map(c=>`<span>${c}</span>`).join('')}${p.allergies.length?`<span class="warn">Avoiding: ${p.allergies.map(alab).join(', ')}</span>`:''}<a href="profile.html">Edit</a></div>
 <div class="row between"><h2>Today's recommendations</h2><button class="btn" data-act="regen">Generate New Recommendations</button></div>${sec}
 <h2>This week</h2>${plan?`<div class="scroll"><table class="tbl"><tr><th></th>${p.mealTypes.map(m=>`<th>${MEALS[m]}</th>`).join('')}</tr>${DAYS.map(d=>`<tr><th>${d}</th>${p.mealTypes.map(m=>`<td>${byId[plan.days[d]?.[m]]?.name||'-'}</td>`).join('')}</tr>`).join('')}</table></div><p><a href="meal-planner.html">Open planner</a></p>`:'<p class="mute">No weekly plan yet.</p><a class="btn ghost" href="meal-planner.html">Generate weekly plan</a>'}
 <h2>Favourites</h2>${fv.length?`<div class="grid">${fv.slice(0,4).map(r=>card(r)).join('')}</div>`:'<p class="mute">Save recipes with the heart button and they will appear here.</p>'}
 <h2>Shopping list</h2><p>${plan?`${left} item${left==1?'':'s'} still to buy. `:'Create a meal plan to build your list. '}<a class="btn sm" href="shopping-list.html">Open shopping list</a></p></section>`;
 acts.regen=()=>{store.set('seed',Date.now());P.dashboard();toast('New recommendations ready')}};

P['meal-planner']=()=>{const p=need();if(!p)return;let plan=validPlan(store.get('plan',null));
 if(!plan)plan=genPlan(p,mulberry32(Date.now()));else if(fixPlan(p,plan,mulberry32(Date.now())))toast('Some meals were changed to match your current preferences.');
 store.set('plan',plan);
 const draw=()=>{rerender=draw;const cost=planCost(p,plan),bud=BUDGET[p.budget]||70,saved=store.get('saved',[]);
  app.innerHTML=`<section class="wrap sec"><div class="row between"><h1>Weekly meal planner</h1><div class="row"><button class="btn" data-act="gen">Generate new week</button><button class="btn ghost" data-act="save">Save this plan</button></div></div>
  <p class="note">Estimated cost for ${p.people} ${p.people>1?'people':'person'}: <strong>${money(cost)}</strong> against your budget of ${BLAB[p.budget]}${p.budget!=='101'&&cost>bud?'. This plan is over budget: try replacing pricier meals.':'.'} Prices are sample estimates.</p>
  <div class="days">${DAYS.map(d=>`<div class="panel"><h3>${d}</h3>${p.mealTypes.map(m=>{const r=byId[plan.days[d][m]];return`<div class="slot"><span class="mute small">${MEALS[m]}${m==='s'?' (optional)':''}</span>${r?`<button class="link" data-act="view" data-v="${r.id}">${r.emoji} ${r.name}</button><span class="small mute">${r.prep+r.cook} min · ${money(r.cost*p.people)}</span>`:'<span class="small">No suitable recipe for your settings</span>'}<button class="btn sm ghost" data-act="rep" data-v="${d}|${m}">Replace</button></div>`}).join('')}</div>`).join('')}</div>
  <h2>Saved plans</h2>${saved.length?saved.map((s,i)=>`<div class="row"><span>${esc(s.name)}</span><button class="btn sm ghost" data-act="load" data-v="${i}">Load</button><button class="btn sm ghost" data-act="del" data-v="${i}">Delete</button></div>`).join(''):'<p class="mute">Nothing saved yet.</p>'}
  <p class="small mute">Check ingredient labels, as allergen information here is based on listed ingredients only.</p></section>`};
 acts.gen=()=>{plan=genPlan(p,mulberry32(Date.now()));store.set('plan',plan);draw();toast('New weekly plan generated')};
 acts.rep=v=>{const[d,m]=v.split('|');if(replaceMeal(p,plan,d,m,mulberry32(Date.now()))){store.set('plan',plan);draw();toast(`${d} ${MEALS[m].toLowerCase()} replaced`)}else toast('No other suitable recipe for that meal.')};
 acts.save=()=>{const s=store.get('saved',[]);s.unshift({name:'Plan saved '+new Date().toLocaleString('en-GB'),plan:JSON.parse(JSON.stringify(plan))});store.set('saved',s.slice(0,10));draw();toast('Plan saved')};
 acts.load=i=>{const s=store.get('saved',[])[i];if(!validPlan(s?.plan))return;plan=s.plan;plan.made=Date.now();fixPlan(p,plan,mulberry32(1));store.set('plan',plan);draw();toast('Plan loaded')};
 acts.del=i=>{const s=store.get('saved',[]);s.splice(i,1);store.set('saved',s);draw()};draw()};

P.recipes=()=>{const p=getProfile();rerender=()=>{};const opt=(a,l)=>`<option value="${a}">${l}</option>`;
 app.innerHTML=`<section class="wrap sec"><h1>Recipe library</h1><p class="note">All ${RECIPES.length} recipes are sample data. Verify ingredients, allergens and prices before relying on them.</p>
 <div class="filters"><input class="inp" id="q" placeholder="Search recipes or ingredients" aria-label="Search"><select class="inp" id="cu" aria-label="Cuisine">${opt('','All cuisines')}${['Nepali','Indian','British','Italian','Chinese','Mediterranean'].map(c=>opt(c,c)).join('')}</select>
 <select class="inp" id="di" aria-label="Diet">${opt('','Any diet')}${opt(1,'Vegetarian or vegan')}${opt(0,'Vegan only')}</select><select class="inp" id="ti" aria-label="Time">${opt('','Any time')}${opt(15,'Up to 15 min')}${opt(30,'Up to 30 min')}${opt(45,'Up to 45 min')}</select>
 <select class="inp" id="df" aria-label="Difficulty">${opt('','Any difficulty')}${opt(1,'Easy')}${opt(2,'Up to medium')}</select><select class="inp" id="bu" aria-label="Budget">${opt('','Any cost')}${opt(1,'Up to £1 / serving')}${opt(1.5,'Up to £1.50')}${opt(2,'Up to £2')}</select>
 <input class="inp" id="have" placeholder="Ingredients I have (commas) to find meals needing fewest extras" aria-label="Ingredients I have">${p?'<label class="opt"><input type="checkbox" id="sf" checked> Only show recipes that suit my profile</label>':''}</div>
 <p id="count" class="mute" aria-live="polite"></p><div id="res" class="grid"></div></section>`;
 const run=()=>{const q=$('#q').value.toLowerCase().trim(),cu=$('#cu').value,di=$('#di').value,ti=+$('#ti').value,df=+$('#df').value,bu=+$('#bu').value,have=words($('#have').value),sf=$('#sf')?.checked;
  let rs=RECIPES.filter(r=>(!q||(r.name+' '+r.cuisine+' '+r.ings.map(i=>i.name).join(' ')).toLowerCase().includes(q))&&(!cu||r.cuisine===cu)&&(di===''||DIET_RANK[r.diet]<=+di)&&(!ti||r.prep+r.cook<=ti)&&(!df||r.diff<=df)&&(!bu||r.cost<=bu)&&(!sf||safe(r,p)));
  const info={};rs.forEach(r=>{const miss=r.ings.filter(i=>!have.some(h=>i.name.toLowerCase().includes(h)));info[r.id]=miss});
  if(have.length){rs=rs.filter(r=>info[r.id].length<r.ings.length).sort((a,b)=>info[a.id].length-info[b.id].length)}
  $('#count').textContent=`${rs.length} recipe${rs.length==1?'':'s'} found`;
  $('#res').innerHTML=rs.length?rs.map(r=>card(r,have.length?`<p class="small">${info[r.id].length?`Still need: ${info[r.id].map(i=>i.name).join(', ')}`:'You have everything!'}</p>`:'')).join(''):'<p class="note">No recipes match these filters. Try removing a filter or ingredient.</p>'};
 $$('.filters input,.filters select').forEach(e=>e.oninput=run);rerender=()=>{};run()};

P['shopping-list']=()=>{const p=need();if(!p)return;let plan=validPlan(store.get('plan',null));
 if(!plan){app.innerHTML=empty('Create a meal plan first','Your shopping list is built from your weekly plan.','meal-planner.html','Open meal planner');return}
 if(fixPlan(p,plan,mulberry32(Date.now())))store.set('plan',plan);
 let L=store.get('list',{items:[],removed:[]});if(!Array.isArray(L.items))L={items:[],removed:[]};
 if(L.stamp!==[plan.made,p.people,p.mealTypes.join('')].join('|')){L=buildList(p,plan,L);store.set('list',L)}
 const save=()=>{store.set('list',L);draw()};
 const draw=()=>{app.innerHTML=`<section class="wrap sec narrow"><h1>Shopping list</h1><p class="note">Built from your current weekly plan for ${p.people} ${p.people>1?'people':'person'}. Estimated plan cost: <strong>${money(planCost(p,plan))}</strong> (sample prices; custom items are not priced).</p>
  ${Object.entries(CATS).map(([c,n])=>{const it=L.items.filter(i=>i.cat===c);return it.length?`<h3>${n}</h3><ul class="list">${it.map(i=>`<li class="${i.done?'done':''}"><label><input type="checkbox" data-act="chk" data-v="${esc(i.key)}" ${i.done?'checked':''}> ${esc(i.name)} <span class="mute">${esc(i.q)}</span></label><button class="btn sm ghost" data-act="rm" data-v="${esc(i.key)}" aria-label="Remove ${esc(i.name)}">Remove</button></li>`).join('')}</ul>`:''}).join('')||'<p class="mute">Your list is empty.</p>'}
  <h3>Add your own item</h3><div class="row"><input class="inp" id="cn" placeholder="Item name" maxlength="40" aria-label="Item name"><input class="inp" id="cq" placeholder="Quantity (optional)" maxlength="20" aria-label="Quantity"><select class="inp" id="cc" aria-label="Category">${Object.entries(CATS).map(([c,n])=>`<option value="${c}">${n}</option>`).join('')}</select><button class="btn" data-act="add">Add item</button></div></section>`};
 acts.chk=k=>{const i=L.items.find(x=>x.key===k);if(i){i.done=!i.done;save()}};
 acts.rm=k=>{const i=L.items.find(x=>x.key===k);L.items=L.items.filter(x=>x.key!==k);if(i&&!i.custom)L.removed=[...(L.removed||[]),k];save()};
 acts.add=()=>{const n=$('#cn').value.trim();if(!n){toast('Enter an item name.');return}L.items.push({key:'c'+Date.now(),name:n,q:$('#cq').value.trim(),cat:$('#cc').value,custom:true,done:false});save()};draw()};

P.profile=()=>{const p=need();if(!p)return;const F=STEPS.flatMap(s=>s.f);
 app.innerHTML=`<section class="wrap narrow sec"><h1>Your profile</h1><p class="note">Saved in this browser only (localStorage). It is not a secure account and will not follow you to other devices.</p>
 <form id="f" novalidate>${STEPS.map(s=>`<h2>${s.t}</h2>${s.f.map(f=>fld(f,p)).join('')}`).join('')}<p class="err" id="err" role="alert"></p><div class="row"><button class="btn">Save changes</button><button type="button" class="btn ghost" data-act="reset">Reset profile</button></div></form></section>`;
 $('#f').onsubmit=e=>{e.preventDefault();const{out,errs}=collect(F,e.target);if(errs.length){$('#err').textContent=errs[0];return}
  if(store.set('profile',{...p,...out})){store.set('seed',Date.now());$('#err').textContent='';toast('Preferences saved. Your recommendations will update.')}};
 acts.reset=()=>{if(confirm('Reset your profile? This deletes your preferences, meal plans, favourites and shopping list from this browser.')){store.clearAll();location.href='index.html'}}};

chrome();P[page]();
