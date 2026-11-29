const API = "/api";
let currentUser = null;
let authMode = "login";
let allItems = [];
let editingItemId = null;
const $ = s => document.querySelector(s);
const $$ = s => [...document.querySelectorAll(s)];
const escapeHTML = value => String(value ?? "").replace(/[&<>"']/g, c => ({ "&":"&amp;","<":"&lt;",">":"&gt;",'"':"&quot;","'":"&#39;" }[c]));
function toast(message) { const el=$("#toast"); el.textContent=message; el.classList.add("show"); setTimeout(()=>el.classList.remove("show"),3000); }
async function api(path, options={}) {
  const response = await fetch(`${API}${path}`, { credentials:"include", headers:{ "Content-Type":"application/json", ...(options.headers||{}) }, ...options });
  const data = await response.json().catch(()=>({message:"Unexpected server response."}));
  if (!response.ok) throw new Error(data.message || "Request failed.");
  return data;
}
function openModal(id){$("#"+id).classList.remove("hidden");}
function closeModal(id){$("#"+id).classList.add("hidden");}
$$("[data-close]").forEach(b=>b.addEventListener("click",()=>closeModal(b.dataset.close)));
$$(".modal").forEach(m=>m.addEventListener("click",e=>{if(e.target===m)m.classList.add("hidden")}));
function authUI(){
  $("#loginOpen").classList.toggle("hidden",!!currentUser); $("#registerOpen").classList.toggle("hidden",!!currentUser);
  $("#logoutBtn").classList.toggle("hidden",!currentUser); $("#dashboardNav").classList.remove("hidden");
  $("#userLabel").textContent=currentUser?`Hi, ${currentUser.name}`:"";
}
function setAuthMode(mode){
  authMode=mode; $("#authTitle").textContent=mode==="login"?"Log in":"Create your account";
  $("#authSubmit").textContent=mode==="login"?"Login":"Create account";
  $("#nameField").classList.toggle("hidden",mode==="login");
  $("#authSwitch").innerHTML=mode==="login"?'New here? <button type="button" id="switchAuth">Create an account</button>':'Already registered? <button type="button" id="switchAuth">Log in</button>';
  $("#switchAuth").onclick=()=>setAuthMode(mode==="login"?"register":"login");
}
$("#loginOpen").onclick=()=>{setAuthMode("login");openModal("authModal")};
$("#registerOpen").onclick=()=>{setAuthMode("register");openModal("authModal")};
$("#authForm").addEventListener("submit",async e=>{
  e.preventDefault(); const body=Object.fromEntries(new FormData(e.target));
  try{const data=await api(`/auth/${authMode}`,{method:"POST",body:JSON.stringify(body)});currentUser=data.user;authUI();closeModal("authModal");e.target.reset();toast(data.message);await showDashboard();}
  catch(err){toast(err.message)}
});
$("#logoutBtn").onclick=async()=>{try{await api("/auth/logout",{method:"POST"});currentUser=null;authUI();$("#dashboard").classList.add("hidden");toast("You have logged out.");}catch(e){toast(e.message)}};
$("#dashboardNav").onclick=showDashboard;
function openReport(){if(!currentUser){toast("Please log in before publishing a report.");setAuthMode("login");openModal("authModal");return;}editingItemId=null;$("#itemModalTitle").textContent="Report an item";$("#itemForm").reset();$("#itemForm [name=date]").value=new Date().toISOString().slice(0,10);openModal("itemModal")}
$("#reportCta").onclick=openReport;
$("#reportBandCta").onclick=openReport;
$("#itemForm").addEventListener("submit",async e=>{
  e.preventDefault();if(!currentUser)return;
  const body=Object.fromEntries(new FormData(e.target));
  try{await api(editingItemId?`/items/${editingItemId}`:"/items",{method:editingItemId?"PATCH":"POST",body:JSON.stringify(body)});closeModal("itemModal");e.target.reset();editingItemId=null;toast("Your report has been saved.");loadItems();loadStats();loadDashboard();}
  catch(err){toast(err.message)}
});
const filters=["searchInput","typeFilter","categoryFilter","buildingFilter","locationFilter","sortFilter"];
let filterTimer;
filters.forEach(id=>["input","change"].forEach(eventName=>$("#"+id).addEventListener(eventName,()=>{clearTimeout(filterTimer);filterTimer=setTimeout(loadItems,250)})));
$("#clearFilters").onclick=()=>{filters.forEach(id=>$("#"+id).value="");$("#sortFilter").value="newest";loadItems()};
function iconFor(category){return ({Electronics:"⌁","ID Card":"▤",Books:"▧",Accessories:"◇",Clothing:"▱",Keys:"⚿",Bags:"▣"})[category]||"◈"}
function itemCard(item){
 const img=item.imageUrl?`<img src="${escapeHTML(item.imageUrl)}" alt="${escapeHTML(item.title)}" onerror="this.parentElement.textContent='${iconFor(item.category)}'">`:iconFor(item.category);
 return `<article class="item-card"><div class="item-image">${img}</div><div class="item-content"><div class="item-meta"><span class="pill ${item.type}">${item.type}</span><span class="item-date">${new Date(item.date).toLocaleDateString()}</span></div><h3>${escapeHTML(item.title)}</h3><p>${escapeHTML(item.description)}</p><div class="item-place">⌖ ${escapeHTML(item.building)} · ${escapeHTML(item.location)}</div><div class="item-footer"><small>${escapeHTML(item.category)} · ${escapeHTML(item.owner?.name||"Campus member")}</small><button class="text-btn" data-detail="${item._id}">View details →</button></div></div></article>`;
}
async function loadItems(){
 const p=new URLSearchParams();
 if($("#searchInput").value)p.set("q",$("#searchInput").value);
 if($("#typeFilter").value)p.set("type",$("#typeFilter").value);
 if($("#categoryFilter").value)p.set("category",$("#categoryFilter").value);
 if($("#buildingFilter").value)p.set("building",$("#buildingFilter").value);
 if($("#locationFilter").value)p.set("location",$("#locationFilter").value);
 p.set("sort",$("#sortFilter").value);
 try{const data=await api(`/items?${p}`);allItems=data.items;$("#itemsGrid").innerHTML=allItems.length?allItems.map(itemCard).join(""):'<div class="empty-state">No matching reports yet. Try another search or be the first to post.</div>';$("#resultsCount").textContent=`Showing ${data.total} report${data.total===1?"":"s"}.`;$$("[data-detail]").forEach(b=>b.onclick=()=>showDetail(b.dataset.detail));}
 catch(err){$("#itemsGrid").innerHTML=`<div class="empty-state"><span class="loader-mark">LF</span><p>Live listings need the Express API. Run <code>npm start</code> from the project folder.</p></div>`}
}
async function loadStats(){
 try{const {items}=await api("/items?status=all&limit=100");$("#statOpen").textContent=items.filter(x=>x.status==="open").length;$("#statLost").textContent=items.filter(x=>x.type==="lost").length;$("#statFound").textContent=items.filter(x=>x.type==="found").length;}
 catch(e){}
}
async function showDetail(id){
 try{const {item}=await api(`/items/${id}`);$("#detailContent").innerHTML=`<div class="detail-layout"><div class="item-image">${item.imageUrl?`<img src="${escapeHTML(item.imageUrl)}" alt="">`:iconFor(item.category)}</div><div><span class="pill ${item.type}">${item.type}</span><h2 id="detailTitle">${escapeHTML(item.title)}</h2><p>${escapeHTML(item.description)}</p><div class="detail-data">Category: ${escapeHTML(item.category)}<br>Building: ${escapeHTML(item.building)}<br>Location: ${escapeHTML(item.location)}<br>Date: ${new Date(item.date).toLocaleDateString()}<br>Reported by: ${escapeHTML(item.owner?.name||"Campus member")}<br>Status: ${escapeHTML(item.status)}</div>${currentUser&&String(item.owner?._id)!==String(currentUser.id)&&item.status==="open"?'<button id="claimOpen" class="btn btn-primary" style="margin-top:15px">Submit a claim</button>':""}</div></div>`;
  if($("#claimOpen"))$("#claimOpen").onclick=()=>{closeModal("detailModal");$("#claimForm").reset();$("#claimForm [name=itemId]").value=item._id;openModal("claimModal")};
  openModal("detailModal");
 }catch(e){toast(e.message)}
}
$("#claimForm").addEventListener("submit",async e=>{
 e.preventDefault();const body=Object.fromEntries(new FormData(e.target));
 try{await api("/claims",{method:"POST",body:JSON.stringify(body)});closeModal("claimModal");toast("Claim sent to the portal administrators.");loadDashboard();}
 catch(err){toast(err.message)}
});
async function loadDashboard(){
 if(!currentUser)return;
 try{
  const data=await api("/dashboard/mine");
  let html=`<div class="dashboard-list"><h3>My reports (${data.items.length})</h3>`;
  html+=data.items.length?data.items.map(i=>`<div class="dashboard-row"><span><b>${escapeHTML(i.title)}</b><br><small>${escapeHTML(i.type)} · ${new Date(i.date).toLocaleDateString()}</small></span><span><span class="status-text">${escapeHTML(i.status)}</span> <button class="text-btn" data-edit="${i._id}">Edit</button> <button class="text-btn" data-delete="${i._id}">Delete</button></span></div>`).join(""):"<p class='muted'>You have not published any reports.</p>";
  html+="</div><div class='dashboard-list'><h3>My claims ("+data.claims.length+")</h3>";
  html+=data.claims.length?data.claims.map(c=>`<div class="dashboard-row"><span>${escapeHTML(c.item?.title||"Deleted item")}</span><span class="status-text">${escapeHTML(c.status)}</span></div>`).join(""):"<p class='muted'>You have not submitted any claims.</p>";
  html+="</div>";
  if(currentUser.role==="admin"){
   const [admin,claims,all]=await Promise.all([api("/dashboard/admin"),api("/claims"),api("/items?status=all&limit=100")]);
   html+=`<div class="dashboard-list"><h3>Admin overview</h3><div class="dashboard-row">Users <b>${admin.stats.users}</b></div><div class="dashboard-row">All reports <b>${admin.stats.items}</b></div><div class="dashboard-row">Open reports <b>${admin.stats.openItems}</b></div><div class="dashboard-row">Pending claims <b>${admin.stats.pendingClaims}</b></div><div class="dashboard-row">Returned items <b>${admin.stats.returnedItems}</b></div></div><div class="dashboard-list"><h3>Claim review queue</h3>`;
   html+=claims.claims.filter(c=>c.status==="pending").map(c=>`<div class="dashboard-row"><span><b>${escapeHTML(c.item?.title||"Item")}</b><br>${escapeHTML(c.claimant?.name||"User")} — ${escapeHTML(c.message)}</span><span><button class="text-btn" data-review="${c._id}" data-status="approved">Approve</button> <button class="text-btn" data-review="${c._id}" data-status="rejected">Reject</button></span></div>`).join("")||"<p class='muted'>No pending claims.</p>";
   html+="</div><div class='dashboard-list'><h3>Manage all campus reports</h3>";
   html+=all.items.map(i=>`<div class="dashboard-row"><span><b>${escapeHTML(i.title)}</b><br><small>${escapeHTML(i.building)} · ${escapeHTML(i.type)}</small></span><select data-admin-status="${i._id}" aria-label="Update item status"><option value="open" ${i.status==="open"?"selected":""}>Open</option><option value="claimed" ${i.status==="claimed"?"selected":""}>Claimed</option><option value="returned" ${i.status==="returned"?"selected":""}>Returned</option><option value="closed" ${i.status==="closed"?"selected":""}>Closed</option></select></div>`).join("");
   html+="</div>";
  }
  $("#dashboardContent").innerHTML=html;
  $$('[data-edit]').forEach(b=>b.onclick=async()=>{try{const {item}=await api(`/items/${b.dataset.edit}`);editingItemId=item._id;const f=$("#itemForm");Object.entries({type:item.type,title:item.title,category:item.category,building:item.building,location:item.location,date:new Date(item.date).toISOString().slice(0,10),description:item.description,imageUrl:item.imageUrl||""}).forEach(([k,v])=>f.elements[k].value=v);$("#itemModalTitle").textContent="Edit your report";openModal("itemModal");}catch(e){toast(e.message)}});
  $$('[data-delete]').forEach(b=>b.onclick=async()=>{if(!confirm("Delete this report and its claims?"))return;try{await api(`/items/${b.dataset.delete}`,{method:"DELETE"});toast("Report deleted.");loadDashboard();loadItems();loadStats();}catch(e){toast(e.message)}});
  $$('[data-admin-status]').forEach(sel=>sel.onchange=async()=>{try{await api(`/items/${sel.dataset.adminStatus}`,{method:"PATCH",body:JSON.stringify({status:sel.value})});toast("Item status updated.");loadItems();loadStats();}catch(e){toast(e.message)}});
  $$('[data-review]').forEach(b=>b.onclick=async()=>{try{await api(`/claims/${b.dataset.review}/review`,{method:"PATCH",body:JSON.stringify({status:b.dataset.status})});toast(`Claim ${b.dataset.status}.`);loadDashboard();loadItems();}catch(e){toast(e.message)}});
 }catch(e){toast(e.message)}
}
async function showDashboard(){
 if(!currentUser){toast("Log in to view your dashboard.");setAuthMode("login");openModal("authModal");return;}
 const section=$("#dashboard");section.classList.remove("hidden");
 $("#dashboardContent").innerHTML='<div class="empty-state">Loading your dashboard…</div>';
 await loadDashboard();section.scrollIntoView({behavior:"smooth",block:"start"});
}
async function init(){
 try{const data=await api("/auth/me");currentUser=data.user;}catch(e){}
 authUI();await Promise.all([loadItems(),loadStats()]);
}
init();
