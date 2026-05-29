<div align="center">

<img src="https://shiyix.cn/page/ledger/logo-192.jpg" alt="Bear Ledger" width="120" height="120" style="border-radius: 24px;" />

# Bear Ledger 🐻

**A little bear that helps you track every expense, with care**

A cute, lightweight, distraction-free PWA for household budgeting

[🌐 Try it Online](https://shiyix.cn/page/ledger/) · [📘 Install to Desktop](#-install-to-desktop-pwa) · [✨ Features](#-features)

[简体中文](./README.md)

</div>

---

## 📖 About

**Bear Ledger** is a lightweight ledger tool purpose-built for **project-based large expenses**.

Unlike traditional flow-based expense apps, Bear Ledger is centered around **projects**: every big expense (home renovation, wedding, study abroad, buying a house) becomes its own project, with multiple installment records hanging beneath it. How much is the budget? How much has been paid? How much is still owed? — all visible at a glance.

> A project is like a little bear-shaped piggy bank: every payment is a coin dropped in, and you always know exactly how much more it takes to fill it up.

---

## ✨ Features

### 📊 Project-based Bookkeeping
- **Multi-Book switching**: one account can host many ledger books (Home Renovation / Personal Finance / Travel Plans …)
- **Three-tier structure**: Book → Project → Expense Record
- **Budget tracking**: each project can set a total budget, with "Paid / Remaining" auto-calculated
- **Auto-hide once paid off**: settled projects no longer show "Remaining", keeping focus where it matters

### 🔍 Efficient Filtering
- Sort by **time ↑/↓** or **budget ↑/↓** — **4 sort modes**, switch freely
- **Fuzzy search**: matches both project names and expense notes
- **Collapse details**: hide all expense records with one tap to focus on project totals

### 🎨 Visual Experience
- **Warm cream palette** + journal-style decorative elements; opening the app feels like a small joy
- **Dark mode**: follows system or manually toggle — no late-night eye-strain when reconciling
- **Responsive design**: phone / tablet / desktop browser — all seamlessly adapted

### 📱 Native PWA Experience
- **Offline-ready**: once installed, you can review accounts even without network
- **No app store needed**: doesn't take an app slot, your browser is the installer
- **Cloud sync**: log in once and share the same books across all your devices

### 🔐 Privacy & Security
- Email-based registration + email code for password reset
- Visual captcha to prevent brute-force attacks
- Data is stored on a dedicated backend (not a third-party finance platform), never used for ad profiling

---

## 🐻 Who Is It For

| Scenario | Pain Point | How Bear Ledger Solves It |
|---|---|---|
| Renovating Households | Many scattered items, multiple installments, budget overruns hard to spot | One renovation book, one project per room, log every installment |
| Wedding Planning | Photos, gowns, banquet, honeymoon … the totals are scary | A dedicated wedding book — see "how much more to go" at a glance |
| Students Abroad / Their Parents | Tuition, rent, living expenses, currency conversion headaches | Use multiple books per currency, log each remittance |
| Freelancers | Income comes in bursts; need per-client / per-project accounting | One project per client, track payment progress over time |

---

## 🚀 Get Started

### Use Online

Just go to: **[https://shiyix.cn/page/ledger/](https://shiyix.cn/page/ledger/)**

Sign up → the system auto-creates a `${nickname}'s Book` → start adding your first project ✨

### 📲 Install to Desktop (PWA)

Make Bear Ledger live on your phone or computer like a native app:

#### 📱 iOS (Safari)
1. Open [shiyix.cn/page/ledger/](https://shiyix.cn/page/ledger/) with **Safari**
2. Tap the **Share** button at the bottom ⬆️
3. Choose **"Add to Home Screen"**
4. The little bear icon appears on your home screen — same experience as a native app

#### 🤖 Android (Chrome / Edge)
1. Open the page; a **"Add to Home Screen"** banner will appear at the bottom
2. Tap to install; or open the menu → **Install App**
3. Launches without browser chrome — fully immersive

#### 💻 Desktop Browsers (Chrome / Edge / Arc)
1. Open the page; an **⊕ Install** icon appears on the right side of the address bar
2. Click **"Install"** — the app shows up in your Dock / Start Menu
3. Use it like a standalone app, with keyboard shortcuts and its own window

---

## 🎯 Design Philosophy

> **"Less is more. Cuteness is productivity."**

A ledger app's biggest enemy isn't lack of features — it's **users who can't be bothered to open it**.

Bear Ledger refuses to bloat:
- ❌ No monthly reports, pie charts, bar charts (you won't read them)
- ❌ No tag/category systems (90% of users won't use them)
- ❌ No social ledgering, no leaderboards (this is money, not a game)

We do exactly one thing: **make you happy to open it every day, take a glance, log one entry, and close it.**

---

## 🛠 Tech Stack

- **Frontend**: Vue 3 + Vite + TypeScript + Less
- **Backend**: Fastify 5 + Node.js (node:sqlite native binding)
- **Storage**: SQLite (WAL mode, single-file persistence)
- **PWA**: Service Worker + Web App Manifest
- **Deployment**: GitHub Pages (portal site) + self-hosted cloud (app + API)

---

## 📮 Feedback & Suggestions

- 🐛 [Submit an Issue](https://github.com/theajack/ledger/issues)
- 💡 Feature requests: PRs are welcome, or discuss in the Issues area
- ⭐ If you find it useful, please leave a Star to help more people meet this little bear

---

<div align="center">

<img src="https://shiyix.cn/page/ledger/logo-192.jpg" alt="" width="64" height="64" style="border-radius: 16px; opacity: 0.9;" />

**Bear Ledger** · Track every expense with care

Made with 🍯 by [theajack](https://github.com/theajack)

</div>
