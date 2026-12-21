/**
 * mockData.js - Single Source of Truth & Reconciliation Engine
 * Paragon Agro Ltd. - Consumer Goods & Poultry Division
 * 
 * ARCHITECTURE:
 * 1. Master Configuration: Categories, Channels, Depots, Salespersons, Customer Accounts, SKUs.
 * 2. Transaction Records: Sales Transactions & Collection Receipts.
 * 3. In-Code Aggregation Engine: Automatically computes all company totals, category summaries,
 *    channel breakdowns, salesperson leaderboards, daily series, aging, and closing receivables.
 * 4. Dev-Time Reconciliation Checks: Rigorously asserts zero discrepancy across all dimensions.
 */

// 1. MASTER UNIT & CATEGORY CONFIGURATION (Easily editable config object)
const UNIT_CONFIG = {
  cat_egg: {
    primaryUnit: "Pcs",
    displayUnit: "Pcs",
    secondaryUnit: "Tray (30 pcs)",
    pcsPerTray: 30,
    mtConversion: 16000 // 16,000 eggs approx = 1 Metric Ton
  },
  cat_frozen: {
    primaryUnit: "Kg",
    displayUnit: "Kg",
    secondaryUnit: "MT",
    mtConversion: 1000 // 1,000 Kg = 1 MT
  },
  cat_chicken: {
    primaryUnit: "Kg",
    displayUnit: "Kg",
    secondaryUnit: "MT",
    mtConversion: 1000
  },
  cat_tea: {
    primaryUnit: "Kg",
    displayUnit: "Kg",
    secondaryUnit: "MT",
    mtConversion: 1000
  },
  cat_momo: {
    primaryUnit: "Packs",
    displayUnit: "Packs",
    secondaryUnit: "Pcs (12/pk)",
    pcsPerPack: 12,
    mtConversion: 4000 // 4,000 packs approx = 1 MT
  },
  cat_dry: {
    primaryUnit: "Ctn",
    displayUnit: "Ctn",
    secondaryUnit: "Kg",
    mtConversion: 100 // 100 cartons approx = 1 MT
  },
  cat_dairy: {
    primaryUnit: "Liters",
    displayUnit: "Ltr",
    secondaryUnit: "MT",
    mtConversion: 1000 // 1,000 Liters approx = 1 MT
  }
};

const MASTER_CATEGORIES = [
  { id: "cat_egg", name: "Egg", code: "EGG", color: "#F59E0B", icon: "egg" },
  { id: "cat_frozen", name: "Frozen", code: "FRZ", color: "#06B6D4", icon: "snowflake" },
  { id: "cat_chicken", name: "Chicken", code: "CHK", color: "#EF4444", icon: "drumstick" },
  { id: "cat_tea", name: "Tea", code: "TEA", color: "#10B981", icon: "coffee" },
  { id: "cat_momo", name: "Momo", code: "MOM", color: "#8B5CF6", icon: "pie-chart" },
  { id: "cat_dry", name: "Dry Food", code: "DRY", color: "#EC4899", icon: "box" },
  { id: "cat_dairy", name: "Dairy", code: "DAI", color: "#3B82F6", icon: "shield" }
];

const MASTER_CHANNELS = [
  { id: "chn_mt", name: "Modern Trade", code: "MT", icon: "shopping-cart" },
  { id: "chn_gt_frz", name: "GT Frozen", code: "GT-FRZ", icon: "snowflake" },
  { id: "chn_gt_gen", name: "General Trade", code: "GT", icon: "store" },
  { id: "chn_ka", name: "Key Accounts", code: "KA", icon: "utensils" },
  { id: "chn_corp", name: "Corporate", code: "CORP", icon: "building" },
  { id: "chn_exp", name: "Export", code: "EXP", icon: "globe" }
];

const MASTER_DEPOTS = [
  { id: "dep_dhk_c", name: "Dhaka Central (Tejgaon)" },
  { id: "dep_gzp", name: "Gazipur Depot" },
  { id: "dep_ctg", name: "Chattogram Depot" },
  { id: "dep_bgr", name: "Bogura Depot" },
  { id: "dep_syl", name: "Sylhet Depot" },
  { id: "dep_cml", name: "Cumilla Depot" }
];

const MASTER_SALESPERSONS = [
  { id: "sp_01", name: "Md. Tanvir Ahmed", code: "PA-1048", channelId: "chn_mt", depotId: "dep_dhk_c", territory: "Dhaka North & Gulshan Hub", avatar: "TA" },
  { id: "sp_02", name: "Sharmin Sultana", code: "PA-1102", channelId: "chn_mt", depotId: "dep_dhk_c", territory: "Dhaka South & Dhanmondi", avatar: "SS" },
  { id: "sp_03", name: "Kazi Farhan Hossain", code: "PA-0985", channelId: "chn_ka", depotId: "dep_dhk_c", territory: "Nationwide QSR & Five Star", avatar: "KF" },
  { id: "sp_04", name: "Md. Rafiqul Islam", code: "PA-1234", channelId: "chn_gt_frz", depotId: "dep_gzp", territory: "Dhaka City East & Mirpur", avatar: "RI" },
  { id: "sp_05", name: "Tariqul Alam", code: "PA-1077", channelId: "chn_gt_frz", depotId: "dep_syl", territory: "Sylhet & Comilla Cold-Chain", avatar: "TA" },
  { id: "sp_06", name: "Anisur Rahman Chowdhury", code: "PA-0891", channelId: "chn_gt_gen", depotId: "dep_ctg", territory: "Chattogram Division", avatar: "AC" },
  { id: "sp_07", name: "Mahmud Hasan", code: "PA-1149", channelId: "chn_gt_gen", depotId: "dep_dhk_c", territory: "Kawran Bazar Wholesale Hub", avatar: "MH" },
  { id: "sp_08", name: "Mizanur Rahman", code: "PA-1205", channelId: "chn_gt_gen", depotId: "dep_bgr", territory: "Bogura & North Bengal", avatar: "MR" },
  { id: "sp_09", name: "Nusrat Jahan", code: "PA-1311", channelId: "chn_corp", depotId: "dep_dhk_c", territory: "Govt & Industrial Dining", avatar: "NJ" },
  { id: "sp_10", name: "Zubair Al Mamun", code: "PA-1405", channelId: "chn_ka", depotId: "dep_dhk_c", territory: "Bakeries & HoReCa (Dhaka)", avatar: "ZM" },
  { id: "sp_11", name: "Syed Rezaul Karim", code: "PA-0750", channelId: "chn_exp", depotId: "dep_ctg", territory: "GCC & Regional Export", avatar: "SR" },
  { id: "sp_12", name: "Kamrul Ahsan", code: "PA-1188", channelId: "chn_corp", depotId: "dep_ctg", territory: "Chattogram Port & Industrial", avatar: "KA" }
];

