/* ========= EDIT THIS PART ========= */
const CAFE = {
  name: "Midnight Brew",
  tagline: "Order if you dare. We serve after dark.",
  upiId: "",        // your GPay UPI ID, e.g. "yourcafe@okbizaxis"
  payeeName: "Midnight Brew",
  whatsapp: ""      // number that receives orders, with country code, digits only, e.g. "9198XXXXXXXX"
};
const MENU = {
  "Pizza": [
    ["p1","Graveyard Margherita","Tomato, mozzarella, basil",199],
    ["p2","Witch's Garden","Capsicum, onion, olive, corn",249],
    ["p3","Hellfire Paneer","Spiced paneer, jalapeno, chilli",279]
  ],
  "Beverages": [
    ["b1","Black Coffee of Souls","Strong, hot, no mercy",99],
    ["b2","Ghost Cold Coffee","Chilled, creamy, vanilla",149],
    ["b3","Vampire Cooler","Watermelon and mint",129],
    ["b4","Cauldron Chai","Masala tea",49]
  ],
  "Bites": [
    ["s1","Bone Fries","Salted crispy fries",119],
    ["s2","Phantom Garlic Bread","Cheese and herbs",139]
  ],
  "Desserts": [
    ["d1","Coffin Brownie","Warm chocolate brownie",149],
    ["d2","Full Moon Sundae","Vanilla ice cream, caramel",129]
  ]
};
/* ================================== */

const $ = id => document.getElementById(id);
const rupee = n => "₹" + n.toLocaleString("en-IN");
const items = Object.values(MENU).flat().map(([id,name,desc,price]) => ({id,name,desc,price}));
const byId = Object.fromEntries(items.map(i => [i.id,i]));
const store = {
  get(k){ try { return JSON.parse(localStorage.getItem(k)); } catch { return null; } },
  set(k,v){ try { localStorage.setItem(k, JSON.stringify(v)); } catch {} }
};
let cart = store.get("cart") || {};
for (const id in cart) if (!byId[id]) delete cart[id];
let order = store.get("order2");

function el(tag, cls, text){
  const e = document.createElement(tag);
  if (cls) e.className = cls;
  if (text !== undefined) e.textContent = text;
  return e;
}
const total = () => Object.entries(cart).reduce((s,[id,q]) => s + byId[id].price*q, 0);
const count = () => Object.values(cart).reduce((a,b) => a+b, 0);

function control(id){
  const q = cart[id] || 0, name = byId[id].name;
  const box = el("div","qty");
  box.dataset.id = id;
  const btn = (label, aria, delta, cls) => {
    const b = el("button", cls, label);
    b.type = "button";
    b.setAttribute("aria-label", aria);
    b.onclick = () => change(id, delta, b);
    return b;
  };
  if (!q) box.append(btn("Add", "Add " + name, 1));
  else box.append(btn("−", "Remove one " + name, -1), el("span","",q), btn("+", "Add one " + name, 1));
  return box;
}

function change(id, delta, from){
  const inSheet = $("sheet").contains(from);
  cart[id] = Math.min(20, (cart[id]||0) + delta);
  if (cart[id] <= 0) delete cart[id];
  store.set("cart", cart);
  render();
  const scope = inSheet ? $("lines") : $("menu");
  const box = scope.querySelector('[data-id="'+id+'"]');
  if (box) box.lastElementChild.focus({preventScroll:true});
}

function render(){
  document.querySelectorAll("#menu .qty").forEach(q => q.replaceWith(control(q.dataset.id)));
  $("bar").hidden = location.hash === "#order" || (!count() && !order);
  $("count").textContent = count() ? "View cart (" + count() + ")" : "Your order #" + (order && order.code);
  $("barTotal").textContent = rupee(count() ? total() : order ? order.total : 0);
  $("lines").replaceChildren(...Object.keys(cart).map(id => {
    const row = el("div","item"), info = el("div","info");
    info.append(el("h3","",byId[id].name), el("div","price",rupee(byId[id].price * cart[id])));
    row.append(info, control(id));
    return row;
  }));
  if (!count()) $("lines").append(el("p","note","Your cart is empty. Add something from the menu."));
  $("total").textContent = rupee(total());
}

function payLinks(){
  const q = "pa=" + encodeURIComponent(CAFE.upiId).replace("%40","@")
    + "&pn=" + encodeURIComponent(CAFE.payeeName)
    + "&am=" + order.total.toFixed(2)
    + "&cu=INR&tn=" + encodeURIComponent("Order " + order.code + " Table " + order.table);
  const any = "upi://pay?" + q;
  let gpay = any;
  if (/android/i.test(navigator.userAgent))
    gpay = "intent://pay?" + q + "#Intent;scheme=upi;package=com.google.android.apps.nbu.paisa.user;end";
  else if (/iphone|ipad|ipod/i.test(navigator.userAgent))
    gpay = "gpay://upi/pay?" + q;
  return {gpay, any};
}

function showSheet(){
  $("sheetTitle").textContent = "Your cart";
  if (!$("sheet").open) $("sheet").showModal();
}

function setSlide(x){
  $("knob").style.transform = "translateX(" + x + "px)";
  $("fill").style.width = (64 + x) + "px";
}
const maxSlide = () => $("slider").clientWidth - 62;

