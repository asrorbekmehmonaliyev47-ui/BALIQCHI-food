(() => {
  const cfg = window.BALIQCHI_CONFIG || {};
  const $ = id => document.getElementById(id);
  const toast = msg => { const el=$("toast"); el.textContent=msg; el.classList.remove("hidden"); setTimeout(()=>el.classList.add("hidden"),3500); };
  $("year").textContent = new Date().getFullYear();
  if (!window.supabase || !cfg.SUPABASE_URL || cfg.SUPABASE_URL.includes("YOUR-PROJECT") || !cfg.SUPABASE_ANON_KEY || cfg.SUPABASE_ANON_KEY.includes("YOUR_SUPABASE")) {
    $("auth-view").classList.remove("hidden");
    $("auth-form").addEventListener("submit",e=>{e.preventDefault();toast("Avval config.js faylida Supabase URL va anon key kiriting.");});
    $("signup-btn").addEventListener("click",()=>toast("Avval config.js faylini sozlang."));
    return;
  }
  const db = window.supabase.createClient(cfg.SUPABASE_URL,cfg.SUPABASE_ANON_KEY);
  let user=null, profile=null, restaurants=[], products=[], cart={}, activeTab="food", isOnline=false;
  const money = n => new Intl.NumberFormat("uz-UZ").format(Number(n||0))+" so‘m";
  const esc = s => String(s??"").replace(/[&<>"']/g,c=>({"&":"&amp;","<":"&lt;",">":"&gt;",'"':"&quot;","'":"&#39;"}[c]));
  async function auth(mode){
    const email=$("auth-email").value.trim(), password=$("auth-password").value;
    if(!email||!password) return toast("Email va parolni kiriting.");
    const res = mode==="signup" ? await db.auth.signUp({email,password}) : await db.auth.signInWithPassword({email,password});
    if(res.error) return toast(res.error.message);
    if(mode==="signup" && !res.data.session) toast("Emailingizga tasdiqlash xati yuborildi. Tasdiqlab, keyin kiring.");
    else await boot();
  }
  $("auth-form").addEventListener("submit",e=>{e.preventDefault();auth("login");});
  $("signup-btn").addEventListener("click",()=>auth("signup"));
  $("logout").addEventListener("click",async()=>{await db.auth.signOut();location.reload();});
  $("refresh").addEventListener("click",loadCatalog);
  $("tabs").addEventListener("click",e=>{const b=e.target.closest("[data-tab]");if(b)showTab(b.dataset.tab);});
  function showTab(tab){activeTab=tab;["food","orders","cart","restaurant","courier","admin"].forEach(x=>$(`${x}-panel`).classList.toggle("hidden",x!==tab));document.querySelectorAll(".tab").forEach(b=>b.classList.toggle("active",b.dataset.tab===tab));if(tab==="orders")loadOrders();if(tab==="cart")renderCart();if(tab==="restaurant")loadRestaurantOrders();if(tab==="courier")loadCourier();if(tab==="admin")loadAdmin();}
  function setRoleTabs(){const role=profile?.role;$("restaurant-tab").classList.toggle("hidden",!["restaurant_owner","admin"].includes(role));$("courier-tab").classList.toggle("hidden",!["courier","admin"].includes(role));$("admin-tab").classList.toggle("hidden",role!=="admin");}
  async function boot(){
    const {data:{user:u}}=await db.auth.getUser();user=u;
    if(!user){$("auth-view").classList.remove("hidden");$("app-view").classList.add("hidden");$("user-label").textContent="Mehmon";return;}
    const p=await db.from("profiles").select("*").eq("id",user.id).maybeSingle();
    if(p.error) return toast(p.error.message);profile=p.data;
    $("auth-view").classList.add("hidden");$("app-view").classList.remove("hidden");$("logout").classList.remove("hidden");$("user-label").textContent=profile?.full_name||user.email||"Foydalanuvchi";setRoleTabs();
    await loadCatalog();showTab("food");
  }
  async function loadCatalog(){
    const r=await db.from("restaurants").select("*").order("name");if(r.error)return toast(r.error.message);restaurants=r.data||[];
    $("restaurants").innerHTML=restaurants.length?restaurants.map(x=>`<article class="restaurant"><div class="food-emoji">🏪</div><h3>${esc(x.name)}</h3><p class="muted">${esc(x.description||x.address)}</p><span class="pill">${x.is_open?"Ochiq":"Yopiq"}</span> <span class="price">${money(x.delivery_fee)} yetkazish</span></article>`).join(""):"<p class='muted'>Hozircha restoran yo‘q. Restoran panelidan yoki Supabase orqali restoran qo‘shing.</p>";
    const q=await db.from("products").select("id,restaurant_id,name,description,price,image_url,is_available,restaurants(name)").eq("is_available",true).order("name");
    if(q.error)return toast(q.error.message);products=q.data||[];
    $("products").innerHTML=products.length?products.map(p=>`<article class="product"><div class="food-emoji">${p.image_url?`<img src="${esc(p.image_url)}" alt="" style="width:100%;height:100%;object-fit:cover;border-radius:12px">`:"🍽️"}</div><h3>${esc(p.name)}</h3><p class="muted">${esc(p.restaurants?.name||"Restoran")}</p><p>${esc(p.description||"Mazali taom")}</p><div class="price">${money(p.price)}</div><button class="btn" data-add="${p.id}">Savatga qo‘shish</button></article>`).join(""):"<p class='muted'>Hozircha taom yo‘q.</p>";
  }
  $("products").addEventListener("click",e=>{const b=e.target.closest("[data-add]");if(!b)return;const p=products.find(x=>x.id===b.dataset.add);if(!p)return;if(Object.keys(cart).length&&Object.values(cart)[0].restaurant_id!==p.restaurant_id)return toast("Bir buyurtmada faqat bitta restoran taomlari bo‘lishi mumkin.");cart[p.id]={...p,qty:(cart[p.id]?.qty||0)+1};updateCount();toast("Savatga qo‘shildi.");});
  function updateCount(){$("cart-count").textContent=Object.values(cart).reduce((s,x)=>s+x.qty,0);}
  function renderCart(){const items=Object.values(cart);$("cart-items").innerHTML=items.length?items.map(x=>`<div class="order-card"><b>${esc(x.name)}</b> · ${money(x.price)} × ${x.qty} <button class="btn btn-light" data-remove="${x.id}">−</button> <button class="btn btn-light" data-plus="${x.id}">+</button></div>`).join("")+`<h3>Jami: ${money(items.reduce((s,x)=>s+x.price*x.qty,0))} + yetkazish</h3>`:"<p class='muted'>Savat hozircha bo‘sh.</p>";}
  $("cart-items").addEventListener("click",e=>{const rm=e.target.closest("[data-remove]"),pl=e.target.closest("[data-plus]");const id=(rm||pl)?.dataset.remove||(pl?.dataset.plus);if(!id||!cart[id])return;if(rm)cart[id].qty--;else cart[id].qty++;if(cart[id].qty<=0)delete cart[id];updateCount();renderCart();});
  $("place-order").addEventListener("click",async()=>{
    const items=Object.values(cart);if(!items.length)return toast("Savat bo‘sh.");if(!user)return toast("Avval tizimga kiring.");
    const details=$("address-details").value.trim(),lat=Number($("address-lat").value),lng=Number($("address-lng").value);
    if(!details||!Number.isFinite(lat)||!Number.isFinite(lng)||!$("address-lat").value||!$("address-lng").value)return toast("Manzil va xarita koordinatalarini kiriting.");
    const a=await db.from("addresses").insert({label:$("address-label").value.trim()||"Manzil",details,lat,lng}).select("id").single();if(a.error)return toast(a.error.message);
    const method=$("pay-method").value, restaurantId=items[0].restaurant_id;
    const placed=await db.rpc("place_order",{p_restaurant:restaurantId,p_address:a.data.id,p_items:items.map(x=>({product_id:x.id,qty:x.qty})),p_method:method,p_note:$("order-note").value.trim()||null});
    if(placed.error)return toast(placed.error.message);
    cart={};updateCount();renderCart();toast("Buyurtma yuborildi!");showTab("orders");
  });
  async function loadOrders(){const q=await db.from("orders").select("id,number,status,total,created_at,restaurants(name)").eq("customer_id",user.id).order("created_at",{ascending:false});if(q.error)return toast(q.error.message);$("my-orders").innerHTML=q.data.length?q.data.map(o=>`<article class="order-card"><div class="order-top"><span>Buyurtma #${o.number}</span><span class="pill">${esc(o.status)}</span></div><p>${esc(o.restaurants?.name||"Restoran")} · ${money(o.total)}</p><small class="muted">${new Date(o.created_at).toLocaleString("uz-UZ")}</small></article>`).join(""):"<p class='muted'>Hali buyurtma yo‘q.</p>";}
  async function loadRestaurantOrders(){
    const owned=await db.from("restaurant_users").select("restaurant_id").eq("user_id",user.id);if(owned.error)return toast(owned.error.message);
    const ids=(owned.data||[]).map(x=>x.restaurant_id);if(!ids.length){$("restaurant-orders").innerHTML="<p class='muted'>Hisobingizga restoran biriktirilmagan.</p>";return;}
    const q=await db.from("orders").select("id,number,status,total,created_at,restaurant_id").in("restaurant_id",ids).order("created_at",{ascending:false});if(q.error)return toast(q.error.message);
    $("restaurant-orders").innerHTML=q.data.map(o=>`<article class="order-card"><div class="order-top">Buyurtma #${o.number}<span class="pill">${esc(o.status)}</span></div><p>${money(o.total)}</p>${o.status==="sent"?`<button class="btn" data-status="${o.id}" data-next="accepted">Qabul qilish</button> <button class="btn btn-outline" data-status="${o.id}" data-next="rejected">Rad etish</button>`:""}${o.status==="accepted"?`<button class="btn" data-status="${o.id}" data-next="preparing">Tayyorlanmoqda</button>`:""}</article>`).join("")||"<p>Buyurtma yo‘q.</p>";
  }
  $("restaurant-orders").addEventListener("click",async e=>{const b=e.target.closest("[data-status]");if(!b)return;const x=await db.rpc("set_order_status",{p_order:b.dataset.status,p_new:b.dataset.next});if(x.error)return toast(x.error.message);toast("Buyurtma holati yangilandi.");loadRestaurantOrders();});
  $("online-toggle").addEventListener("click",async()=>{isOnline=!isOnline;const r=await db.rpc("set_online",{p:isOnline});if(r.error){isOnline=!isOnline;return toast(r.error.message);} $("online-toggle").textContent=isOnline?"Offline bo‘lish":"Online bo‘lish";loadCourier();});
  async function loadCourier(){
    const av=await db.rpc("available_deliveries");if(av.error){$("available-deliveries").innerHTML=`<p class="muted">${esc(av.error.message)}</p>`;}else $("available-deliveries").innerHTML=(av.data||[]).map(d=>`<article class="delivery-card"><b>Buyurtma #${d.number}</b><p>${esc(d.restaurant)} → ${esc(d.customer_address)}</p><p>${d.distance_km} km · ${money(d.fee)}</p><button class="btn" data-accept="${d.order_id}">Qabul qilish</button></article>`).join("")||"<p class='muted'>Hozircha mavjud yetkazma yo‘q.</p>";
    const mine=await db.from("deliveries").select("order_id,stage,orders(number,address)").eq("courier_id",user.id).neq("stage","delivered");if(mine.error)return toast(mine.error.message);
    $("active-delivery").innerHTML=(mine.data||[]).map(d=>`<article class="delivery-card"><b>Buyurtma #${d.orders?.number}</b><p>${esc(d.orders?.address)}</p><p>Holat: ${esc(d.stage)}</p><button class="btn" data-advance="${d.order_id}">Keyingi bosqich</button></article>`).join("")||"<p class='muted'>Faol yetkazma yo‘q.</p>";
  }
  $("available-deliveries").addEventListener("click",async e=>{const b=e.target.closest("[data-accept]");if(!b)return;const r=await db.rpc("accept_delivery",{p_order:b.dataset.accept});if(r.error)return toast(r.error.message);toast("Buyurtma sizga biriktirildi.");loadCourier();});
  $("active-delivery").addEventListener("click",async e=>{const b=e.target.closest("[data-advance]");if(!b)return;const r=await db.rpc("advance_delivery",{p_order:b.dataset.advance});if(r.error)return toast(r.error.message);toast("Yetkazish bosqichi yangilandi: "+r.data);loadCourier();});
  async function loadAdmin(){const [o,r,c]=await Promise.all([db.from("orders").select("id,number,status,total,created_at").order("created_at",{ascending:false}).limit(50),db.from("restaurants").select("id,name,is_open"),db.from("couriers").select("user_id,is_approved,is_blocked,is_online")]);if(o.error||r.error||c.error)return toast((o.error||r.error||c.error).message);$("admin-content").innerHTML=`<h3>So‘nggi buyurtmalar (${o.data.length})</h3>${o.data.map(x=>`<p class="order-card">#${x.number} · ${esc(x.status)} · ${money(x.total)}</p>`).join("")}<h3>Restoranlar (${r.data.length})</h3>${r.data.map(x=>`<p>${esc(x.name)} — ${x.is_open?"Ochiq":"Yopiq"}</p>`).join("")}<h3>Kuryerlar (${c.data.length})</h3>${c.data.map(x=>`<p>${esc(x.user_id)} — ${x.is_approved?"Tasdiqlangan":"Tasdiqlanmagan"}</p>`).join("")}`;}
  db.auth.onAuthStateChange((_event,session)=>{if(session?.user&&!user)boot();if(!session?.user&&user)location.reload();});
  boot();
})();