const products = [
 {id:1,name:"Farm Fresh Apples",category:"Fruits",price:160,unit:"1 kg",emoji:"🍎",tag:"Fresh pick"},
 {id:2,name:"Sweet Bananas",category:"Fruits",price:55,unit:"1 dozen",emoji:"🍌",tag:"Popular"},
 {id:3,name:"Juicy Oranges",category:"Fruits",price:90,unit:"1 kg",emoji:"🍊",tag:""},
 {id:4,name:"Green Broccoli",category:"Vegetables",price:70,unit:"1 piece",emoji:"🥦",tag:"Fresh pick"},
 {id:5,name:"Red Tomatoes",category:"Vegetables",price:35,unit:"1 kg",emoji:"🍅",tag:"Daily essential"},
 {id:6,name:"Crunchy Carrots",category:"Vegetables",price:45,unit:"1 kg",emoji:"🥕",tag:""},
 {id:7,name:"Fresh Milk",category:"Dairy",price:32,unit:"500 ml",emoji:"🥛",tag:"Daily essential"},
 {id:8,name:"Farm Butter",category:"Dairy",price:58,unit:"100 g",emoji:"🧈",tag:""},
 {id:9,name:"Basmati Rice",category:"Staples",price:120,unit:"1 kg",emoji:"🍚",tag:"Popular"},
 {id:10,name:"Wheat Flour",category:"Staples",price:48,unit:"1 kg",emoji:"🌾",tag:""},
 {id:11,name:"Cooking Oil",category:"Staples",price:145,unit:"1 litre",emoji:"🫒",tag:""},
 {id:12,name:"Oat Cookies",category:"Snacks",price:65,unit:"1 pack",emoji:"🍪",tag:"Treat yourself"}
];
let cart = {};
let activeCategory = "All";
const $ = id => document.getElementById(id);
const money = n => "₹" + n.toLocaleString("en-IN");
function renderProducts(){
 const term = $("search").value.trim().toLowerCase();
 const shown = products.filter(p=>(activeCategory==="All"||p.category===activeCategory)&&p.name.toLowerCase().includes(term));
 $("productGrid").innerHTML = shown.length ? shown.map(p=>`<article class="product-card"><div class="product-visual"><span>${p.emoji}</span>${p.tag?`<b class="product-tag">${p.tag}</b>`:""}</div><div class="product-info"><small>${p.category} · ${p.unit}</small><h3>${p.name}</h3><div class="product-bottom"><span class="price">${money(p.price)} <small>/ ${p.unit}</small></span><button class="add-btn" data-add="${p.id}">+ Add</button></div></div></article>`).join("") : `<p>No groceries found. Try another search.</p>`;
}
function count(){return Object.values(cart).reduce((a,b)=>a+b,0)}
function renderCart(){
 const entries=Object.entries(cart).filter(([,q])=>q>0);
 $("cartCount").textContent=count();$("drawerCount").textContent=`(${count()})`;
 $("cartItems").innerHTML=entries.length?entries.map(([id,q])=>{const p=products.find(x=>x.id===Number(id));return `<div class="cart-line"><div class="cart-emoji">${p.emoji}</div><div><h4>${p.name}</h4><small>${money(p.price)} / ${p.unit}</small><div class="qty"><button data-qty="${id}" data-delta="-1">−</button><b>${q}</b><button data-qty="${id}" data-delta="1">+</button></div></div><strong>${money(p.price*q)}</strong></div>`}).join(""):`<div class="empty-cart"><span>🧺</span><h3>Your basket is waiting</h3><p>Add a few fresh favourites to get started.</p></div>`;
 const subtotal=entries.reduce((sum,[id,q])=>sum+products.find(p=>p.id===Number(id)).price*q,0);
 $("subtotal").textContent=money(subtotal);
 const isPickup=document.querySelector('input[name="fulfilment"]:checked').value==="pickup";
 $("addressFields").style.display=isPickup?"none":"grid";
 $("deliveryFee").textContent=isPickup?"Free pickup":"₹30 (demo fee)";
}
function toast(msg){$("toast").textContent=msg;$("toast").classList.add("show");setTimeout(()=>$("toast").classList.remove("show"),2300)}
function openCart(){$("cartDrawer").classList.add("open");$("overlay").classList.add("show")}
function closeCart(){$("cartDrawer").classList.remove("open");$("overlay").classList.remove("show")}
$("productGrid").addEventListener("click",e=>{const id=e.target.dataset.add;if(!id)return;cart[id]=(cart[id]||0)+1;renderCart();toast("Added to your basket")});
$("cartItems").addEventListener("click",e=>{const id=e.target.dataset.qty;if(!id)return;cart[id]=Math.max(0,(cart[id]||0)+Number(e.target.dataset.delta));renderCart()});
$("categories").addEventListener("click",e=>{const btn=e.target.closest("[data-category]");if(!btn)return;activeCategory=btn.dataset.category;document.querySelectorAll(".category").forEach(x=>x.classList.toggle("active",x===btn));renderProducts()});
$("search").addEventListener("input",renderProducts);
$("openCart").onclick=openCart;$("closeCart").onclick=closeCart;$("overlay").onclick=closeCart;
document.querySelectorAll('input[name="fulfilment"]').forEach(x=>x.addEventListener("change",renderCart));
$("year").textContent=new Date().getFullYear();

async function checkout(){
 const items=Object.entries(cart).filter(([,q])=>q>0);
 if(!items.length)return toast("Your basket is empty.");
 const fulfilment=document.querySelector('input[name="fulfilment"]:checked').value;
 const name=$("customerName").value.trim(),phone=$("customerPhone").value.trim(),address=$("customerAddress").value.trim();
 if(!name||!/^[6-9]\d{9}$/.test(phone)||(fulfilment==="delivery"&&!address)){return toast("Please enter valid contact and delivery details.");}
 const subtotal=items.reduce((sum,[id,q])=>sum+products.find(p=>p.id===Number(id)).price*q,0);
 const amount=(subtotal+(fulfilment==="delivery"?30:0))*100;
 try{
  const config=await fetch("/api/config").then(r=>r.json());
  if(!config.keyId){toast("Razorpay is not configured yet. See setup instructions.");return;}
  const orderRes=await fetch("/api/create-order",{method:"POST",headers:{"Content-Type":"application/json"},body:JSON.stringify({amount})});
  const order=await orderRes.json();if(!orderRes.ok)throw new Error(order.error||"Could not start checkout.");
  const options={key:config.keyId,amount:order.amount,currency:order.currency,name:"Fresh Basket",description:"Grocery order",order_id:order.id,
   prefill:{name,contact:phone},theme:{color:"#1d6848"},
   notes:{fulfilment,customer_name:name,customer_phone:phone,customer_address:fulfilment==="delivery"?address:"Store pickup"},
   handler:async response=>{
    const verify=await fetch("/api/verify-payment",{method:"POST",headers:{"Content-Type":"application/json"},body:JSON.stringify(response)});
    const result=await verify.json();
    if(result.verified){cart={};renderCart();closeCart();toast("Payment verified. Thank you for shopping!");}
    else toast("Payment verification failed. Contact the store.");
   }
  };
  const rzp=new Razorpay(options);rzp.on("payment.failed",()=>toast("Payment did not complete. Please try again."));rzp.open();
 }catch(err){toast(err.message||"Checkout could not be started.");}
}
$("checkout").addEventListener("click",checkout);
renderProducts();renderCart();