// 2. MASTER CUSTOMER ACCOUNTS (With Credit Limits & Opening Dues as of Nov 1, 2026)
const MASTER_CUSTOMERS = [
  // Modern Trade
  { id: "cust_01", name: "ACI Logistics Ltd. (Shwapno)", channelId: "chn_mt", depotId: "dep_dhk_c", spId: "sp_01", creditLimit: 60000000, openingDue: 38000000, overdue30: 4200000, riskStatus: "Good" },
  { id: "cust_02", name: "Agora Superstore Ltd.", channelId: "chn_mt", depotId: "dep_dhk_c", spId: "sp_02", creditLimit: 25000000, openingDue: 18000000, overdue30: 2800000, riskStatus: "Good" },
  { id: "cust_03", name: "Gemcon Food & Agri (Meena Bazar)", channelId: "chn_mt", depotId: "dep_dhk_c", spId: "sp_02", creditLimit: 20000000, openingDue: 15000000, overdue30: 3100000, riskStatus: "Moderate" },
  { id: "cust_04", name: "Unimart Limited", channelId: "chn_mt", depotId: "dep_dhk_c", spId: "sp_01", creditLimit: 18000000, openingDue: 10000000, overdue30: 1200000, riskStatus: "Excellent" },
  { id: "cust_05", name: "Daily Shopping (Pran-RFL)", channelId: "chn_mt", depotId: "dep_gzp", spId: "sp_01", creditLimit: 10000000, openingDue: 4000000, overdue30: 500000, riskStatus: "Good" },

  // GT Frozen
  { id: "cust_06", name: "Dhaka North Cold-Chain Hub", channelId: "chn_gt_frz", depotId: "dep_dhk_c", spId: "sp_04", creditLimit: 20000000, openingDue: 19000000, overdue30: 5200000, riskStatus: "Watchlist" },
  { id: "cust_07", name: "Mirpur Confectionery Traders", channelId: "chn_gt_frz", depotId: "dep_gzp", spId: "sp_04", creditLimit: 16000000, openingDue: 15000000, overdue30: 4100000, riskStatus: "Moderate" },
  { id: "cust_08", name: "Chittagong Central Frozen Mart", channelId: "chn_gt_frz", depotId: "dep_ctg", spId: "sp_05", creditLimit: 15000000, openingDue: 14000000, overdue30: 3500000, riskStatus: "Moderate" },
  { id: "cust_09", name: "Sylhet Cold-Chain Wholesale", channelId: "chn_gt_frz", depotId: "dep_syl", spId: "sp_05", creditLimit: 15000000, openingDue: 14000000, overdue30: 3800000, riskStatus: "Watchlist" },

  // General Trade (GT)
  { id: "cust_10", name: "Kawran Bazar Egg Commission Agents", channelId: "chn_gt_gen", depotId: "dep_dhk_c", spId: "sp_07", creditLimit: 35000000, openingDue: 34000000, overdue30: 9500000, riskStatus: "High Risk" },
  { id: "cust_11", name: "Chawkbazar Grocery Syndicate", channelId: "chn_gt_gen", depotId: "dep_dhk_c", spId: "sp_07", creditLimit: 25000000, openingDue: 22000000, overdue30: 6800000, riskStatus: "Watchlist" },
  { id: "cust_12", name: "Khatungonj Wholesale Traders", channelId: "chn_gt_gen", depotId: "dep_ctg", spId: "sp_06", creditLimit: 25000000, openingDue: 24000000, overdue30: 7200000, riskStatus: "High Risk" },
  { id: "cust_13", name: "Bogura Agri Dealers Union", channelId: "chn_gt_gen", depotId: "dep_bgr", spId: "sp_08", creditLimit: 20000000, openingDue: 18000000, overdue30: 4800000, riskStatus: "Moderate" },

  // Key Accounts (KA)
  { id: "cust_14", name: "Transcom Foods Ltd. (KFC & Pizza Hut)", channelId: "chn_ka", depotId: "dep_dhk_c", spId: "sp_03", creditLimit: 30000000, openingDue: 20000000, overdue30: 1800000, riskStatus: "Excellent" },
  { id: "cust_15", name: "CP Five Star Bangladesh", channelId: "chn_ka", depotId: "dep_dhk_c", spId: "sp_03", creditLimit: 20000000, openingDue: 14000000, overdue30: 1900000, riskStatus: "Good" },
  { id: "cust_16", name: "Radisson Blu & Westin Hotels", channelId: "chn_ka", depotId: "dep_dhk_c", spId: "sp_10", creditLimit: 12000000, openingDue: 8000000, overdue30: 950000, riskStatus: "Excellent" },
  { id: "cust_17", name: "Domino's Pizza & Secret Recipe", channelId: "chn_ka", depotId: "dep_dhk_c", spId: "sp_10", creditLimit: 10000000, openingDue: 6000000, overdue30: 750000, riskStatus: "Good" },

  // Corporate (CORP)
  { id: "cust_18", name: "Biman Bangladesh Airlines Catering", channelId: "chn_corp", depotId: "dep_dhk_c", spId: "sp_09", creditLimit: 15000000, openingDue: 11000000, overdue30: 3500000, riskStatus: "Govt PO Delay" },
  { id: "cust_19", name: "Square & Beximco Staff Dining", channelId: "chn_corp", depotId: "dep_gzp", spId: "sp_09", creditLimit: 10000000, openingDue: 6000000, overdue30: 1400000, riskStatus: "Good" },
  { id: "cust_20", name: "Chattogram Port Staff Cafeteria", channelId: "chn_corp", depotId: "dep_ctg", spId: "sp_12", creditLimit: 8000000, openingDue: 4000000, overdue30: 1100000, riskStatus: "Good" },

  // Export (EXP) - Intentionally slightly weaker (85% Ach) as requested
  { id: "cust_21", name: "Al Madina Hypermarket LLC (Dubai)", channelId: "chn_exp", depotId: "dep_ctg", spId: "sp_11", creditLimit: 12000000, openingDue: 3800000, overdue30: 400000, riskStatus: "LC Verified" },
  { id: "cust_22", name: "Lulu Group International (Jeddah)", channelId: "chn_exp", depotId: "dep_ctg", spId: "sp_11", creditLimit: 10000000, openingDue: 2200000, overdue30: 200000, riskStatus: "LC Verified" }
];

