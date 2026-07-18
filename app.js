// ====== Утилиты ======
const $ = (id) => document.getElementById(id);
const $$ = (sel) => document.querySelectorAll(sel);

const STORAGE_KEY = "homik_cart_v1";
const STORAGE_COMMENT = "homik_comment_v1";
const STORAGE_SCORE = "homik_score_v1";

function formatRub(n){
  return `${n} ₽`;
}
function clamp(n, a, b){ return Math.max(a, Math.min(b, n)); }

function toast(msg){
  const el = $("toast");
  if(!el) return;
  el.textContent = msg;
  el.classList.add("show");
  clearTimeout(toast._t);
  toast._t = setTimeout(()=> el.classList.remove("show"), 1600);
}

// ====== Корзина ======
let cart = []; 
// cart item: { name, price, qty }

function loadCart(){
  try{
    const raw = localStorage.getItem(STORAGE_KEY);
    cart = raw ? JSON.parse(raw) : [];
    if(!Array.isArray(cart)) cart = [];
  }catch{
    cart = [];
  }
}

function saveCart(){
  localStorage.setItem(STORAGE_KEY, JSON.stringify(cart));
}

function getCartCount(){
  return cart.reduce((sum, it)=> sum + (it.qty || 0), 0);
}

function getCartTotal(){
  return cart.reduce((sum, it)=> sum + (it.qty || 0) * (it.price || 0), 0);
}

function updateCartUI(){
  const count = getCartCount();
  $("cartCount").textContent = String(count);
  
  const total = getCartTotal();
  $("cartTotal").textContent = formatRub(total);

  const itemsWrap = $("cartItems");
  const empty = $("cartEmpty");
  itemsWrap.innerHTML = "";

  if(cart.length === 0){
    empty.style.display = "block";
  }else{
    empty.style.display = "none";
    cart.forEach((it, idx) => {
      const row = document.createElement("div");
      row.className = "cart-item";

      row.innerHTML = `
        <div class="cart-item-top">
          <div class="cart-item-name">${escapeHtml(it.name)}</div>
          <div class="cart-item-price">${formatRub((it.price||0) * (it.qty||0))}</div>
        </div>

        <div class="cart-item-controls">
          <div class="qty">
            <button type="button" class="qty-minus" data-idx="${idx}" aria-label="Уменьшить">−</button>
            <span>${it.qty}</span>
            <button type="button" class="qty-plus" data-idx="${idx}" aria-label="Увеличить">+</button>
          </div>

          <button type="button" class="remove" data-idx="${idx}">Убрать</button>
        </div>
      `;

      itemsWrap.appendChild(row);
    });
  }
}

function escapeHtml(str){
  return String(str).replace(/[&<>"']/g, (m)=>({
    "&":"&amp;","<":"&lt;",">":"&gt;",'"':"&quot;","'":"&#039;"
  }[m]));
}

function addToCart(name, price){
  const found = cart.find(it => it.name === name);
  if(found){
    found.qty += 1;
  }else{
    cart.push({ name, price, qty: 1 });
  }
  saveCart();
  updateCartUI();
  toast(`Добавлено: ${name} 🐹`);
}

function removeAt(idx){
  cart.splice(idx, 1);
  saveCart();
  updateCartUI();
}

function changeQty(idx, delta){
  const it = cart[idx];
  if(!it) return;
  it.qty = clamp((it.qty || 0) + delta, 0, 999);
  if(it.qty <= 0) cart.splice(idx, 1);
  saveCart();
  updateCartUI();
}

// ====== Открытие/закрытие корзины ======
function openCart(){
  $("cartDrawer").classList.add("open");
}
function closeCart(){
  $("cartDrawer").classList.remove("open");
}

function wireCartEvents(){
  $("cartOpenBtn").addEventListener("click", () => openCart());
  $("cartCloseBtn").addEventListener("click", () => closeCart());

  // Закрыть по ESC
  document.addEventListener("keydown", (e)=>{
    if(e.key === "Escape") closeCart();
  });

  // Делегирование событий внутри корзины
  $("cartItems").addEventListener("click", (e)=>{
    const btn = e.target.closest("button");
    if(!btn) return;
    const idx = Number(btn.dataset.idx);
    if(Number.isNaN(idx)) return;

    if(btn.classList.contains("qty-plus")){
      changeQty(idx, +1);
    }else if(btn.classList.contains("qty-minus")){
      changeQty(idx, -1);
    }else if(btn.classList.contains("remove")){
      removeAt(idx);
      toast("Убрано 🧺");
    }
  });
}

