let cryptoKey = null;
let currentSalt = null;
let royxat = [];
let korinadiganIndex = null;
let clipboardTimer = null;

const enc = new TextEncoder();
const dec = new TextDecoder();

// Baytlarni Base64 ga / orqaga o'girish
function bufToB64(buf) {
  return btoa(String.fromCharCode(...new Uint8Array(buf)));
}

function b64ToBuf(b64) {
  return Uint8Array.from(atob(b64), (c) => c.charCodeAt(0));
}

// Master paroldan PBKDF2 yordamida AES-256 kalit yasash
async function hosilQilKalit(masterParol, salt) {
  const baseKey = await crypto.subtle.importKey(
    "raw",
    enc.encode(masterParol),
    "PBKDF2",
    false,
    ["deriveKey"]
  );
  return crypto.subtle.deriveKey(
    {
      name: "PBKDF2",
      salt: salt,
      iterations: 100000,
      hash: "SHA-256",
    },
    baseKey,
    { name: "AES-GCM", length: 256 },
    false,
    ["encrypt", "decrypt"]
  );
}

// Ma'lumotni shifrlash va localStorage ga yozish
async function saqlash() {
  const iv = crypto.getRandomValues(new Uint8Array(12));
  const data = enc.encode(JSON.stringify(royxat));
  const encrypted = await crypto.subtle.encrypt(
    { name: "AES-GCM", iv: iv },
    cryptoKey,
    data
  );

  const packageObj = {
    v: 3,
    salt: bufToB64(currentSalt),
    iv: bufToB64(iv),
    cipher: bufToB64(encrypted),
  };
  localStorage.setItem("pm_vault_v3", JSON.stringify(packageObj));
}

// localStorage dan o'qib, deshifrlash
async function yuklash(masterParol) {
  const raw = localStorage.getItem("pm_vault_v3");
  if (!raw) return false;

  const pkg = JSON.parse(raw);
  const salt = b64ToBuf(pkg.salt);
  const iv = b64ToBuf(pkg.iv);
  const cipher = b64ToBuf(pkg.cipher);

  const key = await hosilQilKalit(masterParol, salt);
  try {
    const decrypted = await crypto.subtle.decrypt(
      { name: "AES-GCM", iv: iv },
      key,
      cipher
    );
    cryptoKey = key;
    currentSalt = salt;
    royxat = JSON.parse(dec.decode(decrypted));
    return true;
  } catch {
    return false;
  }
}

// Kirish kartasiga titrash (shake) animatsiyasini berish
function titratKirish() {
  const box = document.getElementById("login-box");
  box.classList.remove("shake");
  void box.offsetWidth;
  box.classList.add("shake");
}

async function kirish() {
  const input = document.getElementById("master-input").value;
  const err = document.getElementById("login-error");

  if (input.length < 4) {
    err.textContent = "Master parol kamida 4 belgidan iborat bo'lsin!";
    titratKirish();
    return;
  }

  const mavjud = localStorage.getItem("pm_vault_v3");
  if (!mavjud) {
    currentSalt = crypto.getRandomValues(new Uint8Array(16));
    cryptoKey = await hosilQilKalit(input, currentSalt);
    royxat = [];
    await saqlash();
  } else {
    const ok = await yuklash(input);
    if (!ok) {
      err.textContent = "Noto'g'ri Master parol!";
      titratKirish();
      return;
    }
  }

  err.textContent = "";
  korinadiganIndex = null;
  document.getElementById("login-box").classList.add("hidden");
  document.getElementById("vault-box").classList.remove("hidden");
  chizish();
}

function chiqish() {
  cryptoKey = null;
  currentSalt = null;
  royxat = [];
  korinadiganIndex = null;
  document.getElementById("master-input").value = "";
  document.getElementById("vault-box").classList.add("hidden");
  document.getElementById("login-box").classList.remove("hidden");
}

function parolYarat(uzunlik = 16) {
  const belgilar =
    "abcdefghijklmnopqrstuvwxyzABCDEFGHIJKLMNOPQRSTUVWXYZ0123456789!@#$%^&*_-+=";
  const rand = new Uint32Array(uzunlik);
  crypto.getRandomValues(rand);
  let natija = "";
  for (let i = 0; i < uzunlik; i++) {
    natija += belgilar[rand[i] % belgilar.length];
  }
  return natija;
}

function hisoblaKuch(parol) {
  if (!parol) return { score: 0, label: "kiritilmagan", color: "#475569" };
  let ball = 0;
  if (parol.length >= 8) ball++;
  if (parol.length >= 12) ball++;
  if (/[a-z]/.test(parol) && /[A-Z]/.test(parol)) ball++;
  if (/\d/.test(parol)) ball++;
  if (/[^A-Za-z0-9]/.test(parol)) ball++;

  if (ball <= 2) return { score: 30, label: "kuchsiz", color: "#ef4444" };
  if (ball <= 4) return { score: 70, label: "o'rta", color: "#f59e0b" };
  return { score: 100, label: "kuchli", color: "#22c55e" };
}