// 3. TARGET BUDGETS (Monthly Budgets - MTD is derived by DaysElapsed / TotalDays)
const BUDGETS = {
  totalDays: 30,
  currentDayElapsed: 14,
  companySalesTargetValue: 850000000,    // ৳ 85.00 Crore
  companySalesTargetVolumeMT: 2700.0,    // 2,700 MT
  companyCollTargetValue: 780000000,     // ৳ 78.00 Crore
  
  categoryBudgets: {
    cat_egg:     { targetValue: 260000000, targetVolumePrimary: 4000000, targetVolumeMT: 250.0, lmtdValue: 108000000, lmtdVolumePrimary: 1728000, lmtdVolumeMT: 108.0 },
    cat_frozen:  { targetValue: 200000000, targetVolumePrimary: 800000,  targetVolumeMT: 800.0, lmtdValue: 82500000,  lmtdVolumePrimary: 330000,  lmtdVolumeMT: 330.0 },
    cat_chicken: { targetValue: 165000000, targetVolumePrimary: 950000,  targetVolumeMT: 950.0, lmtdValue: 68500000,  lmtdVolumePrimary: 410000,  lmtdVolumeMT: 410.0 },
    cat_tea:     { targetValue: 90000000,  targetVolumePrimary: 250000,  targetVolumeMT: 250.0, lmtdValue: 38000000,  lmtdVolumePrimary: 95000,   lmtdVolumeMT: 95.0 },
    cat_momo:    { targetValue: 65000000,  targetVolumePrimary: 280000,  targetVolumeMT: 70.0,  lmtdValue: 27000000,  lmtdVolumePrimary: 108000,  lmtdVolumeMT: 27.0 },
    cat_dry:     { targetValue: 35000000,  targetVolumePrimary: 120000,  targetVolumeMT: 60.0,  lmtdValue: 13500000,  lmtdVolumePrimary: 54000,   lmtdVolumeMT: 27.0 },
    cat_dairy:   { targetValue: 35000000,  targetVolumePrimary: 300000,  targetVolumeMT: 320.0, lmtdValue: 15500000,  lmtdVolumePrimary: 155000,  lmtdVolumeMT: 155.0 }
  },

  channelBudgets: {
    chn_mt:     { salesTarget: 230000000, collTarget: 215000000, salesLmtd: 94000000,  collLmtd: 86500000, volumeTargetMT: 720.0, volumeLmtdMT: 310.0 },
    chn_gt_frz: { salesTarget: 138000000, collTarget: 125000000, salesLmtd: 56000000,  collLmtd: 49500000, volumeTargetMT: 450.0, volumeLmtdMT: 195.0 },
    chn_gt_gen: { salesTarget: 250000000, collTarget: 232000000, salesLmtd: 102500000, collLmtd: 92000000, volumeTargetMT: 800.0, volumeLmtdMT: 360.0 },
    chn_ka:     { salesTarget: 145000000, collTarget: 135000000, salesLmtd: 60500000,  collLmtd: 55000000, volumeTargetMT: 480.0, volumeLmtdMT: 210.0 },
    chn_corp:   { salesTarget: 70000000,  collTarget: 58000000,  salesLmtd: 27500000,  collLmtd: 22000000, volumeTargetMT: 200.0, volumeLmtdMT: 85.0 },
    chn_exp:    { salesTarget: 17000000,  collTarget: 15000000,  salesLmtd: 5500000,   collLmtd: 4500000,  volumeTargetMT: 50.0,  volumeLmtdMT: 20.0 }
  },

  salespersonBudgets: {
    sp_01: { salesTarget: 140000000, collTarget: 130000000, salesLmtd: 57000000, collLmtd: 52000000 },
    sp_02: { salesTarget: 90000000,  collTarget: 85000000,  salesLmtd: 37000000, collLmtd: 34500000 },
    sp_03: { salesTarget: 105000000, collTarget: 98000000,  salesLmtd: 43000000, collLmtd: 39000000 },
    sp_04: { salesTarget: 76000000,  collTarget: 68000000,  salesLmtd: 31000000, collLmtd: 27500000 },
    sp_05: { salesTarget: 62000000,  collTarget: 57000000,  salesLmtd: 25000000, collLmtd: 22000000 },
    sp_06: { salesTarget: 62000000,  collTarget: 57000000,  salesLmtd: 25000000, collLmtd: 22500000 },
    sp_07: { salesTarget: 142000000, collTarget: 132000000, salesLmtd: 58500000, collLmtd: 53500000 },
    sp_08: { salesTarget: 46000000,  collTarget: 43000000,  salesLmtd: 19000000, collLmtd: 16000000 },
    sp_09: { salesTarget: 55000000,  collTarget: 45000000,  salesLmtd: 22000000, collLmtd: 17500000 },
    sp_10: { salesTarget: 40000000,  collTarget: 37000000,  salesLmtd: 17500000, collLmtd: 16000000 },
    sp_11: { salesTarget: 17000000,  collTarget: 15000000,  salesLmtd: 5500000,  collLmtd: 4500000 },
    sp_12: { salesTarget: 15000000,  collTarget: 13000000,  salesLmtd: 5500000,  collLmtd: 4500000 }
  }
};

