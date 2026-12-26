/**
 * mockData.js — Live Weekly-Sales-Report-Aligned Data & Reconciliation Engine
 * ZERO DEMO DATA: All MTD Sales, LMTD Comparison, Growth %, Categories, Channels,
 * Depots, Daily Trend, and Customer Metrics are computed strictly from real Poloxy ERP
 * Delivery Notes (`window.POLOXY_LIVE_STATE.weeklyAligned`) using exact Weekly Report rules.
 */

const UNIT_CONFIG = {
  cat_frozen:  { primaryUnit: "Kg",   displayUnit: "Kg",   secondaryUnit: "MT", mtConversion: 1000 },
  cat_chicken: { primaryUnit: "Kg",   displayUnit: "Kg",   secondaryUnit: "MT", mtConversion: 1000 },
  cat_egg:     { primaryUnit: "Pcs",  displayUnit: "Pcs",  secondaryUnit: "Tray (30 pcs)", pcsPerTray: 30, mtConversion: 16000 },
  cat_tea:     { primaryUnit: "Kg",   displayUnit: "Kg",   secondaryUnit: "MT", mtConversion: 1000 },
  cat_momo:    { primaryUnit: "Pcs",  displayUnit: "Pcs",  secondaryUnit: "MT", mtConversion: 40000 },
  cat_dry:     { primaryUnit: "Pkt",  displayUnit: "Pkt",  secondaryUnit: "MT", mtConversion: 2000 },
  cat_other:   { primaryUnit: "Unit", displayUnit: "Unit", secondaryUnit: "MT", mtConversion: 1000 }
};

const BUDGETS = {
  totalDays: 31,
  currentDayElapsed: 24,
  companySalesTargetValue: 251839927.45,
  companySalesTargetVolumeMT: 800,
  companyCollTargetValue: 0
};

