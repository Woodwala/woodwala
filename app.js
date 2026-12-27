"use strict";
const C0 = window.WW_CONFIG || {};
const URL_ = C0.url || localStorage.getItem("ww_url") || "", KEY = C0.key || localStorage.getItem("ww_key") || "";
const CITIES = ["Delhi","Mumbai","Bengaluru","Hyderabad","Chennai","Kolkata","Pune","Ahmedabad","Jaipur","Lucknow","Chandigarh","Surat","Indore","Bhopal","Nagpur","Patna","Kochi","Coimbatore","Visakhapatnam","Bhubaneswar","Guwahati","Ranchi","Noida","Gurugram","Ludhiana","Kanpur","Mysuru","Thiruvananthapuram"];
const KINDS = ["bed","sofa","dining","chair","wardrobe","desk","shelf","tvunit","aluminium","service"];
const EMO = {bed:"🛏️",sofa:"🛋️",dining:"🍽️",chair:"🪑",wardrobe:"🚪",desk:"🖥️",shelf:"📚",tvunit:"📺",aluminium:"🪟",service:"🔧"};
const CATS = [["all","All"],["living","Living",["sofa","chair","tvunit"]],["dining","Dining",["dining"]],["bedroom","Bedroom",["bed"]],["storage","Storage",["wardrobe","shelf"]],["study","Study",["desk"]],["services","Services"]];
const WT = ["Furniture (new or custom)","Cupboard or wardrobe","Aluminium windows and doors","Aluminium partition","Modular kitchen","False ceiling","Painting","Flooring and tiles","Plumbing","Electrical","Other building work"];
const $ = id => document.getElementById(id);
const esc = s => String(s ?? "").replace(/[&<>"']/g, c => ({"&":"&amp;","<":"&lt;",">":"&gt;",'"':"&quot;","'":"&#39;"}[c]));
const inr = n => "₹" + Number(n).toLocaleString("en-IN");
const opts = (a, sel) => a.map(x => `<option${x == sel ? " selected" : ""}>${esc(x)}</option>`).join("");
const val = id => ($(id)?.value ?? "").trim();
let sb, U = null, P = null, tab = "", mode = "login", want = localStorage.getItem("ww_role") === "admin" ? "admin" : "user", ws = localStorage.getItem("ww_mode") || "buy", SE = null, st = {cat: "all", q: "", city: "", sort: "", L: []}, photo = null;
function toast(t) { const e = $("toast"); e.textContent = t; e.className = "show"; setTimeout(() => e.className = "", 2800); }
function shell(h) { return `<header><h1><i>W</i>oodwala</h1><div class="meta">${U ? esc(P ? P.name : (U.email || "")) + ' <button class="btn alt sm" data-act="logout">Log out</button>' : ""}</div></header>${P && P.role != "admin" ? `<div class="seg"><button data-act="setws" data-v="buy" class="${ws == "buy" ? "on" : ""}">Buying</button><button data-act="setws" data-v="sell" class="${ws == "sell" ? "on" : ""}">Selling</button></div>` : ""}${h}`; }
function pub(p) { return p ? sb.storage.from("photos").getPublicUrl(p).data.publicUrl : ""; }
function thumb(l) { const u = pub(l.photo_path); return `<div class="ph">${u ? `<img alt="" src="${esc(u)}">` : EMO[l.kind] || "🪑"}</div>`; }
async function rpc(n, a) { const { data, error } = await sb.rpc(n, a); if (error) { toast(error.message); return null; } return data ?? true; }
async function ai(task, text, image) {
  const { data, error } = await sb.functions.invoke("ai-assist", { body: { task, text, image } });
  if (error || !data || data.error) { toast("AI helper is not set up yet. Please fill in manually."); return null; }
  return data;
}
function resize(f) { return new Promise(res => { const r = new FileReader(); r.onload = () => { const im = new Image(); im.onload = () => { const s = Math.min(1, 800 / Math.max(im.width, im.height)), c = document.createElement("canvas"); c.width = im.width * s; c.height = im.height * s; c.getContext("2d").drawImage(im, 0, 0, c.width, c.height); c.toBlob(b => res({ blob: b, url: c.toDataURL("image/jpeg", .75) }), "image/jpeg", .75); }; im.src = r.result; }; r.readAsDataURL(f); }); }
async function upload(ph) { if (!ph) return null; const p = `${U.id}/${crypto.randomUUID()}.jpg`; const { error } = await sb.storage.from("photos").upload(p, ph.blob, { contentType: "image/jpeg" }); if (error) { toast(error.message); return null; } return p; }
const photoBox = lbl => `<label for="pf">${lbl}</label><div id="pv"></div><input type="file" id="pf" accept="image/*">`;

/* ---------- start ---------- */
if (!URL_ || !KEY) {
  $("app").innerHTML = `<h2>One-time setup</h2><div class="card"><p class="meta">Paste your two public Supabase values. (Or put them in config.js.)</p><label for="su">Project URL</label><input id="su" placeholder="https://xxxx.supabase.co"><div class="mt"><label for="sk">Publishable or anon key</label><input id="sk"></div><div class="mt"><button class="btn" data-act="saveCfg">Save and start</button></div></div>`;
} else {
  sb = supabase.createClient(URL_, KEY);
  sb.auth.onAuthStateChange((ev, s) => { U = s?.user || null; setTimeout(load, 0); });
}
async function load() {
  P = null;
  if (U) {
    const r = await sb.from("profiles").select("*").eq("id", U.id).maybeSingle(); P = r.data;
    if (P && (P.role == "admin") !== (want == "admin")) { const a = P.role == "admin"; want = a ? "admin" : "user"; localStorage.setItem("ww_role", want); await sb.auth.signOut(); toast(a ? "This is an admin account. Use the Admin login." : "Use the Member login."); return; }
    SE = P ? (await sb.from("sellers").select("*").eq("id", U.id).maybeSingle()).data : null;
  }
  render();
}

/* ---------- screens ---------- */
function render() {
  if (!U) return $("app").innerHTML = shell(authHtml());
  if (!P) return $("app").innerHTML = shell(onboardHtml());
  if (P.suspended) return $("app").innerHTML = shell('<div class="empty">Your account is suspended. Please contact support.</div>');
  if (rk() == "seller" && !SE) return $("app").innerHTML = shell(shopHtml());
  const T = { customer: [["browse","Browse"],["orders","Orders"],["quote","Quotes"],["help","Help"]], seller: [["orders","Orders"],["items","My items"],["quotes","Quotes"],["help","Help"]], admin: [["tickets","Tickets"],["sellers","Sellers"],["customers","Customers"],["listings","Listings"]] }[rk()];
  if (!T.some(t => t[0] == tab)) tab = T[0][0];
  $("app").innerHTML = shell(`<div class="seg">${T.map(t => `<button data-act="tab" data-v="${t[0]}" class="${tab == t[0] ? "on" : ""}">${t[1]}</button>`).join("")}</div><div id="main"><div class="empty">Loading…</div></div>`);
  V[rk() + ":" + tab]().then(h => { if ($("main")) $("main").innerHTML = h; });
}
function authHtml() {
  const A = want == "admin";
  return `<div class="seg">${[["user","Member (buy and sell)"],["admin","Admin"]].map(r => `<button data-act="role" data-v="${r[0]}" class="${want == r[0] ? "on" : ""}">${r[1]}</button>`).join("")}</div>
  ${A ? "" : `<div class="seg"><button data-act="mode" data-v="login" class="${mode == "login" ? "on" : ""}">Login</button><button data-act="mode" data-v="signup" class="${mode == "signup" ? "on" : ""}">Sign up</button></div>`}
  <div class="card"><label for="em">Email</label><input id="em" type="email" autocomplete="email"><div class="mt"><label for="pw">Password (8+ characters)</label><input id="pw" type="password" autocomplete="${mode == "login" ? "current-password" : "new-password"}"></div>
  <div class="mt"><button class="btn" data-act="${mode == "login" || A ? "login" : "signup"}">${mode == "login" || A ? "Log in" : "Create account"}</button></div>
  ${A ? '<p class="meta">Admin accounts are created by the site owner.</p>' : ""}</div>`;
}
function onboardHtml() {
  if (want == "admin") return '<div class="empty">No admin profile found for this login. Ask the site owner to enable it.</div><div class="mt"><button class="btn alt" data-act="logout">Log out</button></div>';
  const S = false;
  return `<h2>Complete your profile</h2>
  <div class="card"><label for="ai">Describe ${S ? "your shop and work" : "yourself"} (optional, AI fills the form)</label><textarea id="ai" rows="2"></textarea><div class="mt"><button class="btn alt sm" data-act="aiOnb">Fill with AI</button></div></div>
  <div class="card"><div class="two"><div><label for="nm">Your name</label><input id="nm"></div><div><label for="ph">Phone (10 digits)</label><input id="ph" inputmode="tel"></div><div><label for="ct">City</label><select id="ct">${opts(CITIES)}</select></div></div>
  ${S ? `<div class="mt"><label for="sn">Shop name</label><input id="sn"></div><div class="mt"><label for="sd">About your shop</label><textarea id="sd" rows="2"></textarea></div><div class="mt"><label for="ss">Specialities</label><input id="ss"></div><div class="mt"><label>Cities you serve</label><div class="chips" id="chips">${CITIES.map(c => `<button type="button" data-act="chip">${c}</button>`).join("")}</div></div>` : `<div class="mt"><label for="ad">Address</label><input id="ad"></div>`}
  <div class="mt">${photoBox(S ? "Photo of your shop or best work (required)" : "Profile photo (optional)")}</div>
  <div class="mt"><button class="btn" data-act="createProfile">Save profile</button></div></div>`;
}

function shopHtml() {
  return `<h2>Open your shop</h2><p class="meta">Sell furniture or offer carpentry and building work. Your buying account stays the same.</p><div class="card"><label for="ai">Describe your shop and work (optional, AI fills the form)</label><textarea id="ai" rows="2"></textarea><div class="mt"><button class="btn alt sm" data-act="aiShop">Fill with AI</button></div></div><div class="card"><label for="sn">Shop name</label><input id="sn"><div class="mt"><label for="sd">About your shop</label><textarea id="sd" rows="2"></textarea></div><div class="mt"><label for="ss">Specialities</label><input id="ss"></div><div class="mt"><label>Cities you serve</label><div class="chips" id="chips">${CITIES.map(c => `<button type="button" data-act="chip">${c}</button>`).join("")}</div></div><div class="mt">${photoBox("Photo of your shop or best work (required)")}</div><div class="mt"><button class="btn" data-act="createShop">Open my shop</button></div></div>`;
}
const rk = () => P.role == "admin" ? "admin" : ws == "sell" ? "seller" : "customer";
/* ---------- views ---------- */
const V = {
  async "customer:browse"() {
    const { data } = await sb.from("listings").select("*, sellers(shop_name,cities)").eq("active", true);
    st.L = data || []; st.city = st.city || P.city || CITIES[0];
    return `<input id="q" type="search" placeholder="What can we help you find?" value="${esc(st.q)}"><div class="two mt"><div><label for="ctf">Deliver to</label><select id="ctf">${opts(CITIES, st.city)}</select></div><div><label for="so">Sort</label><select id="so"><option value="">Featured</option><option value="lo"${st.sort == "lo" ? " selected" : ""}>Price low to high</option><option value="hi"${st.sort == "hi" ? " selected" : ""}>Price high to low</option></select></div></div>
    <div class="cats chips">${CATS.map(c => `<button data-act="cat" data-v="${c[0]}" class="${st.cat == c[0] ? "on" : ""}">${c[1]}</button>`).join("")}</div><div id="res">${results()}</div>`;
  },
  async "customer:orders"() {
    const { data } = await sb.from("bookings").select("*, listings(title,unit), sellers(shop_name)").eq("customer_id", U.id).order("created_at", { ascending: false });
    if (!data?.length) return '<div class="empty">No orders yet.</div>';
    let h = ""; for (const b of data) { const ph = ["accepted","done"].includes(b.status) ? await sb.rpc("seller_contact", { p_seller: b.seller_id }) : null;
      h += `<div class="card"><div class="item"><div><h3>${esc(b.listings?.title)} × ${b.qty}</h3><div class="meta">${esc(b.sellers?.shop_name)} · ${esc(b.city)}</div>${ph?.data ? `<div class="meta">Call seller: ${esc(ph.data)}</div>` : ""}</div><div style="text-align:right"><b>${inr(b.total)}</b><div class="st ${b.status}">${b.status}</div></div></div></div>`; }
    return h;
  },
  async "customer:quote"() {
    const { data } = await sb.from("quote_requests").select("*, quote_offers(id,price,note,seller_id,sellers(shop_name))").eq("customer_id", U.id).order("created_at", { ascending: false });
    let h = `<h2>Request a quote</h2><div class="card"><label for="qt">Type of work</label><select id="qt">${opts(WT)}</select><div class="mt"><label for="qd">What do you need?</label><textarea id="qd" rows="3"></textarea></div><div class="two mt"><div><label for="qs">Size or quantity</label><input id="qs"></div><div><label for="qb">Budget (₹, optional)</label><input id="qb" type="number" min="0"></div><div><label for="qc">City</label><select id="qc">${opts(CITIES, P.city)}</select></div><div><label for="qn">Needed by</label><input id="qn" type="date"></div></div><div class="mt"><label for="qa">Site address</label><input id="qa" value="${esc(P.address)}"></div><div class="mt meta">Your phone and address are shared only with the seller you accept.</div><div class="mt"><button class="btn" data-act="sendQuote">Send request</button></div></div><h2>My requests</h2>`;
    if (!data?.length) return h + '<div class="empty">No requests yet.</div>';
    for (const q of data) { let w = ""; if (q.winner_seller) { const r = await sb.rpc("seller_contact", { p_seller: q.winner_seller }); w = r.data ? `<div class="meta">Call seller: ${esc(r.data)}</div>` : ""; }
      h += `<div class="card"><h3>${esc(q.work_type)}</h3><div class="meta">${esc(q.description)} · ${esc(q.city)}</div><div class="st ${q.status}">${q.status == "open" ? (q.quote_offers.length + " quotes received") : "Quote accepted"}</div>${w}${q.quote_offers.map(o => `<div class="item mt"><div><b>${esc(o.sellers?.shop_name)}</b><div class="meta">${esc(o.note)}</div></div><div style="text-align:right"><b>${inr(o.price)}</b>${q.status == "open" ? `<div><button class="btn sm" data-act="accOffer" data-id="${o.id}">Accept</button></div>` : o.seller_id == q.winner_seller ? '<div class="st done">Accepted</div>' : ""}</div></div>`).join("")}</div>`; }
    return h;
  },
  async "seller:orders"() {
    const { data } = await sb.from("bookings").select("*, listings(title,unit), booking_contacts(name,phone,address)").eq("seller_id", U.id).order("created_at", { ascending: false });
    if (!data?.length) return '<div class="empty">No orders yet. Keep your items switched on.</div>';
    return data.map(b => { const c = b.booking_contacts?.[0] || b.booking_contacts;
      return `<div class="card"><div class="item"><div><h3>${esc(b.listings?.title)} × ${b.qty}</h3><div class="meta">${esc(b.city)} · ${esc(b.needed_date || "")}</div>${c?.phone ? `<div class="meta">${esc(c.name)} · ${esc(c.phone)}</div><div class="meta">${esc(c.address)}</div>` : '<div class="meta">Customer details unlock after you accept</div>'}</div><div style="text-align:right"><b>${inr(b.total)}</b><div class="st ${b.status}">${b.status}</div></div></div>${b.status == "new" ? `<div class="mt"><button class="btn sm" data-act="bstat" data-id="${b.id}" data-v="accepted">Accept</button></div>` : b.status == "accepted" ? `<div class="mt"><button class="btn sm" data-act="bstat" data-id="${b.id}" data-v="done">Mark completed</button></div>` : ""}</div>`; }).join("");
  },
  async "seller:items"() {
    const { data } = await sb.from("listings").select("*").eq("seller_id", U.id).order("created_at", { ascending: false });
    return `<h2>Add furniture or service</h2><div class="card"><div class="two"><div><label for="lt">Type</label><select id="lt"><option>furniture</option><option>service</option></select></div><div><label for="lk">Picture style</label><select id="lk">${opts(KINDS)}</select></div><div><label for="ln">Name</label><input id="ln"></div><div><label for="lp">Price (₹)</label><input id="lp" type="number" min="1"></div><div><label for="lu">Per</label><input id="lu" placeholder="piece, sq ft, visit"></div><div><label for="ls">Stock</label><input id="ls" type="number" min="0" value="1"></div></div><div class="mt">${photoBox("Photo of the item")}<div class="mt"><button class="btn alt sm" data-act="aiItem">Fill details from photo with AI</button></div></div><div class="mt"><button class="btn" data-act="addItem">Add to my shop</button></div></div><h2>My items</h2>` +
      (data?.length ? data.map(l => `<div class="card"><div class="item"><div><h3>${esc(l.title)}</h3><span class="meta">${l.type}</span></div><label class="meta"><input type="checkbox" data-act="toggle" data-id="${l.id}"${l.active ? " checked" : ""} style="width:auto"> Available</label></div><div class="two mt"><div><label>Price</label><input type="number" value="${l.price}" data-chg="price" data-id="${l.id}"></div>${l.type == "furniture" ? `<div><label>Stock</label><input type="number" value="${l.stock}" data-chg="stock" data-id="${l.id}"></div>` : ""}</div><div class="mt"><button class="btn bad sm" data-act="delItem" data-id="${l.id}">Remove</button></div></div>`).join("") : '<div class="empty">Add your first item above.</div>');
  },
  async "seller:quotes"() {
    const { data } = await sb.from("quote_requests").select("*, quote_contacts(name,phone,address)").order("created_at", { ascending: false });
    const mine = (await sb.from("quote_offers").select("quote_id,price").eq("seller_id", U.id)).data || [];
    if (!data?.length) return '<div class="empty">No quote requests in your cities right now.</div>';
    return data.filter(q => q.customer_id !== U.id).map(q => { const o = mine.find(m => m.quote_id == q.id), c = q.quote_contacts?.[0] || q.quote_contacts;
      return `<div class="card"><h3>${esc(q.work_type)}</h3><div class="meta">${esc(q.description)}${q.size ? " · " + esc(q.size) : ""}</div><div class="meta">${esc(q.city)}${q.needed_by ? " · by " + esc(q.needed_by) : ""}${q.budget ? " · budget " + inr(q.budget) : ""}</div>` +
        (q.winner_seller == U.id ? `<div class="st done">Won. ${esc(c?.name)} · ${esc(c?.phone)} · ${esc(c?.address)}</div>` : o ? `<div class="st accepted">Your quote ${inr(o.price)} sent. Customer contact is shared if they accept.</div>` : `<div class="two mt"><div><label>Your price (₹)</label><input type="number" id="op${q.id}"></div><div><label>Note</label><input id="on${q.id}" placeholder="Material, days"></div></div><div class="mt"><button class="btn sm" data-act="offer" data-id="${q.id}">Send quote</button></div>`) + "</div>"; }).join("");
  },
  async "customer:help"() { return helpHtml(); },
  async "seller:help"() { return helpHtml(); },
  async "admin:tickets"() {
    const { data } = await sb.from("tickets").select("*, profiles(name,phone,role)").order("created_at", { ascending: false });
    if (!data?.length) return '<div class="empty">No tickets.</div>';
    return data.map(t => `<div class="card"><div class="item"><div><h3>${esc(t.topic)}</h3><div class="meta">${esc(t.profiles?.role)}: ${esc(t.profiles?.name)} | ${esc(t.profiles?.phone)}</div></div><div class="st ${t.status}">${t.status}</div></div><p>${esc(t.body)}</p>${t.status == "open" ? `<label for="ar${t.id}">Your reply</label><textarea id="ar${t.id}" rows="2"></textarea><div class="item mt"><button class="btn alt sm" data-act="aiReply" data-id="${t.id}">AI draft reply</button><button class="btn sm" data-act="resolve" data-id="${t.id}">Send and resolve</button></div>` : `<div class="meta">Reply: ${esc(t.reply)}</div>`}</div>`).join("");
  },
  async "admin:sellers"() {
    const { data } = await sb.from("sellers").select("*, profiles(phone,suspended)");
    return (data || []).map(s => `<div class="card item"><div><h3>${esc(s.shop_name)}${s.profiles?.suspended ? " (suspended)" : ""}</h3><div class="meta">${esc(s.profiles?.phone)} | ${s.cities.length} cities</div></div><button class="btn ${s.profiles?.suspended ? "" : "bad "}sm" data-act="suspend" data-id="${s.id}" data-v="${!s.profiles?.suspended}">${s.profiles?.suspended ? "Reinstate" : "Suspend"}</button></div>`).join("") || '<div class="empty">No sellers.</div>';
  },
  async "admin:customers"() {
    const { data } = await sb.from("profiles").select("name,phone,city").eq("role", "customer");
    return (data || []).map(u => `<div class="card"><h3>${esc(u.name)}</h3><div class="meta">${esc(u.phone)} | ${esc(u.city)}</div></div>`).join("") || '<div class="empty">No customers.</div>';
  },
  async "admin:listings"() {
    const { data } = await sb.from("listings").select("*, sellers(shop_name)").order("created_at", { ascending: false });
    return (data || []).map(l => `<div class="card item"><div><h3>${esc(l.title)}</h3><div class="meta">${esc(l.sellers?.shop_name)} | ${inr(l.price)} per ${esc(l.unit)}</div></div><button class="btn bad sm" data-act="delItem" data-id="${l.id}">Remove</button></div>`).join("") || '<div class="empty">No listings.</div>';
  },
};
async function helpHtml() {
  const { data } = await sb.from("tickets").select("*").eq("user_id", U.id).order("created_at", { ascending: false });
  return `<h2>Need help?</h2><div class="card"><label for="ht">Topic</label><select id="ht">${opts(["Booking problem","Quote problem","Payment","Behaviour of seller or customer","Account or login","Other"])}</select><div class="mt"><label for="hx">Describe the issue</label><textarea id="hx" rows="3"></textarea></div><div class="mt"><button class="btn" data-act="ticket">Send to admin</button></div></div>` + (data || []).map(t => `<div class="card"><div class="item"><b>${esc(t.topic)}</b><span class="st ${t.status}">${t.status}</span></div><div class="meta">${esc(t.body)}</div>${t.reply ? `<div class="mt"><b>Admin:</b> ${esc(t.reply)}</div>` : ""}</div>`).join("");
}
function results() {
  const c = CATS.find(x => x[0] == st.cat), q = st.q.toLowerCase().split(/\s+/).filter(Boolean);
  let L = st.L.filter(l => l.seller_id !== U.id && l.sellers?.cities.includes(st.city) && (l.type == "service" || l.stock > 0) &&
    (st.cat == "all" || (st.cat == "services" ? l.type == "service" : l.type == "furniture" && c[2].includes(l.kind))) &&
    q.every(t => (l.title + " " + l.kind + " " + l.type + " " + l.sellers.shop_name + (l.kind == "wardrobe" ? " cupboard" : "")).toLowerCase().includes(t)));
  if (st.sort) L.sort((a, b) => st.sort == "lo" ? a.price - b.price : b.price - a.price);
  if (!L.length) return '<div class="empty">Nothing matches here. Try another city or ask for a quote.</div>';
  return `<div class="meta mt">${L.length} items in ${esc(st.city)}</div><div class="pg mt">${L.map(l => `<div>${thumb(l)}<div class="mt">${esc(l.title)}</div><div class="pp">${inr(l.price)} <span class="meta">per ${esc(l.unit)}</span></div><div class="meta">${esc(l.sellers.shop_name)}</div><button class="btn sm mt" style="width:100%" data-act="book" data-id="${l.id}">Book now</button></div>`).join("")}</div>`;
}

/* ---------- actions ---------- */
const A = {
  saveCfg() { const u = val("su"), k = val("sk"); if (!/^https:\/\/[a-z0-9-]+\.supabase\.co$/.test(u) || k.length < 20) return toast("Check the URL and key"); localStorage.setItem("ww_url", u); localStorage.setItem("ww_key", k); location.reload(); },
  role(e) { want = e.dataset.v; localStorage.setItem("ww_role", want); render(); },
  mode(e) { mode = e.dataset.v; render(); },
  tab(e) { tab = e.dataset.v; render(); },
  cat(e) { st.cat = e.dataset.v; render(); },
  chip(e) { e.classList.toggle("on"); },
  async login() { const { error } = await sb.auth.signInWithPassword({ email: val("em"), password: val("pw") }); if (error) toast(error.message); },
  async signup() { if (val("pw").length < 8) return toast("Password needs 8 or more characters"); const { error } = await sb.auth.signUp({ email: val("em"), password: val("pw"), options: { emailRedirectTo: location.origin } }); if (error) return toast(error.message); toast("Check your email to confirm, then log in"); mode = "login"; render(); },
  logout() { sb.auth.signOut(); },
  async aiOnb() { const S = false, t = val("ai"); if (!t && !(S && photo)) return toast("Write a few words first");
    const r = await ai(S ? "seller" : "customer", t, S && photo ? photo.url.split(",")[1] : ""); if (!r) return;
    if (S) { $("sn").value = r.shop_name || ""; $("sd").value = r.description || ""; $("ss").value = r.specialities || ""; document.querySelectorAll("#chips button").forEach(b => { if ((r.cities || []).includes(b.textContent)) b.classList.add("on"); }); }
    else { $("nm").value = r.name || ""; if (r.city) $("ct").value = r.city; $("ad").value = r.address || ""; } toast("Filled by AI. Please check"); },
  async createProfile() { const S = false, ph = val("ph").replace(/\D/g, ""), cities = [...document.querySelectorAll("#chips .on")].map(b => b.textContent);
    if (!val("nm") || ph.length != 10) return toast("Enter your name and a 10-digit phone");
    if (S && (!val("sn") || !cities.length || !photo)) return toast("Add shop name, cities and a photo");
    if (!S && val("ad").length < 5) return toast("Please add your address");
    const p = await sb.from("profiles").insert({ id: U.id, role: "customer", name: val("nm"), phone: ph, city: val("ct"), address: S ? null : val("ad") }); if (p.error) return toast(p.error.message);
    if (S) { const path = await upload(photo); const s = await sb.from("sellers").insert({ id: U.id, shop_name: val("sn"), description: val("sd"), specialities: val("ss"), cities, photo_path: path }); if (s.error) return toast(s.error.message); }
    photo = null; toast("Welcome to Woodwala"); load(); },
  async book(e) { const l = st.L.find(x => x.id == e.dataset.id), d = $("dlg");
    d.innerHTML = `<h3>${esc(l.title)}</h3><div class="meta">${inr(l.price)} per ${esc(l.unit)}</div><div class="two mt"><div><label for="bn">Name</label><input id="bn" value="${esc(P.name)}"></div><div><label for="bp">Phone</label><input id="bp" value="${esc(P.phone)}"></div><div><label for="bq">Quantity</label><input id="bq" type="number" min="1" value="1"></div><div><label for="bd">Preferred date</label><input id="bd" type="date"></div></div><div class="mt"><label for="ba">Address</label><input id="ba" value="${esc(P.address)}"></div><div class="mt meta">Your phone and address are shared with the seller only after they accept.</div><div class="item mt"><button class="btn alt" data-act="close">Cancel</button><button class="btn" data-act="confirmBook" data-id="${l.id}">Confirm</button></div>`; d.showModal(); },
  setws(e) { ws = e.dataset.v; localStorage.setItem("ww_mode", ws); render(); },
  async aiShop() { const t = val("ai"); if (!t && !photo) return toast("Add a few words or a photo first"); const r = await ai("seller", t, photo ? photo.url.split(",")[1] : ""); if (!r) return; $("sn").value = r.shop_name || ""; $("sd").value = r.description || ""; $("ss").value = r.specialities || ""; document.querySelectorAll("#chips button").forEach(b => { if ((r.cities || []).includes(b.textContent)) b.classList.add("on"); }); toast("Filled by AI. Please check"); },
  async createShop() { const cities = [...document.querySelectorAll("#chips .on")].map(b => b.textContent); if (!val("sn") || !cities.length || !photo) return toast("Add shop name, cities and a photo"); const path = await upload(photo); if (!path) return; const x = await sb.from("sellers").insert({ id: U.id, shop_name: val("sn"), description: val("sd"), specialities: val("ss"), cities, photo_path: path }); if (x.error) return toast(x.error.message); photo = null; toast("Your shop is open"); load(); },
  close() { $("dlg").close(); },
  async confirmBook(e) { const l = st.L.find(x => x.id == e.dataset.id);
    const r = await rpc("place_booking", { p_listing: l.id, p_qty: +val("bq") || 1, p_date: val("bd") || null, p_name: val("bn"), p_phone: val("bp").replace(/\D/g, ""), p_address: val("ba"), p_city: st.city });
    if (r) { $("dlg").close(); toast("Booked. The seller will confirm soon"); tab = "orders"; render(); } },
  async sendQuote() { if (val("qd").length < 3 || val("qa").length < 5) return toast("Describe the work and add the address");
    const r = await rpc("create_quote", { p_type: val("qt"), p_desc: val("qd"), p_size: val("qs"), p_budget: +val("qb") || null, p_city: val("qc"), p_needed: val("qn") || null, p_name: P.name, p_phone: P.phone, p_address: val("qa") }); if (r) { toast("Quote request sent"); render(); } },
  async accOffer(e) { if (await rpc("accept_offer", { p_offer: e.dataset.id })) { toast("Quote accepted"); render(); } },
  async bstat(e) { if (await rpc("set_booking_status", { p_id: e.dataset.id, p_status: e.dataset.v })) render(); },
  async offer(e) { const id = e.dataset.id, p = +val("op" + id); if (!(p > 0)) return toast("Enter your price"); if (await rpc("submit_offer", { p_quote: id, p_price: p, p_note: val("on" + id) })) { toast("Quote sent"); render(); } },
  async aiItem() { if (!photo) return toast("Upload a photo first"); const r = await ai("listing", "", photo.url.split(",")[1]); if (!r) return;
    $("ln").value = r.title || ""; $("lt").value = r.type; if (KINDS.includes(r.kind)) $("lk").value = r.kind; if (r.price > 0) $("lp").value = Math.round(r.price); $("lu").value = r.unit || ""; toast("Filled by AI. Please check the price"); },
  async addItem() { const t = val("lt"), price = +val("lp"); if (!val("ln") || !(price > 0) || !val("lu")) return toast("Enter name, price and unit");
    const path = await upload(photo); const r = await sb.from("listings").insert({ seller_id: U.id, type: t, kind: val("lk"), title: val("ln"), price, unit: val("lu"), stock: t == "furniture" ? +val("ls") || 0 : 0, photo_path: path });
    if (r.error) return toast(r.error.message); photo = null; toast("Added to your shop"); render(); },
  async toggle(e) { const r = await sb.from("listings").update({ active: e.checked }).eq("id", e.dataset.id); toast(r.error ? r.error.message : e.checked ? "Item is live" : "Item hidden"); },
  async delItem(e) { const r = await sb.from("listings").delete().eq("id", e.dataset.id); if (r.error) toast(r.error.message); else render(); },
  async ticket() { if (val("hx").length < 3) return toast("Describe the issue first"); const r = await sb.from("tickets").insert({ user_id: U.id, topic: val("ht"), body: val("hx") }); if (r.error) toast(r.error.message); else { toast("Sent. Admin will reply here"); render(); } },
  async aiReply(e) { const t = (await sb.from("tickets").select("topic,body").eq("id", e.dataset.id).single()).data, r = await ai("reply", t.topic + ": " + t.body); if (r) $("ar" + e.dataset.id).value = r.reply; },
  async resolve(e) { const r = val("ar" + e.dataset.id); if (!r) return toast("Write a reply first"); const x = await sb.from("tickets").update({ reply: r, status: "resolved" }).eq("id", e.dataset.id); if (x.error) toast(x.error.message); else { toast("Ticket resolved"); render(); } },
  async suspend(e) { const x = await sb.from("profiles").update({ suspended: e.dataset.v == "true" }).eq("id", e.dataset.id); if (x.error) toast(x.error.message); else render(); },
};
document.addEventListener("click", e => { const el = e.target.closest("[data-act]"); if (el && A[el.dataset.act] && el.type != "checkbox") A[el.dataset.act](el); });
document.addEventListener("change", async e => {
  const t = e.target;
  if (t.dataset.act == "toggle") A.toggle(t);
  else if (t.dataset.chg) { const v = +t.value; if (v < 0 || (t.dataset.chg == "price" && v <= 0)) return toast("Enter a valid number"); const r = await sb.from("listings").update({ [t.dataset.chg]: v }).eq("id", t.dataset.id); toast(r.error ? r.error.message : "Updated"); }
  else if (t.id == "pf" && t.files[0]) { photo = await resize(t.files[0]); $("pv").innerHTML = `<img alt="Preview" src="${photo.url}" style="width:100%;max-height:170px;object-fit:cover;border-radius:10px;margin:8px 0">`; }
  else if (t.id == "ctf") { st.city = t.value; $("res").innerHTML = results(); }
  else if (t.id == "so") { st.sort = t.value; $("res").innerHTML = results(); }
});
document.addEventListener("input", e => { if (e.target.id == "q") { st.q = e.target.value; $("res").innerHTML = results(); } });