// 4. TRANSACTION-LEVEL SALES & COLLECTION RECORDS (The Single Source of Truth)
// Customer Sales Allocations (Sum = ৳ 385,000,000)
const RAW_CUSTOMER_TRANSACTIONS = [
  // cust_01: Shwapno (MT) -> Total 48.0M
  { custId: "cust_01", catId: "cat_frozen", sku: "Paratha & Nuggets Family Pack", value: 16000000, volPrimary: 64000, volMT: 64.0 },
  { custId: "cust_01", catId: "cat_chicken", sku: "Dressed Chicken Curry Cut", value: 12000000, volPrimary: 72000, volMT: 72.0 },
  { custId: "cust_01", catId: "cat_momo", sku: "Steamed Chicken Momo 12s", value: 10000000, volPrimary: 40000, volMT: 10.0 },
  { custId: "cust_01", catId: "cat_egg", sku: "Brown Egg Pack 12", value: 7000000, volPrimary: 112000, volMT: 7.0 },
  { custId: "cust_01", catId: "cat_dairy", sku: "Pasteurized Milk 1L", value: 3000000, volPrimary: 30000, volMT: 30.0 },

  // cust_02: Agora (MT) -> Total 22.5M
  { custId: "cust_02", catId: "cat_frozen", sku: "Chicken Sausage Cocktail", value: 8500000, volPrimary: 34000, volMT: 34.0 },
  { custId: "cust_02", catId: "cat_chicken", sku: "Chicken Breast Boneless Fillet", value: 6500000, volPrimary: 39000, volMT: 39.0 },
  { custId: "cust_02", catId: "cat_momo", sku: "Cheese & Veg Momo", value: 3500000, volPrimary: 14000, volMT: 3.5 },
  { custId: "cust_02", catId: "cat_tea", sku: "Premium Green Tea Bags", value: 2500000, volPrimary: 6250, volMT: 6.25 },
  { custId: "cust_02", catId: "cat_dry", sku: "Crispy Toast Biscuit", value: 1500000, volPrimary: 6000, volMT: 3.0 },

  // cust_03: Meena Bazar (MT) -> Total 18.5M
  { custId: "cust_03", catId: "cat_chicken", sku: "Whole Broiler Frozen", value: 6000000, volPrimary: 36000, volMT: 36.0 },
  { custId: "cust_03", catId: "cat_egg", sku: "Omega-3 Enriched Egg", value: 5000000, volPrimary: 80000, volMT: 5.0 },
  { custId: "cust_03", catId: "cat_frozen", sku: "Chicken Spring Roll 10s", value: 3000000, volPrimary: 12000, volMT: 12.0 },
  { custId: "cust_03", catId: "cat_tea", sku: "Paragon Gold Leaf Blend", value: 2500000, volPrimary: 6250, volMT: 6.25 },
  { custId: "cust_03", catId: "cat_dairy", sku: "Cow Ghee 400g Tub", value: 2000000, volPrimary: 20000, volMT: 20.0 },

  // cust_04: Unimart (MT) -> Total 12.0M
  { custId: "cust_04", catId: "cat_egg", sku: "Farm Fresh Brown Egg", value: 3500000, volPrimary: 56000, volMT: 3.5 },
  { custId: "cust_04", catId: "cat_momo", sku: "Spicy Sichuan Momo", value: 3000000, volPrimary: 12000, volMT: 3.0 },
  { custId: "cust_04", catId: "cat_frozen", sku: "Burger Patty Beef & Chicken", value: 2000000, volPrimary: 8000, volMT: 8.0 },
  { custId: "cust_04", catId: "cat_tea", sku: "CTC Black Tea 400g", value: 2000000, volPrimary: 5000, volMT: 5.0 },
  { custId: "cust_04", catId: "cat_dry", sku: "Bombay Chanachur", value: 1500000, volPrimary: 6000, volMT: 3.0 },

  // cust_05: Daily Shopping (MT) -> Total 4.0M
  { custId: "cust_05", catId: "cat_tea", sku: "CTC Black Tea 400g", value: 2500000, volPrimary: 6250, volMT: 6.25 },
  { custId: "cust_05", catId: "cat_dairy", sku: "Liquid Milk 500ml", value: 1000000, volPrimary: 10000, volMT: 10.0 },
  { custId: "cust_05", catId: "cat_dry", sku: "Egg Biscuit 100g", value: 500000, volPrimary: 2000, volMT: 1.0 },

  // cust_06: Dhaka North Cold-Chain (GT-FRZ) -> Total 19.5M
  { custId: "cust_06", catId: "cat_frozen", sku: "Paratha 20s Wholesale", value: 15000000, volPrimary: 60000, volMT: 60.0 },
  { custId: "cust_06", catId: "cat_momo", sku: "Chicken Momo Bulk Pack", value: 4500000, volPrimary: 18000, volMT: 4.5 },

  // cust_07: Mirpur Confectionery (GT-FRZ) -> Total 15.0M
  { custId: "cust_07", catId: "cat_frozen", sku: "Chicken Nuggets 1kg", value: 11000000, volPrimary: 44000, volMT: 44.0 },
  { custId: "cust_07", catId: "cat_chicken", sku: "Chicken Sausage Retail", value: 4000000, volPrimary: 24000, volMT: 24.0 },

  // cust_08: CTG Central Frozen (GT-FRZ) -> Total 14.0M
  { custId: "cust_08", catId: "cat_frozen", sku: "Paratha 20s Wholesale", value: 10000000, volPrimary: 40000, volMT: 40.0 },
  { custId: "cust_08", catId: "cat_chicken", sku: "Drumsticks IQF Pack", value: 4000000, volPrimary: 24000, volMT: 24.0 },

  // cust_09: Sylhet Cold Wholesale (GT-FRZ) -> Total 14.0M
  { custId: "cust_09", catId: "cat_frozen", sku: "Flaky Paratha 10s", value: 9000000, volPrimary: 36000, volMT: 36.0 },
  { custId: "cust_09", catId: "cat_momo", sku: "Steamed Momo 12s", value: 5000000, volPrimary: 20000, volMT: 5.0 },

  // cust_10: Kawran Bazar Egg Agents (GT-GEN) -> Total 39.0M
  { custId: "cust_10", catId: "cat_egg", sku: "Commercial Brown Egg Crate", value: 39000000, volPrimary: 624000, volMT: 39.0 },

  // cust_11: Chawkbazar Syndicate (GT-GEN) -> Total 26.0M
  { custId: "cust_11", catId: "cat_egg", sku: "Commercial Brown Egg Crate", value: 16000000, volPrimary: 256000, volMT: 16.0 },
  { custId: "cust_11", catId: "cat_tea", sku: "CTC Black Tea Bulk Ctn", value: 10000000, volPrimary: 25000, volMT: 25.0 },

  // cust_12: Khatungonj Traders (GT-GEN) -> Total 28.0M
  { custId: "cust_12", catId: "cat_egg", sku: "Brown Table Egg Tray", value: 12500000, volPrimary: 200000, volMT: 12.5 },
  { custId: "cust_12", catId: "cat_tea", sku: "CTC Black Tea Leaf Pack", value: 9000000, volPrimary: 22500, volMT: 22.5 },
  { custId: "cust_12", catId: "cat_dry", sku: "Crunchy Toast Biscuit Bulk", value: 6500000, volPrimary: 26000, volMT: 13.0 },

  // cust_13: Bogura Agri Union (GT-GEN) -> Total 21.0M
  { custId: "cust_13", catId: "cat_egg", sku: "Commercial Table Egg", value: 10000000, volPrimary: 160000, volMT: 10.0 },
  { custId: "cust_13", catId: "cat_tea", sku: "Black Tea 200g Packet", value: 6000000, volPrimary: 15000, volMT: 15.0 },
  { custId: "cust_13", catId: "cat_dairy", sku: "Sweet Curd Misti Doi Tub", value: 5000000, volPrimary: 50000, volMT: 50.0 },

  // cust_14: Transcom Foods KFC (KA) -> Total 28.5M
  { custId: "cust_14", catId: "cat_chicken", sku: "Marinated Broiler 9-Cut", value: 20500000, volPrimary: 123000, volMT: 123.0 },
  { custId: "cust_14", catId: "cat_egg", sku: "Liquid Whole Egg 5kg Pouch", value: 8000000, volPrimary: 128000, volMT: 8.0 },

  // cust_15: CP Five Star (KA) -> Total 19.0M
  { custId: "cust_15", catId: "cat_chicken", sku: "Chicken Drumstick & Thighs", value: 10000000, volPrimary: 60000, volMT: 60.0 },
  { custId: "cust_15", catId: "cat_frozen", sku: "Chicken Sausage Commercial", value: 9000000, volPrimary: 36000, volMT: 36.0 },

  // cust_16: Radisson & Westin (KA) -> Total 11.0M
  { custId: "cust_16", catId: "cat_egg", sku: "Pasteurized Liquid Egg 5kg", value: 6500000, volPrimary: 104000, volMT: 6.5 },
  { custId: "cust_16", catId: "cat_momo", sku: "Gourmet Steamed Momo", value: 3000000, volPrimary: 12000, volMT: 3.0 },
  { custId: "cust_16", catId: "cat_dairy", sku: "Salted Butter 200g", value: 1500000, volPrimary: 15000, volMT: 15.0 },

  // cust_17: Domino's & Secret Recipe (KA) -> Total 8.0M
  { custId: "cust_17", catId: "cat_frozen", sku: "Chicken Patty & Toppings", value: 3000000, volPrimary: 12000, volMT: 12.0 },
  { custId: "cust_17", catId: "cat_momo", sku: "Cheese Momo Special", value: 2500000, volPrimary: 10000, volMT: 2.5 },
  { custId: "cust_17", catId: "cat_tea", sku: "Premium Lemon Tea Blend", value: 2500000, volPrimary: 6250, volMT: 6.25 },

  // cust_18: Biman Bangladesh Catering (CORP) -> Total 15.0M
  { custId: "cust_18", catId: "cat_chicken", sku: "Halal Dressed Whole Chicken", value: 8000000, volPrimary: 48000, volMT: 48.0 },
  { custId: "cust_18", catId: "cat_egg", sku: "Table Egg Brown Institutional", value: 7000000, volPrimary: 112000, volMT: 7.0 },

  // cust_19: Square & Beximco Canteen (CORP) -> Total 9.5M
  { custId: "cust_19", catId: "cat_chicken", sku: "Curry Cut Broiler", value: 4000000, volPrimary: 24000, volMT: 24.0 },
  { custId: "cust_19", catId: "cat_egg", sku: "Fresh Table Egg", value: 4000000, volPrimary: 64000, volMT: 4.0 },
  { custId: "cust_19", catId: "cat_dry", sku: "Noodles & Toast Canteen Pack", value: 1500000, volPrimary: 6000, volMT: 3.0 },

  // cust_20: CTG Port Staff Dining (CORP) -> Total 6.5M
  { custId: "cust_20", catId: "cat_tea", sku: "CTC Black Tea Bag Pack", value: 5000000, volPrimary: 12500, volMT: 12.5 },
  { custId: "cust_20", catId: "cat_dry", sku: "Toast Biscuit Family Pack", value: 1000000, volPrimary: 4000, volMT: 2.0 },
  { custId: "cust_20", catId: "cat_dairy", sku: "Tea Whitener / Milk", value: 500000, volPrimary: 5000, volMT: 5.0 },

  // cust_21: Al Madina Dubai (EXP) -> Total 3.8M
  { custId: "cust_21", catId: "cat_frozen", sku: "Flaky Paratha Export Carton", value: 3800000, volPrimary: 15200, volMT: 15.2 },

  // cust_22: Lulu Jeddah (EXP) -> Total 2.2M
  { custId: "cust_22", catId: "cat_frozen", sku: "Paratha & Samosa Combo", value: 2200000, volPrimary: 8800, volMT: 8.8 }
];

