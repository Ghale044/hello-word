// Storage + rule-based recommendation engine (no DOM, so it can be tested in Node).
const DAYS=['Monday','Tuesday','Wednesday','Thursday','Friday','Saturday','Sunday'];
const MEALS={b:'Breakfast',l:'Lunch',d:'Dinner',s:'Snack'};
const CATS={v:'Vegetables & fruits',d:'Dairy & eggs',m:'Meat & fish',g:'Grains & cereals',s:'Spices & seasonings',o:'Other ingredients'};
const DIET_RANK={vegan:0,veg:1,pesc:2,meat:3}, DIETL={vegan:'Vegan',veg:'Vegetarian',pesc:'Pescatarian',meat:'Contains meat'};
const TIME={'15':15,'30':30,'45':45,'60':999}, TLAB={'15':'Under 15 min','30':'15–30 min','45':'30–45 min','60':'45+ min'};
const BUDGET={'30':30,'50':50,'70':70,'100':100,'101':140}, BLAB={'30':'Under £30','50':'£30–£50','70':'£50–£70','100':'£70–£100','101':'Over £100'};
const byId=Object.fromEntries(RECIPES.map(r=>[r.id,r]));
const esc=s=>String(s??'').replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
const words=s=>String(s||'').split(',').map(x=>x.trim().toLowerCase()).filter(Boolean);

// ---- localStorage (device/browser specific, NOT a secure account system) ----
const store={
 get(k,f){try{const v=JSON.parse(localStorage.getItem('np_'+k));return v??f}catch(e){return f}},
 set(k,v){try{localStorage.setItem('np_'+k,JSON.stringify(v));return true}catch(e){if(typeof toast==='function')toast('Could not save: browser storage is full or blocked.');return false}},
 clearAll(){try{Object.keys(localStorage).filter(k=>k.startsWith('np_')).forEach(k=>localStorage.removeItem(k))}catch(e){}}};
function getProfile(){const p=store.get('profile',null);if(!p||typeof p!=='object'||!p.name||!(p.people>0))return null;
 ['allergies','cuisines','equipment'].forEach(k=>{if(!Array.isArray(p[k]))p[k]=[]});
 if(!Array.isArray(p.mealTypes)||!p.mealTypes.length)p.mealTypes=['b','l','d'];return p}
const favs=()=>{const f=store.get('favs',[]);return Array.isArray(f)?f:[]};
const validPlan=pl=>pl&&pl.days&&typeof pl.days==='object'?pl:null;

// ---- recommendation engine ----
// HARD rules (never overridden by preferences or budget): allergens, diet, disliked ingredients.
function safe(r,p){
 if(r.allergens.some(a=>p.allergies.includes(a)))return false;
 const other=words(p.otherAllergies),txt=r.ings.map(i=>i.name.toLowerCase()).concat(r.name.toLowerCase(),r.allergens);
 if(other.some(o=>txt.some(t=>t.includes(o)||(t.length>3&&o.includes(t)))))return false;
 if(DIET_RANK[r.diet]>({vegan:0,vegetarian:1,pescatarian:2}[p.diet]??3))return false;
 if(words(p.dislike).some(d=>r.ings.some(i=>i.name.toLowerCase().includes(d))))return false;
 return true}
// SOFT rules add or subtract score: cuisine, favourites, experience, budget, home ingredients, a little randomness for variety.
function score(r,p,rnd){let s=0;
 if(p.cuisines.includes(r.cuisine))s+=4;
 s+=words(p.fav).filter(f=>r.ings.some(i=>i.name.toLowerCase().includes(f))).length*1.5;
 const exp={beginner:1,intermediate:2,advanced:3}[p.exp]||2;if(r.diff>exp)s-=3*(r.diff-exp);
 const per=(BUDGET[p.budget]||70)/(p.people||1)/21;if(r.cost>per)s-=2*(r.cost-per);
 s+=words(p.pantry).filter(h=>r.ings.some(i=>i.name.toLowerCase().includes(h))).length;
 return s+rnd()*2}