function pay(){
  setSlide(maxSlide());
  $("after").hidden = false;
  const upi = !!CAFE.upiId;
  $("gpay").hidden = $("anyUpi").hidden = $("copy").hidden = !upi;
  if (upi) {
    $("afterText").textContent = "Opening GPay… Once paid, show the success screen at the desk. Thank you! If nothing opened, pay " + rupee(order.total) + " to " + CAFE.upiId;
    location.href = payLinks().gpay;
  } else {
    $("afterText").textContent = "Demo only: GPay would open here with " + rupee(order.total) + " filled in. No money was taken. Thank you for visiting!";
  }
}

function showPage(){
  const onOrder = location.hash === "#order" && !!order;
  $("orderPage").hidden = !onOrder;
  document.querySelector("header").hidden = document.querySelector("nav").hidden = $("menu").hidden = onOrder;
  render();
  if (!onOrder) return;
  $("bar").hidden = true;
  $("hello").textContent = "Thank you, " + order.name;
  $("greet").textContent = "Your order #" + order.code + " for table " + order.table + (CAFE.whatsapp ? ". Send it to the kitchen below, then pay." : " is noted. Sit back, if you dare.");
  $("summary").replaceChildren(...order.lines.map(l => {
    const row = el("div","row");
    row.append(el("span","",l.qty + " × " + l.name), el("span","",rupee(l.amount)));
    return row;
  }));
  if (order.note) $("summary").append(el("p","note","Note: " + order.note));
  $("due").textContent = rupee(order.total);
  $("send").hidden = !CAFE.whatsapp;
  if (CAFE.whatsapp) {
    const text = "New order #" + order.code + "\nTable: " + order.table + "\nName: " + order.name + "\n\n"
      + order.lines.map(l => l.qty + " x " + l.name).join("\n") + "\n\nTotal: " + rupee(order.total)
      + (order.note ? "\nNote: " + order.note : "");
    $("send").href = "https://wa.me/" + CAFE.whatsapp + "?text=" + encodeURIComponent(text);
  }
  if (CAFE.upiId) { const l = payLinks(); $("gpay").href = l.gpay; $("anyUpi").href = l.any; }
  setSlide(0);
  $("after").hidden = true;
  $("cashText").textContent = "";
  $("copy").textContent = "Copy UPI ID";
  scrollTo(0,0);
}

let startX = null, pos = 0;
$("knob").onpointerdown = e => { startX = e.clientX; pos = 0; $("knob").setPointerCapture(e.pointerId); };
$("knob").onpointermove = e => {
  if (startX === null) return;
  pos = Math.max(0, Math.min(maxSlide(), e.clientX - startX));
  setSlide(pos);
};
$("knob").onpointerup = () => {
  if (startX === null) return;
  startX = null;
  if (pos > maxSlide() * .85) pay(); else setSlide(0);
};
$("knob").onpointercancel = () => { startX = null; setSlide(0); };
$("knob").onclick = e => { if (e.detail === 0) pay(); };  // keyboard and screen readers
$("cash").onclick = () => {
  $("after").hidden = true; setSlide(0);
  $("cashText").textContent = "Please go to the desk and pay " + rupee(order.total) + " in cash. Tell them order #" + order.code + ". Thank you!";
};
$("back").onclick = () => { location.hash = ""; };
addEventListener("hashchange", showPage);

$("name").textContent = document.title = CAFE.name;
$("tagline").textContent = CAFE.tagline;
for (const [cat, list] of Object.entries(MENU)) {
  const sec = el("section"); sec.id = cat.toLowerCase();
  sec.append(el("h2","",cat));
  for (const [id,name,desc,price] of list) {
    const row = el("div","item"), info = el("div","info");
    info.append(el("h3","",name), el("p","",desc), el("div","price",rupee(price)));
    row.append(info, control(id));
    sec.append(row);
  }
  $("menu").append(sec);
  const a = el("a","",cat); a.href = "#" + sec.id; $("tabs").append(a);
}
$("table").value = (new URLSearchParams(location.search).get("table") || "").slice(0,4);

$("openCart").onclick = showSheet;
$("close").onclick = () => $("sheet").close();
$("form").onsubmit = e => {
  e.preventDefault();
  const name = $("cust").value.trim(), table = $("table").value.trim();
  const problem = !count() ? "Add at least one item first." : !name ? "Enter your name." : !table ? "Enter your table number." : "";
  $("error").textContent = problem;
  if (problem) return;
  order = {
    code: Math.random().toString(36).slice(2,6).toUpperCase(),
    name, table, note: $("msg").value.trim(), total: total(),
    lines: Object.entries(cart).map(([id,q]) => ({name: byId[id].name, qty: q, amount: byId[id].price * q}))
  };
  cart = {};
  store.set("cart", cart); store.set("order2", order);
  $("sheet").close();
  if (location.hash === "#order") showPage(); else location.hash = "order";
};
$("copy").onclick = async () => {
  try { await navigator.clipboard.writeText(CAFE.upiId); $("copy").textContent = "Copied"; }
  catch { $("copy").textContent = "Press and hold the UPI ID to copy"; }
};
$("again").onclick = () => {
  order = null; store.set("order2", null);
  location.hash = ""; showPage();
};
showPage();