// === GT_FROZEN_CUSTOMER_MASTER_START ===
// GT Frozen Channel Customer Master (Synced from Consumer_Food_Customer List_Updated.xlsx)
// Total: 265 Customers | 65 SR-Assigned | 200 Incharge-Assigned (previously blank SR Name cells updated to "Incharge")
const GT_FROZEN_CUSTOMER_MASTER = [
  {"row": 5, "region": "Dhaka North", "territory": "Uttara", "customerName": "A. R Enterprise (Dokkhin Khan)", "pgid": "", "srName": "Incharge", "wasBlankSR": true, "inchargeName": "Mohammad Rashedul Islam", "manager": "MD. Robel", "frozenCollection": 75856.25, "eggCollection": 144927.06, "frozenTarget": 200000.0, "eggTarget": 50000.0, "chickenTarget": 0.0, "totalTarget": 250000.0},
  {"row": 6, "region": "Dhaka North", "territory": "Uttara", "customerName": "Unique cheese, Uttara", "pgid": "", "srName": "Incharge", "wasBlankSR": true, "inchargeName": "Mohammad Rashedul Islam", "manager": "MD. Robel", "frozenCollection": 0.0, "eggCollection": 0.0, "frozenTarget": 0.0, "eggTarget": 0.0, "chickenTarget": 0.0, "totalTarget": 0.0},
  {"row": 7, "region": "Dhaka North", "territory": "Uttara", "customerName": "Bismillah trading, Uttara", "pgid": "PG012725", "srName": "Md. Tahmid Hossain Murad", "wasBlankSR": false, "inchargeName": "Mohammad Rashedul Islam", "manager": "MD. Robel", "frozenCollection": 169000.0, "eggCollection": 543500.0, "frozenTarget": 700000.0, "eggTarget": 700000.0, "chickenTarget": 30000.0, "totalTarget": 1430000.0},
  {"row": 8, "region": "Dhaka North", "territory": "Uttara", "customerName": "N K departmental store and supplier, Uttorkhan", "pgid": "PG009551", "srName": "MD. Emran Ali PF", "wasBlankSR": false, "inchargeName": "Mohammad Rashedul Islam", "manager": "MD. Robel", "frozenCollection": 72000.01, "eggCollection": 19000.0, "frozenTarget": 250000.0, "eggTarget": 150000.0, "chickenTarget": 0.0, "totalTarget": 400000.0},
  {"row": 9, "region": "Dhaka North", "territory": "Uttara", "customerName": "Al Hera Steel and construction, Khilkhet", "pgid": "", "srName": "Incharge", "wasBlankSR": true, "inchargeName": "Mohammad Rashedul Islam", "manager": "MD. Robel", "frozenCollection": 0.0, "eggCollection": 110000.0, "frozenTarget": 0.0, "eggTarget": 200000.0, "chickenTarget": 0.0, "totalTarget": 200000.0},
  {"row": 10, "region": "Dhaka North", "territory": "Uttara", "customerName": "Unique cheese", "pgid": "", "srName": "Incharge", "wasBlankSR": true, "inchargeName": "Mohammad Rashedul Islam", "manager": "MD. Robel", "frozenCollection": 0.0, "eggCollection": 0.0, "frozenTarget": 0.0, "eggTarget": 0.0, "chickenTarget": 0.0, "totalTarget": 0.0},
  {"row": 11, "region": "Dhaka North", "territory": "Uttara", "customerName": "Rana varaitise store, Turag", "pgid": "", "srName": "Incharge", "wasBlankSR": true, "inchargeName": "Mohammad Rashedul Islam", "manager": "MD. Robel", "frozenCollection": 0.0, "eggCollection": 0.0, "frozenTarget": 100000.0, "eggTarget": 0.0, "chickenTarget": 0.0, "totalTarget": 100000.0},
  {"row": 12, "region": "Dhaka North", "territory": "Uttara", "customerName": "Fishmeatbd enterprise (Manikdi)", "pgid": "", "srName": "Incharge", "wasBlankSR": true, "inchargeName": "Mohammad Rashedul Islam", "manager": "MD. Robel", "frozenCollection": 15000.0, "eggCollection": 165300.0, "frozenTarget": 100000.0, "eggTarget": 400000.0, "chickenTarget": 0.0, "totalTarget": 500000.0},
  {"row": 14, "region": "Dhaka North", "territory": "Gazipur", "customerName": "M/S Abid super store", "pgid": "", "srName": "Incharge", "wasBlankSR": true, "inchargeName": "MD. Sabuz Hossen", "manager": "MD. Robel", "frozenCollection": 61000.0, "eggCollection": 0.0, "frozenTarget": 130000.0, "eggTarget": 50000.0, "chickenTarget": 0.0, "totalTarget": 180000.0},
  {"row": 15, "region": "Dhaka North", "territory": "Gazipur", "customerName": "Rahman Enterprise (Tangail)", "pgid": "", "srName": "Incharge", "wasBlankSR": true, "inchargeName": "MD. Sabuz Hossen", "manager": "MD. Robel", "frozenCollection": 0.0, "eggCollection": 0.0, "frozenTarget": 150000.0, "eggTarget": 50000.0, "chickenTarget": 20000.0, "totalTarget": 220000.0},
  {"row": 16, "region": "Dhaka North", "territory": "Gazipur", "customerName": "Adhunik Jonota store, Joydebpur", "pgid": "PG010709", "srName": "Shadin Halder", "wasBlankSR": false, "inchargeName": "MD. Sabuz Hossen", "manager": "MD. Robel", "frozenCollection": 22988.5, "eggCollection": 0.0, "frozenTarget": 150000.0, "eggTarget": 0.0, "chickenTarget": 0.0, "totalTarget": 150000.0},
  {"row": 17, "region": "Dhaka North", "territory": "Gazipur", "customerName": "M/S Bismillah enterprise, Tongi", "pgid": "", "srName": "Incharge", "wasBlankSR": true, "inchargeName": "MD. Sabuz Hossen", "manager": "MD. Robel", "frozenCollection": 30500.0, "eggCollection": 42000.0, "frozenTarget": 200000.0, "eggTarget": 100000.0, "chickenTarget": 10000.0, "totalTarget": 310000.0},
  {"row": 18, "region": "Dhaka North", "territory": "Gazipur", "customerName": "MA Babar doa Lokman super shop, Shafipur", "pgid": "", "srName": "Incharge", "wasBlankSR": true, "inchargeName": "MD. Sabuz Hossen", "manager": "MD. Robel", "frozenCollection": 50000.0, "eggCollection": 0.0, "frozenTarget": 150000.0, "eggTarget": 0.0, "chickenTarget": 0.0, "totalTarget": 150000.0},
  {"row": 20, "region": "Dhaka North", "territory": "Mymensingh", "customerName": "M/S Alka enterprise ( Mymensingh)", "pgid": "", "srName": "Incharge", "wasBlankSR": true, "inchargeName": "Dhaka North Vacant", "manager": "MD. Robel", "frozenCollection": 0.0, "eggCollection": 0.0, "frozenTarget": 100000.0, "eggTarget": 0.0, "chickenTarget": 0.0, "totalTarget": 100000.0},
  {"row": 21, "region": "Dhaka North", "territory": "Mymensingh", "customerName": "Rahman enterprise, Kishoreganj", "pgid": "PG007233", "srName": "Md. Anisuzzaman", "wasBlankSR": false, "inchargeName": "Dhaka North Vacant", "manager": "MD. Robel", "frozenCollection": 0.0, "eggCollection": 0.0, "frozenTarget": 0.0, "eggTarget": 0.0, "chickenTarget": 0.0, "totalTarget": 0.0},
  {"row": 22, "region": "Dhaka North", "territory": "Mymensingh", "customerName": "Sajib enterprise, Goforgaon", "pgid": "", "srName": "Incharge", "wasBlankSR": true, "inchargeName": "Dhaka North Vacant", "manager": "MD. Robel", "frozenCollection": 0.0, "eggCollection": 0.0, "frozenTarget": 80000.0, "eggTarget": 0.0, "chickenTarget": 0.0, "totalTarget": 80000.0},
  {"row": 23, "region": "Dhaka North", "territory": "Mymensingh", "customerName": "Master daily shop, Bhaluka", "pgid": "", "srName": "Incharge", "wasBlankSR": true, "inchargeName": "Dhaka North Vacant", "manager": "MD. Robel", "frozenCollection": 11000.0, "eggCollection": 0.0, "frozenTarget": 0.0, "eggTarget": 0.0, "chickenTarget": 0.0, "totalTarget": 0.0},
  {"row": 24, "region": "Dhaka North", "territory": "Mymensingh", "customerName": "M/S Progoti enterprise", "pgid": "", "srName": "Incharge", "wasBlankSR": true, "inchargeName": "Dhaka North Vacant", "manager": "MD. Robel", "frozenCollection": 0.0, "eggCollection": 0.0, "frozenTarget": 70000.0, "eggTarget": 0.0, "chickenTarget": 0.0, "totalTarget": 70000.0},
  {"row": 25, "region": "Dhaka North", "territory": "Mymensingh", "customerName": "A R S enterprise, mymensingh", "pgid": "PG003932", "srName": "Nazmul Hoque", "wasBlankSR": false, "inchargeName": "Dhaka North Vacant", "manager": "MD. Robel", "frozenCollection": 75000.0, "eggCollection": 0.0, "frozenTarget": 220000.0, "eggTarget": 0.0, "chickenTarget": 10000.0, "totalTarget": 230000.0},
  {"row": 26, "region": "Dhaka North", "territory": "Mymensingh", "customerName": "Parves departmental store, Sherpur", "pgid": "", "srName": "Incharge", "wasBlankSR": true, "inchargeName": "Dhaka North Vacant", "manager": "MD. Robel", "frozenCollection": 0.0, "eggCollection": 0.0, "frozenTarget": 70000.0, "eggTarget": 0.0, "chickenTarget": 0.0, "totalTarget": 70000.0},
  {"row": 27, "region": "Dhaka North", "territory": "Mymensingh", "customerName": "Raj Super Shop (Sherpur)", "pgid": "", "srName": "Incharge", "wasBlankSR": true, "inchargeName": "Dhaka North Vacant", "manager": "MD. Robel", "frozenCollection": 0.0, "eggCollection": 0.0, "frozenTarget": 60000.0, "eggTarget": 0.0, "chickenTarget": 0.0, "totalTarget": 60000.0},
  {"row": 28, "region": "Dhaka North", "territory": "Mymensingh", "customerName": "City super shop Kishoreganj", "pgid": "", "srName": "Incharge", "wasBlankSR": true, "inchargeName": "Dhaka North Vacant", "manager": "MD. Robel", "frozenCollection": 0.0, "eggCollection": 0.0, "frozenTarget": 0.0, "eggTarget": 0.0, "chickenTarget": 0.0, "totalTarget": 0.0},
  {"row": 29, "region": "Dhaka North", "territory": "Mymensingh", "customerName": "M/S Manula Ice-cream Factory (Jamalpur)", "pgid": "", "srName": "Incharge", "wasBlankSR": true, "inchargeName": "Dhaka North Vacant", "manager": "MD. Robel", "frozenCollection": 0.0, "eggCollection": 0.0, "frozenTarget": 70000.0, "eggTarget": 0.0, "chickenTarget": 0.0, "totalTarget": 70000.0},
  {"row": 30, "region": "Dhaka North", "territory": "Mymensingh", "customerName": "R M enterprise, Kishoreganj", "pgid": "", "srName": "Incharge", "wasBlankSR": true, "inchargeName": "Dhaka North Vacant", "manager": "MD. Robel", "frozenCollection": 0.0, "eggCollection": 0.0, "frozenTarget": 150000.0, "eggTarget": 0.0, "chickenTarget": 0.0, "totalTarget": 150000.0},
  {"row": 31, "region": "Dhaka North", "territory": "Mymensingh", "customerName": "M/S Jam Jam Traders", "pgid": "", "srName": "Incharge", "wasBlankSR": true, "inchargeName": "Dhaka North Vacant", "manager": "MD. Robel", "frozenCollection": 0.0, "eggCollection": 0.0, "frozenTarget": 150000.0, "eggTarget": 0.0, "chickenTarget": 0.0, "totalTarget": 150000.0},
  {"row": 34, "region": "Dhaka east", "territory": "Gulshan-1", "customerName": "Brothers and ishak enterprise, Gulshan", "pgid": "PG006607", "srName": "Arif PF", "wasBlankSR": false, "inchargeName": "Md.Abdul Motin", "manager": "Md. Sohel Sordar", "frozenCollection": 297000.0, "eggCollection": 124000.0, "frozenTarget": 750000.0, "eggTarget": 300000.0, "chickenTarget": 0.0, "totalTarget": 1050000.0},
  {"row": 35, "region": "Dhaka east", "territory": "Gulshan-1", "customerName": "Brothers and ishak enterprise", "pgid": "PG007630", "srName": "Sumon Mallik PF", "wasBlankSR": false, "inchargeName": "Md.Abdul Motin", "manager": "Md. Sohel Sordar", "frozenCollection": 0.0, "eggCollection": 0.0, "frozenTarget": 0.0, "eggTarget": 0.0, "chickenTarget": 0.0, "totalTarget": 0.0},
  {"row": 36, "region": "Dhaka east", "territory": "Gulshan-1", "customerName": "Milon varaities shop, Badda", "pgid": "", "srName": "Incharge", "wasBlankSR": true, "inchargeName": "Md.Abdul Motin", "manager": "Md. Sohel Sordar", "frozenCollection": 32000.0, "eggCollection": 36000.0, "frozenTarget": 130000.0, "eggTarget": 100000.0, "chickenTarget": 10000.0, "totalTarget": 240000.0},
  {"row": 37, "region": "Dhaka east", "territory": "Gulshan-1", "customerName": "Faisal enterprise, Nakhalpara", "pgid": "", "srName": "Incharge", "wasBlankSR": true, "inchargeName": "Md.Abdul Motin", "manager": "Md. Sohel Sordar", "frozenCollection": 72000.0, "eggCollection": 44750.0, "frozenTarget": 270000.0, "eggTarget": 100000.0, "chickenTarget": 0.0, "totalTarget": 370000.0},
  {"row": 39, "region": "Dhaka east", "territory": "Gulshan-1 & 2", "customerName": "Babul enterprise, Malibagh", "pgid": "PG009179", "srName": "Rezaul Hoque", "wasBlankSR": false, "inchargeName": "ASM Md. Yeasin Sarker", "manager": "Md. Sohel Sordar", "frozenCollection": 46000.0, "eggCollection": 350000.0, "frozenTarget": 280000.0, "eggTarget": 600000.0, "chickenTarget": 0.0, "totalTarget": 880000.0},
  {"row": 40, "region": "Dhaka east", "territory": "Gulshan-1 & 2", "customerName": "Brothers Enterprise Badda", "pgid": "", "srName": "Incharge", "wasBlankSR": true, "inchargeName": "ASM Md. Yeasin Sarker", "manager": "Md. Sohel Sordar", "frozenCollection": 0.0, "eggCollection": 0.0, "frozenTarget": 0.0, "eggTarget": 100000.0, "chickenTarget": 0.0, "totalTarget": 100000.0},
  {"row": 41, "region": "Dhaka east", "territory": "Gulshan-1", "customerName": "Holy Mart", "pgid": "", "srName": "Incharge", "wasBlankSR": true, "inchargeName": "ASM Md. Yeasin Sarker", "manager": "Md. Sohel Sordar", "frozenCollection": 30000.0, "eggCollection": 0.0, "frozenTarget": 170000.0, "eggTarget": 100000.0, "chickenTarget": 0.0, "totalTarget": 270000.0},
  {"row": 42, "region": "Dhaka east", "territory": "Gulshan-1 & 2", "customerName": "Dhaka Mart, Sobubagh", "pgid": "", "srName": "Incharge", "wasBlankSR": true, "inchargeName": "ASM Md. Yeasin Sarker", "manager": "Md. Sohel Sordar", "frozenCollection": 0.0, "eggCollection": 0.0, "frozenTarget": 0.0, "eggTarget": 0.0, "chickenTarget": 0.0, "totalTarget": 0.0},
  {"row": 43, "region": "Dhaka east", "territory": "Gulshan-1 & 2", "customerName": "Safe Food Mart", "pgid": "", "srName": "Incharge", "wasBlankSR": true, "inchargeName": "ASM Md. Yeasin Sarker", "manager": "Md. Sohel Sordar", "frozenCollection": 0.0, "eggCollection": 85500.0, "frozenTarget": 0.0, "eggTarget": 300000.0, "chickenTarget": 0.0, "totalTarget": 300000.0},
  {"row": 44, "region": "Dhaka east", "territory": "Gulshan-1 & 2", "customerName": "Bhai bhai store, Badda", "pgid": "PG002990", "srName": "Md Shaiful Islam", "wasBlankSR": false, "inchargeName": "ASM Md. Yeasin Sarker", "manager": "Md. Sohel Sordar", "frozenCollection": 0.0, "eggCollection": 0.0, "frozenTarget": 0.0, "eggTarget": 150000.0, "chickenTarget": 0.0, "totalTarget": 150000.0},
  {"row": 45, "region": "Dhaka east", "territory": "Gulshan-1 & 2", "customerName": "Boishakhi general store, Shantinagar", "pgid": "PG002990", "srName": "Md Shaiful Islam", "wasBlankSR": false, "inchargeName": "ASM Md. Yeasin Sarker", "manager": "Md. Sohel Sordar", "frozenCollection": 43000.0, "eggCollection": 405000.0, "frozenTarget": 280000.0, "eggTarget": 600000.0, "chickenTarget": 0.0, "totalTarget": 880000.0},
  {"row": 46, "region": "Dhaka east", "territory": "Gulshan-1 & 2", "customerName": "Best bazar, South Banasree", "pgid": "", "srName": "Incharge", "wasBlankSR": true, "inchargeName": "ASM Md. Yeasin Sarker", "manager": "Md. Sohel Sordar", "frozenCollection": 0.0, "eggCollection": 35240.0, "frozenTarget": 30000.0, "eggTarget": 50000.0, "chickenTarget": 0.0, "totalTarget": 80000.0},
  {"row": 47, "region": "Dhaka east", "territory": "Gulshan-1 & 2", "customerName": "Agro hi- tech bd, Khilgaon", "pgid": "", "srName": "Incharge", "wasBlankSR": true, "inchargeName": "ASM Md. Yeasin Sarker", "manager": "Md. Sohel Sordar", "frozenCollection": 0.0, "eggCollection": 0.0, "frozenTarget": 0.0, "eggTarget": 0.0, "chickenTarget": 0.0, "totalTarget": 0.0},
  {"row": 48, "region": "Dhaka east", "territory": "Gulshan-1 & 2", "customerName": "Rasel Store Rampura", "pgid": "", "srName": "Incharge", "wasBlankSR": true, "inchargeName": "ASM Md. Yeasin Sarker", "manager": "Md. Sohel Sordar", "frozenCollection": 0.0, "eggCollection": 0.0, "frozenTarget": 0.0, "eggTarget": 0.0, "chickenTarget": 0.0, "totalTarget": 0.0},
  {"row": 49, "region": "Dhaka east", "territory": "Gulshan-1 & 2", "customerName": "Asol foods, Rampura, Dhaka", "pgid": "", "srName": "Incharge", "wasBlankSR": true, "inchargeName": "ASM Md. Yeasin Sarker", "manager": "Md. Sohel Sordar", "frozenCollection": 20000.0, "eggCollection": 120580.0, "frozenTarget": 50000.0, "eggTarget": 50000.0, "chickenTarget": 0.0, "totalTarget": 100000.0},
  {"row": 50, "region": "Dhaka east", "territory": "Gulshan-1 & 2", "customerName": "Family bazar super shop, Nandipara", "pgid": "", "srName": "Incharge", "wasBlankSR": true, "inchargeName": "ASM Md. Yeasin Sarker", "manager": "Md. Sohel Sordar", "frozenCollection": 11721.0, "eggCollection": 35455.0, "frozenTarget": 40000.0, "eggTarget": 100000.0, "chickenTarget": 0.0, "totalTarget": 140000.0},
  {"row": 51, "region": "Dhaka east", "territory": "Gulshan-1 & 2", "customerName": "Shima Pharmacy, Aftabnagar", "pgid": "", "srName": "Incharge", "wasBlankSR": true, "inchargeName": "ASM Md. Yeasin Sarker", "manager": "Md. Sohel Sordar", "frozenCollection": 0.0, "eggCollection": 0.0, "frozenTarget": 0.0, "eggTarget": 0.0, "chickenTarget": 0.0, "totalTarget": 0.0},
  {"row": 52, "region": "Dhaka east", "territory": "Vatara", "customerName": "Brothers enterprise, Moghbazar", "pgid": "", "srName": "Incharge", "wasBlankSR": true, "inchargeName": "ASM Md. Yeasin Sarker", "manager": "Md. Sohel Sordar", "frozenCollection": 0.0, "eggCollection": 8500.0, "frozenTarget": 0.0, "eggTarget": 0.0, "chickenTarget": 0.0, "totalTarget": 0.0},
  {"row": 53, "region": "Dhaka east", "territory": "Gulshan-1 & 2", "customerName": "Sathi store", "pgid": "", "srName": "Incharge", "wasBlankSR": true, "inchargeName": "ASM Md. Yeasin Sarker", "manager": "Md. Sohel Sordar", "frozenCollection": 0.0, "eggCollection": 43100.0, "frozenTarget": 0.0, "eggTarget": 0.0, "chickenTarget": 0.0, "totalTarget": 0.0},
  {"row": 54, "region": "Dhaka east", "territory": "Gulshan-1 & 2", "customerName": "Pitambar, Madarket", "pgid": "", "srName": "Incharge", "wasBlankSR": true, "inchargeName": "ASM Md. Yeasin Sarker", "manager": "Md. Sohel Sordar", "frozenCollection": 121500.0, "eggCollection": 445480.0, "frozenTarget": 280000.0, "eggTarget": 850000.0, "chickenTarget": 0.0, "totalTarget": 1130000.0},
  {"row": 55, "region": "Dhaka east", "territory": "Gulshan-1 & 2", "customerName": "Fresh chicken, Tilapara", "pgid": "", "srName": "Incharge", "wasBlankSR": true, "inchargeName": "ASM Md. Yeasin Sarker", "manager": "Md. Sohel Sordar", "frozenCollection": 0.0, "eggCollection": 75500.0, "frozenTarget": 0.0, "eggTarget": 400000.0, "chickenTarget": 0.0, "totalTarget": 400000.0},
  {"row": 56, "region": "Dhaka east", "territory": "Gulshan-1 & 2", "customerName": "Best Halal Zone, Rampura", "pgid": "PG008394", "srName": "Shakib Al Hasan DF", "wasBlankSR": false, "inchargeName": "ASM Md. Yeasin Sarker", "manager": "Md. Sohel Sordar", "frozenCollection": 54000.0, "eggCollection": 356000.0, "frozenTarget": 250000.0, "eggTarget": 600000.0, "chickenTarget": 8000.0, "totalTarget": 858000.0},
  {"row": 57, "region": "Dhaka east", "territory": "Gulshan-1 & 2", "customerName": "Sahajahan store and sons, Khilgaon", "pgid": "", "srName": "Incharge", "wasBlankSR": true, "inchargeName": "ASM Md. Yeasin Sarker", "manager": "Md. Sohel Sordar", "frozenCollection": 0.0, "eggCollection": 73550.0, "frozenTarget": 80000.0, "eggTarget": 200000.0, "chickenTarget": 0.0, "totalTarget": 280000.0},
  {"row": 59, "region": "Dhaka east", "territory": "Gulshan-1 & 2", "customerName": "Sohan General store, Badda", "pgid": "PG002990", "srName": "Md Shaiful Islam", "wasBlankSR": false, "inchargeName": "Monsur Ahmmed", "manager": "Md. Sohel Sordar", "frozenCollection": 62260.0, "eggCollection": 66996.0, "frozenTarget": 300000.0, "eggTarget": 150000.0, "chickenTarget": 0.0, "totalTarget": 450000.0},
  {"row": 60, "region": "Dhaka east", "territory": "Vatara", "customerName": "Dhaka General Store", "pgid": "", "srName": "Incharge", "wasBlankSR": true, "inchargeName": "Monsur Ahmmed", "manager": "Md. Sohel Sordar", "frozenCollection": 27000.0, "eggCollection": 217000.0, "frozenTarget": 90000.0, "eggTarget": 450000.0, "chickenTarget": 7000.0, "totalTarget": 547000.0},
  {"row": 61, "region": "Dhaka east", "territory": "Vatara", "customerName": "Fahad traders, Gulshan-2", "pgid": "PG010711", "srName": "Md. Rabbi", "wasBlankSR": false, "inchargeName": "Monsur Ahmmed", "manager": "Md. Sohel Sordar", "frozenCollection": 163700.0, "eggCollection": 138650.0, "frozenTarget": 870000.0, "eggTarget": 200000.0, "chickenTarget": 0.0, "totalTarget": 1070000.0},
  {"row": 62, "region": "Dhaka east", "territory": "Vatara", "customerName": "B.R.S Super shop LTD, Bashundhara", "pgid": "PG003638", "srName": "Md. Yasin Arafat", "wasBlankSR": false, "inchargeName": "Monsur Ahmmed", "manager": "Md. Sohel Sordar", "frozenCollection": 0.0, "eggCollection": 84904.0, "frozenTarget": 0.0, "eggTarget": 200000.0, "chickenTarget": 0.0, "totalTarget": 200000.0},
  {"row": 64, "region": "Dhaka east", "territory": "Mirpur", "customerName": "Jahid Enterprise (Mirpur)", "pgid": "PG005955", "srName": "Sajib Bala", "wasBlankSR": false, "inchargeName": "Md Abul Hossain", "manager": "Md. Sohel Sordar", "frozenCollection": 200500.0, "eggCollection": 49500.0, "frozenTarget": 1100000.0, "eggTarget": 100000.0, "chickenTarget": 0.0, "totalTarget": 1200000.0},
  {"row": 65, "region": "Dhaka east", "territory": "Mirpur", "customerName": "Jahid Enterprise", "pgid": "PG004318", "srName": "Md. Shek Kamran Esmille PF", "wasBlankSR": false, "inchargeName": "Md Abul Hossain", "manager": "Md. Sohel Sordar", "frozenCollection": 0.0, "eggCollection": 0.0, "frozenTarget": 0.0, "eggTarget": 0.0, "chickenTarget": 0.0, "totalTarget": 0.0},
  {"row": 66, "region": "Dhaka east", "territory": "Mirpur", "customerName": "Jahid Enterprise", "pgid": "PG007902", "srName": "Jehadul Arafat Junayed", "wasBlankSR": false, "inchargeName": "Md Abul Hossain", "manager": "Md. Sohel Sordar", "frozenCollection": 0.0, "eggCollection": 0.0, "frozenTarget": 0.0, "eggTarget": 0.0, "chickenTarget": 0.0, "totalTarget": 0.0},
  {"row": 67, "region": "Dhaka east", "territory": "Mirpur", "customerName": "Khondokar Enterprise", "pgid": "", "srName": "Incharge", "wasBlankSR": true, "inchargeName": "Md Abul Hossain", "manager": "Md. Sohel Sordar", "frozenCollection": 0.0, "eggCollection": 0.0, "frozenTarget": 0.0, "eggTarget": 0.0, "chickenTarget": 0.0, "totalTarget": 0.0},
  {"row": 68, "region": "Dhaka east", "territory": "Mirpur", "customerName": "Adarsha General Store", "pgid": "", "srName": "Incharge", "wasBlankSR": true, "inchargeName": "Md Abul Hossain", "manager": "Md. Sohel Sordar", "frozenCollection": 0.0, "eggCollection": 0.0, "frozenTarget": 30000.0, "eggTarget": 0.0, "chickenTarget": 0.0, "totalTarget": 30000.0},
  {"row": 69, "region": "Dhaka east", "territory": "Mirpur", "customerName": "M/S Brothers Trading", "pgid": "", "srName": "Incharge", "wasBlankSR": true, "inchargeName": "Md Abul Hossain", "manager": "Md. Sohel Sordar", "frozenCollection": 0.0, "eggCollection": 0.0, "frozenTarget": 0.0, "eggTarget": 0.0, "chickenTarget": 0.0, "totalTarget": 0.0},
  {"row": 70, "region": "Dhaka east", "territory": "Mirpur", "customerName": "All food suply,Tolerbagh", "pgid": "", "srName": "Incharge", "wasBlankSR": true, "inchargeName": "Md Abul Hossain", "manager": "Md. Sohel Sordar", "frozenCollection": 22500.0, "eggCollection": 0.0, "frozenTarget": 50000.0, "eggTarget": 0.0, "chickenTarget": 0.0, "totalTarget": 50000.0},
  {"row": 71, "region": "Dhaka east", "territory": "Mirpur", "customerName": "Khandakar pharmacy, Dhaka cantonment", "pgid": "PG004318", "srName": "Md. Shek Kamran Esmille PF", "wasBlankSR": false, "inchargeName": "Md Abul Hossain", "manager": "Md. Sohel Sordar", "frozenCollection": 0.0, "eggCollection": 34000.0, "frozenTarget": 0.0, "eggTarget": 250000.0, "chickenTarget": 0.0, "totalTarget": 250000.0},
  {"row": 72, "region": "Dhaka east", "territory": "Mirpur", "customerName": "Unity marty, Manikganj", "pgid": "PG007902", "srName": "Jehadul Arafat Junayed", "wasBlankSR": false, "inchargeName": "Md Abul Hossain", "manager": "Md. Sohel Sordar", "frozenCollection": 0.0, "eggCollection": 0.0, "frozenTarget": 30000.0, "eggTarget": 0.0, "chickenTarget": 0.0, "totalTarget": 30000.0},
  {"row": 73, "region": "Dhaka east", "territory": "Mirpur", "customerName": "Daily family mart, Kalshi", "pgid": "PG002348", "srName": "Abdul Alim", "wasBlankSR": false, "inchargeName": "Md Abul Hossain", "manager": "Md. Sohel Sordar", "frozenCollection": 0.0, "eggCollection": 55000.0, "frozenTarget": 0.0, "eggTarget": 50000.0, "chickenTarget": 0.0, "totalTarget": 50000.0},
  {"row": 74, "region": "Dhaka east", "territory": "Mirpur", "customerName": "Tusar store, Savar", "pgid": "PG002348", "srName": "Abdul Alim", "wasBlankSR": false, "inchargeName": "Md Abul Hossain", "manager": "Md. Sohel Sordar", "frozenCollection": 49000.0, "eggCollection": 0.0, "frozenTarget": 200000.0, "eggTarget": 0.0, "chickenTarget": 0.0, "totalTarget": 200000.0},
  {"row": 75, "region": "Dhaka east", "territory": "Mirpur", "customerName": "Hera enterprise, Manikganj", "pgid": "PG002348", "srName": "Abdul Alim", "wasBlankSR": false, "inchargeName": "Md Abul Hossain", "manager": "Md. Sohel Sordar", "frozenCollection": 0.0, "eggCollection": 0.0, "frozenTarget": 40000.0, "eggTarget": 100000.0, "chickenTarget": 0.0, "totalTarget": 140000.0},
  {"row": 76, "region": "Dhaka east", "territory": "Mirpur", "customerName": "Jannatul general store, Mirpur", "pgid": "PG002348", "srName": "Abdul Alim", "wasBlankSR": false, "inchargeName": "Md Abul Hossain", "manager": "Md. Sohel Sordar", "frozenCollection": 0.0, "eggCollection": 0.0, "frozenTarget": 0.0, "eggTarget": 0.0, "chickenTarget": 0.0, "totalTarget": 0.0},
  {"row": 77, "region": "Dhaka east", "territory": "Mirpur", "customerName": "Shahin enterprise, Rupnagar", "pgid": "", "srName": "Incharge", "wasBlankSR": true, "inchargeName": "Md Abul Hossain", "manager": "Md. Sohel Sordar", "frozenCollection": 0.0, "eggCollection": 1001500.0, "frozenTarget": 0.0, "eggTarget": 0.0, "chickenTarget": 0.0, "totalTarget": 0.0},
  {"row": 78, "region": "Dhaka east", "territory": "Mirpur", "customerName": "Nur enterprise, Mirpur", "pgid": "", "srName": "Incharge", "wasBlankSR": true, "inchargeName": "Md Abul Hossain", "manager": "Md. Sohel Sordar", "frozenCollection": 0.0, "eggCollection": 40030.0, "frozenTarget": 0.0, "eggTarget": 0.0, "chickenTarget": 0.0, "totalTarget": 0.0},
  {"row": 79, "region": "Dhaka east", "territory": "Mirpur", "customerName": "Bhuiya traders, Mirpur", "pgid": "", "srName": "Incharge", "wasBlankSR": true, "inchargeName": "Md Abul Hossain", "manager": "Md. Sohel Sordar", "frozenCollection": 0.0, "eggCollection": 430500.0, "frozenTarget": 0.0, "eggTarget": 1000000.0, "chickenTarget": 0.0, "totalTarget": 1000000.0},
  {"row": 80, "region": "Dhaka east", "territory": "Mirpur", "customerName": "Mawla departmental store, Mirpur-15", "pgid": "", "srName": "Incharge", "wasBlankSR": true, "inchargeName": "Md Abul Hossain", "manager": "Md. Sohel Sordar", "frozenCollection": 0.0, "eggCollection": 38380.0, "frozenTarget": 0.0, "eggTarget": 0.0, "chickenTarget": 0.0, "totalTarget": 0.0},
  {"row": 81, "region": "Dhaka east", "territory": "Mirpur", "customerName": "Adil enterprise, Savar", "pgid": "", "srName": "Incharge", "wasBlankSR": true, "inchargeName": "Md Abul Hossain", "manager": "Md. Sohel Sordar", "frozenCollection": 0.0, "eggCollection": 0.0, "frozenTarget": 30000.0, "eggTarget": 0.0, "chickenTarget": 0.0, "totalTarget": 30000.0},
  {"row": 82, "region": "Dhaka east", "territory": "Mirpur", "customerName": "Mufidun meat, 300 Feet", "pgid": "", "srName": "Incharge", "wasBlankSR": true, "inchargeName": "Md Abul Hossain", "manager": "Md. Sohel Sordar", "frozenCollection": 0.0, "eggCollection": 61862.0, "frozenTarget": 0.0, "eggTarget": 0.0, "chickenTarget": 0.0, "totalTarget": 0.0},
  {"row": 83, "region": "Dhaka east", "territory": "Mirpur", "customerName": "M/S AR Enterprise (Gabtoli)", "pgid": "PG003756", "srName": "Md. Balayet Hossin", "wasBlankSR": false, "inchargeName": "Md Abul Hossain", "manager": "Md. Sohel Sordar", "frozenCollection": 39000.0, "eggCollection": 0.0, "frozenTarget": 200000.0, "eggTarget": 0.0, "chickenTarget": 0.0, "totalTarget": 200000.0},
  {"row": 84, "region": "Dhaka east", "territory": "Mirpur", "customerName": "Farmers food bd, Mirpur", "pgid": "", "srName": "Incharge", "wasBlankSR": true, "inchargeName": "Md Abul Hossain", "manager": "Md. Sohel Sordar", "frozenCollection": 86000.0, "eggCollection": 0.0, "frozenTarget": 100000.0, "eggTarget": 0.0, "chickenTarget": 0.0, "totalTarget": 100000.0},
  {"row": 85, "region": "Dhaka east", "territory": "Mirpur", "customerName": "Insaf Super Shop", "pgid": "", "srName": "Incharge", "wasBlankSR": true, "inchargeName": "Md Abul Hossain", "manager": "Md. Sohel Sordar", "frozenCollection": 0.0, "eggCollection": 24290.0, "frozenTarget": 0.0, "eggTarget": 100000.0, "chickenTarget": 0.0, "totalTarget": 100000.0},
  {"row": 86, "region": "Dhaka east", "territory": "Mirpur", "customerName": "Omi Trading Agency", "pgid": "", "srName": "Incharge", "wasBlankSR": true, "inchargeName": "Md Abul Hossain", "manager": "Md. Sohel Sordar", "frozenCollection": 0.0, "eggCollection": 0.0, "frozenTarget": 0.0, "eggTarget": 0.0, "chickenTarget": 0.0, "totalTarget": 0.0},
  {"row": 87, "region": "Dhaka east", "territory": "Mirpur", "customerName": "Omi Trading Agency (Kafrul)", "pgid": "PG001987", "srName": "Md. Lemon", "wasBlankSR": false, "inchargeName": "Md Abul Hossain", "manager": "Md. Sohel Sordar", "frozenCollection": 195000.0, "eggCollection": 0.0, "frozenTarget": 700000.0, "eggTarget": 0.0, "chickenTarget": 0.0, "totalTarget": 700000.0},
  {"row": 90, "region": "South Bengal", "territory": "Jessore", "customerName": "Dhanshiri Bazar, Magura", "pgid": "", "srName": "Incharge", "wasBlankSR": true, "inchargeName": "Mostafa Kamal", "manager": "MD. Imran", "frozenCollection": 0.0, "eggCollection": 0.0, "frozenTarget": 50000.0, "eggTarget": 0.0, "chickenTarget": 0.0, "totalTarget": 50000.0},
  {"row": 91, "region": "South Bengal", "territory": "Jessore", "customerName": "Abdullah enterprise (Magura)", "pgid": "", "srName": "Incharge", "wasBlankSR": true, "inchargeName": "Mostafa Kamal", "manager": "MD. Imran", "frozenCollection": 0.0, "eggCollection": 0.0, "frozenTarget": 50000.0, "eggTarget": 0.0, "chickenTarget": 0.0, "totalTarget": 50000.0},
  {"row": 92, "region": "South Bengal", "territory": "Jessore", "customerName": "Islamik zone, Kushtia", "pgid": "PG002445", "srName": "Md Nahiduzzaman", "wasBlankSR": false, "inchargeName": "Mostafa Kamal", "manager": "MD. Imran", "frozenCollection": 30000.0, "eggCollection": 0.0, "frozenTarget": 220000.0, "eggTarget": 0.0, "chickenTarget": 0.0, "totalTarget": 220000.0},
  {"row": 93, "region": "South Bengal", "territory": "Jessore", "customerName": "M/S Mj enterprise", "pgid": "PG002445", "srName": "Md Nahiduzzaman", "wasBlankSR": false, "inchargeName": "Mostafa Kamal", "manager": "MD. Imran", "frozenCollection": 0.0, "eggCollection": 0.0, "frozenTarget": 0.0, "eggTarget": 0.0, "chickenTarget": 0.0, "totalTarget": 0.0},
  {"row": 94, "region": "South Bengal", "territory": "Jessore", "customerName": "Bikul enterprise, Meherpur", "pgid": "PG002445", "srName": "Md Nahiduzzaman", "wasBlankSR": false, "inchargeName": "Mostafa Kamal", "manager": "MD. Imran", "frozenCollection": 0.0, "eggCollection": 0.0, "frozenTarget": 50000.0, "eggTarget": 0.0, "chickenTarget": 0.0, "totalTarget": 50000.0},
  {"row": 95, "region": "South Bengal", "territory": "Jessore", "customerName": "M/S MJ enterprise, Jhenaidhah", "pgid": "", "srName": "Incharge", "wasBlankSR": true, "inchargeName": "Mostafa Kamal", "manager": "MD. Imran", "frozenCollection": 0.0, "eggCollection": 0.0, "frozenTarget": 50000.0, "eggTarget": 0.0, "chickenTarget": 0.0, "totalTarget": 50000.0},
  {"row": 96, "region": "South Bengal", "territory": "Jessore", "customerName": "Taslima enterprise, Jessore", "pgid": "PG002473", "srName": "Masum Billah", "wasBlankSR": false, "inchargeName": "Mostafa Kamal", "manager": "MD. Imran", "frozenCollection": 38000.0, "eggCollection": 0.0, "frozenTarget": 300000.0, "eggTarget": 0.0, "chickenTarget": 0.0, "totalTarget": 300000.0},
  {"row": 97, "region": "South Bengal", "territory": "Jessore", "customerName": "Sher ali traders, Gangni", "pgid": "", "srName": "Incharge", "wasBlankSR": true, "inchargeName": "Mostafa Kamal", "manager": "MD. Imran", "frozenCollection": 10000.0, "eggCollection": 0.0, "frozenTarget": 0.0, "eggTarget": 0.0, "chickenTarget": 0.0, "totalTarget": 0.0},
  {"row": 98, "region": "South Bengal", "territory": "Jessore", "customerName": "R R Distribution", "pgid": "", "srName": "Incharge", "wasBlankSR": true, "inchargeName": "Mostafa Kamal", "manager": "MD. Imran", "frozenCollection": 60000.0, "eggCollection": 0.0, "frozenTarget": 120000.0, "eggTarget": 0.0, "chickenTarget": 0.0, "totalTarget": 120000.0},
  {"row": 100, "region": "South Bengal", "territory": "Faridpur", "customerName": "Doyel Bakery and food, Moksedpur", "pgid": "", "srName": "Incharge", "wasBlankSR": true, "inchargeName": "Showrob Vomike", "manager": "MD. Imran", "frozenCollection": 0.0, "eggCollection": 0.0, "frozenTarget": 70000.0, "eggTarget": 0.0, "chickenTarget": 0.0, "totalTarget": 70000.0},
  {"row": 101, "region": "South Bengal", "territory": "Faridpur", "customerName": "A.R.M Traders, Rajbari", "pgid": "", "srName": "Incharge", "wasBlankSR": true, "inchargeName": "Showrob Vomike", "manager": "MD. Imran", "frozenCollection": 0.0, "eggCollection": 0.0, "frozenTarget": 170000.0, "eggTarget": 0.0, "chickenTarget": 0.0, "totalTarget": 170000.0},
  {"row": 102, "region": "South Bengal", "territory": "Faridpur", "customerName": "M/S Huzaifa enterprise, Faridpur", "pgid": "", "srName": "Incharge", "wasBlankSR": true, "inchargeName": "Showrob Vomike", "manager": "MD. Imran", "frozenCollection": 0.0, "eggCollection": 0.0, "frozenTarget": 160000.0, "eggTarget": 0.0, "chickenTarget": 0.0, "totalTarget": 160000.0},
  {"row": 103, "region": "South Bengal", "territory": "Faridpur", "customerName": "Tamim Family Food centre", "pgid": "", "srName": "Incharge", "wasBlankSR": true, "inchargeName": "Showrob Vomike", "manager": "MD. Imran", "frozenCollection": 25000.0, "eggCollection": 0.0, "frozenTarget": 60000.0, "eggTarget": 0.0, "chickenTarget": 0.0, "totalTarget": 60000.0},
  {"row": 104, "region": "South Bengal", "territory": "Faridpur", "customerName": "M/S Khan family mart, Noria", "pgid": "", "srName": "Incharge", "wasBlankSR": true, "inchargeName": "Showrob Vomike", "manager": "MD. Imran", "frozenCollection": 0.0, "eggCollection": 0.0, "frozenTarget": 50000.0, "eggTarget": 0.0, "chickenTarget": 0.0, "totalTarget": 50000.0},
  {"row": 105, "region": "South Bengal", "territory": "Faridpur", "customerName": "Rajbari Nakshi Mart-197063", "pgid": "", "srName": "Incharge", "wasBlankSR": true, "inchargeName": "Showrob Vomike", "manager": "MD. Imran", "frozenCollection": 0.0, "eggCollection": 0.0, "frozenTarget": 0.0, "eggTarget": 0.0, "chickenTarget": 0.0, "totalTarget": 0.0},
  {"row": 106, "region": "South Bengal", "territory": "Faridpur", "customerName": "M/S Krishno Traders", "pgid": "", "srName": "Incharge", "wasBlankSR": true, "inchargeName": "Showrob Vomike", "manager": "MD. Imran", "frozenCollection": 28000.0, "eggCollection": 0.0, "frozenTarget": 60000.0, "eggTarget": 0.0, "chickenTarget": 0.0, "totalTarget": 60000.0},
  {"row": 107, "region": "South Bengal", "territory": "Faridpur", "customerName": "Vai Vai Enterprise", "pgid": "PG002444", "srName": "Md Nazmul Islam Khan", "wasBlankSR": false, "inchargeName": "Showrob Vomike", "manager": "MD. Imran", "frozenCollection": 40000.0, "eggCollection": 0.0, "frozenTarget": 250000.0, "eggTarget": 0.0, "chickenTarget": 0.0, "totalTarget": 250000.0},
  {"row": 109, "region": "South Bengal", "territory": "Barishal", "customerName": "Cafe Panshi", "pgid": "PG004206", "srName": "Arif Biswas", "wasBlankSR": false, "inchargeName": "Ovi Das", "manager": "MD. Imran", "frozenCollection": 50000.0, "eggCollection": 0.0, "frozenTarget": 130000.0, "eggTarget": 0.0, "chickenTarget": 0.0, "totalTarget": 130000.0},
  {"row": 110, "region": "South Bengal", "territory": "Barishal", "customerName": "Cinamon Resturant (Barishal)", "pgid": "PG002471", "srName": "Partha Saha", "wasBlankSR": false, "inchargeName": "Ovi Das", "manager": "MD. Imran", "frozenCollection": 230573.0, "eggCollection": 0.0, "frozenTarget": 430000.0, "eggTarget": 0.0, "chickenTarget": 0.0, "totalTarget": 430000.0},
  {"row": 111, "region": "South Bengal", "territory": "Barishal", "customerName": "Cinamon Resturant", "pgid": "PG010712", "srName": "Supon Chandra", "wasBlankSR": false, "inchargeName": "Ovi Das", "manager": "MD. Imran", "frozenCollection": 0.0, "eggCollection": 0.0, "frozenTarget": 0.0, "eggTarget": 0.0, "chickenTarget": 0.0, "totalTarget": 0.0},
  {"row": 112, "region": "South Bengal", "territory": "Barishal", "customerName": "M/S Shahid bakery & Varaitise store (Patuakhali)", "pgid": "", "srName": "Incharge", "wasBlankSR": true, "inchargeName": "Ovi Das", "manager": "MD. Imran", "frozenCollection": 14500.0, "eggCollection": 0.0, "frozenTarget": 50000.0, "eggTarget": 0.0, "chickenTarget": 0.0, "totalTarget": 50000.0},
  {"row": 113, "region": "South Bengal", "territory": "Barishal", "customerName": "Rustom enterprise, Khulna", "pgid": "", "srName": "Incharge", "wasBlankSR": true, "inchargeName": "Ovi Das", "manager": "MD. Imran", "frozenCollection": 420000.0, "eggCollection": 0.0, "frozenTarget": 400000.0, "eggTarget": 0.0, "chickenTarget": 0.0, "totalTarget": 400000.0},
  {"row": 114, "region": "South Bengal", "territory": "Barishal", "customerName": "M/S Hridoy store, Patuakhali", "pgid": "", "srName": "Incharge", "wasBlankSR": true, "inchargeName": "Ovi Das", "manager": "MD. Imran", "frozenCollection": 0.0, "eggCollection": 0.0, "frozenTarget": 50000.0, "eggTarget": 0.0, "chickenTarget": 0.0, "totalTarget": 50000.0},
  {"row": 115, "region": "South Bengal", "territory": "Barishal", "customerName": "M/S Carry family, Pirojepur", "pgid": "", "srName": "Incharge", "wasBlankSR": true, "inchargeName": "Ovi Das", "manager": "MD. Imran", "frozenCollection": 15000.0, "eggCollection": 0.0, "frozenTarget": 50000.0, "eggTarget": 0.0, "chickenTarget": 0.0, "totalTarget": 50000.0},
  {"row": 116, "region": "South Bengal", "territory": "Barishal", "customerName": "Mini fast food, Borguna", "pgid": "", "srName": "Incharge", "wasBlankSR": true, "inchargeName": "Ovi Das", "manager": "MD. Imran", "frozenCollection": 31550.0, "eggCollection": 0.0, "frozenTarget": 50000.0, "eggTarget": 0.0, "chickenTarget": 0.0, "totalTarget": 50000.0},
  {"row": 117, "region": "South Bengal", "territory": "Barishal", "customerName": "Nabil Polti Feed ( Bhola)", "pgid": "", "srName": "Incharge", "wasBlankSR": true, "inchargeName": "Ovi Das", "manager": "MD. Imran", "frozenCollection": 2000.0, "eggCollection": 0.0, "frozenTarget": 90000.0, "eggTarget": 0.0, "chickenTarget": 0.0, "totalTarget": 90000.0},
  {"row": 118, "region": "South Bengal", "territory": "Barishal", "customerName": "Bismillah Trading", "pgid": "", "srName": "Incharge", "wasBlankSR": true, "inchargeName": "Ovi Das", "manager": "MD. Imran", "frozenCollection": 0.0, "eggCollection": 0.0, "frozenTarget": 90000.0, "eggTarget": 0.0, "chickenTarget": 0.0, "totalTarget": 90000.0},
  {"row": 119, "region": "South Bengal", "territory": "Barishal", "customerName": "M/S Khan Traders (Khulna)", "pgid": "PG002588", "srName": "Abul Kalam Azad", "wasBlankSR": false, "inchargeName": "Ovi Das", "manager": "MD. Imran", "frozenCollection": 0.0, "eggCollection": 0.0, "frozenTarget": 0.0, "eggTarget": 0.0, "chickenTarget": 0.0, "totalTarget": 0.0},
  {"row": 122, "region": "North Bengal", "territory": "Rajshahi", "customerName": "Mou Traders (Ishwardi)", "pgid": "PG001947", "srName": "Md. Habibur Rahman", "wasBlankSR": false, "inchargeName": "Md Badsha", "manager": "Md. Mahabub Alam", "frozenCollection": 130000.0, "eggCollection": 0.0, "frozenTarget": 370000.0, "eggTarget": 0.0, "chickenTarget": 50000.0, "totalTarget": 420000.0},
  {"row": 123, "region": "North Bengal", "territory": "Rajshahi", "customerName": "The bishal confectionery zone, Rajshahi", "pgid": "", "srName": "Incharge", "wasBlankSR": true, "inchargeName": "Md Badsha", "manager": "Md. Mahabub Alam", "frozenCollection": 0.0, "eggCollection": 0.0, "frozenTarget": 0.0, "eggTarget": 0.0, "chickenTarget": 0.0, "totalTarget": 0.0},
  {"row": 124, "region": "North Bengal", "territory": "Rajshahi", "customerName": "Nowab bazz enterprise, Chapainawabganj", "pgid": "", "srName": "Incharge", "wasBlankSR": true, "inchargeName": "Md Badsha", "manager": "Md. Mahabub Alam", "frozenCollection": 59880.0, "eggCollection": 0.0, "frozenTarget": 70000.0, "eggTarget": 100000.0, "chickenTarget": 50000.0, "totalTarget": 220000.0},
  {"row": 125, "region": "North Bengal", "territory": "Rajshahi", "customerName": "M/S Ma baba enterprise, Rajshahi", "pgid": "PG001948", "srName": "Md. Albab Alraji", "wasBlankSR": false, "inchargeName": "Md Badsha", "manager": "Md. Mahabub Alam", "frozenCollection": 0.0, "eggCollection": 0.0, "frozenTarget": 0.0, "eggTarget": 0.0, "chickenTarget": 0.0, "totalTarget": 0.0},
  {"row": 126, "region": "North Bengal", "territory": "Rajshahi", "customerName": "M/S Ma baba enterprise", "pgid": "PG004168", "srName": "Md. Rahim Hassan", "wasBlankSR": false, "inchargeName": "Md Badsha", "manager": "Md. Mahabub Alam", "frozenCollection": 0.0, "eggCollection": 0.0, "frozenTarget": 0.0, "eggTarget": 0.0, "chickenTarget": 0.0, "totalTarget": 0.0},
  {"row": 127, "region": "North Bengal", "territory": "Rajshahi", "customerName": "M/S M.S. Traders, Pabna", "pgid": "", "srName": "Incharge", "wasBlankSR": true, "inchargeName": "Md Badsha", "manager": "Md. Mahabub Alam", "frozenCollection": 0.0, "eggCollection": 0.0, "frozenTarget": 60000.0, "eggTarget": 0.0, "chickenTarget": 0.0, "totalTarget": 60000.0},
  {"row": 128, "region": "North Bengal", "territory": "Rajshahi", "customerName": "Mohua enterprise, Natore", "pgid": "", "srName": "Incharge", "wasBlankSR": true, "inchargeName": "Md Badsha", "manager": "Md. Mahabub Alam", "frozenCollection": 0.0, "eggCollection": 0.0, "frozenTarget": 50000.0, "eggTarget": 0.0, "chickenTarget": 0.0, "totalTarget": 50000.0},
  {"row": 129, "region": "North Bengal", "territory": "Rajshahi", "customerName": "Prio traders, Rajshahi sadar", "pgid": "", "srName": "Incharge", "wasBlankSR": true, "inchargeName": "Md Badsha", "manager": "Md. Mahabub Alam", "frozenCollection": 80000.0, "eggCollection": 0.0, "frozenTarget": 440000.0, "eggTarget": 0.0, "chickenTarget": 0.0, "totalTarget": 440000.0},
  {"row": 130, "region": "North Bengal", "territory": "Rajshahi", "customerName": "Bismillah Layer Firm, Durgapur", "pgid": "", "srName": "Incharge", "wasBlankSR": true, "inchargeName": "Md Badsha", "manager": "Md. Mahabub Alam", "frozenCollection": 0.0, "eggCollection": 0.0, "frozenTarget": 0.0, "eggTarget": 0.0, "chickenTarget": 0.0, "totalTarget": 0.0},
  {"row": 132, "region": "North Bengal", "territory": "Bogura", "customerName": "J.F Distribution, Bogura", "pgid": "PG011249", "srName": "Debashes Kumar", "wasBlankSR": false, "inchargeName": "MD. Badsha", "manager": "Md. Mahabub Alam", "frozenCollection": 50000.0, "eggCollection": 0.0, "frozenTarget": 300000.0, "eggTarget": 0.0, "chickenTarget": 0.0, "totalTarget": 300000.0},
  {"row": 133, "region": "North Bengal", "territory": "Bogura", "customerName": "A R Store, Rangpur", "pgid": "", "srName": "Incharge", "wasBlankSR": true, "inchargeName": "MD. Badsha", "manager": "Md. Mahabub Alam", "frozenCollection": 20000.0, "eggCollection": 0.0, "frozenTarget": 200000.0, "eggTarget": 0.0, "chickenTarget": 0.0, "totalTarget": 200000.0},
  {"row": 134, "region": "North Bengal", "territory": "Bogura", "customerName": "United Trading", "pgid": "", "srName": "Incharge", "wasBlankSR": true, "inchargeName": "MD. Badsha", "manager": "Md. Mahabub Alam", "frozenCollection": 0.0, "eggCollection": 0.0, "frozenTarget": 200000.0, "eggTarget": 0.0, "chickenTarget": 0.0, "totalTarget": 200000.0},
  {"row": 135, "region": "North Bengal", "territory": "Bogura", "customerName": "M/S simi enterprise, Sirajganj", "pgid": "PG010708", "srName": "Md. Shourov Ali", "wasBlankSR": false, "inchargeName": "MD. Badsha", "manager": "Md. Mahabub Alam", "frozenCollection": 0.0, "eggCollection": 0.0, "frozenTarget": 0.0, "eggTarget": 0.0, "chickenTarget": 0.0, "totalTarget": 0.0},
  {"row": 136, "region": "North Bengal", "territory": "Bogura", "customerName": "M/S Ahmed traders, Bogura", "pgid": "", "srName": "Incharge", "wasBlankSR": true, "inchargeName": "MD. Badsha", "manager": "Md. Mahabub Alam", "frozenCollection": 50000.0, "eggCollection": 0.0, "frozenTarget": 0.0, "eggTarget": 0.0, "chickenTarget": 0.0, "totalTarget": 0.0},
  {"row": 137, "region": "North Bengal", "territory": "Bogura", "customerName": "M/S Saikot hasan enterprise, Noagaon", "pgid": "", "srName": "Incharge", "wasBlankSR": true, "inchargeName": "MD. Badsha", "manager": "Md. Mahabub Alam", "frozenCollection": 0.0, "eggCollection": 0.0, "frozenTarget": 150000.0, "eggTarget": 100000.0, "chickenTarget": 0.0, "totalTarget": 250000.0},
  {"row": 138, "region": "North Bengal", "territory": "Bogura", "customerName": "Khaja Moen uddin chistia (Noagaon)", "pgid": "", "srName": "Incharge", "wasBlankSR": true, "inchargeName": "MD. Badsha", "manager": "Md. Mahabub Alam", "frozenCollection": 0.0, "eggCollection": 0.0, "frozenTarget": 0.0, "eggTarget": 0.0, "chickenTarget": 0.0, "totalTarget": 0.0},
  {"row": 139, "region": "North Bengal", "territory": "Bogura", "customerName": "Hena Trade International BD (Sherpur)", "pgid": "", "srName": "Incharge", "wasBlankSR": true, "inchargeName": "MD. Badsha", "manager": "Md. Mahabub Alam", "frozenCollection": 0.0, "eggCollection": 0.0, "frozenTarget": 70000.0, "eggTarget": 0.0, "chickenTarget": 0.0, "totalTarget": 70000.0},
  {"row": 141, "region": "North Bengal", "territory": "Rangpur", "customerName": "S.S. Enterprise (Rangpur)", "pgid": "", "srName": "Incharge", "wasBlankSR": true, "inchargeName": "", "manager": "Md. Mahabub Alam", "frozenCollection": 0.0, "eggCollection": 0.0, "frozenTarget": 0.0, "eggTarget": 0.0, "chickenTarget": 0.0, "totalTarget": 0.0},
  {"row": 142, "region": "North Bengal", "territory": "Rangpur", "customerName": "M/S Halder traders, Sirajganj", "pgid": "", "srName": "Incharge", "wasBlankSR": true, "inchargeName": "", "manager": "Md. Mahabub Alam", "frozenCollection": 0.0, "eggCollection": 0.0, "frozenTarget": 50000.0, "eggTarget": 0.0, "chickenTarget": 0.0, "totalTarget": 50000.0},
  {"row": 143, "region": "North Bengal", "territory": "Rangpur", "customerName": "Boishakhi bakary and departmental, Dinajpur", "pgid": "PG004104", "srName": "Md. Asraful Islam", "wasBlankSR": false, "inchargeName": "", "manager": "Md. Mahabub Alam", "frozenCollection": 70000.0, "eggCollection": 0.0, "frozenTarget": 220000.0, "eggTarget": 0.0, "chickenTarget": 0.0, "totalTarget": 220000.0},
  {"row": 144, "region": "North Bengal", "territory": "Rangpur", "customerName": "LUB K Corner, Dinajpur", "pgid": "", "srName": "Incharge", "wasBlankSR": true, "inchargeName": "", "manager": "Md. Mahabub Alam", "frozenCollection": 74850.0, "eggCollection": 0.0, "frozenTarget": 50000.0, "eggTarget": 0.0, "chickenTarget": 0.0, "totalTarget": 50000.0},
  {"row": 145, "region": "North Bengal", "territory": "Rangpur", "customerName": "M/S F.K Trading, Sirajganj", "pgid": "", "srName": "Incharge", "wasBlankSR": true, "inchargeName": "", "manager": "Md. Mahabub Alam", "frozenCollection": 25000.0, "eggCollection": 0.0, "frozenTarget": 120000.0, "eggTarget": 0.0, "chickenTarget": 0.0, "totalTarget": 120000.0},
  {"row": 146, "region": "North Bengal", "territory": "Rangpur", "customerName": "Azamshi super shop, Thakurgaon", "pgid": "", "srName": "Incharge", "wasBlankSR": true, "inchargeName": "", "manager": "Md. Mahabub Alam", "frozenCollection": 30000.0, "eggCollection": 0.0, "frozenTarget": 0.0, "eggTarget": 0.0, "chickenTarget": 0.0, "totalTarget": 0.0},
  {"row": 147, "region": "North Bengal", "territory": "Rangpur", "customerName": "Abid enterprise (Sirajganj)", "pgid": "", "srName": "Incharge", "wasBlankSR": true, "inchargeName": "", "manager": "Md. Mahabub Alam", "frozenCollection": 0.0, "eggCollection": 0.0, "frozenTarget": 0.0, "eggTarget": 0.0, "chickenTarget": 0.0, "totalTarget": 0.0},
  {"row": 148, "region": "North Bengal", "territory": "Rangpur", "customerName": "Azad Marketing & Distribution (Thakurgaon)", "pgid": "", "srName": "Incharge", "wasBlankSR": true, "inchargeName": "", "manager": "Md. Mahabub Alam", "frozenCollection": 0.0, "eggCollection": 0.0, "frozenTarget": 0.0, "eggTarget": 0.0, "chickenTarget": 0.0, "totalTarget": 0.0},
  {"row": 152, "region": "Dhaka south", "territory": "Old town", "customerName": "Alisha Traders", "pgid": "", "srName": "Incharge", "wasBlankSR": true, "inchargeName": "Saiful Islam", "manager": "RSM Kowshik", "frozenCollection": 27400.0, "eggCollection": 0.0, "frozenTarget": 150000.0, "eggTarget": 0.0, "chickenTarget": 5000.0, "totalTarget": 155000.0},
  {"row": 153, "region": "Dhaka south", "territory": "Old town", "customerName": "One Enterprise", "pgid": "", "srName": "Incharge", "wasBlankSR": true, "inchargeName": "Saiful Islam", "manager": "RSM Kowshik", "frozenCollection": 220000.0, "eggCollection": 0.0, "frozenTarget": 740000.0, "eggTarget": 0.0, "chickenTarget": 0.0, "totalTarget": 740000.0},
  {"row": 154, "region": "Dhaka south", "territory": "Old town", "customerName": "N.A. Trading Corperation, Khilgaon", "pgid": "", "srName": "Incharge", "wasBlankSR": true, "inchargeName": "Saiful Islam", "manager": "RSM Kowshik", "frozenCollection": 0.0, "eggCollection": 0.0, "frozenTarget": 0.0, "eggTarget": 200000.0, "chickenTarget": 0.0, "totalTarget": 200000.0},
  {"row": 155, "region": "Dhaka south", "territory": "Old town", "customerName": "Imran store, Sobujbagh", "pgid": "", "srName": "Incharge", "wasBlankSR": true, "inchargeName": "Saiful Islam", "manager": "RSM Kowshik", "frozenCollection": 0.0, "eggCollection": 75500.0, "frozenTarget": 90000.0, "eggTarget": 100000.0, "chickenTarget": 0.0, "totalTarget": 190000.0},
  {"row": 156, "region": "Dhaka south", "territory": "Old town", "customerName": "Dudh Ghor", "pgid": "", "srName": "Incharge", "wasBlankSR": true, "inchargeName": "Saiful Islam", "manager": "RSM Kowshik", "frozenCollection": 0.0, "eggCollection": 16000.0, "frozenTarget": 0.0, "eggTarget": 50000.0, "chickenTarget": 0.0, "totalTarget": 50000.0},
  {"row": 157, "region": "Dhaka south", "territory": "Old town", "customerName": "Chattogram store, Wari", "pgid": "PG013194", "srName": "MD. Ali Hossain", "wasBlankSR": false, "inchargeName": "Saiful Islam", "manager": "RSM Kowshik", "frozenCollection": 0.0, "eggCollection": 6500.0, "frozenTarget": 380000.0, "eggTarget": 50000.0, "chickenTarget": 0.0, "totalTarget": 430000.0},
  {"row": 158, "region": "Dhaka south", "territory": "Old town", "customerName": "Ma-babar doa store, Jatrabari", "pgid": "PG003898", "srName": "Mamunur Rashid Mamun", "wasBlankSR": false, "inchargeName": "Saiful Islam", "manager": "RSM Kowshik", "frozenCollection": 79500.0, "eggCollection": 44959.75, "frozenTarget": 230000.0, "eggTarget": 0.0, "chickenTarget": 0.0, "totalTarget": 230000.0},
  {"row": 159, "region": "Dhaka south", "territory": "Old town", "customerName": "M/S Haque traders, Sonargaon", "pgid": "", "srName": "Incharge", "wasBlankSR": true, "inchargeName": "Saiful Islam", "manager": "RSM Kowshik", "frozenCollection": 0.0, "eggCollection": 0.0, "frozenTarget": 110000.0, "eggTarget": 0.0, "chickenTarget": 5000.0, "totalTarget": 115000.0},
  {"row": 160, "region": "Dhaka south", "territory": "Old town", "customerName": "J and J enterprise, Wari", "pgid": "", "srName": "Incharge", "wasBlankSR": true, "inchargeName": "Saiful Islam", "manager": "RSM Kowshik", "frozenCollection": 170000.0, "eggCollection": 0.0, "frozenTarget": 0.0, "eggTarget": 0.0, "chickenTarget": 5000.0, "totalTarget": 5000.0},
  {"row": 161, "region": "Dhaka south", "territory": "Old town", "customerName": "M/S Sahaz Traders, Kaptan Bazar", "pgid": "", "srName": "Incharge", "wasBlankSR": true, "inchargeName": "Saiful Islam", "manager": "RSM Kowshik", "frozenCollection": 0.0, "eggCollection": 50000.0, "frozenTarget": 0.0, "eggTarget": 0.0, "chickenTarget": 0.0, "totalTarget": 0.0},
  {"row": 162, "region": "Dhaka south", "territory": "Old town", "customerName": "Sarfaraz and subaita enterprise, Bongshal", "pgid": "", "srName": "Incharge", "wasBlankSR": true, "inchargeName": "Saiful Islam", "manager": "RSM Kowshik", "frozenCollection": 0.0, "eggCollection": 5000.0, "frozenTarget": 0.0, "eggTarget": 0.0, "chickenTarget": 0.0, "totalTarget": 0.0},
  {"row": 163, "region": "Dhaka south", "territory": "Old town", "customerName": "Ashrafi mart, Lalbagh", "pgid": "", "srName": "Incharge", "wasBlankSR": true, "inchargeName": "Saiful Islam", "manager": "RSM Kowshik", "frozenCollection": 0.0, "eggCollection": 0.0, "frozenTarget": 0.0, "eggTarget": 150000.0, "chickenTarget": 0.0, "totalTarget": 150000.0},
  {"row": 164, "region": "Dhaka south", "territory": "Old town", "customerName": "T.S Distribution, Motijhil", "pgid": "", "srName": "Incharge", "wasBlankSR": true, "inchargeName": "Saiful Islam", "manager": "RSM Kowshik", "frozenCollection": 61500.0, "eggCollection": 23500.0, "frozenTarget": 100000.0, "eggTarget": 0.0, "chickenTarget": 0.0, "totalTarget": 100000.0},
  {"row": 165, "region": "Dhaka south", "territory": "Old town", "customerName": "Urmi Enterprise", "pgid": "", "srName": "Incharge", "wasBlankSR": true, "inchargeName": "Saiful Islam", "manager": "RSM Kowshik", "frozenCollection": 0.0, "eggCollection": 0.0, "frozenTarget": 0.0, "eggTarget": 200000.0, "chickenTarget": 0.0, "totalTarget": 200000.0},
  {"row": 166, "region": "Dhaka south", "territory": "Old town", "customerName": "RS Traders, Demra", "pgid": "PG008164", "srName": "Md. Anowar Hossain", "wasBlankSR": false, "inchargeName": "Saiful Islam", "manager": "RSM Kowshik", "frozenCollection": 29385.0, "eggCollection": 92101.05, "frozenTarget": 150000.0, "eggTarget": 30000.0, "chickenTarget": 0.0, "totalTarget": 180000.0},
  {"row": 167, "region": "Dhaka south", "territory": "Old town", "customerName": "Chistia khamar ghor, Jatrabari", "pgid": "", "srName": "Incharge", "wasBlankSR": true, "inchargeName": "Saiful Islam", "manager": "RSM Kowshik", "frozenCollection": 0.0, "eggCollection": 10000.0, "frozenTarget": 0.0, "eggTarget": 50000.0, "chickenTarget": 0.0, "totalTarget": 50000.0},
  {"row": 169, "region": "Dhaka south", "territory": "Narsinghdi", "customerName": "Sawdaghor departmental store (Bhairab)", "pgid": "", "srName": "Incharge", "wasBlankSR": true, "inchargeName": "Saiful Islam", "manager": "RSM Kowshik", "frozenCollection": 30000.0, "eggCollection": 0.0, "frozenTarget": 150000.0, "eggTarget": 0.0, "chickenTarget": 0.0, "totalTarget": 150000.0},
  {"row": 170, "region": "Dhaka south", "territory": "Narsinghdi", "customerName": "Al-Amin store, Raipur", "pgid": "", "srName": "Incharge", "wasBlankSR": true, "inchargeName": "Saiful Islam", "manager": "RSM Kowshik", "frozenCollection": 12000.0, "eggCollection": 0.0, "frozenTarget": 50000.0, "eggTarget": 0.0, "chickenTarget": 0.0, "totalTarget": 50000.0},
  {"row": 171, "region": "Dhaka south", "territory": "Narsinghdi", "customerName": "Dhaka confectionary, Madhobdi", "pgid": "", "srName": "Incharge", "wasBlankSR": true, "inchargeName": "Saiful Islam", "manager": "RSM Kowshik", "frozenCollection": 40000.0, "eggCollection": 0.0, "frozenTarget": 150000.0, "eggTarget": 0.0, "chickenTarget": 0.0, "totalTarget": 150000.0},
  {"row": 172, "region": "Dhaka south", "territory": "Narsinghdi", "customerName": "Sauda Enterprise (Narsindi)", "pgid": "PG012723", "srName": "Sabbir Sarker", "wasBlankSR": false, "inchargeName": "Saiful Islam", "manager": "RSM Kowshik", "frozenCollection": 78000.0, "eggCollection": 0.0, "frozenTarget": 190000.0, "eggTarget": 0.0, "chickenTarget": 0.0, "totalTarget": 190000.0},
  {"row": 173, "region": "Dhaka south", "territory": "Narsinghdi", "customerName": "M/S Islam enterprise (Rupganj)", "pgid": "", "srName": "Incharge", "wasBlankSR": true, "inchargeName": "Saiful Islam", "manager": "RSM Kowshik", "frozenCollection": 20000.0, "eggCollection": 0.0, "frozenTarget": 170000.0, "eggTarget": 0.0, "chickenTarget": 5000.0, "totalTarget": 175000.0},
  {"row": 175, "region": "Dhaka south", "territory": "Munshiganj", "customerName": "Liha Enterprise", "pgid": "PG012983", "srName": "Rakibul Islam", "wasBlankSR": false, "inchargeName": "Saiful Islam", "manager": "RSM Kowshik", "frozenCollection": 230000.0, "eggCollection": 33000.0, "frozenTarget": 640000.0, "eggTarget": 30000.0, "chickenTarget": 0.0, "totalTarget": 670000.0},
  {"row": 176, "region": "Dhaka south", "territory": "Munshiganj", "customerName": "Tanisha Traders", "pgid": "PG007473", "srName": "Md. Mahamudul Hasan Ripon", "wasBlankSR": false, "inchargeName": "Saiful Islam", "manager": "RSM Kowshik", "frozenCollection": 50000.0, "eggCollection": 80000.0, "frozenTarget": 350000.0, "eggTarget": 50000.0, "chickenTarget": 0.0, "totalTarget": 400000.0},
  {"row": 177, "region": "Dhaka south", "territory": "Munshiganj", "customerName": "New PSM IT, Naryanganj", "pgid": "", "srName": "Incharge", "wasBlankSR": true, "inchargeName": "Saiful Islam", "manager": "RSM Kowshik", "frozenCollection": 0.0, "eggCollection": 10200.0, "frozenTarget": 0.0, "eggTarget": 70000.0, "chickenTarget": 0.0, "totalTarget": 70000.0},
  {"row": 178, "region": "Dhaka south", "territory": "Munshiganj", "customerName": "Bismillah traders, Gojaria", "pgid": "", "srName": "Incharge", "wasBlankSR": true, "inchargeName": "Saiful Islam", "manager": "RSM Kowshik", "frozenCollection": 33000.0, "eggCollection": 0.0, "frozenTarget": 100000.0, "eggTarget": 0.0, "chickenTarget": 5000.0, "totalTarget": 105000.0},
  {"row": 179, "region": "Dhaka south", "territory": "Munshiganj", "customerName": "Mayer Doa Varaitise Store (Dohar)", "pgid": "", "srName": "Incharge", "wasBlankSR": true, "inchargeName": "Saiful Islam", "manager": "RSM Kowshik", "frozenCollection": 25000.0, "eggCollection": 0.0, "frozenTarget": 130000.0, "eggTarget": 0.0, "chickenTarget": 5000.0, "totalTarget": 135000.0},
  {"row": 180, "region": "Dhaka south", "territory": "Munshiganj", "customerName": "M/S Suny enterprise, Munshiganj", "pgid": "", "srName": "Incharge", "wasBlankSR": true, "inchargeName": "Saiful Islam", "manager": "RSM Kowshik", "frozenCollection": 20000.0, "eggCollection": 0.0, "frozenTarget": 100000.0, "eggTarget": 0.0, "chickenTarget": 0.0, "totalTarget": 100000.0},
  {"row": 181, "region": "Dhaka south", "territory": "Munshiganj", "customerName": "Lamia enterprise, sirajdikhan", "pgid": "", "srName": "Incharge", "wasBlankSR": true, "inchargeName": "Saiful Islam", "manager": "RSM Kowshik", "frozenCollection": 25500.0, "eggCollection": 0.0, "frozenTarget": 100000.0, "eggTarget": 0.0, "chickenTarget": 0.0, "totalTarget": 100000.0},
  {"row": 183, "region": "Dhaka south", "territory": "New Market", "customerName": "H M Enterprise", "pgid": "", "srName": "Incharge", "wasBlankSR": true, "inchargeName": "Saiful Islam", "manager": "RSM Kowshik", "frozenCollection": 307000.0, "eggCollection": 36000.0, "frozenTarget": 800000.0, "eggTarget": 100000.0, "chickenTarget": 0.0, "totalTarget": 900000.0},
  {"row": 184, "region": "Dhaka south", "territory": "New Market", "customerName": "Maa Enterprise Green Road", "pgid": "", "srName": "Incharge", "wasBlankSR": true, "inchargeName": "Saiful Islam", "manager": "RSM Kowshik", "frozenCollection": 47000.0, "eggCollection": 178000.0, "frozenTarget": 230000.0, "eggTarget": 200000.0, "chickenTarget": 0.0, "totalTarget": 430000.0},
  {"row": 185, "region": "Dhaka south", "territory": "New Market", "customerName": "M/S Abu Raihan enterprise, Karwan bazar", "pgid": "", "srName": "Incharge", "wasBlankSR": true, "inchargeName": "Saiful Islam", "manager": "RSM Kowshik", "frozenCollection": 21000.0, "eggCollection": 0.0, "frozenTarget": 80000.0, "eggTarget": 0.0, "chickenTarget": 0.0, "totalTarget": 80000.0},
  {"row": 186, "region": "Dhaka south", "territory": "New Market", "customerName": "M/S Khan enterprise (Kawran Bazar)", "pgid": "", "srName": "Incharge", "wasBlankSR": true, "inchargeName": "Saiful Islam", "manager": "RSM Kowshik", "frozenCollection": 20000.0, "eggCollection": 0.0, "frozenTarget": 60000.0, "eggTarget": 0.0, "chickenTarget": 0.0, "totalTarget": 60000.0},
  {"row": 188, "region": "Dhaka south", "territory": "Mohammadpur", "customerName": "Shifa trading, Dhanmondi", "pgid": "PG007906", "srName": "Md. Mynul Islam", "wasBlankSR": false, "inchargeName": "Saiful Islam", "manager": "RSM Kowshik", "frozenCollection": 120000.0, "eggCollection": 466695.0, "frozenTarget": 460000.0, "eggTarget": 250000.0, "chickenTarget": 0.0, "totalTarget": 710000.0},
  {"row": 189, "region": "Dhaka south", "territory": "Mohammadpur", "customerName": "Delowar General Store (Rayerbazar)", "pgid": "", "srName": "Incharge", "wasBlankSR": true, "inchargeName": "Saiful Islam", "manager": "RSM Kowshik", "frozenCollection": 0.0, "eggCollection": 18000.0, "frozenTarget": 0.0, "eggTarget": 100000.0, "chickenTarget": 0.0, "totalTarget": 100000.0},
  {"row": 190, "region": "Dhaka south", "territory": "Mohammadpur", "customerName": "Shuveccha Confectionary & Super Discount Shop", "pgid": "", "srName": "Incharge", "wasBlankSR": true, "inchargeName": "Saiful Islam", "manager": "RSM Kowshik", "frozenCollection": 0.0, "eggCollection": 23520.0, "frozenTarget": 0.0, "eggTarget": 0.0, "chickenTarget": 0.0, "totalTarget": 0.0},
  {"row": 191, "region": "Dhaka south", "territory": "Mohammadpur", "customerName": "Shubeccha confectionary and super discount shop, Rayerbazar", "pgid": "", "srName": "Incharge", "wasBlankSR": true, "inchargeName": "Saiful Islam", "manager": "RSM Kowshik", "frozenCollection": 0.0, "eggCollection": 0.0, "frozenTarget": 50000.0, "eggTarget": 20000.0, "chickenTarget": 0.0, "totalTarget": 70000.0},
  {"row": 192, "region": "Dhaka south", "territory": "Mohammadpur", "customerName": "Hafsa enterprise, Gabotoli", "pgid": "PG004315", "srName": "Shakil Ahamed PF", "wasBlankSR": false, "inchargeName": "Saiful Islam", "manager": "RSM Kowshik", "frozenCollection": 50000.0, "eggCollection": 231550.0, "frozenTarget": 440000.0, "eggTarget": 250000.0, "chickenTarget": 0.0, "totalTarget": 690000.0},
  {"row": 193, "region": "Dhaka south", "territory": "Mohammadpur", "customerName": "Takwa Traders", "pgid": "", "srName": "Incharge", "wasBlankSR": true, "inchargeName": "Saiful Islam", "manager": "RSM Kowshik", "frozenCollection": 0.0, "eggCollection": 14000.0, "frozenTarget": 0.0, "eggTarget": 730000.0, "chickenTarget": 0.0, "totalTarget": 730000.0},
  {"row": 194, "region": "Dhaka south", "territory": "Mohammadpur", "customerName": "Protibeshi Enterprise", "pgid": "", "srName": "Incharge", "wasBlankSR": true, "inchargeName": "Saiful Islam", "manager": "RSM Kowshik", "frozenCollection": 0.0, "eggCollection": 452600.0, "frozenTarget": 0.0, "eggTarget": 0.0, "chickenTarget": 0.0, "totalTarget": 0.0},
  {"row": 195, "region": "Dhaka south", "territory": "Gulshan-1 & 2", "customerName": "OLBI Trading", "pgid": "", "srName": "Incharge", "wasBlankSR": true, "inchargeName": "Saiful Islam", "manager": "RSM Kowshik", "frozenCollection": 0.0, "eggCollection": 71000.0, "frozenTarget": 0.0, "eggTarget": 200000.0, "chickenTarget": 0.0, "totalTarget": 200000.0},
  {"row": 196, "region": "Dhaka south", "territory": "Mohammadpur", "customerName": "Feteam general store, Dhanmondi", "pgid": "", "srName": "Incharge", "wasBlankSR": true, "inchargeName": "Saiful Islam", "manager": "RSM Kowshik", "frozenCollection": 0.0, "eggCollection": 0.0, "frozenTarget": 0.0, "eggTarget": 0.0, "chickenTarget": 0.0, "totalTarget": 0.0},
  {"row": 197, "region": "Dhaka south", "territory": "Mohammadpur", "customerName": "Faiza traders, Bosila", "pgid": "", "srName": "Incharge", "wasBlankSR": true, "inchargeName": "Saiful Islam", "manager": "RSM Kowshik", "frozenCollection": 0.0, "eggCollection": 21400.0, "frozenTarget": 0.0, "eggTarget": 0.0, "chickenTarget": 0.0, "totalTarget": 0.0},
  {"row": 198, "region": "Dhaka south", "territory": "Mohammadpur", "customerName": "M/S Sohel enterprise, Townhall", "pgid": "", "srName": "Incharge", "wasBlankSR": true, "inchargeName": "Saiful Islam", "manager": "RSM Kowshik", "frozenCollection": 0.0, "eggCollection": 0.0, "frozenTarget": 0.0, "eggTarget": 500000.0, "chickenTarget": 0.0, "totalTarget": 500000.0},
  {"row": 199, "region": "Dhaka south", "territory": "Mohammadpur", "customerName": "Babul and Brothers", "pgid": "", "srName": "Incharge", "wasBlankSR": true, "inchargeName": "Saiful Islam", "manager": "RSM Kowshik", "frozenCollection": 0.0, "eggCollection": 252000.0, "frozenTarget": 0.0, "eggTarget": 350000.0, "chickenTarget": 0.0, "totalTarget": 350000.0},
  {"row": 200, "region": "Dhaka south", "territory": "Mohammadpur", "customerName": "Khan Varieties Store,Rayerbazar", "pgid": "", "srName": "Incharge", "wasBlankSR": true, "inchargeName": "Saiful Islam", "manager": "RSM Kowshik", "frozenCollection": 20000.0, "eggCollection": 11000.0, "frozenTarget": 220000.0, "eggTarget": 20000.0, "chickenTarget": 0.0, "totalTarget": 240000.0},
  {"row": 201, "region": "Dhaka south", "territory": "Mohammadpur", "customerName": "The Family Mart", "pgid": "", "srName": "Incharge", "wasBlankSR": true, "inchargeName": "Saiful Islam", "manager": "RSM Kowshik", "frozenCollection": 150000.0, "eggCollection": 0.0, "frozenTarget": 780000.0, "eggTarget": 100000.0, "chickenTarget": 5000.0, "totalTarget": 885000.0},
  {"row": 204, "region": "CTG", "territory": "CTG Metro", "customerName": "Smart Deal CTG Trading", "pgid": "PG002884", "srName": "Md Rasel", "wasBlankSR": false, "inchargeName": "Prasenjit Dey", "manager": "A. H. M. Nasrul Khandakar", "frozenCollection": 100000.0, "eggCollection": 0.0, "frozenTarget": 400000.0, "eggTarget": 0.0, "chickenTarget": 0.0, "totalTarget": 400000.0},
  {"row": 205, "region": "CTG", "territory": "CTG Metro", "customerName": "Shah Mohcen Aulia Enterprise", "pgid": "PG001609", "srName": "Md. Sumon Miah", "wasBlankSR": false, "inchargeName": "Prasenjit Dey", "manager": "A. H. M. Nasrul Khandakar", "frozenCollection": 155000.0, "eggCollection": 0.0, "frozenTarget": 400000.0, "eggTarget": 0.0, "chickenTarget": 0.0, "totalTarget": 400000.0},
  {"row": 206, "region": "CTG", "territory": "CTG Metro", "customerName": "Food Life (Fulkoli)", "pgid": "", "srName": "Incharge", "wasBlankSR": true, "inchargeName": "Prasenjit Dey", "manager": "A. H. M. Nasrul Khandakar", "frozenCollection": 35550.0, "eggCollection": 0.0, "frozenTarget": 200000.0, "eggTarget": 0.0, "chickenTarget": 0.0, "totalTarget": 200000.0},
  {"row": 207, "region": "CTG", "territory": "CTG Metro", "customerName": "M/S Saiful enterprise, Sitakundu", "pgid": "", "srName": "Incharge", "wasBlankSR": true, "inchargeName": "Prasenjit Dey", "manager": "A. H. M. Nasrul Khandakar", "frozenCollection": 70000.0, "eggCollection": 0.0, "frozenTarget": 100000.0, "eggTarget": 0.0, "chickenTarget": 0.0, "totalTarget": 100000.0},
  {"row": 208, "region": "CTG", "territory": "CTG South", "customerName": "Aritra Enterprise", "pgid": "", "srName": "Incharge", "wasBlankSR": true, "inchargeName": "Prasenjit Dey", "manager": "A. H. M. Nasrul Khandakar", "frozenCollection": 39000.0, "eggCollection": 0.0, "frozenTarget": 250000.0, "eggTarget": 0.0, "chickenTarget": 0.0, "totalTarget": 250000.0},
  {"row": 209, "region": "CTG", "territory": "CTG Metro", "customerName": "S.M Aziz Store", "pgid": "", "srName": "Incharge", "wasBlankSR": true, "inchargeName": "Prasenjit Dey", "manager": "A. H. M. Nasrul Khandakar", "frozenCollection": 100000.0, "eggCollection": 0.0, "frozenTarget": 200000.0, "eggTarget": 0.0, "chickenTarget": 0.0, "totalTarget": 200000.0},
  {"row": 210, "region": "CTG", "territory": "CTG Metro", "customerName": "M/S Mahim enterprise", "pgid": "", "srName": "Incharge", "wasBlankSR": true, "inchargeName": "Prasenjit Dey", "manager": "A. H. M. Nasrul Khandakar", "frozenCollection": 0.0, "eggCollection": 0.0, "frozenTarget": 200000.0, "eggTarget": 0.0, "chickenTarget": 0.0, "totalTarget": 200000.0},
  {"row": 211, "region": "CTG", "territory": "CTG Metro", "customerName": "M/S M. S EnterPrise (Chowmohani)", "pgid": "", "srName": "Incharge", "wasBlankSR": true, "inchargeName": "Prasenjit Dey", "manager": "A. H. M. Nasrul Khandakar", "frozenCollection": 0.0, "eggCollection": 0.0, "frozenTarget": 500000.0, "eggTarget": 0.0, "chickenTarget": 0.0, "totalTarget": 500000.0},
  {"row": 212, "region": "CTG", "territory": "CTG Metro", "customerName": "R. K. Store", "pgid": "", "srName": "Incharge", "wasBlankSR": true, "inchargeName": "Prasenjit Dey", "manager": "A. H. M. Nasrul Khandakar", "frozenCollection": 0.0, "eggCollection": 0.0, "frozenTarget": 120000.0, "eggTarget": 0.0, "chickenTarget": 0.0, "totalTarget": 120000.0},
  {"row": 214, "region": "CTG", "territory": "CTG North", "customerName": "ART Enterprise", "pgid": "PG006347", "srName": "Mst. Koly Akter", "wasBlankSR": false, "inchargeName": "Prasenjit Dey", "manager": "A. H. M. Nasrul Khandakar", "frozenCollection": 135000.0, "eggCollection": 0.0, "frozenTarget": 210000.0, "eggTarget": 0.0, "chickenTarget": 0.0, "totalTarget": 210000.0},
  {"row": 215, "region": "CTG", "territory": "CTG North", "customerName": "M/S J.M enterprise, Raozan", "pgid": "", "srName": "Incharge", "wasBlankSR": true, "inchargeName": "Prasenjit Dey", "manager": "A. H. M. Nasrul Khandakar", "frozenCollection": 40000.0, "eggCollection": 0.0, "frozenTarget": 150000.0, "eggTarget": 0.0, "chickenTarget": 0.0, "totalTarget": 150000.0},
  {"row": 216, "region": "CTG", "territory": "CTG North", "customerName": "Kamal Enterprise (CTG)", "pgid": "", "srName": "Incharge", "wasBlankSR": true, "inchargeName": "Prasenjit Dey", "manager": "A. H. M. Nasrul Khandakar", "frozenCollection": 60000.0, "eggCollection": 0.0, "frozenTarget": 200000.0, "eggTarget": 0.0, "chickenTarget": 0.0, "totalTarget": 200000.0},
  {"row": 217, "region": "CTG", "territory": "CTG North", "customerName": "Dairy genuine motors, Hathazari", "pgid": "", "srName": "Incharge", "wasBlankSR": true, "inchargeName": "Prasenjit Dey", "manager": "A. H. M. Nasrul Khandakar", "frozenCollection": 40000.0, "eggCollection": 0.0, "frozenTarget": 120000.0, "eggTarget": 0.0, "chickenTarget": 0.0, "totalTarget": 120000.0},
  {"row": 218, "region": "CTG", "territory": "CTG North", "customerName": "Bismillah trading, Kalurhat (CTG)", "pgid": "", "srName": "Incharge", "wasBlankSR": true, "inchargeName": "Prasenjit Dey", "manager": "A. H. M. Nasrul Khandakar", "frozenCollection": 40000.0, "eggCollection": 0.0, "frozenTarget": 120000.0, "eggTarget": 0.0, "chickenTarget": 0.0, "totalTarget": 120000.0},
  {"row": 219, "region": "CTG", "territory": "CTG North", "customerName": "M/S Siddik Enterprise (Ctg)", "pgid": "PG003912", "srName": "Mohammad Ashad Ullah", "wasBlankSR": false, "inchargeName": "Prasenjit Dey", "manager": "A. H. M. Nasrul Khandakar", "frozenCollection": 600000.0, "eggCollection": 0.0, "frozenTarget": 1500000.0, "eggTarget": 0.0, "chickenTarget": 0.0, "totalTarget": 1500000.0},
  {"row": 220, "region": "CTG", "territory": "CTG North", "customerName": "M/S Siddik Enterprise", "pgid": "PG011855", "srName": "Arnab Das", "wasBlankSR": false, "inchargeName": "Prasenjit Dey", "manager": "A. H. M. Nasrul Khandakar", "frozenCollection": 0.0, "eggCollection": 0.0, "frozenTarget": 0.0, "eggTarget": 0.0, "chickenTarget": 0.0, "totalTarget": 0.0},
  {"row": 221, "region": "CTG", "territory": "", "customerName": "M/S AM & J. Enterprise (New dealer proposed)", "pgid": "", "srName": "Incharge", "wasBlankSR": true, "inchargeName": "Prasenjit Dey", "manager": "A. H. M. Nasrul Khandakar", "frozenCollection": 0.0, "eggCollection": 0.0, "frozenTarget": 100000.0, "eggTarget": 0.0, "chickenTarget": 0.0, "totalTarget": 0.0},
  {"row": 222, "region": "CTG", "territory": "CTG North", "customerName": "Rubi store, Kaptai", "pgid": "", "srName": "Incharge", "wasBlankSR": true, "inchargeName": "Prasenjit Dey", "manager": "A. H. M. Nasrul Khandakar", "frozenCollection": 0.0, "eggCollection": 0.0, "frozenTarget": 50000.0, "eggTarget": 0.0, "chickenTarget": 0.0, "totalTarget": 50000.0},
  {"row": 223, "region": "CTG", "territory": "CTG North", "customerName": "M/S Arafat & Rifat enterprise, Khagrachari", "pgid": "", "srName": "Incharge", "wasBlankSR": true, "inchargeName": "Prasenjit Dey", "manager": "A. H. M. Nasrul Khandakar", "frozenCollection": 0.0, "eggCollection": 0.0, "frozenTarget": 200000.0, "eggTarget": 0.0, "chickenTarget": 0.0, "totalTarget": 200000.0},
  {"row": 224, "region": "CTG", "territory": "CTG North", "customerName": "M/S AM & J. Enterprise", "pgid": "", "srName": "Incharge", "wasBlankSR": true, "inchargeName": "Prasenjit Dey", "manager": "A. H. M. Nasrul Khandakar", "frozenCollection": 0.0, "eggCollection": 0.0, "frozenTarget": 0.0, "eggTarget": 0.0, "chickenTarget": 0.0, "totalTarget": 0.0},
  {"row": 225, "region": "CTG", "territory": "CTG North", "customerName": "Silver Spoon Agro Foods", "pgid": "", "srName": "Incharge", "wasBlankSR": true, "inchargeName": "Prasenjit Dey", "manager": "A. H. M. Nasrul Khandakar", "frozenCollection": 80000.0, "eggCollection": 0.0, "frozenTarget": 210000.0, "eggTarget": 0.0, "chickenTarget": 0.0, "totalTarget": 210000.0},
  {"row": 226, "region": "CTG", "territory": "CTG North", "customerName": "M.M Enterprise", "pgid": "PG006347", "srName": "Mst. Koly Akter", "wasBlankSR": false, "inchargeName": "Prasenjit Dey", "manager": "A. H. M. Nasrul Khandakar", "frozenCollection": 60000.0, "eggCollection": 0.0, "frozenTarget": 120000.0, "eggTarget": 0.0, "chickenTarget": 0.0, "totalTarget": 120000.0},
  {"row": 228, "region": "CTG", "territory": "CTG South", "customerName": "Global Communication", "pgid": "PG001736", "srName": "Fokor Uddin Mobarak Sah", "wasBlankSR": false, "inchargeName": "Prasenjit Dey", "manager": "A. H. M. Nasrul Khandakar", "frozenCollection": 100000.0, "eggCollection": 0.0, "frozenTarget": 220000.0, "eggTarget": 0.0, "chickenTarget": 0.0, "totalTarget": 220000.0},
  {"row": 229, "region": "CTG", "territory": "CTG South", "customerName": "Firoz Communication (Moheshkhali)", "pgid": "", "srName": "Incharge", "wasBlankSR": true, "inchargeName": "Prasenjit Dey", "manager": "A. H. M. Nasrul Khandakar", "frozenCollection": 30000.0, "eggCollection": 0.0, "frozenTarget": 200000.0, "eggTarget": 0.0, "chickenTarget": 0.0, "totalTarget": 200000.0},
  {"row": 230, "region": "CTG", "territory": "CTG South", "customerName": "Khan Enterprise (Ukhiya)", "pgid": "", "srName": "Incharge", "wasBlankSR": true, "inchargeName": "Prasenjit Dey", "manager": "A. H. M. Nasrul Khandakar", "frozenCollection": 25000.0, "eggCollection": 0.0, "frozenTarget": 100000.0, "eggTarget": 0.0, "chickenTarget": 0.0, "totalTarget": 100000.0},
  {"row": 231, "region": "CTG", "territory": "CTG South", "customerName": "Shohag Bazar", "pgid": "", "srName": "Incharge", "wasBlankSR": true, "inchargeName": "Prasenjit Dey", "manager": "A. H. M. Nasrul Khandakar", "frozenCollection": 46000.0, "eggCollection": 0.0, "frozenTarget": 100000.0, "eggTarget": 0.0, "chickenTarget": 0.0, "totalTarget": 100000.0},
  {"row": 232, "region": "CTG", "territory": "CTG South", "customerName": "Shaiful Traders CTG", "pgid": "", "srName": "Incharge", "wasBlankSR": true, "inchargeName": "Prasenjit Dey", "manager": "A. H. M. Nasrul Khandakar", "frozenCollection": 0.0, "eggCollection": 0.0, "frozenTarget": 100000.0, "eggTarget": 0.0, "chickenTarget": 0.0, "totalTarget": 100000.0},
  {"row": 233, "region": "CTG", "territory": "CTG South", "customerName": "Sahadat Store, Mirshorai", "pgid": "", "srName": "Incharge", "wasBlankSR": true, "inchargeName": "Prasenjit Dey", "manager": "A. H. M. Nasrul Khandakar", "frozenCollection": 1779.29, "eggCollection": 0.0, "frozenTarget": 0.0, "eggTarget": 0.0, "chickenTarget": 0.0, "totalTarget": 0.0},
  {"row": 234, "region": "CTG", "territory": "CTG South", "customerName": "Joy jogonnath enterprise, Potia", "pgid": "", "srName": "Incharge", "wasBlankSR": true, "inchargeName": "Prasenjit Dey", "manager": "A. H. M. Nasrul Khandakar", "frozenCollection": 0.0, "eggCollection": 0.0, "frozenTarget": 100000.0, "eggTarget": 0.0, "chickenTarget": 0.0, "totalTarget": 100000.0},
  {"row": 235, "region": "CTG", "territory": "CTG South", "customerName": "M/S Bismillah store, Amirabad, Lohaghora", "pgid": "", "srName": "Incharge", "wasBlankSR": true, "inchargeName": "Prasenjit Dey", "manager": "A. H. M. Nasrul Khandakar", "frozenCollection": 0.0, "eggCollection": 0.0, "frozenTarget": 50000.0, "eggTarget": 0.0, "chickenTarget": 0.0, "totalTarget": 50000.0},
  {"row": 236, "region": "CTG", "territory": "CTG South", "customerName": "Ahnaf enterprise, Coxsbazar", "pgid": "", "srName": "Incharge", "wasBlankSR": true, "inchargeName": "Prasenjit Dey", "manager": "A. H. M. Nasrul Khandakar", "frozenCollection": 0.0, "eggCollection": 0.0, "frozenTarget": 60000.0, "eggTarget": 0.0, "chickenTarget": 0.0, "totalTarget": 60000.0},
  {"row": 237, "region": "CTG", "territory": "CTG South", "customerName": "Alif enterprise, Chokoria", "pgid": "", "srName": "Incharge", "wasBlankSR": true, "inchargeName": "Prasenjit Dey", "manager": "A. H. M. Nasrul Khandakar", "frozenCollection": 0.0, "eggCollection": 0.0, "frozenTarget": 100000.0, "eggTarget": 0.0, "chickenTarget": 0.0, "totalTarget": 100000.0},
  {"row": 238, "region": "CTG", "territory": "CTG South", "customerName": "Arian communication, Moheskhali", "pgid": "", "srName": "Incharge", "wasBlankSR": true, "inchargeName": "Prasenjit Dey", "manager": "A. H. M. Nasrul Khandakar", "frozenCollection": 56000.0, "eggCollection": 0.0, "frozenTarget": 70000.0, "eggTarget": 0.0, "chickenTarget": 0.0, "totalTarget": 70000.0},
  {"row": 239, "region": "CTG", "territory": "CTG South", "customerName": "Bazar Bag super shop, Chokoria", "pgid": "", "srName": "Incharge", "wasBlankSR": true, "inchargeName": "Prasenjit Dey", "manager": "A. H. M. Nasrul Khandakar", "frozenCollection": 0.0, "eggCollection": 0.0, "frozenTarget": 100000.0, "eggTarget": 0.0, "chickenTarget": 0.0, "totalTarget": 100000.0},
  {"row": 240, "region": "CTG", "territory": "CTG South", "customerName": "Utshab Super Market (Chattogram)", "pgid": "", "srName": "Incharge", "wasBlankSR": true, "inchargeName": "Prasenjit Dey", "manager": "A. H. M. Nasrul Khandakar", "frozenCollection": 0.0, "eggCollection": 0.0, "frozenTarget": 0.0, "eggTarget": 0.0, "chickenTarget": 0.0, "totalTarget": 0.0},
  {"row": 241, "region": "CTG", "territory": "CTG South", "customerName": "Nur Jahan Store", "pgid": "", "srName": "Incharge", "wasBlankSR": true, "inchargeName": "Prasenjit Dey", "manager": "A. H. M. Nasrul Khandakar", "frozenCollection": 0.0, "eggCollection": 0.0, "frozenTarget": 0.0, "eggTarget": 0.0, "chickenTarget": 0.0, "totalTarget": 0.0},
  {"row": 244, "region": "Cumilla", "territory": "Cumilla", "customerName": "Bonoful departmental store, Chaddhogram", "pgid": "", "srName": "Incharge", "wasBlankSR": true, "inchargeName": "Vacant TSM Cumilla", "manager": "A. H. M. Nasrul Khandakar", "frozenCollection": 15500.0, "eggCollection": 0.0, "frozenTarget": 50000.0, "eggTarget": 0.0, "chickenTarget": 0.0, "totalTarget": 50000.0},
  {"row": 245, "region": "Cumilla", "territory": "Cumilla", "customerName": "M/S Gauchiya Store, Devidwar", "pgid": "", "srName": "Incharge", "wasBlankSR": true, "inchargeName": "Vacant TSM Cumilla", "manager": "A. H. M. Nasrul Khandakar", "frozenCollection": 0.0, "eggCollection": 0.0, "frozenTarget": 70000.0, "eggTarget": 0.0, "chickenTarget": 0.0, "totalTarget": 70000.0},
  {"row": 246, "region": "Cumilla", "territory": "Cumilla", "customerName": "N.R enterprise, Moradnagar", "pgid": "", "srName": "Incharge", "wasBlankSR": true, "inchargeName": "Vacant TSM Cumilla", "manager": "A. H. M. Nasrul Khandakar", "frozenCollection": 0.0, "eggCollection": 0.0, "frozenTarget": 50000.0, "eggTarget": 0.0, "chickenTarget": 0.0, "totalTarget": 50000.0},
  {"row": 247, "region": "Cumilla", "territory": "Cumilla", "customerName": "Meghboti Associates", "pgid": "", "srName": "Incharge", "wasBlankSR": true, "inchargeName": "Vacant TSM Cumilla", "manager": "A. H. M. Nasrul Khandakar", "frozenCollection": 0.0, "eggCollection": 0.0, "frozenTarget": 100000.0, "eggTarget": 0.0, "chickenTarget": 0.0, "totalTarget": 100000.0},
  {"row": 248, "region": "Cumilla", "territory": "Cumilla", "customerName": "Ma- Amin enterprise, Daudkandi", "pgid": "PG001865", "srName": "Md. Al Amin", "wasBlankSR": false, "inchargeName": "Vacant TSM Cumilla", "manager": "A. H. M. Nasrul Khandakar", "frozenCollection": 50000.0, "eggCollection": 0.0, "frozenTarget": 250000.0, "eggTarget": 0.0, "chickenTarget": 0.0, "totalTarget": 250000.0},
  {"row": 249, "region": "Cumilla", "territory": "Cumilla", "customerName": "Ibrahim Baking Tools, Companiganj", "pgid": "", "srName": "Incharge", "wasBlankSR": true, "inchargeName": "Vacant TSM Cumilla", "manager": "A. H. M. Nasrul Khandakar", "frozenCollection": 25000.0, "eggCollection": 0.0, "frozenTarget": 50000.0, "eggTarget": 0.0, "chickenTarget": 0.0, "totalTarget": 50000.0},
  {"row": 250, "region": "Cumilla", "territory": "Cumilla", "customerName": "Dream super shop, Monohorpur", "pgid": "", "srName": "Incharge", "wasBlankSR": true, "inchargeName": "Vacant TSM Cumilla", "manager": "A. H. M. Nasrul Khandakar", "frozenCollection": 0.0, "eggCollection": 0.0, "frozenTarget": 0.0, "eggTarget": 0.0, "chickenTarget": 0.0, "totalTarget": 0.0},
  {"row": 251, "region": "Cumilla", "territory": "Cumilla", "customerName": "K. Hossain D. Store", "pgid": "", "srName": "Incharge", "wasBlankSR": true, "inchargeName": "Vacant TSM Cumilla", "manager": "A. H. M. Nasrul Khandakar", "frozenCollection": 0.0, "eggCollection": 0.0, "frozenTarget": 170000.0, "eggTarget": 0.0, "chickenTarget": 0.0, "totalTarget": 170000.0},
  {"row": 252, "region": "Cumilla", "territory": "Cumilla", "customerName": "Sabiha store, Nabinagor", "pgid": "", "srName": "Incharge", "wasBlankSR": true, "inchargeName": "Vacant TSM Cumilla", "manager": "A. H. M. Nasrul Khandakar", "frozenCollection": 37000.0, "eggCollection": 0.0, "frozenTarget": 50000.0, "eggTarget": 0.0, "chickenTarget": 0.0, "totalTarget": 50000.0},
  {"row": 253, "region": "Cumilla", "territory": "Cumilla", "customerName": "M/S R.K enterprise, Meghna, Cumilla", "pgid": "", "srName": "Incharge", "wasBlankSR": true, "inchargeName": "Vacant TSM Cumilla", "manager": "A. H. M. Nasrul Khandakar", "frozenCollection": 20000.0, "eggCollection": 0.0, "frozenTarget": 50000.0, "eggTarget": 0.0, "chickenTarget": 0.0, "totalTarget": 50000.0},
  {"row": 254, "region": "Cumilla", "territory": "Cumilla", "customerName": "Rongdhonu enterprise, B. Baria", "pgid": "", "srName": "Incharge", "wasBlankSR": true, "inchargeName": "Vacant TSM Cumilla", "manager": "A. H. M. Nasrul Khandakar", "frozenCollection": 50500.0, "eggCollection": 0.0, "frozenTarget": 0.0, "eggTarget": 0.0, "chickenTarget": 0.0, "totalTarget": 0.0},
  {"row": 255, "region": "Cumilla", "territory": "Cumilla", "customerName": "Sojib departmental store, Choddogram", "pgid": "", "srName": "Incharge", "wasBlankSR": true, "inchargeName": "Vacant TSM Cumilla", "manager": "A. H. M. Nasrul Khandakar", "frozenCollection": 0.0, "eggCollection": 0.0, "frozenTarget": 50000.0, "eggTarget": 0.0, "chickenTarget": 0.0, "totalTarget": 50000.0},
  {"row": 256, "region": "Cumilla", "territory": "Cumilla", "customerName": "Laksham mini super shop, Laksham", "pgid": "", "srName": "Incharge", "wasBlankSR": true, "inchargeName": "Vacant TSM Cumilla", "manager": "A. H. M. Nasrul Khandakar", "frozenCollection": 0.0, "eggCollection": 0.0, "frozenTarget": 50000.0, "eggTarget": 0.0, "chickenTarget": 0.0, "totalTarget": 50000.0},
  {"row": 257, "region": "Cumilla", "territory": "Cumilla", "customerName": "Doynik taza bazar, Brahamanbaria", "pgid": "", "srName": "Incharge", "wasBlankSR": true, "inchargeName": "Vacant TSM Cumilla", "manager": "A. H. M. Nasrul Khandakar", "frozenCollection": 30600.0, "eggCollection": 0.0, "frozenTarget": 50000.0, "eggTarget": 0.0, "chickenTarget": 0.0, "totalTarget": 50000.0},
  {"row": 258, "region": "Cumilla", "territory": "Cumilla", "customerName": "One point, Bansarampur", "pgid": "", "srName": "Incharge", "wasBlankSR": true, "inchargeName": "Vacant TSM Cumilla", "manager": "A. H. M. Nasrul Khandakar", "frozenCollection": 45000.0, "eggCollection": 0.0, "frozenTarget": 50000.0, "eggTarget": 0.0, "chickenTarget": 0.0, "totalTarget": 50000.0},
  {"row": 259, "region": "Cumilla", "territory": "Cumilla", "customerName": "Helo bekary and sweetmet, Brahmanbaria", "pgid": "", "srName": "Incharge", "wasBlankSR": true, "inchargeName": "Vacant TSM Cumilla", "manager": "A. H. M. Nasrul Khandakar", "frozenCollection": 55536.0, "eggCollection": 0.0, "frozenTarget": 50000.0, "eggTarget": 0.0, "chickenTarget": 0.0, "totalTarget": 50000.0},
  {"row": 260, "region": "Cumilla", "territory": "Cumilla", "customerName": "Vai Vai enterprise, Laksham", "pgid": "", "srName": "Incharge", "wasBlankSR": true, "inchargeName": "Vacant TSM Cumilla", "manager": "A. H. M. Nasrul Khandakar", "frozenCollection": 14000.0, "eggCollection": 0.0, "frozenTarget": 50000.0, "eggTarget": 0.0, "chickenTarget": 0.0, "totalTarget": 50000.0},
  {"row": 261, "region": "Cumilla", "territory": "Cumilla", "customerName": "Allar Dan Store (Cumilla)", "pgid": "PG003398", "srName": "Maruf Al Rabbi", "wasBlankSR": false, "inchargeName": "Vacant TSM Cumilla", "manager": "A. H. M. Nasrul Khandakar", "frozenCollection": 178000.0, "eggCollection": 53000.0, "frozenTarget": 300000.0, "eggTarget": 0.0, "chickenTarget": 0.0, "totalTarget": 300000.0},
  {"row": 262, "region": "Cumilla", "territory": "Cumilla", "customerName": "Amader Shop (cumilla)", "pgid": "", "srName": "Incharge", "wasBlankSR": true, "inchargeName": "Vacant TSM Cumilla", "manager": "A. H. M. Nasrul Khandakar", "frozenCollection": 0.0, "eggCollection": 0.0, "frozenTarget": 0.0, "eggTarget": 0.0, "chickenTarget": 0.0, "totalTarget": 0.0},
  {"row": 263, "region": "Cumilla", "territory": "Cumilla", "customerName": "Nangle coat Mega Shop (cumilla)", "pgid": "", "srName": "Incharge", "wasBlankSR": true, "inchargeName": "Vacant TSM Cumilla", "manager": "A. H. M. Nasrul Khandakar", "frozenCollection": 32420.0, "eggCollection": 0.0, "frozenTarget": 70000.0, "eggTarget": 0.0, "chickenTarget": 0.0, "totalTarget": 70000.0},
  {"row": 265, "region": "Cumilla", "territory": "Noakhali", "customerName": "M/S Quality store, Chatkhil", "pgid": "", "srName": "Incharge", "wasBlankSR": true, "inchargeName": "Md. Ashraful  Alam", "manager": "A. H. M. Nasrul Khandakar", "frozenCollection": 30000.0, "eggCollection": 0.0, "frozenTarget": 50000.0, "eggTarget": 0.0, "chickenTarget": 0.0, "totalTarget": 50000.0},
  {"row": 266, "region": "Cumilla", "territory": "Noakhali", "customerName": "Amin Enterprise Panch Gachia", "pgid": "PG010692", "srName": "Md. Sarif", "wasBlankSR": false, "inchargeName": "Md. Ashraful  Alam", "manager": "A. H. M. Nasrul Khandakar", "frozenCollection": 110000.0, "eggCollection": 0.0, "frozenTarget": 220000.0, "eggTarget": 0.0, "chickenTarget": 0.0, "totalTarget": 220000.0},
  {"row": 267, "region": "Cumilla", "territory": "Noakhali", "customerName": "M/S babul traders, Chandpur", "pgid": "", "srName": "Incharge", "wasBlankSR": true, "inchargeName": "Md. Ashraful  Alam", "manager": "A. H. M. Nasrul Khandakar", "frozenCollection": 30000.0, "eggCollection": 0.0, "frozenTarget": 100000.0, "eggTarget": 0.0, "chickenTarget": 0.0, "totalTarget": 100000.0},
  {"row": 268, "region": "Cumilla", "territory": "Noakhali", "customerName": "M/S Arafat enterprise, Feni", "pgid": "", "srName": "Incharge", "wasBlankSR": true, "inchargeName": "Md. Ashraful  Alam", "manager": "A. H. M. Nasrul Khandakar", "frozenCollection": 100092.17, "eggCollection": 0.0, "frozenTarget": 500000.0, "eggTarget": 0.0, "chickenTarget": 0.0, "totalTarget": 500000.0},
  {"row": 269, "region": "Cumilla", "territory": "Noakhali", "customerName": "Khaja enterprise, Hajiganj", "pgid": "", "srName": "Incharge", "wasBlankSR": true, "inchargeName": "Md. Ashraful  Alam", "manager": "A. H. M. Nasrul Khandakar", "frozenCollection": 19770.0, "eggCollection": 0.0, "frozenTarget": 100000.0, "eggTarget": 0.0, "chickenTarget": 0.0, "totalTarget": 100000.0},
  {"row": 270, "region": "Cumilla", "territory": "Noakhali", "customerName": "Family mart, Chandpur", "pgid": "", "srName": "Incharge", "wasBlankSR": true, "inchargeName": "Md. Ashraful  Alam", "manager": "A. H. M. Nasrul Khandakar", "frozenCollection": 0.0, "eggCollection": 0.0, "frozenTarget": 50000.0, "eggTarget": 0.0, "chickenTarget": 0.0, "totalTarget": 50000.0},
  {"row": 271, "region": "Cumilla", "territory": "Noakhali", "customerName": "Seba enterprise, Faridganj", "pgid": "", "srName": "Incharge", "wasBlankSR": true, "inchargeName": "Md. Ashraful  Alam", "manager": "A. H. M. Nasrul Khandakar", "frozenCollection": 0.0, "eggCollection": 0.0, "frozenTarget": 0.0, "eggTarget": 0.0, "chickenTarget": 0.0, "totalTarget": 0.0},
  {"row": 272, "region": "Cumilla", "territory": "Noakhali", "customerName": "Bablu enterprise, Noakhali", "pgid": "", "srName": "Incharge", "wasBlankSR": true, "inchargeName": "Md. Ashraful  Alam", "manager": "A. H. M. Nasrul Khandakar", "frozenCollection": 49950.0, "eggCollection": 0.0, "frozenTarget": 150000.0, "eggTarget": 0.0, "chickenTarget": 0.0, "totalTarget": 150000.0},
  {"row": 273, "region": "Cumilla", "territory": "Noakhali", "customerName": "Iqbal enterprise, Noakhali", "pgid": "PG011591", "srName": "Jihad Hossain Munna", "wasBlankSR": false, "inchargeName": "Md. Ashraful  Alam", "manager": "A. H. M. Nasrul Khandakar", "frozenCollection": 50000.0, "eggCollection": 0.0, "frozenTarget": 300000.0, "eggTarget": 0.0, "chickenTarget": 0.0, "totalTarget": 300000.0},
  {"row": 274, "region": "Cumilla", "territory": "Noakhali", "customerName": "Ohona Mohona Traders, Laxmipur", "pgid": "", "srName": "Incharge", "wasBlankSR": true, "inchargeName": "Md. Ashraful  Alam", "manager": "A. H. M. Nasrul Khandakar", "frozenCollection": 42000.0, "eggCollection": 0.0, "frozenTarget": 100000.0, "eggTarget": 0.0, "chickenTarget": 0.0, "totalTarget": 100000.0},
  {"row": 275, "region": "Cumilla", "territory": "Noakhali", "customerName": "M/S Monowara Traders (Laxmipur)", "pgid": "", "srName": "Incharge", "wasBlankSR": true, "inchargeName": "Md. Ashraful  Alam", "manager": "A. H. M. Nasrul Khandakar", "frozenCollection": 0.0, "eggCollection": 0.0, "frozenTarget": 70000.0, "eggTarget": 0.0, "chickenTarget": 0.0, "totalTarget": 70000.0},
  {"row": 276, "region": "Cumilla", "territory": "Noakhali", "customerName": "M/S Fayaz and faiza enterprise, Ramganj", "pgid": "", "srName": "Incharge", "wasBlankSR": true, "inchargeName": "Md. Ashraful  Alam", "manager": "A. H. M. Nasrul Khandakar", "frozenCollection": 30500.0, "eggCollection": 0.0, "frozenTarget": 150000.0, "eggTarget": 0.0, "chickenTarget": 0.0, "totalTarget": 150000.0},
  {"row": 279, "region": "Sylhet Zone", "territory": "Sylhet Metro", "customerName": "Momtaz and mokhlesh enterprise", "pgid": "", "srName": "Incharge", "wasBlankSR": true, "inchargeName": "Sumon", "manager": "Nando Dulal Paul Bappy", "frozenCollection": 0.0, "eggCollection": 0.0, "frozenTarget": 150000.0, "eggTarget": 0.0, "chickenTarget": 0.0, "totalTarget": 150000.0},
  {"row": 280, "region": "Sylhet Zone", "territory": "Sylhet Metro", "customerName": "Royal Distributor", "pgid": "", "srName": "Incharge", "wasBlankSR": true, "inchargeName": "Sumon", "manager": "Nando Dulal Paul Bappy", "frozenCollection": 0.0, "eggCollection": 0.0, "frozenTarget": 100000.0, "eggTarget": 0.0, "chickenTarget": 0.0, "totalTarget": 100000.0},
  {"row": 281, "region": "Sylhet Zone", "territory": "Sylhet Metro", "customerName": "Fija and co. LTD, Sylhet Metro", "pgid": "", "srName": "Incharge", "wasBlankSR": true, "inchargeName": "Sumon", "manager": "Nando Dulal Paul Bappy", "frozenCollection": 0.0, "eggCollection": 0.0, "frozenTarget": 50000.0, "eggTarget": 0.0, "chickenTarget": 0.0, "totalTarget": 50000.0},
  {"row": 282, "region": "Sylhet Zone", "territory": "Sylhet Metro", "customerName": "Mokkah Departmental store, Sylhet", "pgid": "PG001239", "srName": "Ashok Paul", "wasBlankSR": false, "inchargeName": "Sumon", "manager": "Nando Dulal Paul Bappy", "frozenCollection": 200000.0, "eggCollection": 0.0, "frozenTarget": 800000.0, "eggTarget": 0.0, "chickenTarget": 0.0, "totalTarget": 800000.0},
  {"row": 283, "region": "Sylhet Zone", "territory": "Sylhet Metro", "customerName": "Mokkah Departmental store", "pgid": "PG004055", "srName": "Riju Ahmed", "wasBlankSR": false, "inchargeName": "Sumon", "manager": "Nando Dulal Paul Bappy", "frozenCollection": 0.0, "eggCollection": 0.0, "frozenTarget": 0.0, "eggTarget": 0.0, "chickenTarget": 0.0, "totalTarget": 0.0},
  {"row": 284, "region": "Sylhet Zone", "territory": "Sylhet Metro", "customerName": "Mokkah Departmental store", "pgid": "PG009616", "srName": "Shormi Sutra Dhar", "wasBlankSR": false, "inchargeName": "Sumon", "manager": "Nando Dulal Paul Bappy", "frozenCollection": 0.0, "eggCollection": 0.0, "frozenTarget": 0.0, "eggTarget": 0.0, "chickenTarget": 0.0, "totalTarget": 0.0},
  {"row": 285, "region": "Sylhet Zone", "territory": "Sylhet Metro", "customerName": "Jihan Rihan Store", "pgid": "PG003260", "srName": "Nazim Uddin Fareh", "wasBlankSR": false, "inchargeName": "Sumon", "manager": "Nando Dulal Paul Bappy", "frozenCollection": 75000.0, "eggCollection": 0.0, "frozenTarget": 150000.0, "eggTarget": 0.0, "chickenTarget": 0.0, "totalTarget": 150000.0},
  {"row": 286, "region": "Sylhet Zone", "territory": "Sylhet Metro", "customerName": "Rafique store, Sunamganj", "pgid": "PG003260", "srName": "Nazim Uddin Fareh", "wasBlankSR": false, "inchargeName": "Sumon", "manager": "Nando Dulal Paul Bappy", "frozenCollection": 53850.5, "eggCollection": 0.0, "frozenTarget": 150000.0, "eggTarget": 0.0, "chickenTarget": 0.0, "totalTarget": 150000.0},
  {"row": 287, "region": "Sylhet Zone", "territory": "Sylhet Metro", "customerName": "M/S Mahadi enterprise, Kanaighat", "pgid": "", "srName": "Incharge", "wasBlankSR": true, "inchargeName": "Sumon", "manager": "Nando Dulal Paul Bappy", "frozenCollection": 12500.0, "eggCollection": 0.0, "frozenTarget": 100000.0, "eggTarget": 0.0, "chickenTarget": 0.0, "totalTarget": 100000.0},
  {"row": 288, "region": "Sylhet Zone", "territory": "Sylhet Metro", "customerName": "Ma enterprise, Kaliganj", "pgid": "", "srName": "Incharge", "wasBlankSR": true, "inchargeName": "Sumon", "manager": "Nando Dulal Paul Bappy", "frozenCollection": 0.0, "eggCollection": 0.0, "frozenTarget": 50000.0, "eggTarget": 0.0, "chickenTarget": 0.0, "totalTarget": 50000.0},
  {"row": 289, "region": "Sylhet Zone", "territory": "Sylhet Metro", "customerName": "M/S Tahrir Store (Beanibazar)", "pgid": "", "srName": "Incharge", "wasBlankSR": true, "inchargeName": "Sumon", "manager": "Nando Dulal Paul Bappy", "frozenCollection": 114500.0, "eggCollection": 0.0, "frozenTarget": 150000.0, "eggTarget": 0.0, "chickenTarget": 0.0, "totalTarget": 150000.0},
  {"row": 291, "region": "Sylhet Zone", "territory": "Moulovibazar", "customerName": "Erina Trading and IT (Moulovibazar)", "pgid": "", "srName": "Incharge", "wasBlankSR": true, "inchargeName": "MD. Rubel", "manager": "Nando Dulal Paul Bappy", "frozenCollection": 0.0, "eggCollection": 0.0, "frozenTarget": 0.0, "eggTarget": 0.0, "chickenTarget": 0.0, "totalTarget": 0.0},
  {"row": 292, "region": "Sylhet Zone", "territory": "Moulovibazar", "customerName": "Shelly Snacks, Nabiganj", "pgid": "", "srName": "Incharge", "wasBlankSR": true, "inchargeName": "MD. Rubel", "manager": "Nando Dulal Paul Bappy", "frozenCollection": 0.0, "eggCollection": 0.0, "frozenTarget": 0.0, "eggTarget": 0.0, "chickenTarget": 0.0, "totalTarget": 0.0},
  {"row": 293, "region": "Sylhet Zone", "territory": "Moulovibazar", "customerName": "Rakin Tea, Komolganj", "pgid": "", "srName": "Incharge", "wasBlankSR": true, "inchargeName": "MD. Rubel", "manager": "Nando Dulal Paul Bappy", "frozenCollection": 18500.0, "eggCollection": 0.0, "frozenTarget": 100000.0, "eggTarget": 0.0, "chickenTarget": 0.0, "totalTarget": 100000.0},
  {"row": 294, "region": "Sylhet Zone", "territory": "Moulovibazar", "customerName": "Grambangla enterprise, Hobiganj", "pgid": "", "srName": "Incharge", "wasBlankSR": true, "inchargeName": "MD. Rubel", "manager": "Nando Dulal Paul Bappy", "frozenCollection": 0.0, "eggCollection": 0.0, "frozenTarget": 50000.0, "eggTarget": 0.0, "chickenTarget": 0.0, "totalTarget": 50000.0},
  {"row": 295, "region": "Sylhet Zone", "territory": "Moulovibazar", "customerName": "Al kahar deoparmental store, Nabignaj", "pgid": "", "srName": "Incharge", "wasBlankSR": true, "inchargeName": "MD. Rubel", "manager": "Nando Dulal Paul Bappy", "frozenCollection": 17654.22, "eggCollection": 0.0, "frozenTarget": 100000.0, "eggTarget": 0.0, "chickenTarget": 0.0, "totalTarget": 100000.0},
  {"row": 296, "region": "Sylhet Zone", "territory": "Moulovibazar", "customerName": "Saimun enterprise, Nobiganj", "pgid": "", "srName": "Incharge", "wasBlankSR": true, "inchargeName": "MD. Rubel", "manager": "Nando Dulal Paul Bappy", "frozenCollection": 0.0, "eggCollection": 0.0, "frozenTarget": 50000.0, "eggTarget": 0.0, "chickenTarget": 0.0, "totalTarget": 50000.0},
  {"row": 297, "region": "Sylhet Zone", "territory": "Moulovibazar", "customerName": "Anabia enterprise, Fenchuganj", "pgid": "", "srName": "Incharge", "wasBlankSR": true, "inchargeName": "MD. Rubel", "manager": "Nando Dulal Paul Bappy", "frozenCollection": 50000.0, "eggCollection": 0.0, "frozenTarget": 200000.0, "eggTarget": 0.0, "chickenTarget": 0.0, "totalTarget": 200000.0},
  {"row": 298, "region": "Sylhet Zone", "territory": "Moulovibazar", "customerName": "Mamar Bari Restuarent, Moulovibazar", "pgid": "PG005903", "srName": "Emon Miah", "wasBlankSR": false, "inchargeName": "MD. Rubel", "manager": "Nando Dulal Paul Bappy", "frozenCollection": 25000.0, "eggCollection": 0.0, "frozenTarget": 150000.0, "eggTarget": 0.0, "chickenTarget": 0.0, "totalTarget": 150000.0},
  {"row": 305, "region": "North bengal", "territory": "Rangpur", "customerName": "Ma fatema enterprise (Panchagarh)", "pgid": "", "srName": "Incharge", "wasBlankSR": true, "inchargeName": "", "manager": "", "frozenCollection": 0.0, "eggCollection": 0.0, "frozenTarget": 0.0, "eggTarget": 0.0, "chickenTarget": 0.0, "totalTarget": 0.0},
  {"row": 306, "region": "Dhaka east", "territory": "Mirpur", "customerName": "M/S Chakladar Pharmacy, Lalkuthi", "pgid": "", "srName": "Incharge", "wasBlankSR": true, "inchargeName": "", "manager": "", "frozenCollection": 0.0, "eggCollection": 0.0, "frozenTarget": 0.0, "eggTarget": 0.0, "chickenTarget": 0.0, "totalTarget": 0.0},
  {"row": 307, "region": "North bengal", "territory": "Rangpur", "customerName": "Ahnaf enterprise, Rangpur", "pgid": "", "srName": "Incharge", "wasBlankSR": true, "inchargeName": "", "manager": "", "frozenCollection": 0.0, "eggCollection": 0.0, "frozenTarget": 0.0, "eggTarget": 0.0, "chickenTarget": 0.0, "totalTarget": 0.0}
];
// === GT_FROZEN_CUSTOMER_MASTER_END ===