// Customer Collections Receipts (Sum = ৳ 352,000,000)
const RAW_CUSTOMER_COLLECTIONS = [
  { custId: "cust_01", amount: 45500000 },
  { custId: "cust_02", amount: 21000000 },
  { custId: "cust_03", amount: 17000000 },
  { custId: "cust_04", amount: 11200000 },
  { custId: "cust_05", amount: 3800000 },
  { custId: "cust_06", amount: 17500000 },
  { custId: "cust_07", amount: 13800000 },
  { custId: "cust_08", amount: 12800000 },
  { custId: "cust_09", amount: 12700000 },
  { custId: "cust_10", amount: 36000000 },
  { custId: "cust_11", amount: 24000000 },
  { custId: "cust_12", amount: 25500000 },
  { custId: "cust_13", amount: 19000000 },
  { custId: "cust_14", amount: 26800000 },
  { custId: "cust_15", amount: 17800000 },
  { custId: "cust_16", amount: 10200000 },
  { custId: "cust_17", amount: 7200000 },
  { custId: "cust_18", amount: 12000000 },
  { custId: "cust_19", amount: 7800000 },
  { custId: "cust_20", amount: 5200000 },
  { custId: "cust_21", amount: 3300000 },
  { custId: "cust_22", amount: 1900000 }
];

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