// ====== Кнопки “+ В корзину” ======
function wireMenuButtons(){
  $$(".add-btn").forEach(btn=>{
    btn.addEventListener("click", ()=>{
      const name = btn.dataset.item;
      const price = Number(btn.dataset.price);
      addToCart(name, price);
    });
  });

  $("addCustomFoodBtn").addEventListener("click", ()=>{
    const name = ($("customFoodName").value || "").trim();
    if(!name){
      toast("Напиши название блюда :)");
      return;
    }
    addToCart(name, 259); // цена “на выбор” (можете поменять)
    $("customFoodName").value = "";
  });
}

// ====== Комментарий и “отправка” ======
function loadComment(){
  try{
    $("orderComment").value = localStorage.getItem(STORAGE_COMMENT) || "";
  }catch{}
}

function saveComment(){
  try{
    localStorage.setItem(STORAGE_COMMENT, $("orderComment").value || "");
  }catch{}
}

function wireCommentAndCheckout(){
  $("orderComment").addEventListener("input", saveComment);

  $("checkoutBtn").addEventListener("click", ()=>{
    const total = getCartTotal();
    const comment = ($("orderComment").value || "").trim();

    // Просто милая имитация отправки (без сервера)
    const msg = cart.length
      ? `Готово! Хомик записал заявку 💌 Итого: ${formatRub(total)}.`
      : `Пока нет блюд… добавь что-нибудь 🐹`;

    $("checkoutNote").textContent = msg;

    toast("Заявка отправлена (внутри браузера) 💌");
  });
}

// ====== “Сюрприз Хомика” и цитаты ======
const hints = [
  "Хомик советует: начни с Омлета 🥚🩷",
  "Хомик шепчет: спагетти с сыром и курицей — must-have ✨",
  "Хомик кивает: пельмени — это про уют",
  "Хомик рекомендует: чай, чтобы улыбаться медленнее и красивее ☕️",
  "Хомик сказал: добавь что-нибудь “на свой выбор” — будет ещё вкуснее 😼"
];

const quotes = [
  "“Хомик любит тебя как макароны любят соус: без сомнений 💗”",
  "“Собираем корзину — и сердце тоже!”",
  "“Сегодня можно всё: и сытно, и мило, и по хомячьи”",
  "“Ты выбираешь — Хомик считает. Это их общее счастье 🐹🧺”"
];

function wireSurprise(){
  $("surpriseBtn").addEventListener("click", ()=>{
    const text = hints[Math.floor(Math.random() * hints.length)];
    toast(text);

    // Автодобавление (очень мягкое): иногда добавим маленькую вещь
    if(Math.random() < 0.35){
      const pick = ["Чай","Кофе","Вода"][Math.floor(Math.random()*3)];
      const priceMap = {"Чай":99, "Кофе":149, "Вода":49};
      addToCart(pick, priceMap[pick]);
    }
  });

  $("quoteBtn").addEventListener("click", ()=>{
    toast(quotes[Math.floor(Math.random() * quotes.length)]);
  });

  // приветственная цитата
  setTimeout(()=> toast(quotes[0]), 400);
}

// ====== Мини-игра ======
let gameInterval = null;
let gameTimer = null;
let running = false;
let score = 0;
let timeLeft = 20;

const gameBoard = $("gameBoard");
const scoreEl = $("score");
const timeEl = $("timeLeft");
const achText = $("achText");

const achievements = [
  { at: 10, text: "Ты собрала крошки! (стартовый уровень 😺)" },
  { at: 25, text: "Хомик гордится тобой 🐹✨" },
  { at: 45, text: "Сложно не улыбаться: это уже мастер-крошек 💗" },
  { at: 70, text: "Легенда! Хомик готов танцевать (но он просто хомячит) 🐹💃" }
];

