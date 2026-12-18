# 🔐 Parollar Ombori (Password Manager)

Bitta asosiy parol (**Master Password**) orqali ilova va sayt parollarini saqlaydigan loyiha. Tarkibida **HTML/CSS/JS** (AES-256-GCM shifrlashli veb-ilova) va **C++** (terminal prototipi) mavjud.

## Imkoniyatlar
- **Bitta Master parol** bilan kirish va omborni ochish
- **AES-256-GCM + PBKDF2 (SHA-256)** shifrlash (Web Crypto API)
- **Qidiruv** (ilova nomi va login bo'yicha)
- **Kuchli parol generatori** va parol kuchi indikatori
- **Ko'rsatish / Yashirish** hamda **nusxalash** (20 soniyada buferni tozalash)
- **Eksport / Import** (shifrlangan `.json` zaxira fayl)
- **Animatsiyali UI** (glassmorphism, `shake` xato effekti, `toast` xabarlar)

## Loyiha tuzilmasi
```text
parol-loyiha/
├── index.html
├── style.css
├── app.js
├── main.cpp
├── README.md
└── .vscode/
    └── tasks.json
