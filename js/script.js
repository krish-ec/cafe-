/* ========= EDIT THIS PART ========= */
const CAFE = {
  name: "Brew & Slice",
  tagline: "Fresh pizza, coffee and bites. Order right from your table.",
  upiId: "",        // your GPay UPI ID, e.g. "yourcafe@okbizaxis"
  payeeName: "Brew & Slice",
  whatsapp: ""      // number that receives orders, with country code, digits only, e.g. "9198XXXXXXXX"
};
const MENU = {
  "Pizza": [
    ["p1","Classic Margherita","Tomato, mozzarella, basil",199],
    ["p2","Garden Veggie","Capsicum, onion, olive, corn",249],
    ["p3","Spicy Paneer","Spiced paneer, jalapeno, chilli",279]
  ],
  "Beverages": [
    ["b1","Black Coffee","Strong and hot",99],
    ["b2","Vanilla Cold Coffee","Chilled and creamy",149],
    ["b3","Watermelon Mint Cooler","Fresh and light",129],
    ["b4","Masala Chai","Classic spiced tea",49]
  ],
  "Bites": [
    ["s1","Salted Fries","Crispy and golden",119],
    ["s2","Cheesy Garlic Bread","Cheese and herbs",139]
  ],
  "Desserts": [
    ["d1","Warm Brownie","Rich chocolate brownie",149],
    ["d2","Caramel Sundae","Vanilla ice cream, caramel",129]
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
  const r0 = from.getBoundingClientRect();
  cart[id] = Math.min(20, (cart[id]||0) + delta);
  if (cart[id] <= 0) delete cart[id];
  store.set("cart", cart);
  render();
  if (delta > 0 && !inSheet) fly(r0);
  bump();
  const scope = inSheet ? $("lines") : $("menu");
  const box = scope.querySelector('[data-id="'+id+'"]');
  if (box) box.lastElementChild.focus({preventScroll:true});
}

function render(){
  document.querySelectorAll("#menu .qty").forEach(q => q.replaceWith(control(q.dataset.id)));
  $("bar").hidden = location.hash === "#order" || location.hash === "#status" || (!count() && !order);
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

let paying = false;
function pay(){
  if (paying) return;
  paying = true;
  setSlide(maxSlide());
  const upi = !!CAFE.upiId;
  if (upi) {
    $("after").hidden = false;
    $("afterText").textContent = "Opening GPay. Once you have paid, come back here and tap the button below. If nothing opened, pay " + rupee(order.total) + " to " + CAFE.upiId;
    location.href = payLinks().gpay;
  } else {
    setTimeout(() => startTrack("gpay"), 450);   // demo: no real payment
  }
}

/* ---- processing, thank you, live order status ---- */
const STEPS = [
  ["Order confirmed", "Your ticket just hit the kitchen"],
  ["In the oven", "Hot stone, almost golden"],
  ["On its way", "Your tray is on its way to the table"],
  ["Reached your table", "Enjoy every bite"]
];
const T = 'font-family="Space Grotesk,sans-serif" text-anchor="middle"';
const PEP = (x,y) => `<ellipse cx="${x}" cy="${y}" rx="4.4" ry="1.8" fill="#b8392b"/>`;
const GREEN = "#1f7a3a", INK = "#16161a", LINE = "#d9d8cf";
const WAITER = `<circle cy="-14" r="14" fill="#f2c9a0"/><path d="M-14 -16A14 14 0 0 1 14 -16Z" fill="#3b2a20"/><circle cx="-5" cy="-13" r="1.8" fill="${INK}"/><circle cx="5" cy="-13" r="1.8" fill="${INK}"/><path d="M-5 -7Q0 -3 5 -7" stroke="${INK}" stroke-width="1.6" fill="none" stroke-linecap="round"/><path d="M-18 30V4Q-18 0 -12 0H12Q18 0 18 4V30Z" fill="${GREEN}"/>`;
const SCENES = [
 // 0 ticket and bell
 `<svg viewBox="0 0 320 200" aria-hidden="true"><line x1="0" y1="178" x2="320" y2="178" stroke="${LINE}"/>
  <g class="tk"><path d="M105 18H215V162L206 170L197 162L188 170L179 162L170 170L161 162L152 170L143 162L134 170L125 162L116 170L105 162Z" fill="#fff" stroke="${LINE}" stroke-width="2"/>
  <text x="160" y="42" ${T} font-size="13" font-weight="700" fill="${INK}">NEW ORDER</text>
  <text id="sceneCode" x="160" y="62" ${T} font-size="12" fill="#6a6a72"></text>
  <rect class="ln" style="--i:0" x="121" y="80" width="78" height="5" rx="2" fill="#c9c8c0"/><rect class="ln" style="--i:1" x="121" y="96" width="58" height="5" rx="2" fill="#c9c8c0"/>
  <rect class="ln" style="--i:2" x="121" y="112" width="70" height="5" rx="2" fill="#c9c8c0"/><rect class="ln" style="--i:3" x="121" y="128" width="46" height="5" rx="2" fill="#c9c8c0"/></g>
  <g transform="translate(264 62)"><g class="bellr"><circle cy="-4" r="2.5" fill="${GREEN}"/><path d="M-15 24Q-15 0 0 0Q15 0 15 24Z" fill="${GREEN}"/><rect x="-18" y="24" width="36" height="4" rx="2" fill="${GREEN}"/><circle cy="32" r="3" fill="${GREEN}"/></g></g></svg>`,
 // 1 oven
 `<svg viewBox="0 0 320 200" aria-hidden="true"><defs><radialGradient id="glow" cx="50%" cy="100%" r="85%"><stop offset="0" stop-color="#ffd27a"/><stop offset=".55" stop-color="#ff9a2e"/><stop offset="1" stop-color="#7a2e0a"/></radialGradient></defs>
  <rect x="190" y="26" width="22" height="50" fill="#e3e1d8" stroke="#c9c7bc" stroke-width="2"/>
  <circle class="sm" style="--i:0" cx="201" cy="24" r="7" fill="#c9c8c0"/><circle class="sm" style="--i:1" cx="199" cy="24" r="6" fill="#c9c8c0"/><circle class="sm" style="--i:2" cx="203" cy="24" r="7" fill="#c9c8c0"/>
  <path d="M80 180V108A80 72 0 0 1 240 108V180Z" fill="#ece9df" stroke="#c9c7bc" stroke-width="2"/>
  <path d="M96 150H125M195 150H224M92 128H122M198 128H228M108 108H128M192 108H212" stroke="#d3d0c4" stroke-width="2"/>
  <path class="glowp" d="M125 180V140A35 35 0 0 1 195 140V180Z" fill="url(#glow)"/>
  <path class="fl" style="--i:0" d="M132 180Q126 162 136 150Q138 164 146 158Q144 172 148 180Z" fill="#ffb347"/>
  <path class="fl" style="--i:1" d="M150 180Q144 158 156 140Q160 160 166 150Q168 168 172 180Z" fill="#ffe08a"/>
  <path class="fl" style="--i:2" d="M170 180Q166 164 176 152Q176 166 184 160Q184 172 188 180Z" fill="#ffb347"/>
  <g class="peel"><rect x="40" y="166" width="90" height="4" rx="2" fill="#8a6a46"/><ellipse cx="160" cy="168" rx="27" ry="7" fill="#d9913a"/><ellipse cx="160" cy="167.4" rx="23" ry="5.4" fill="#f0c25a"/>${PEP(150,167)}${PEP(163,169)}${PEP(172,166)}</g>
  <line x1="0" y1="180" x2="320" y2="180" stroke="${LINE}"/></svg>`,
 // 2 scooter delivery through a scrolling street
 `<svg viewBox="0 0 320 200" aria-hidden="true">
  <g class="scr3">${[0,320].map(x => `<g transform="translate(${x} 0)"><g fill="#fff" opacity=".9"><ellipse cx="50" cy="34" rx="22" ry="8"/><ellipse cx="66" cy="29" rx="14" ry="8"/><ellipse cx="210" cy="50" rx="26" ry="9"/><ellipse cx="228" cy="44" rx="14" ry="8"/></g></g>`).join("")}</g>
  <g class="scr1">${[0,320].map(x => `<g transform="translate(${x} 0)" fill="#e6e4da"><rect x="10" y="100" width="34" height="52"/><rect x="50" y="84" width="28" height="68"/><rect x="84" y="108" width="40" height="44"/><rect x="130" y="92" width="30" height="60"/><rect x="166" y="112" width="36" height="40"/><rect x="208" y="80" width="32" height="72"/><rect x="246" y="104" width="34" height="48"/><g fill="#fff"><rect x="18" y="110" width="6" height="6"/><rect x="30" y="122" width="6" height="6"/><rect x="58" y="94" width="6" height="6"/><rect x="58" y="112" width="6" height="6"/><rect x="140" y="102" width="6" height="6"/><rect x="216" y="92" width="6" height="6"/><rect x="216" y="110" width="6" height="6"/><rect x="254" y="114" width="6" height="6"/></g></g>`).join("")}</g>
  <rect y="148" width="320" height="4" fill="#cfcdc2"/>
  <g class="scr2">${[0,320].map(x => `<g transform="translate(${x} 0)"><rect x="40" y="134" width="4" height="14" fill="#9a724a"/><circle cx="42" cy="126" r="14" fill="#5fae6b"/><circle cx="50" cy="132" r="9" fill="#4f9a5c"/><rect x="170" y="134" width="4" height="14" fill="#9a724a"/><circle cx="172" cy="126" r="14" fill="#5fae6b"/><circle cx="164" cy="132" r="9" fill="#4f9a5c"/><rect x="268" y="124" width="3" height="24" fill="#8c8b84"/><circle cx="269.5" cy="122" r="4" fill="#f5b301"/></g>`).join("")}</g>
  <rect y="152" width="320" height="48" fill="#dcdbd2"/><line x1="0" y1="152" x2="320" y2="152" stroke="${LINE}"/>
  <line class="dash" x1="-20" y1="182" x2="340" y2="182" stroke="#fff" stroke-width="3" stroke-dasharray="16 14"/>
  <line class="sp" style="--i:0" x1="40" y1="100" x2="78" y2="100" stroke="#b5b4ab" stroke-width="2" stroke-linecap="round"/><line class="sp" style="--i:1" x1="30" y1="116" x2="70" y2="116" stroke="#b5b4ab" stroke-width="2" stroke-linecap="round"/><line class="sp" style="--i:2" x1="46" y1="132" x2="80" y2="132" stroke="#b5b4ab" stroke-width="2" stroke-linecap="round"/>
  <ellipse cx="165" cy="153" rx="62" ry="4" fill="#000" opacity=".12"/>
  <g transform="translate(165 0)"><g class="ride">
   ${[-34,36].map(cx => `<g transform="translate(${cx} 140)"><g class="wh"><circle r="12" fill="#2b2b30"/><circle r="7" fill="#e9e8e1"/><path d="M-7 0H7M0 -7V7" stroke="#9a9a92" stroke-width="1.5"/><circle r="2.2" fill="#2b2b30"/></g></g>`).join("")}
   <path d="M-46 128Q-44 112 -24 114L-12 128Z" fill="#17602d"/><rect x="-24" y="127" width="54" height="7" rx="3.5" fill="${GREEN}"/>
   <path d="M28 130L33 100" stroke="${GREEN}" stroke-width="7" stroke-linecap="round"/><path d="M30 98L42 96" stroke="${INK}" stroke-width="4" stroke-linecap="round"/><circle cx="42" cy="102" r="3.4" fill="#ffd27a"/><path d="M45 102L70 96L70 108Z" fill="#ffd27a" opacity=".25"/>
   <rect x="-22" y="110" width="22" height="6" rx="3" fill="${INK}"/>
   <g transform="translate(-58 96)"><rect width="38" height="24" rx="3" fill="#c99a5b" stroke="#a77a3f" stroke-width="1.5"/><path d="M0 7H38" stroke="#a77a3f" stroke-width="1.5"/><circle cx="19" cy="16" r="4.5" fill="${GREEN}"/><path class="wisp" style="--i:0" d="M10 -2Q6 -9 10 -15" stroke="#b5b4ab" stroke-width="2" fill="none" stroke-linecap="round"/><path class="wisp" style="--i:1" d="M24 -2Q20 -9 24 -15" stroke="#b5b4ab" stroke-width="2" fill="none" stroke-linecap="round"/></g>
   <path d="M-6 113L12 117L16 133" stroke="#3a3f55" stroke-width="8" fill="none" stroke-linecap="round" stroke-linejoin="round"/><rect x="11" y="131" width="12" height="5" rx="2.5" fill="${INK}"/>
   <rect x="-20" y="84" width="22" height="32" rx="9" fill="#f08a24"/>
   <path d="M-4 92L14 96L32 98" stroke="#f08a24" stroke-width="7" fill="none" stroke-linecap="round" stroke-linejoin="round"/><circle cx="33" cy="98" r="3.6" fill="#f2c9a0"/>
   <circle cx="-9" cy="74" r="9.5" fill="#f2c9a0"/><path d="M-20 74A11 11 0 0 1 2 74Z" fill="#fff" stroke="#d9d8cf"/><path d="M-20 71H2" stroke="${GREEN}" stroke-width="2.5"/><rect x="-1" y="72" width="7" height="5" rx="2" fill="#16161a" opacity=".75"/><path d="M-4 80Q0 83 4 80" stroke="${INK}" stroke-width="1.6" fill="none" stroke-linecap="round"/>
  </g></g></svg>`,
 // 3 arrived at table: silver cloche lifts to reveal the pizza
 `<svg viewBox="0 0 320 200" aria-hidden="true"><defs><radialGradient id="halo" cx="50%" cy="50%" r="50%"><stop offset="0" stop-color="#ffd27a" stop-opacity=".75"/><stop offset="1" stop-color="#ffd27a" stop-opacity="0"/></radialGradient><linearGradient id="dome" x1="0" x2="1"><stop offset="0" stop-color="#c3c8ce"/><stop offset=".35" stop-color="#f4f6f8"/><stop offset="1" stop-color="#aeb4bb"/></linearGradient></defs>
  <line x1="0" y1="182" x2="320" y2="182" stroke="${LINE}"/>
  <rect x="50" y="146" width="220" height="12" rx="5" fill="#b98b5e"/><rect x="78" y="158" width="9" height="24" fill="#9a724a"/><rect x="233" y="158" width="9" height="24" fill="#9a724a"/>
  <ellipse class="glowp" cx="160" cy="118" rx="96" ry="52" fill="url(#halo)"/>
  <ellipse cx="160" cy="145" rx="60" ry="9" fill="#fff" stroke="${LINE}"/>
  <ellipse cx="160" cy="142" rx="50" ry="9" fill="#d9913a"/><ellipse cx="160" cy="141.4" rx="44.5" ry="7.6" fill="#f0c25a"/>
  <path d="M118 141H202M128 136L192 147M128 147L192 136" stroke="#d9913a" stroke-width="1" opacity=".55"/>
  ${PEP(142,140)}${PEP(160,144)}${PEP(178,139)}${PEP(166,138)}${PEP(150,146)}<circle cx="136" cy="143" r="1.8" fill="#4f8a3c"/><circle cx="186" cy="144" r="1.8" fill="#4f8a3c"/><circle cx="172" cy="147" r="1.6" fill="#4f8a3c"/>
  <path class="wisp" style="--i:0" d="M140 130Q134 120 140 110" stroke="#b5b4ab" stroke-width="2.4" fill="none" stroke-linecap="round"/><path class="wisp" style="--i:1" d="M160 128Q154 117 160 106" stroke="#b5b4ab" stroke-width="2.4" fill="none" stroke-linecap="round"/><path class="wisp" style="--i:2" d="M180 130Q174 120 180 110" stroke="#b5b4ab" stroke-width="2.4" fill="none" stroke-linecap="round"/>
  <g transform="translate(160 144)"><g class="cloche"><path d="M-54 0A54 50 0 0 1 54 0Z" fill="url(#dome)" stroke="#9aa0a7" stroke-width="1.5"/><ellipse cx="-22" cy="-30" rx="10" ry="4" fill="#fff" opacity=".7" transform="rotate(-30 -22 -30)"/><circle cy="-52" r="6" fill="#d7dbe0" stroke="#9aa0a7" stroke-width="1.5"/><rect x="-58" y="-2" width="116" height="5" rx="2.5" fill="#aeb4bb"/></g></g>
  <path class="spk" style="--i:0" d="M70 74L73 84L83 87L73 90L70 100L67 90L57 87L67 84Z" fill="#f5b301"/><path class="spk" style="--i:1" d="M250 62L252 69L259 71L252 73L250 80L248 73L241 71L248 69Z" fill="#1f7a3a"/><path class="spk" style="--i:2" d="M222 104L224 110L230 112L224 114L222 120L220 114L214 112L220 110Z" fill="#f5b301"/><path class="spk" style="--i:3" d="M104 52L106 58L112 60L106 62L104 68L102 62L96 60L102 58Z" fill="#1f7a3a"/><path class="spk" style="--i:4" d="M200 40L203 49L212 52L203 55L200 64L197 55L188 52L197 49Z" fill="#f5b301"/>
  <g transform="translate(226 120)"><path d="M0 0H48L44 26H4Z" fill="#fff" stroke="${LINE}" stroke-width="1.5"/><text id="sceneTable" x="24" y="16" ${T} font-size="9.5" font-weight="700" fill="${GREEN}"></text></g></svg>`
];
const PIZZA = `<svg viewBox="0 0 120 120" aria-hidden="true"><g class="spin">
  <circle cx="60" cy="60" r="52" fill="#d9913a"/><circle cx="60" cy="60" r="46" fill="#f0c25a"/>
  <path d="M60 60L60 14M60 60L106 60M60 60L60 106M60 60L14 60M60 60L93 27M60 60L93 93M60 60L27 93M60 60L27 27" stroke="#d9913a" stroke-width="1.5" opacity=".5"/>
  <circle cx="40" cy="38" r="7" fill="#b8392b"/><circle cx="82" cy="42" r="7" fill="#b8392b"/><circle cx="84" cy="80" r="7" fill="#b8392b"/><circle cx="44" cy="84" r="7" fill="#b8392b"/><circle cx="60" cy="60" r="7" fill="#b8392b"/>
  <circle cx="62" cy="30" r="3" fill="#4f8a3c"/><circle cx="28" cy="62" r="3" fill="#4f8a3c"/><circle cx="96" cy="62" r="3" fill="#4f8a3c"/><circle cx="62" cy="94" r="3" fill="#4f8a3c"/></g></svg>`;
$("splashLoader").innerHTML = $("procLoader").innerHTML = PIZZA;
$("splashName").textContent = CAFE.name;
const PROC = 2, AT = [2, 3.5, 8, 13];   // seconds after paying (demo speed)
let tick = null, lastStage = -2;

function startTrack(method){
  order.method = method; order.paidAt = Date.now();
  store.set("order2", order);
  lastStage = -2;
  location.hash = "status";
}

function sparks(){
  if (matchMedia("(prefers-reduced-motion:reduce)").matches) return;
  for (let i = 0; i < 16; i++) {
    const d = el("i","spark"), a = Math.random()*6.283, r = 70 + Math.random()*110;
    d.style.setProperty("--x", Math.cos(a)*r + "px");
    d.style.setProperty("--y", Math.sin(a)*r + "px");
    document.body.append(d);
    setTimeout(() => d.remove(), 1200);
  }
}

function drawStatus(){
  if (!order || !order.paidAt) return;
  const t = (Date.now() - order.paidAt) / 1000;
  const stage = t < PROC ? -1 : AT.reduce((s,a,i) => t >= a ? i : s, 0);
  if (stage < 0) {
    const msgs = order.method === "cash" ? ["Telling the desk…", "Writing your ticket…", "Almost there…"] : ["Contacting your bank…", "Confirming with GPay…", "Almost there…"];
    $("procMsg").textContent = msgs[Math.min(2, Math.floor(t / 0.7))];
  }
  if (stage < 3) $("eta").textContent = "Arriving in about " + Math.max(1, Math.ceil(AT[3] - t)) + " sec (demo speed)";
  if (stage === lastStage) return;
  const first = lastStage === -1 && stage >= 0;
  lastStage = stage;
  $("processing").hidden = stage >= 0;
  $("done").hidden = stage < 0;
  if (stage < 0) {
    $("procTitle").textContent = order.method === "cash" ? "Letting the desk know…" : "Processing your payment…";
    return;
  }
  const cash = order.method === "cash";
  $("doneTitle").textContent = cash ? "Order placed" : "Payment received";
  $("doneSub").textContent = cash
    ? "Please pay " + rupee(order.total) + " in cash at the desk. Tell them order #" + order.code + ". Thank you, " + order.name + "!"
    : rupee(order.total) + " paid with GPay. Thank you, " + order.name + "!";
  $("scene").innerHTML = SCENES[stage];
  const code = $("sceneCode"), tbl = $("sceneTable");
  if (code) code.textContent = "#" + order.code;
  if (tbl) tbl.textContent = "Table " + order.table;
  $("stageTitle").textContent = STEPS[stage][0];
  $("stageSub").textContent = STEPS[stage][1];
  [...$("seg").children].forEach((b, i) => { b.className = i <= stage ? "on" + (i === stage && stage < 3 ? " cur" : "") : ""; });
  $("eta").hidden = stage === 3;
  $("arrived").hidden = stage < 3;
  $("enjoy").textContent = "Enjoy your meal, " + order.name + ". Thank you for visiting " + CAFE.name + ".";
  if (first) sparks();
  if (stage === 3) { clearInterval(tick); tick = null; sparks(); }
}

function showPage(){
  const view = order && order.paidAt && location.hash === "#status" ? "status" : order && location.hash === "#order" ? "order" : "menu";
  const onOrder = view === "order";
  $("orderPage").hidden = !onOrder;
  $("statusPage").hidden = view !== "status";
  document.querySelector("header").hidden = document.querySelector("nav").hidden = $("menu").hidden = view !== "menu";
  clearInterval(tick); tick = null;
  render();
  if (view === "status") {
    $("bar").hidden = true;
    lastStage = -2;
    drawStatus();
    tick = setInterval(drawStatus, 500);
    scrollTo(0,0);
    return;
  }
  if (!onOrder) return;
  paying = false;
  $("bar").hidden = true;
  $("hello").textContent = "Thank you, " + order.name;
  $("greet").textContent = "Your order #" + order.code + " for table " + order.table + (CAFE.whatsapp ? ". Send it to the kitchen below, then pay." : " is noted. Sit back and relax.");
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
$("cash").onclick = () => startTrack("cash");
$("paid").onclick = () => startTrack("gpay");
$("more").onclick = () => { order = null; store.set("order2", null); location.hash = ""; showPage(); };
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

$("openCart").onclick = () => { if (!count() && order) location.hash = order.paidAt ? "status" : "order"; else showSheet(); };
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

/* ===== showpiece motion layer ===== */
const calm = matchMedia("(prefers-reduced-motion:reduce)").matches;
function bump(){ const b = document.querySelector("#bar button"); if (!b || calm) return; b.classList.remove("bump"); void b.offsetWidth; b.classList.add("bump"); }
function fly(r){
  if (calm) return;
  const t = $("count").getBoundingClientRect();
  if (!t.width) return;
  const sx = r.left + r.width/2, sy = r.top + r.height/2, ex = t.left + 20, ey = t.top + t.height/2;
  const d = el("i","fly"); document.body.append(d);
  d.animate([
    {transform:`translate(${sx}px,${sy}px) scale(1)`},
    {transform:`translate(${(sx+ex)/2}px,${Math.min(sy,ey)-90}px) scale(1.3)`, offset:.5},
    {transform:`translate(${ex}px,${ey}px) scale(.3)`, opacity:.7}
  ], {duration:650, easing:"cubic-bezier(.4,0,.2,1)"}).onfinish = () => d.remove();
}
function sparks(){
  if (calm) return;
  const cols = ["#1f7a3a","#3f9a5a","#ffb347","#ff6b4a","#f0c25a","#16161a"];
  for (let i = 0; i < 80; i++) {
    const d = el("i","conf"), a = -Math.PI/2 + (Math.random()-.5)*2.6, v = 160 + Math.random()*340, rot = (Math.random()-.5)*1400;
    const dx = Math.cos(a)*v, dy = Math.sin(a)*v;
    d.style.background = cols[i % cols.length];
    d.style.width = 6 + Math.random()*6 + "px";
    document.body.append(d);
    d.animate([
      {transform:"translate(0,0) rotate(0)", opacity:1},
      {transform:`translate(${dx*.6}px,${dy*.6}px) rotate(${rot/2}deg)`, opacity:1, offset:.4},
      {transform:`translate(${dx}px,${dy+460}px) rotate(${rot}deg)`, opacity:0}
    ], {duration:1700 + Math.random()*1000, easing:"cubic-bezier(.2,.7,.4,1)"}).onfinish = () => d.remove();
  }
}
(function(){
  const n = $("name"), txt = n.textContent;
  n.setAttribute("aria-label", txt); n.textContent = "";
  [...txt].forEach((c,i) => { const k = el("span","ch",c === " " ? "\u00a0" : c); k.style.setProperty("--i",i); k.setAttribute("aria-hidden","true"); n.append(k); });
  $("heroPz").innerHTML = PIZZA;

  const root = document.documentElement;
  addEventListener("pointermove", e => {
    root.style.setProperty("--px", (e.clientX/innerWidth - .5).toFixed(3));
    root.style.setProperty("--py", (e.clientY/innerHeight - .5).toFixed(3));
  }, {passive:true});
  $("menu").addEventListener("pointermove", e => {
    const it = e.target.closest(".item"); if (!it) return;
    const r = it.getBoundingClientRect();
    it.style.setProperty("--mx", e.clientX - r.left + "px"); it.style.setProperty("--my", e.clientY - r.top + "px");
  }, {passive:true});

  const upd = () => root.style.setProperty("--p", Math.min(1, scrollY / Math.max(1, root.scrollHeight - innerHeight)).toFixed(4));
  addEventListener("scroll", upd, {passive:true}); addEventListener("resize", upd); upd();

  const items = [...document.querySelectorAll("#menu .item")];
  items.forEach(i => i.classList.add("pre"));
  const rv = new IntersectionObserver(es => es.forEach(e => {
    if (!e.isIntersecting) return;
    const t = e.target; rv.unobserve(t);
    if (t.tagName === "SECTION") { t.classList.add("in"); return; }
    const sibs = [...t.parentNode.querySelectorAll(".item")];
    t.style.animationDelay = Math.min(sibs.indexOf(t), 4) * 70 + "ms";
    t.classList.remove("pre"); t.classList.add("in");
  }), {threshold:.12});
  document.querySelectorAll("#menu section").forEach(x => rv.observe(x));
  items.forEach(x => rv.observe(x));

  const tabs = [...document.querySelectorAll("#tabs a")];
  const spy = new IntersectionObserver(es => es.forEach(e => {
    if (!e.isIntersecting) return;
    tabs.forEach(a => {
      const on = a.getAttribute("href") === "#" + e.target.id;
      a.classList.toggle("active", on);
      if (on) $("tabs").scrollTo({left: a.offsetLeft - 20, behavior: calm ? "auto" : "smooth"});
    });
  }), {rootMargin:"-40% 0px -55% 0px"});
  document.querySelectorAll("#menu section").forEach(x => spy.observe(x));

  document.addEventListener("pointerdown", e => {
    const b = e.target.closest("button,.btn"); if (!b || calm) return;
    const r = b.getBoundingClientRect(), s = Math.max(r.width, r.height) * 2, p = el("span","rip");
    p.style.cssText = `width:${s}px;height:${s}px;left:${e.clientX - r.left - s/2}px;top:${e.clientY - r.top - s/2}px`;
    b.append(p); setTimeout(() => p.remove(), 650);
  });
})();

/* ===== after-payment showpiece ===== */
let seen = -9, seenCode = "";
function countUp(node, to){
  if (calm) { node.textContent = rupee(to); return; }
  const t0 = performance.now();
  (function f(n){ const k = Math.min(1, (n - t0) / 1400); node.textContent = rupee(Math.round(to * (1 - Math.pow(1 - k, 3)))); if (k < 1) requestAnimationFrame(f); })(t0);
}
function receipt(){
  const rc = $("receipt");
  if (rc.dataset.code === order.code) return;
  rc.dataset.code = order.code; rc.hidden = false; rc.replaceChildren();
  const cash = order.method === "cash", h = el("div","rh");
  h.append(el("span","","Order #" + order.code), el("span","","Table " + order.table)); rc.append(h);
  order.lines.forEach((l,i) => { const r = el("div","row"); r.style.setProperty("--i",i); r.append(el("span","",l.qty + " × " + l.name), el("span","",rupee(l.amount))); rc.append(r); });
  const tot = el("div","rt"), amt = el("b","","₹0"); tot.append(el("span","","Total"), amt); rc.append(tot);
  rc.append(el("div","stamp" + (cash ? " cash" : ""), cash ? "Pay at desk" : "Paid"));
  countUp(amt, order.total);
}
function buildRate(){
  const box = $("stars"); box.replaceChildren(); $("rateMsg").textContent = "";
  const set = n => [...box.children].forEach((b,i) => { b.style.setProperty("--i",i); b.classList.toggle("on", i < n); });
  for (let i = 1; i <= 5; i++) {
    const b = el("button","","★"); b.type = "button"; b.setAttribute("aria-label", i + " star" + (i > 1 ? "s" : ""));
    b.onclick = () => { set(i); order.rating = i; store.set("order2", order); $("rateMsg").textContent = i >= 4 ? "Thank you! So glad you loved it." : "Thanks for telling us, we will do better."; if (i === 5) sparks(); };
    box.append(b);
  }
  if (order.rating) set(order.rating);
}
const _draw = drawStatus;
drawStatus = function(){
  _draw();
  if (!order || lastStage < 0) return;
  if (order.code !== seenCode) { seenCode = order.code; seen = -9; }
  const st = lastStage, t = (Date.now() - order.paidAt) / 1000;
  [...$("track").querySelectorAll("li")].forEach((li,i) => { li.className = (i < st || st === 3) ? "done" : i === st ? "now" : ""; });
  $("tfill").style.width = st / 3 * 75 + "%";
  $("etaring").hidden = st >= 3;
  $("esec").textContent = Math.max(1, Math.ceil(AT[3] - t));
  $("efg").style.strokeDashoffset = 176 * (1 - Math.min(1, t / AT[3]));
  if (st !== seen) {
    seen = st;
    const sc = $("scene"), tt = $("stageTitle");
    sc.classList.remove("flash"); tt.classList.remove("pop"); void sc.offsetWidth;
    sc.classList.add("flash"); tt.classList.add("pop");
    if (st === 3) { setTimeout(sparks, 700); buildRate(); }
  }
  receipt();
};

showPage();
