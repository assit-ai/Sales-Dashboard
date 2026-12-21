# Paragon Agro Ltd. — Sales Operations Dashboard (PWA, Poloxy ERP Auto-Sync & Vercel Ready)

`Production & Store Plan`-এর ঠিক একই আর্কিটেকচারে (`vercel.json` + `api/index.py` + `Flask` + `PWA` + `Poloxy ERP Sync`) তৈরি একটি প্রোডাকশন-রেডি FMCG Sales Operations Portal।

---

## 🌟 মূল ফিচারসমূহ

1. **ক্যাটাগরি-ওয়াইজ ড্রপডাউন নেভিগেশন (এক লাইনে ফিট):** `Overview`, `Analytics ▾`, `Operations ▾`, `Master Data ▾` *(শুধুমাত্র Admin/Super Admin)*, এবং `Super Admin ▾` *(শুধুমাত্র Super Admin)*।
2. **৫টি রোল-ভিত্তিক ইউজার অ্যাকাউন্ট (Login Gate + RBAC):**
   - **Super Admin (`superadmin` / `Super@2026`):** সব চ্যানেল, মাস্টার ডেটা, নতুন চ্যানেল/ক্যাটাগরি, ইউজার ম্যানেজমেন্ট, ডেমো/ডেট-রেঞ্জ ডেটা ক্লিয়ার।
   - **Admin (`admin` / `Admin@2026`):** টার্গেট এন্ট্রি, বাল্ক এক্সেল আপলোড, কাস্টমার/সেন্টার/এমপ্লয়ি/প্রোডাক্ট অ্যাড, Incharge গ্যাপ ও ERP সিঙ্ক।
   - **General User 1, 2, 3 (`user1`/`User1@2026`, `user2`/`User2@2026`, `user3`/`User3@2026`):** শুধুমাত্র **View Only** — `Master Data` ও এডিট বাটন সম্পূর্ণ লুকানো।
3. **অটো-আপডেটেড Working Day (`Today`):** বাংলাদেশের সাপ্তাহিক ছুটি (শুক্রবার) বাদ দিয়ে আজকের তারিখ অনুযায়ী `Day X/Y` স্বয়ংক্রিয়ভাবে আপডেট হয়।
4. **Poloxy ERP ৩০/৬০ মিনিট অটো-সিঙ্ক ও Delivery Note ভেরিফিকেশন:**
   - [poloxy_auto_sync.py](./poloxy_auto_sync.py) Poloxy ERP থেকে Delivery Note রিপোর্ট টেনে এনে প্রতিটি রো যাচাই করে।
   - নতুন **Customer**, নতুন **Sales Center**, অথবা নতুন **Product/SKU** পেলে অটো-অ্যাড করে এবং হেডারের **🔔 Notification Bell**-এ রিয়েল-টাইম অ্যালার্ট দেখায়।
5. **SR / Product Category / Channel টার্গেট + বাল্ক এক্সেল আপলোড:** `.xlsx` টেমপ্লেট ডাউনলোড → পূরণ → আপলোড → প্রিভিউ → কমিট।
6. **সুপার অ্যাডমিন ডেটা ক্লিয়ার সেন্টার:** একক তারিখ (Single Date), ডেট রেঞ্জ (From–To), অথবা শুধু Demo Data ক্লিয়ার ও রিস্টোর করার সুবিধা।

---

## 🚀 GitHub ও Vercel-এ অনলাইন ডিপ্লয় করার নিয়ম (`Production & Store Plan`-এর মতো)

### ধাপ ১: GitHub-এ আপলোড করুন (Private Repo)
```bash
cd "D:\AI project\Sales Dashboard"
git init
git add .
git commit -m "Paragon Sales Dashboard with Poloxy Auto-Sync, RBAC, and Vercel support"
git branch -M main
git remote add origin https://github.com/<your-username>/<your-sales-repo>.git
git push -u origin main
```
*(নোট: `.gitignore` স্বয়ংক্রিয়ভাবে `.env`, `.rar`, এবং বড় লোকাল `.xlsx` ফাইল বাদ রাখবে।)*

### ধাপ ২: Vercel Free-তে ডিপ্লয় করুন
1. [vercel.com](https://vercel.com)-এ লগইন করে **"Add New Project"** ক্লিক করুন।
2. আপনার GitHub রেপোটি **Import** করুন।
3. **Framework Preset:** `Other` রাখুন (Vercel স্বয়ংক্রিয়ভাবে `vercel.json`, `api/index.py`, এবং `requirements.txt` ডিটেক্ট করবে)।
4. **Environment Variables** সেকশনে (Settings → Environment Variables) যোগ করুন:
   - `POLOXY_URL` = `http://erp.paragon.com.bd`
   - `POLOXY_USER` = আপনার Poloxy User ID
   - `POLOXY_PASS` = আপনার Poloxy Password
5. **Deploy** ক্লিক করুন — ১-২ মিনিটেই লাইভ HTTPS লিংক পেয়ে যাবেন (যেমন `https://paragon-sales-dashboard.vercel.app`)!

### ধাপ ৩: প্রতি ৩০/৬০ মিনিটে অটো-সিঙ্ক চালু করা
- **পদ্ধতি ক (GitHub Actions — ইন্টারনেট থেকে Poloxy অ্যাক্সেস থাকলে):**
  GitHub রেপো → **Settings → Secrets and variables → Actions** → `POLOXY_URL`, `POLOXY_USER`, `POLOXY_PASS` যোগ করুন। `.github/workflows/poloxy-auto-sync.yml` স্বয়ংক্রিয়ভাবে প্রতি **৩০ মিনিটে** সিঙ্ক করে Vercel-এ আপডেট করে দেবে (৬০ মিনিট চাইলে `*/30 * * * *` বদলে `0 * * * *` করুন)।
- **পদ্ধতি খ (অফিস পিসি Task Scheduler — Poloxy শুধু অফিস নেটওয়ার্কে চললে):**
  অফিস পিসিতে [Sales Dashboard/.env.example](./.env.example) কপি করে `.env` বানিয়ে পাসওয়ার্ড দিন, তারপর Windows Task Scheduler-এ `Auto_Sync_And_Push.bat` প্রতি ৩০/৬০ মিনিটে সেট করুন।

---

## 💻 লোকাল পিসি ও একই Wi-Fi মোবাইলে চালানো
শুধু **[Run_Sales_Dashboard.bat](./Run_Sales_Dashboard.bat)** ডাবল-ক্লিক করুন:
- পিসি: `http://localhost:8088`
- একই Wi-Fi মোবাইল: টার্মিনালে দেখানো `http://<PC-IP>:8088` খুলে **Add to Home Screen / Install App** দিন।