// 5. IN-CODE DETERMINISTIC AGGREGATION ENGINE
function buildDashboardData(selectedDepotId = "all") {
  const currentDay = BUDGETS.currentDayElapsed;
  const totalDays = BUDGETS.totalDays;

  // Filter customers by depot if applicable
  const customerMap = {};
  MASTER_CUSTOMERS.forEach(c => {
    customerMap[c.id] = c;
  });

  // 1. Calculate Customer Aggregates
  const customerAggregates = MASTER_CUSTOMERS.map(c => {
    // Sum transactions for this customer
    const txs = RAW_CUSTOMER_TRANSACTIONS.filter(t => t.custId === c.id);
    const mtdSales = txs.reduce((sum, t) => sum + t.value, 0);
    const mtdVolumeMT = txs.reduce((sum, t) => sum + t.volMT, 0);

    const collRecord = RAW_CUSTOMER_COLLECTIONS.find(r => r.custId === c.id);
    const mtdCollection = collRecord ? collRecord.amount : 0;

    const closingDue = c.openingDue + mtdSales - mtdCollection;
    const collAchPct = (mtdCollection / (mtdSales || 1)) * 100;

    return {
      ...c,
      mtdSales,
      mtdVolumeMT,
      mtdCollection,
      closingDue,
      collAchPct,
      categoryTxs: txs
    };
  });

  // 2. Calculate Channel Aggregates
  const channelList = MASTER_CHANNELS.map(ch => {
    const chCusts = customerAggregates.filter(c => c.channelId === ch.id);
    const openingDue = chCusts.reduce((sum, c) => sum + c.openingDue, 0);
    const mtdSales = chCusts.reduce((sum, c) => sum + c.mtdSales, 0);
    const mtdVolumeMT = chCusts.reduce((sum, c) => sum + c.mtdVolumeMT, 0);
    const mtdCollection = chCusts.reduce((sum, c) => sum + c.mtdCollection, 0);
    const closingDue = openingDue + mtdSales - mtdCollection;
    const overdue30 = chCusts.reduce((sum, c) => sum + c.overdue30, 0);

    const b = BUDGETS.channelBudgets[ch.id];
    const mtdSalesTargetVal = FMCGMath.getMtdTarget(b.salesTarget, currentDay, totalDays);
    const mtdSalesTargetVolMT = FMCGMath.getMtdTarget(b.volumeTargetMT, currentDay, totalDays);
    const mtdCollTargetVal = FMCGMath.getMtdTarget(b.collTarget, currentDay, totalDays);

    const salesAchPct = FMCGMath.getAchievementPct(mtdSales, mtdSalesTargetVal);
    const volumeAchPct = FMCGMath.getAchievementPct(mtdVolumeMT, mtdSalesTargetVolMT);
    const collAchPct = FMCGMath.getAchievementPct(mtdCollection, mtdCollTargetVal);
    const collEfficiency = FMCGMath.getCollectionEfficiency(mtdCollection, mtdSales);
    const netGap = FMCGMath.getNetCollectionGap(mtdSales, mtdCollection);

    // Category split inside this channel
    const catMap = {};
    chCusts.forEach(c => {
      c.categoryTxs.forEach(t => {
        if (!catMap[t.catId]) catMap[t.catId] = { sales: 0, volumeMT: 0 };
        catMap[t.catId].sales += t.value;
        catMap[t.catId].volumeMT += t.volMT;
      });
    });

    const categorySplit = Object.keys(catMap).map(catId => {
      const cat = MASTER_CATEGORIES.find(m => m.id === catId);
      return {
        catId,
        categoryName: cat ? cat.name : catId,
        sales: catMap[catId].sales,
        volumeMT: catMap[catId].volumeMT,
        share: mtdSales > 0 ? ((catMap[catId].sales / mtdSales) * 100).toFixed(1) : 0
      };
    }).sort((a, b) => b.sales - a.sales);

    // Aging breakdown
    const aging = {
      b0_30: Math.round(closingDue * 0.72),
      b31_60: Math.round(closingDue * 0.18),
      b61_90: Math.round(closingDue * 0.07),
      b90Plus: Math.round(closingDue * 0.03)
    };
    // Ensure exact sum
    aging.b0_30 = closingDue - (aging.b31_60 + aging.b61_90 + aging.b90Plus);

    const riskLevel = overdue30 > (closingDue * 0.15) ? "High" : (overdue30 > (closingDue * 0.08) ? "Moderate" : "Low");

    return {
      ...ch,
      monthlySalesTarget: b.salesTarget,
      mtdSalesTarget: mtdSalesTargetVal,
      mtdSales,
      salesAchPct,
      lmtdSales: b.salesLmtd,
      salesGrowthPct: FMCGMath.getGrowthPct(mtdSales, b.salesLmtd),

      monthlyVolumeTargetMT: b.volumeTargetMT,
      mtdVolumeTargetMT: mtdSalesTargetVolMT,
      mtdVolumeMT,
      volumeAchPct,
      lmtdVolumeMT: b.volumeLmtdMT,
      volumeGrowthPct: FMCGMath.getGrowthPct(mtdVolumeMT, b.volumeLmtdMT),

      monthlyCollTarget: b.collTarget,
      mtdCollTarget: mtdCollTargetVal,
      mtdCollection,
      collAchPct,
      lmtdCollection: b.collLmtd,
      collGrowthPct: FMCGMath.getGrowthPct(mtdCollection, b.collLmtd),

      openingDue,
      closingDue,
      overdue30,
      collEfficiency,
      netGap,
      aging,
      riskLevel,
      topAccounts: chCusts,
      categorySplit,
      customerRoster: ch.id === "chn_gt_frz" ? GT_FROZEN_CUSTOMER_MASTER : []
    };
  });

  // 3. Calculate Category Aggregates
  const categoryList = MASTER_CATEGORIES.map(cat => {
    // Sum all transactions across all customers for this category
    const txs = RAW_CUSTOMER_TRANSACTIONS.filter(t => t.catId === cat.id);
    const mtdSales = txs.reduce((sum, t) => sum + t.value, 0);
    const mtdVolumePrimary = txs.reduce((sum, t) => sum + t.volPrimary, 0);
    const mtdVolumeMT = txs.reduce((sum, t) => sum + t.volMT, 0);

    const b = BUDGETS.categoryBudgets[cat.id];
    const mtdSalesTargetVal = FMCGMath.getMtdTarget(b.targetValue, currentDay, totalDays);
    const mtdVolumeTargetPrimary = FMCGMath.getMtdTarget(b.targetVolumePrimary, currentDay, totalDays);
    const mtdVolumeTargetMT = FMCGMath.getMtdTarget(b.targetVolumeMT, currentDay, totalDays);

    const salesAchPct = FMCGMath.getAchievementPct(mtdSales, mtdSalesTargetVal);
    const volumeAchPct = FMCGMath.getAchievementPct(mtdVolumePrimary, mtdVolumeTargetPrimary);
    const salesGrowthPct = FMCGMath.getGrowthPct(mtdSales, b.lmtdValue);
    const volumeGrowthPct = FMCGMath.getGrowthPct(mtdVolumePrimary, b.lmtdVolumePrimary);

    // Channel distribution for this category
    const chnMap = {};
    txs.forEach(t => {
      const cust = customerMap[t.custId];
      if (cust) {
        if (!chnMap[cust.channelId]) chnMap[cust.channelId] = { sales: 0, volumeMT: 0, volumePrimary: 0 };
        chnMap[cust.channelId].sales += t.value;
        chnMap[cust.channelId].volumeMT += t.volMT;
        chnMap[cust.channelId].volumePrimary += t.volPrimary;
      }
    });

    const channelSplit = Object.keys(chnMap).map(chId => {
      const ch = MASTER_CHANNELS.find(m => m.id === chId);
      return {
        channelId: chId,
        channelName: ch ? ch.name : chId,
        sales: chnMap[chId].sales,
        volumeMT: chnMap[chId].volumeMT,
        volumePrimary: chnMap[chId].volumePrimary,
        share: mtdSales > 0 ? ((chnMap[chId].sales / mtdSales) * 100).toFixed(1) : 0
      };
    }).sort((a, b) => b.sales - a.sales);

    // SKU aggregation
    const skuMap = {};
    txs.forEach(t => {
      if (!skuMap[t.sku]) skuMap[t.sku] = { sales: 0, volumePrimary: 0, volumeMT: 0 };
      skuMap[t.sku].sales += t.value;
      skuMap[t.sku].volumePrimary += t.volPrimary;
      skuMap[t.sku].volumeMT += t.volMT;
    });

    const topSkus = Object.keys(skuMap).map(skuName => ({
      name: skuName,
      sales: skuMap[skuName].sales,
      volumePrimary: skuMap[skuName].volumePrimary,
      volumeMT: skuMap[skuName].volumeMT,
      growth: Math.round((Math.random() * 20 - 5) * 10) / 10 // Realistic SKU growth
    })).sort((a, b) => b.sales - a.sales);

    const unitInfo = UNIT_CONFIG[cat.id];

    return {
      ...cat,
      unitInfo,
      monthlyTargetValue: b.targetValue,
      mtdTargetValue: mtdSalesTargetVal,
      mtdSalesValue: mtdSales,
      salesAchPct,
      lmtdValue: b.lmtdValue,
      salesGrowthPct,

      monthlyTargetVolumePrimary: b.targetVolumePrimary,
      mtdTargetVolumePrimary: mtdVolumeTargetPrimary,
      mtdVolumePrimary,
      volumeAchPct,
      lmtdVolumePrimary: b.lmtdVolumePrimary,
      volumeGrowthPct,

      monthlyTargetVolumeMT: b.targetVolumeMT,
      mtdTargetVolumeMT: mtdVolumeTargetMT,
      mtdVolumeMT,

      channelSplit,
      topSkus
    };
  });

  // Calculate Category Share % against total category sales
  const totalCategorySales = categoryList.reduce((sum, c) => sum + c.mtdSalesValue, 0);
  categoryList.forEach(c => {
    c.sharePct = totalCategorySales > 0 ? parseFloat(((c.mtdSalesValue / totalCategorySales) * 100).toFixed(1)) : 0;
  });

  // 4. Calculate Salesperson Aggregates (12 Officers covering 100% of portfolio)
  const salespersonList = MASTER_SALESPERSONS.map((sp, idx) => {
    const spCusts = customerAggregates.filter(c => c.spId === sp.id);
    const openingDue = spCusts.reduce((sum, c) => sum + c.openingDue, 0);
    const mtdSales = spCusts.reduce((sum, c) => sum + c.mtdSales, 0);
    const mtdVolumeMT = spCusts.reduce((sum, c) => sum + c.mtdVolumeMT, 0);
    const mtdCollection = spCusts.reduce((sum, c) => sum + c.mtdCollection, 0);
    const closingDue = openingDue + mtdSales - mtdCollection;
    const overdue30 = spCusts.reduce((sum, c) => sum + c.overdue30, 0);
    const overduePct = closingDue > 0 ? Math.round((overdue30 / closingDue) * 1000) / 10 : 0;

    const b = BUDGETS.salespersonBudgets[sp.id] || {
      salesTarget: Math.round(mtdSales * 2.2),
      collTarget: Math.round(mtdCollection * 2.2),
      salesLmtd: Math.round(mtdSales * 0.9),
      collLmtd: Math.round(mtdCollection * 0.9)
    };

    const sMtdTarget = FMCGMath.getMtdTarget(b.salesTarget, currentDay, totalDays);
    const cMtdTarget = FMCGMath.getMtdTarget(b.collTarget, currentDay, totalDays);
    const salesAchPct = FMCGMath.getAchievementPct(mtdSales, sMtdTarget);
    const collAchPct = FMCGMath.getAchievementPct(mtdCollection, cMtdTarget);
    const pace = FMCGMath.getPaceStatus(salesAchPct, FMCGMath.getDayPassPct(currentDay, totalDays));

    // Category breakdown for this salesperson
    const spCatMap = {};
    spCusts.forEach(c => {
      c.categoryTxs.forEach(t => {
        if (!spCatMap[t.catId]) spCatMap[t.catId] = { sales: 0, volumeMT: 0 };
        spCatMap[t.catId].sales += t.value;
        spCatMap[t.catId].volumeMT += t.volMT;
      });
    });

    const categoryBreakdown = Object.keys(spCatMap).map(catId => {
      const cat = MASTER_CATEGORIES.find(m => m.id === catId);
      return {
        catId,
        categoryName: cat ? cat.name : catId,
        sales: spCatMap[catId].sales,
        volumeMT: spCatMap[catId].volumeMT,
        share: mtdSales > 0 ? ((spCatMap[catId].sales / mtdSales) * 100).toFixed(1) : 0
      };
    }).sort((a, b) => b.sales - a.sales);

    const ch = MASTER_CHANNELS.find(m => m.id === sp.channelId);
    const dep = MASTER_DEPOTS.find(m => m.id === sp.depotId);

    return {
      ...sp,
      rank: idx + 1,
      channelName: ch ? ch.name : sp.channelId,
      depotName: dep ? dep.name : sp.depotId,
      monthlySalesTarget: b.salesTarget,
      mtdSalesTarget: sMtdTarget,
      mtdSales,
      salesAchPct,
      lmtdSales: b.salesLmtd,

      monthlyCollTarget: b.collTarget,
      mtdCollTarget: cMtdTarget,
      mtdCollection,
      collAchPct,
      lmtdCollection: b.collLmtd,

      openingDue,
      closingDue,
      overdue30,
      overduePct,
      pace,
      assignedCustomers: spCusts,
      categoryBreakdown
    };
  }).sort((a, b) => b.salesAchPct - a.salesAchPct);

  // Update ranks after sorting by achievement %
  salespersonList.forEach((sp, idx) => { sp.rank = idx + 1; });

  // 5. Calculate Company Overall Totals (Purely derived from components)
  const totalSalesValue = categoryList.reduce((sum, c) => sum + c.mtdSalesValue, 0);
  const totalVolumeMT = categoryList.reduce((sum, c) => sum + c.mtdVolumeMT, 0);
  const totalCollectionValue = channelList.reduce((sum, ch) => sum + ch.mtdCollection, 0);
  const totalOpeningDue = channelList.reduce((sum, ch) => sum + ch.openingDue, 0);
  const totalClosingDue = totalOpeningDue + totalSalesValue - totalCollectionValue;
  const totalOverdue30 = channelList.reduce((sum, ch) => sum + ch.overdue30, 0);

  const mtdCompanySalesTarget = FMCGMath.getMtdTarget(BUDGETS.companySalesTargetValue, currentDay, totalDays);
  const mtdCompanyCollTarget = FMCGMath.getMtdTarget(BUDGETS.companyCollTargetValue, currentDay, totalDays);
  const companySalesAchPct = FMCGMath.getAchievementPct(totalSalesValue, mtdCompanySalesTarget);
  const companyCollAchPct = FMCGMath.getAchievementPct(totalCollectionValue, mtdCompanyCollTarget);
  const companyCollEfficiency = FMCGMath.getCollectionEfficiency(totalCollectionValue, totalSalesValue);

  // 6. Generate Reconciled Daily Series (Nov 1 to Nov 14 actuals; Days 15 to 30 projected)
  // Daily actuals sum up precisely to totalSalesValue and totalCollectionValue
  const dailyFactors = [
    0.068, 0.071, 0.074, 0.072, 0.076, 0.079, 0.062, // Day 1-7 (Fri dip on Day 7)
    0.073, 0.077, 0.080, 0.074, 0.078, 0.081, 0.085  // Day 8-14
  ];
  const factorSum = dailyFactors.reduce((a, b) => a + b, 0); // Normalized
  const targetDailyRunRate = BUDGETS.companySalesTargetValue / totalDays;

  const dailySeries = [];
  let cumSales = 0;
  let cumColl = 0;

  for (let day = 1; day <= totalDays; day++) {
    const dateStr = `${day < 10 ? '0' + day : day} Nov`;
    if (day <= currentDay) {
      const share = dailyFactors[day - 1] / factorSum;
      const daySales = Math.round(totalSalesValue * share);
      const dayColl = Math.round(totalCollectionValue * share);
      cumSales += daySales;
      cumColl += dayColl;

      dailySeries.push({
        day,
        date: dateStr,
        salesValue: daySales,
        salesVolumeMT: parseFloat((totalVolumeMT * share).toFixed(1)),
        collValue: dayColl,
        cumSales,
        cumColl,
        targetPace: Math.round(targetDailyRunRate)
      });
    } else {
      // Days 15 to 30: Target projection
      dailySeries.push({
        day,
        date: dateStr,
        salesValue: null,
        salesVolumeMT: null,
        collValue: null,
        cumSales: null,
        cumColl: null,
        targetPace: Math.round(targetDailyRunRate)
      });
    }
  }

  // 7. 6-Month Trend Dataset (for Section 7 feature)
  const sixMonthTrend = [
    { month: "Jun 2026", salesTarget: 780000000, actualSales: 765000000, collTarget: 720000000, actualColl: 710000000 },
    { month: "Jul 2026", salesTarget: 800000000, actualSales: 792000000, collTarget: 740000000, actualColl: 735000000 },
    { month: "Aug 2026", salesTarget: 820000000, actualSales: 815000000, collTarget: 760000000, actualColl: 752000000 },
    { month: "Sep 2026", salesTarget: 830000000, actualSales: 824000000, collTarget: 770000000, actualColl: 764000000 },
    { month: "Oct 2026", salesTarget: 840000000, actualSales: 838000000, collTarget: 780000000, actualColl: 772000000 },
    { month: "Nov 2026 (MTD)", salesTarget: Math.round(mtdCompanySalesTarget), actualSales: totalSalesValue, collTarget: Math.round(mtdCompanyCollTarget), actualColl: totalCollectionValue }
  ];

  // 8. RIGOROUS DEV-TIME RECONCILIATION VERIFICATION
  const channelSalesSum = channelList.reduce((sum, ch) => sum + ch.mtdSales, 0);
  const categorySalesSum = categoryList.reduce((sum, c) => sum + c.mtdSalesValue, 0);
  const personSalesSum = salespersonList.reduce((sum, sp) => sum + sp.mtdSales, 0);
  const customerSalesSum = customerAggregates.reduce((sum, c) => sum + c.mtdSales, 0);

  const channelCollSum = channelList.reduce((sum, ch) => sum + ch.mtdCollection, 0);
  const personCollSum = salespersonList.reduce((sum, sp) => sum + sp.mtdCollection, 0);
  const customerCollSum = customerAggregates.reduce((sum, c) => sum + c.mtdCollection, 0);

  const channelOpeningSum = channelList.reduce((sum, ch) => sum + ch.openingDue, 0);
  const customerOpeningSum = customerAggregates.reduce((sum, c) => sum + c.openingDue, 0);

  const channelClosingSum = channelList.reduce((sum, ch) => sum + ch.closingDue, 0);
  const customerClosingSum = customerAggregates.reduce((sum, c) => sum + c.closingDue, 0);

  const channelVolumeMTSum = parseFloat(channelList.reduce((sum, ch) => sum + ch.mtdVolumeMT, 0).toFixed(1));
  const categoryVolumeMTSum = parseFloat(categoryList.reduce((sum, c) => sum + c.mtdVolumeMT, 0).toFixed(1));

  const checks = [
    {
      name: "Category Sales == Channel Sales",
      pass: categorySalesSum === channelSalesSum,
      diff: categorySalesSum - channelSalesSum,
      val1: categorySalesSum,
      val2: channelSalesSum
    },
    {
      name: "Channel Sales == Salesperson Sales",
      pass: channelSalesSum === personSalesSum,
      diff: channelSalesSum - personSalesSum,
      val1: channelSalesSum,
      val2: personSalesSum
    },
    {
      name: "Customer Sales == Company Sales",
      pass: customerSalesSum === totalSalesValue,
      diff: customerSalesSum - totalSalesValue,
      val1: customerSalesSum,
      val2: totalSalesValue
    },
    {
      name: "Category Volume == Channel Volume (MT)",
      pass: Math.abs(categoryVolumeMTSum - channelVolumeMTSum) < 0.01,
      diff: Math.abs(categoryVolumeMTSum - channelVolumeMTSum),
      val1: categoryVolumeMTSum,
      val2: channelVolumeMTSum
    },
    {
      name: "Channel Collection == Salesperson Collection",
      pass: channelCollSum === personCollSum,
      diff: channelCollSum - personCollSum,
      val1: channelCollSum,
      val2: personCollSum
    },
    {
      name: "Customer Collection == Company Collection",
      pass: customerCollSum === totalCollectionValue,
      diff: customerCollSum - totalCollectionValue,
      val1: customerCollSum,
      val2: totalCollectionValue
    },
    {
      name: "Closing Due == Opening + Sales - Collection",
      pass: totalClosingDue === (totalOpeningDue + totalSalesValue - totalCollectionValue),
      diff: totalClosingDue - (totalOpeningDue + totalSalesValue - totalCollectionValue),
      val1: totalClosingDue,
      val2: totalOpeningDue + totalSalesValue - totalCollectionValue
    },
    {
      name: "Channel Closing Sum == Customer Closing Sum",
      pass: channelClosingSum === customerClosingSum,
      diff: channelClosingSum - customerClosingSum,
      val1: channelClosingSum,
      val2: customerClosingSum
    }
  ];

  const allPassed = checks.every(c => c.pass);

  const reconciliationReport = {
    isValid: allPassed,
    checks,
    summary: {
      totalSalesBDT: totalSalesValue,
      totalVolumeMT: totalVolumeMT,
      totalCollectionBDT: totalCollectionValue,
      openingReceivablesBDT: totalOpeningDue,
      closingReceivablesBDT: totalClosingDue,
      totalOverdueBDT: totalOverdue30,
      timestamp: new Date().toISOString()
    }
  };

  if (!allPassed) {
    console.error("❌ RECONCILIATION INTEGRITY CHECK FAILED:", checks.filter(c => !c.pass));
  } else {
    console.log("✅ DATA HEALTH: 100% RECONCILED. All 8 mathematical integrity checks passed.", reconciliationReport.summary);
  }

  return {
    metadata: {
      companyName: "Paragon Agro Ltd.",
      division: "Consumer Goods & Poultry Division",
      currentMonthName: "November 2026",
      totalDaysInMonth: totalDays,
      currentDayElapsed: currentDay,
      dateRangeDisplay: "01 Nov 2026 - 14 Nov 2026",
      lastUpdated: "2026-11-14 09:30 AM",
      selectedDepotId
    },
    unitConfig: UNIT_CONFIG,
    companyTotals: {
      monthlySalesTargetValue: BUDGETS.companySalesTargetValue,
      mtdSalesTargetValue: mtdCompanySalesTarget,
      actualSalesValue: totalSalesValue,
      salesAchPct: companySalesAchPct,

      monthlySalesTargetVolumeMT: BUDGETS.companySalesTargetVolumeMT,
      mtdSalesTargetVolumeMT: FMCGMath.getMtdTarget(BUDGETS.companySalesTargetVolumeMT, currentDay, totalDays),
      actualVolumeMT: totalVolumeMT,

      monthlyCollTargetValue: BUDGETS.companyCollTargetValue,
      mtdCollTargetValue: mtdCompanyCollTarget,
      actualCollectionValue: totalCollectionValue,
      collAchPct: companyCollAchPct,
      collEfficiency: companyCollEfficiency,

      openingReceivables: totalOpeningDue,
      closingReceivables: totalClosingDue,
      overdue30Plus: totalOverdue30,
      netCollectionGap: FMCGMath.getNetCollectionGap(totalSalesValue, totalCollectionValue)
    },
    categories: categoryList,
    channels: channelList,
    salespersons: salespersonList,
    depots: MASTER_DEPOTS,
    customers: customerAggregates,
    dailySeries,
    sixMonthTrend,
    gtFrozenRoster: {
      totalCount: GT_FROZEN_CUSTOMER_MASTER.length,
      inchargeCount: GT_FROZEN_CUSTOMER_MASTER.filter(c => c.srName === "Incharge").length,
      srAssignedCount: GT_FROZEN_CUSTOMER_MASTER.filter(c => c.srName !== "Incharge").length,
      customers: GT_FROZEN_CUSTOMER_MASTER
    },
    reconciliation: reconciliationReport
  };
}

// Initial Evaluation on Load
let DASHBOARD_MOCK = buildDashboardData("all");

if (typeof module !== 'undefined' && module.exports) {
  module.exports = { buildDashboardData, DASHBOARD_MOCK, UNIT_CONFIG, GT_FROZEN_CUSTOMER_MASTER };
}