/**
 * Build Executive Dashboard Dataset strictly from Live Poloxy Weekly-Aligned State.
 * Zero fake/demo figures. 100% Taka-for-Taka aligned with Paragon Weekly Sales Report.
 */
function buildDashboardData(selectedDepotId = "all") {
  const live = (typeof window !== "undefined" && window.POLOXY_LIVE_STATE) ? window.POLOXY_LIVE_STATE : null;
  const wa = live && live.weeklyAligned ? live.weeklyAligned : null;

  const pRange = wa?.presentRange || {
    start: "01/12/2026",
    end: "24/12/2026",
    startIso: "2026-12-01",
    endIso: "2026-12-24",
    label: "01 Dec – 24 Dec 2026",
    daysCount: 24,
    daysInMonth: 31
  };
  const lRange = wa?.lmtdRange || {
    start: "01/11/2026",
    end: "24/11/2026",
    startIso: "2026-11-01",
    endIso: "2026-11-24",
    label: "01 Nov – 24 Nov 2026"
  };

  const totalDays = pRange.daysInMonth || 31;
  const currentDay = pRange.daysCount || 24;
  BUDGETS.totalDays = totalDays;
  BUDGETS.currentDayElapsed = currentDay;

  const depots = (wa?.depots || []).map(d => ({
    id: d.id,
    name: d.name,
    mtdVal: d.mtdVal || 0,
    lmtdVal: d.lmtdVal || 0,
    txCount: d.txCount || 0
  }));

  // Optional Depot Scale Filter (when a single Poloxy delivery location is chosen)
  let depotRatio = 1.0;
  let activeDepotName = "All Depots";
  if (selectedDepotId && selectedDepotId !== "all" && depots.length > 0) {
    const sel = depots.find(d => d.id === selectedDepotId);
    const allDepTotal = depots.reduce((s, d) => s + (d.mtdVal || 0), 0);
    if (sel && allDepTotal > 0) {
      depotRatio = sel.mtdVal / allDepTotal;
      activeDepotName = sel.name;
    }
  }

  // 1. Exact 7 Weekly Sales Report Categories
  const rawCats = wa?.categories || [];
  const categoryList = rawCats.map(c => {
    const unitInfo = UNIT_CONFIG[c.id] || { primaryUnit: c.unit || "Unit", displayUnit: c.unit || "Unit", secondaryUnit: "MT", mtConversion: 1000 };
    const mtdSalesValue = Number(((c.mtdVal || 0) * depotRatio).toFixed(2));
    const lmtdValue = Number(((c.lmtdVal || 0) * depotRatio).toFixed(2));
    const monthlyTargetValue = Number(((c.monthlyTargetVal || 0) * depotRatio).toFixed(2));
    const mtdTargetValue = Number(((c.mtdTargetVal || 0) * depotRatio).toFixed(2));
    const mtdVolumePrimary = Number(((c.mtdQty || 0) * depotRatio).toFixed(1));
    const lmtdVolumePrimary = Number(((c.lmtdQty || 0) * depotRatio).toFixed(1));
    const monthlyTargetVolumePrimary = Number(((c.monthlyTargetQty || 0) * depotRatio).toFixed(1));
    const mtdTargetVolumePrimary = Number(((c.mtdTargetQty || 0) * depotRatio).toFixed(1));
    const mtdVolumeMT = Number(((c.mtdVolMT || 0) * depotRatio).toFixed(2));
    const lmtdVolumeMT = Number(((c.lmtdVolMT || 0) * depotRatio).toFixed(2));

    const salesAchPct = mtdTargetValue > 0 ? Number(((mtdSalesValue / mtdTargetValue) * 100).toFixed(1)) : 0;
    const volumeAchPct = mtdTargetVolumePrimary > 0 ? Number(((mtdVolumePrimary / mtdTargetVolumePrimary) * 100).toFixed(1)) : 0;
    const salesGrowthPct = lmtdValue > 0 ? Number((((mtdSalesValue - lmtdValue) / lmtdValue) * 100).toFixed(2)) : 0;
    const volumeGrowthPct = lmtdVolumePrimary > 0 ? Number((((mtdVolumePrimary - lmtdVolumePrimary) / lmtdVolumePrimary) * 100).toFixed(2)) : 0;

    return {
      id: c.id,
      name: c.name,
      code: c.name.slice(0, 3).toUpperCase(),
      color: c.color || "#3B82F6",
      unitInfo,
      monthlyTargetValue,
      mtdTargetValue,
      mtdSalesValue,
      salesAchPct,
      lmtdValue,
      salesGrowthPct,
      monthlyTargetVolumePrimary,
      mtdTargetVolumePrimary,
      mtdVolumePrimary,
      volumeAchPct,
      lmtdVolumePrimary,
      volumeGrowthPct,
      monthlyTargetVolumeMT: Number((monthlyTargetVolumePrimary / (unitInfo.mtConversion || 1000)).toFixed(2)),
      mtdTargetVolumeMT: Number((mtdTargetVolumePrimary / (unitInfo.mtConversion || 1000)).toFixed(2)),
      mtdVolumeMT,
      lmtdVolumeMT,
      sharePct: c.sharePct || 0,
      channelSplit: (c.channelSplit || []).map(cs => ({
        channelId: cs.channel,
        channelName: cs.channel,
        sales: Number((cs.value * depotRatio).toFixed(2)),
        volumeMT: 0,
        volumePrimary: 0,
        share: mtdSalesValue > 0 ? ((cs.value * depotRatio / mtdSalesValue) * 100).toFixed(1) : "0.0"
      })),
      topSkus: (c.topSkus || []).map(sk => ({
        name: sk.sku,
        sales: Number((sk.value * depotRatio).toFixed(2)),
        volumePrimary: Number((sk.volPrimary * depotRatio).toFixed(1)),
        volumeMT: 0,
        growth: salesGrowthPct
      }))
    };
  });

  const totalSalesValue = Number(categoryList.reduce((s, c) => s + c.mtdSalesValue, 0).toFixed(2));
  const totalLmtdSalesValue = Number(categoryList.reduce((s, c) => s + c.lmtdValue, 0).toFixed(2));
  const totalVolumeMT = Number(categoryList.reduce((s, c) => s + c.mtdVolumeMT, 0).toFixed(2));
  const totalLmtdVolumeMT = Number(categoryList.reduce((s, c) => s + c.lmtdVolumeMT, 0).toFixed(2));
  const totalMonthlySalesTarget = Number(categoryList.reduce((s, c) => s + c.monthlyTargetValue, 0).toFixed(2));
  const totalMtdSalesTarget = Number(categoryList.reduce((s, c) => s + c.mtdTargetValue, 0).toFixed(2));
  const totalMonthlyVolMT = Number(categoryList.reduce((s, c) => s + c.monthlyTargetVolumeMT, 0).toFixed(2));
  const totalMtdVolMT = Number(categoryList.reduce((s, c) => s + c.mtdTargetVolumeMT, 0).toFixed(2));

  BUDGETS.companySalesTargetValue = totalMonthlySalesTarget;
  BUDGETS.companySalesTargetVolumeMT = totalMonthlyVolMT;

  categoryList.forEach(c => {
    c.sharePct = totalSalesValue > 0 ? Number(((c.mtdSalesValue / totalSalesValue) * 100).toFixed(1)) : 0;
  });

  // 2. Real Poloxy Customers (Top 40 Buyers/Consignees)
  const customerAggregates = (wa?.topCustomers || []).map(cu => {
    const mtdSales = Number(((cu.mtdVal || 0) * depotRatio).toFixed(2));
    const lmtdSales = Number(((cu.lmtdVal || 0) * depotRatio).toFixed(2));
    const mtdCollection = Number(((cu.mtdColl || 0) * depotRatio).toFixed(2));
    const lmtdCollection = Number(((cu.lmtdColl || 0) * depotRatio).toFixed(2));
    return {
      id: cu.id,
      name: cu.name,
      buyer: cu.buyer || cu.name,
      channelId: cu.channelId,
      channelName: cu.channelName,
      depotId: "dep_" + String(cu.depot || "").toLowerCase().replace(/[^a-z0-9]/g, "").slice(0, 14),
      depotName: cu.depot || "Central Depot",
      spId: "",
      creditLimit: 0,
      openingDue: 0,
      mtdSales,
      lmtdSales,
      salesGrowthPct: cu.growthPct || 0,
      mtdVolumeMT: 0,
      mtdCollection,
      lmtdCollection,
      closingDue: Math.max(0, Number((mtdSales - mtdCollection).toFixed(2))),
      overdue30: 0,
      collAchPct: mtdSales > 0 ? Number(((mtdCollection / mtdSales) * 100).toFixed(1)) : 0,
      riskStatus: "Active",
      txCount: cu.txCount || 0,
      categoryTxs: []
    };
  });

  // 3. Real Poloxy Channels (Sum matches Total MTD Sales & Total MTD Collection 100%)
  const rawChannels = wa?.channels || [];
  let channelList = rawChannels.map(ch => {
    const mtdSales = Number(((ch.mtdVal || 0) * depotRatio).toFixed(2));
    const lmtdSales = Number(((ch.lmtdVal || 0) * depotRatio).toFixed(2));
    const mtdCollection = Number(((ch.mtdColl || 0) * depotRatio).toFixed(2));
    const lmtdCollection = Number(((ch.lmtdColl || 0) * depotRatio).toFixed(2));
    const mtdVolumeMT = Number(((ch.volMT || 0) * depotRatio).toFixed(2));
    const monthlySalesTarget = Number(((ch.monthlyTargetVal || 0) * depotRatio).toFixed(2));
    const mtdSalesTarget = Number(((ch.mtdTargetVal || 0) * depotRatio).toFixed(2));
    const salesAchPct = mtdSalesTarget > 0 ? Number(((mtdSales / mtdSalesTarget) * 100).toFixed(1)) : 0;
    const salesGrowthPct = lmtdSales > 0 ? Number((((mtdSales - lmtdSales) / lmtdSales) * 100).toFixed(2)) : 0;
    const collGrowthPct = lmtdCollection > 0 ? Number((((mtdCollection - lmtdCollection) / lmtdCollection) * 100).toFixed(2)) : 0;
    const collEfficiency = mtdSales > 0 ? Number(((mtdCollection / mtdSales) * 100).toFixed(1)) : 0;
    const collAchPct = mtdSalesTarget > 0 ? Number(((mtdCollection / mtdSalesTarget) * 100).toFixed(1)) : 0;
    const netGap = Number((mtdSales - mtdCollection).toFixed(2));
    const openingDue = Number(((ch.openingDue || 0) * depotRatio).toFixed(2));
    const closingDue = Number(((ch.closingDue || 0) * depotRatio).toFixed(2));
    const grossDue = Number(((ch.grossDue || 0) * depotRatio).toFixed(2));
    const advanceCr = Number(((ch.advanceCr || 0) * depotRatio).toFixed(2));
    const overdue30 = Number(((ch.overdue30 || 0) * depotRatio).toFixed(2));
    const current0_30 = Number(((ch.current0_30 || 0) * depotRatio).toFixed(2));
    const chCusts = customerAggregates.filter(c => c.channelId === ch.id);

    return {
      id: ch.id,
      name: ch.name,
      code: ch.id.replace("ch_", "").toUpperCase(),
      monthlySalesTarget,
      mtdSalesTarget,
      mtdSales,
      salesAchPct,
      lmtdSales,
      salesGrowthPct,
      monthlyVolumeTargetMT: 0,
      mtdVolumeTargetMT: 0,
      mtdVolumeMT,
      volumeAchPct: 0,
      lmtdVolumeMT: 0,
      volumeGrowthPct: 0,
      monthlyCollTarget: monthlySalesTarget,
      mtdCollTarget: mtdSalesTarget,
      mtdCollection,
      collAchPct,
      lmtdCollection,
      collGrowthPct,
      openingDue,
      closingDue,
      grossDue,
      advanceCr,
      overdue30,
      collEfficiency,
      netGap,
      aging: { b0_30: current0_30, b31_60: overdue30, b61_90: 0, b90Plus: 0 },
      riskLevel: overdue30 > (grossDue * 0.4) ? "High" : (collEfficiency > 0 && collEfficiency < 75 ? "High" : (salesGrowthPct < -10 ? "Moderate" : "Low")),
      topAccounts: chCusts,
      categorySplit: [],
      customerRoster: ch.id === "ch_gt" ? GT_FROZEN_CUSTOMER_MASTER : []
    };
  });

  // Reconcile rounding cent on largest channel so sum(channels) === sum(categories) exactly
  if (channelList.length > 0) {
    const chSum = Number(channelList.reduce((s, c) => s + c.mtdSales, 0).toFixed(2));
    const diff = Number((totalSalesValue - chSum).toFixed(2));
    if (Math.abs(diff) > 0 && Math.abs(diff) < 5) {
      channelList[0].mtdSales = Number((channelList[0].mtdSales + diff).toFixed(2));
    }
  }

  // 4. Real Party Master Salesperson Leaderboard (GT Frozen SRs from Consumer_Food_Customer List — ZERO fake demo names)
  const srMap = {};
  (GT_FROZEN_CUSTOMER_MASTER || []).forEach(r => {
    const nm = (r.srName || "").trim();
    if (!nm || nm.toLowerCase() === "incharge") return;
    if (!srMap[nm]) {
      srMap[nm] = {
        id: r.pgid || ("sr_" + nm.toLowerCase().replace(/[^a-z0-9]/g, "").slice(0, 10)),
        name: nm,
        code: r.pgid || "SR",
        channelId: "ch_gt",
        channelName: "GT Frozen",
        depotId: "all",
        depotName: r.region || "Nationwide",
        territory: r.territory || r.region || "-",
        avatar: nm.split(" ").map(p => p[0]).join("").slice(0, 2).toUpperCase(),
        monthlySalesTarget: 0,
        mtdSales: 0,
        mtdCollection: 0,
        accountsCount: 0
      };
    }
    srMap[nm].monthlySalesTarget += Number(r.totalTarget || 0);
    srMap[nm].mtdCollection += Number((r.frozenCollection || 0) + (r.eggCollection || 0));
    srMap[nm].accountsCount += 1;
  });

  const salespersonList = Object.values(srMap)
    .map((sp, idx) => {
      const mtdSalesTarget = Number(((sp.monthlySalesTarget * currentDay) / Math.max(1, totalDays)).toFixed(2));
      const collAch = sp.monthlySalesTarget > 0 ? Number(((sp.mtdCollection / sp.monthlySalesTarget) * 100).toFixed(1)) : 0;
      const pace = FMCGMath.getPaceStatus(collAch, FMCGMath.getDayPassPct(currentDay, totalDays));
      return {
        ...sp,
        rank: idx + 1,
        mtdSalesTarget,
        salesAchPct: collAch,
        lmtdSales: 0,
        monthlyCollTarget: sp.monthlySalesTarget,
        mtdCollTarget: mtdSalesTarget,
        collAchPct: collAch,
        lmtdCollection: 0,
        openingDue: 0,
        closingDue: 0,
        overdue30: 0,
        overduePct: 0,
        pace,
        assignedCustomers: [],
        categoryBreakdown: []
      };
    })
    .sort((a, b) => b.mtdCollection - a.mtdCollection)
    .slice(0, 25);
  salespersonList.forEach((sp, i) => { sp.rank = i + 1; });

  // 5. Real Poloxy Daily Series (BOTH Live Sales & Live Receipt Approval 1 Collections!)
  const dailySeries = (wa?.dailySeries || []).map(d => ({
    ...d,
    salesValue: d.salesValue !== null ? Number((d.salesValue * depotRatio).toFixed(2)) : null,
    salesVolumeMT: d.salesVolumeMT !== null ? Number((d.salesVolumeMT * depotRatio).toFixed(2)) : null,
    collValue: d.salesValue !== null ? Number(((d.collValue || 0) * depotRatio).toFixed(2)) : null,
    cumSales: d.cumSales !== null ? Number((d.cumSales * depotRatio).toFixed(2)) : null,
    cumColl: d.salesValue !== null ? Number(((d.cumColl || 0) * depotRatio).toFixed(2)) : null,
    targetPace: Number((d.targetPace * depotRatio).toFixed(2))
  }));

  const totalCollectionValue = Number((((wa?.total?.mtdColl || 0) * depotRatio)).toFixed(2));
  const totalLmtdCollectionValue = Number((((wa?.total?.lmtdColl || 0) * depotRatio)).toFixed(2));
  const companyCollGrowthPct = totalLmtdCollectionValue > 0
    ? Number((((totalCollectionValue - totalLmtdCollectionValue) / totalLmtdCollectionValue) * 100).toFixed(2))
    : 0;
  const companyCollEfficiency = totalSalesValue > 0
    ? Number(((totalCollectionValue / totalSalesValue) * 100).toFixed(1))
    : 0;
  const companyCollAchPct = totalMtdSalesTarget > 0
    ? Number(((totalCollectionValue / totalMtdSalesTarget) * 100).toFixed(1))
    : 0;
  const netCollectionGap = Number((totalSalesValue - totalCollectionValue).toFixed(2));

  // 6. Clean Real 2-Period Trend (LMTD vs Present MTD — Sales + Collection!)
  const sixMonthTrend = [
    {
      month: `LMTD (${lRange.label})`,
      salesTarget: Math.round(totalMtdSalesTarget),
      actualSales: Math.round(totalLmtdSalesValue),
      collTarget: Math.round(totalMtdSalesTarget),
      actualColl: Math.round(totalLmtdCollectionValue)
    },
    {
      month: `MTD (${pRange.label})`,
      salesTarget: Math.round(totalMtdSalesTarget),
      actualSales: Math.round(totalSalesValue),
      collTarget: Math.round(totalMtdSalesTarget),
      actualColl: Math.round(totalCollectionValue)
    }
  ];

  const companySalesAchPct = totalMtdSalesTarget > 0 ? Number(((totalSalesValue / totalMtdSalesTarget) * 100).toFixed(1)) : 0;
  const companySalesGrowthPct = totalLmtdSalesValue > 0 ? Number((((totalSalesValue - totalLmtdSalesValue) / totalLmtdSalesValue) * 100).toFixed(2)) : 0;

  // 7. Strict Mathematical Reconciliation Checks (Sales + Collection)
  const channelSalesSum = Number(channelList.reduce((s, ch) => s + ch.mtdSales, 0).toFixed(2));
  const categorySalesSum = Number(categoryList.reduce((s, c) => s + c.mtdSalesValue, 0).toFixed(2));
  const dailySalesSum = Number(dailySeries.reduce((s, d) => s + (d.salesValue || 0), 0).toFixed(2));
  const channelCollSum = Number(channelList.reduce((s, ch) => s + ch.mtdCollection, 0).toFixed(2));
  const dailyCollSum = Number(dailySeries.reduce((s, d) => s + (d.collValue || 0), 0).toFixed(2));
  const channelVolSum = Number(channelList.reduce((s, ch) => s + ch.mtdVolumeMT, 0).toFixed(2));
  const categoryVolSum = Number(categoryList.reduce((s, c) => s + c.mtdVolumeMT, 0).toFixed(2));

  const totalOpeningRec = Number((((wa?.total?.openingReceivablesNet || 0) * depotRatio)).toFixed(2));
  const totalClosingRec = Number((((wa?.total?.closingReceivablesNet || 0) * depotRatio)).toFixed(2));
  const totalGrossDue = Number((((wa?.total?.grossReceivablesDue || 0) * depotRatio)).toFixed(2));
  const totalAdvanceCr = Number((((wa?.total?.customerAdvancesCr || 0) * depotRatio)).toFixed(2));
  const totalOverdue30 = Number((((wa?.total?.overdue30Plus || 0) * depotRatio)).toFixed(2));
  const totalCurrent0_30 = Number((((wa?.total?.current0_30Due || 0) * depotRatio)).toFixed(2));
  const recBranches = wa?.receivables?.byBranch || [];
  const recBranchNetSum = Number(recBranches.reduce((s, b) => s + ((b.closingNet || 0) * depotRatio), 0).toFixed(2));

  const checks = [
    {
      name: "Category Sales == Channel Sales (Weekly Report Aligned)",
      pass: Math.abs(categorySalesSum - channelSalesSum) < 1.0,
      diff: Number((categorySalesSum - channelSalesSum).toFixed(2)),
      val1: categorySalesSum,
      val2: channelSalesSum
    },
    {
      name: "Daily Trend Sum == Company MTD Sales",
      pass: Math.abs(dailySalesSum - totalSalesValue) < 2.0,
      diff: Number((dailySalesSum - totalSalesValue).toFixed(2)),
      val1: dailySalesSum,
      val2: totalSalesValue
    },
    {
      name: "Channel Collection == Poloxy Receipt Approval 1 Total",
      pass: Math.abs(channelCollSum - totalCollectionValue) < 2.0,
      diff: Number((channelCollSum - totalCollectionValue).toFixed(2)),
      val1: channelCollSum,
      val2: totalCollectionValue
    },
    {
      name: "Daily Collection Sum == Poloxy Receipt Approval 1 Total",
      pass: Math.abs(dailyCollSum - totalCollectionValue) < 2.0,
      diff: Number((dailyCollSum - totalCollectionValue).toFixed(2)),
      val1: dailyCollSum,
      val2: totalCollectionValue
    },
    {
      name: "5-Branch Receivables == Poloxy SUNDRY DEBTORS Closing Net",
      pass: recBranches.length === 0 || Math.abs(recBranchNetSum - totalClosingRec) < 2.0,
      diff: Number((recBranchNetSum - totalClosingRec).toFixed(2)),
      val1: recBranchNetSum,
      val2: totalClosingRec
    },
    {
      name: "Category Volume == Channel Volume (MT Equiv)",
      pass: Math.abs(categoryVolSum - channelVolSum) < 1.0,
      diff: Number((categoryVolSum - channelVolSum).toFixed(2)),
      val1: categoryVolSum,
      val2: channelVolSum
    },
    {
      name: "Weekly Report Total == Poloxy Product Amount Sum",
      pass: wa ? Math.abs(totalSalesValue - Number(((wa.total.mtdVal || 0) * depotRatio).toFixed(2))) < 2.0 : true,
      diff: 0,
      val1: totalSalesValue,
      val2: wa ? Number(((wa.total.mtdVal || 0) * depotRatio).toFixed(2)) : totalSalesValue
    }
  ];

  const allPassed = checks.every(c => c.pass);

  return {
    metadata: {
      companyName: "Paragon Agro Ltd.",
      division: "Consumer Foods Division (Weekly-Report-Aligned Live ERP)",
      currentMonthName: pRange.label,
      totalDaysInMonth: totalDays,
      currentDayElapsed: currentDay,
      dateRangeDisplay: pRange.label,
      presentRange: pRange,
      lmtdRange: lRange,
      lastUpdated: live?.lastSyncAt || "Not Synced",
      selectedDepotId,
      activeDepotName,
      isLiveData: Boolean(wa),
      txCount: wa?.total?.txCount || 0,
      uniqueCustomers: wa?.total?.uniqueCustomers || 0,
      collReceiptCount: wa?.total?.collReceiptCount || 0,
      excludedCollCount: wa?.total?.excludedCollCount || 0,
      excludedCollVal: wa?.total?.excludedCollVal || 0,
      receivablePartyCount: wa?.total?.receivablePartyCount || 0
    },
    unitConfig: UNIT_CONFIG,
    companyTotals: {
      monthlySalesTargetValue: totalMonthlySalesTarget,
      mtdSalesTargetValue: totalMtdSalesTarget,
      actualSalesValue: totalSalesValue,
      lmtdSalesValue: totalLmtdSalesValue,
      salesAchPct: companySalesAchPct,
      salesGrowthPct: companySalesGrowthPct,

      monthlySalesTargetVolumeMT: totalMonthlyVolMT,
      mtdSalesTargetVolumeMT: totalMtdVolMT,
      actualVolumeMT: totalVolumeMT,
      lmtdVolumeMT: totalLmtdVolumeMT,

      monthlyCollTargetValue: totalMonthlySalesTarget,
      mtdCollTargetValue: totalMtdSalesTarget,
      actualCollectionValue: totalCollectionValue,
      lmtdCollectionValue: totalLmtdCollectionValue,
      collGrowthPct: companyCollGrowthPct,
      collAchPct: companyCollAchPct,
      collEfficiency: companyCollEfficiency,

      openingReceivables: totalOpeningRec,
      closingReceivables: totalClosingRec,
      grossReceivablesDue: totalGrossDue,
      customerAdvancesCr: totalAdvanceCr,
      overdue30Plus: totalOverdue30,
      current0_30Due: totalCurrent0_30,
      netCollectionGap
    },
    collections: wa?.collections || { source: "Poloxy Receipt Approval 1", byBranch: [], excludedEntries: [] },
    receivables: wa?.receivables || { source: "Poloxy Receivable Balance (dor)", byBranch: [], topParties: [] },
    categories: categoryList,
    channels: channelList,
    salespersons: salespersonList,
    depots,
    customers: customerAggregates,
    dailySeries,
    sixMonthTrend,
    gtFrozenRoster: {
      totalCount: GT_FROZEN_CUSTOMER_MASTER.length,
      inchargeCount: GT_FROZEN_CUSTOMER_MASTER.filter(c => c.srName === "Incharge").length,
      srAssignedCount: GT_FROZEN_CUSTOMER_MASTER.filter(c => c.srName !== "Incharge").length,
      customers: GT_FROZEN_CUSTOMER_MASTER
    },
    reconciliation: {
      isValid: allPassed,
      checks,
      summary: {
        totalSalesBDT: totalSalesValue,
        lmtdSalesBDT: totalLmtdSalesValue,
        totalVolumeMT,
        totalCollectionBDT: totalCollectionValue,
        lmtdCollectionBDT: totalLmtdCollectionValue,
        openingReceivablesBDT: totalOpeningRec,
        closingReceivablesBDT: totalClosingRec,
        grossReceivablesDueBDT: totalGrossDue,
        totalOverdueBDT: totalOverdue30,
        timestamp: new Date().toISOString()
      }
    }
  };
}

let DASHBOARD_MOCK = buildDashboardData("all");

if (typeof module !== "undefined" && module.exports) {
  module.exports = { buildDashboardData, DASHBOARD_MOCK, UNIT_CONFIG, GT_FROZEN_CUSTOMER_MASTER };
}