function updateAchievements(){
  const best = achievements
    .slice()
    .reverse()
    .find(a => score >= a.at);

  if(best) achText.textContent = best.text;
  else achText.textContent = "Пока достижений нет 😺";
}

function randomPos(el){
  const boardRect = gameBoard.getBoundingClientRect();
  const x = Math.random() * (boardRect.width - 58);
  const y = Math.random() * (boardRect.height - 58);
  return { left: x, top: y };
}

function spawnCookie(){
  const el = document.createElement("div");
  el.className = "cookie";
  el.setAttribute("role","button");
  el.setAttribute("tabindex","0");
  
  // иногда золотая
  const isGold = Math.random() < 0.15;
  if(isGold) el.classList.add("gold");

  el.textContent = isGold ? "⭐" : "🍪";
  const pos = randomPos(el);

  el.style.left = `${pos.left}px`;
  el.style.top = `${pos.top}px`;

  // Нажатие
  const value = isGold ? 5 : 2;

  const onHit = ()=>{
    if(!running) return;
    score += value;
    scoreEl.textContent = String(score);
    updateAchievements();
    toast(isGold ? `Золотая крошка! +${value} ⭐` : `Крошка! +${value} 🍪`);
    el.remove();
  };

  el.addEventListener("click", onHit);
  el.addEventListener("keydown", (e)=>{
    if(e.key === "Enter" || e.key === " "){
      e.preventDefault();
      onHit();
    }
  });

  gameBoard.appendChild(el);

  // исчезает через время
  const life = isGold ? 1100 : 900;
  setTimeout(()=>{
    if(el && el.parentElement) el.remove();
  }, life);
}

function clearBoard(){
  gameBoard.innerHTML = "";
}

function startGame(){
  if(running) return;
  running = true;

  score = 0;
  timeLeft = 20;
  scoreEl.textContent = "0";
  timeEl.textContent = "20";
  achText.textContent = "Полет нормальный — собирай крошки! 🐹";

  clearBoard();

  // поток спавна
  gameInterval = setInterval(()=>{
    if(!running) return;
    // от 1 до 2 крошек
    spawnCookie();
    if(Math.random() < 0.35) setTimeout(spawnCookie, 180);
  }, 520);

  // таймер
  gameTimer = setInterval(()=>{
    if(!running) return;
    timeLeft -= 1;
    timeEl.textContent = String(timeLeft);
    if(timeLeft <= 0){
      stopGame();
    }
  }, 1000);
}

function stopGame(){
  running = false;
  clearInterval(gameInterval);
  clearInterval(gameTimer);
  gameInterval = null;
  gameTimer = null;

  // сохранить счёт
  try{ localStorage.setItem(STORAGE_SCORE, String(score)); }catch{}

  toast(`Игра окончена! Счёт: ${score} 🩷`);
  updateAchievements();

  // маленький бонус иногда
  if(score >= 25 && Math.random() < 0.5){
    // добавим секретный напиток
    addToCart('Сладкий “секретный”', 129);
    toast("Хомик добавил напиток за старания! ✨");
  }
}

function resetGame(){
  running = false;
  clearInterval(gameInterval);
  clearInterval(gameTimer);
  gameInterval = null;
  gameTimer = null;
  score = 0;
  timeLeft = 20;
  scoreEl.textContent = "0";
  timeEl.textContent = "20";
  clearBoard();
  achText.textContent = "Пока достижений нет 😺";
  toast("Сброшено 🐹");
}

// ====== Действия игры ======
function wireGame(){
  $("startGameBtn").addEventListener("click", startGame);
  $("resetGameBtn").addEventListener("click", resetGame);

  \$("addSecretDrinkBtn").addEventListener("click", ()=>{
    addToCart('Сладкий “секретный”', 129);
  });
}

// ====== Инициализация ======
function init(){
  loadCart();
  updateCartUI();
  loadComment();
  wireCartEvents();
  wireMenuButtons();
  wireCommentAndCheckout();
  wireSurprise();
  wireGame();

  // По клику на ссылку — чуть удобнее прокрутка
  // (браузер и так умеет, но мы не ломаем)
}

init();