function rank(p,meal,rnd){
 const ok=RECIPES.filter(r=>r.meals.includes(meal)&&safe(r,p)),lim=TIME[p.time]||999;
 let c=ok.filter(r=>r.prep+r.cook<=lim),relaxed=false;
 if(!c.length&&ok.length){relaxed=true;c=[...ok].sort((a,b)=>a.prep+a.cook-b.prep-b.cook).slice(0,3)}
 return{relaxed,list:c.map(r=>({r,s:score(r,p,rnd)})).sort((a,b)=>b.s-a.s)}}
function mulberry32(a){return()=>{a|=0;a=a+0x6D2B79F5|0;let t=Math.imul(a^a>>>15,1|a);t=t+Math.imul(t^t>>>7,61|t)^t;return((t^t>>>14)>>>0)/4294967296}}

// ---- meal plans: variety (repeat penalty) + food-waste bonus (shared ingredients) ----
function pickFor(p,m,rnd,used,ing,avoid){let best=null,bs=-1e9;
 for(const{r,s}of rank(p,m,rnd).list){const share=Math.min(2,r.ings.filter(i=>ing.has(i.name)).length*.3);
  const v=s+share-6*(used[r.id]||0)-(avoid.has(r.id)?20:0);if(v>bs){bs=v;best=r}}return best}
function genPlan(p,rnd){const used={},ing=new Set(),plan={days:{},made:Date.now()};
 DAYS.forEach(d=>{plan.days[d]={};p.mealTypes.forEach(m=>{const r=pickFor(p,m,rnd,used,ing,new Set());
  plan.days[d][m]=r?r.id:null;if(r){used[r.id]=(used[r.id]||0)+1;r.ings.forEach(i=>ing.add(i.name))}})});return plan}
function replaceMeal(p,plan,d,m,rnd){const used={};
 Object.values(plan.days).forEach(x=>Object.values(x).forEach(id=>id&&(used[id]=(used[id]||0)+1)));
 const cur=plan.days[d][m],r=pickFor(p,m,rnd,used,new Set(),new Set([cur]));
 if(r&&r.id!==cur){plan.days[d][m]=r.id;plan.made=Date.now();return true}return false}
// Re-check a saved plan against the current profile (allergies may have changed since it was made).
function fixPlan(p,plan,rnd){let ch=false;
 DAYS.forEach(d=>{plan.days[d]=plan.days[d]||{};p.mealTypes.forEach(m=>{const id=plan.days[d][m];
  if(!byId[id]||!safe(byId[id],p)){const r=pickFor(p,m,rnd,{},new Set(),new Set());plan.days[d][m]=r?r.id:null;ch=true}})});
 if(ch)plan.made=Date.now();return ch}
const planIds=(p,plan)=>DAYS.flatMap(d=>p.mealTypes.map(m=>plan.days[d]?.[m]).filter(id=>byId[id]));
const planCost=(p,plan)=>planIds(p,plan).reduce((t,id)=>t+byId[id].cost*p.people,0);

// ---- shopping list: combine duplicates, scale by people, keep ticks/custom items ----
function buildList(p,plan,old){const m={};
 planIds(p,plan).forEach(id=>byId[id].ings.forEach(i=>{const q=/^([\d.]+)\s*(.*)$/.exec(i.qty)||[0,'1',''],k=i.name+'|'+q[2];
  m[k]=m[k]||{key:k,name:i.name,unit:q[2],cat:i.cat,n:0,done:false};m[k].n+=parseFloat(q[1])*p.people}));
 const removed=old.removed||[],prev=Object.fromEntries((old.items||[]).map(i=>[i.key,i]));
 const items=Object.values(m).filter(i=>!removed.includes(i.key)).map(i=>({key:i.key,name:i.name,cat:i.cat,custom:false,
  q:`${+i.n.toFixed(1)} ${i.unit}`.trim(),done:!!prev[i.key]?.done}));
 (old.items||[]).filter(i=>i.custom).forEach(i=>items.push(i));
 return{items,removed,stamp:[plan.made,p.people,p.mealTypes.join('')].join('|')}}