function yangilaKuchIndikator() {
  const val = document.getElementById("app-pass").value;
  const info = hisoblaKuch(val);
  const bar = document.getElementById("strength-bar");
  const text = document.getElementById("strength-text");
  bar.style.width = info.score + "%";
  bar.style.background = info.color;
  text.textContent = "Parol kuchi: " + info.label;
}

function tugmaParolYarat() {
  document.getElementById("app-pass").value = parolYarat(16);
  yangilaKuchIndikator();
}

function xabarKorsat(matn) {
  const toast = document.getElementById("toast");
  toast.textContent = matn;
  toast.classList.remove("hidden");
  clearTimeout(toast._t);
  toast._t = setTimeout(() => toast.classList.add("hidden"), 2500);
}

async function qoshish() {
  const ilova = document.getElementById("app-name").value.trim();
  const login = document.getElementById("app-login").value.trim();
  let parol = document.getElementById("app-pass").value;

  if (!ilova || !login) {
    xabarKorsat("Ilova nomi va loginni kiriting.");
    return;
  }
  if (!parol) parol = parolYarat(16);

  royxat.push({ ilova, login, parol });
  await saqlash();
  chizish();

  document.getElementById("app-name").value = "";
  document.getElementById("app-login").value = "";
  document.getElementById("app-pass").value = "";
  yangilaKuchIndikator();
  xabarKorsat("Shifrlangan holda saqlandi.");
}

function korsatYashir(index) {
  korinadiganIndex = korinadiganIndex === index ? null : index;
  chizish();
}

async function nusxalash(parol) {
  try {
    await navigator.clipboard.writeText(parol);
    xabarKorsat("Nusxalandi! 20 soniyadan keyin bufer tozalanadi.");
    clearTimeout(clipboardTimer);
    clipboardTimer = setTimeout(async () => {
      try {
        await navigator.clipboard.writeText("");
      } catch {}
    }, 20000);
  } catch {
    xabarKorsat("Clipboardga nusxalab bo'lmadi.");
  }
}

async function ochirish(index) {
  royxat.splice(index, 1);
  if (korinadiganIndex === index) korinadiganIndex = null;
  await saqlash();
  chizish();
  xabarKorsat("Yozuv o'chirildi.");
}

// Shifrlangan zaxira faylni yuklab olish
function eksportFayl() {
  const data = localStorage.getItem("pm_vault_v3");
  if (!data) return;
  const blob = new Blob([data], { type: "application/json" });
  const a = document.createElement("a");
  a.href = URL.createObjectURL(blob);
  a.download = "parollar-zaxira.json";
  a.click();
  URL.revokeObjectURL(a.href);
  xabarKorsat("Shifrlangan zaxira yuklab olindi.");
}

// Zaxira faylni import qilish
function importFayl(event) {
  const file = event.target.files[0];
  if (!file) return;
  const reader = new FileReader();
  reader.onload = () => {
    try {
      const parsed = JSON.parse(reader.result);
      if (!parsed.salt || !parsed.iv || !parsed.cipher) {
        xabarKorsat("Noto'g'ri zaxira fayl!");
        return;
      }
      localStorage.setItem("pm_vault_v3", reader.result);
      chiqish();
      alert("Zaxira yuklandi! Endi o'sha zaxiraning Master paroli bilan kiring.");
    } catch {
      xabarKorsat("Faylni o'qishda xatolik.");
    }
  };
  reader.readAsText(file);
  event.target.value = "";
}

function chizish() {
  const ul = document.getElementById("password-list");
  const qidiruv = (document.getElementById("search-input")?.value || "")
    .toLowerCase()
    .trim();
  ul.innerHTML = "";

  royxat.forEach((item, i) => {
    const mos =
      item.ilova.toLowerCase().includes(qidiruv) ||
      item.login.toLowerCase().includes(qidiruv);
    if (!mos) return;

    const parolMatni = korinadiganIndex === i ? item.parol : "••••••••••••";
    const li = document.createElement("li");
    li.innerHTML = `
      <div class="item-info">
        <strong>${item.ilova}</strong><br>
        ${item.login} — <code>${parolMatni}</code>
      </div>
      <div class="actions">
        <button class="small secondary" onclick="korsatYashir(${i})">${
      korinadiganIndex === i ? "Yashir" : "Ko'r"
    }</button>
        <button class="small" onclick="nusxalash(${JSON.stringify(
          item.parol
        )})">Nusxa</button>
        <button class="small danger" onclick="ochirish(${i})">O'chir</button>
      </div>
    `;
    ul.appendChild(li);
  });
}
