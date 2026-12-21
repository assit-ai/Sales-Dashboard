/**
 * fmcgMath.js - Centralized Mathematical & Financial Formulas
 * Pure, decoupled functions for FMCG Sales & Collection Analytics
 */

const FMCGMath = {
  /**
   * Day Pass %: (Days elapsed / Total days in month) * 100
   */
  getDayPassPct(daysElapsed, totalDaysInMonth) {
    if (!totalDaysInMonth || totalDaysInMonth <= 0) return 0;
    return Math.min(100, Math.max(0, (daysElapsed / totalDaysInMonth) * 100));
  },

  /**
   * Linear MTD Target: Monthly Target * (Days elapsed / Total days in month)
   */
  getMtdTarget(monthlyTarget, daysElapsed, totalDaysInMonth) {
    if (!totalDaysInMonth || totalDaysInMonth <= 0) return 0;
    return (monthlyTarget * daysElapsed) / totalDaysInMonth;
  },

  /**
   * Achievement %: (Actual / Target) * 100
   */
  getAchievementPct(actual, target) {
    if (!target || target <= 0) return 0;
    return (actual / target) * 100;
  },

  /**
   * Growth % vs Last Month Same Period (LMTD)
   */
  getGrowthPct(currentMtd, lastMtd) {
    if (!lastMtd || lastMtd <= 0) return currentMtd > 0 ? 100 : 0;
    return ((currentMtd - lastMtd) / lastMtd) * 100;
  },

  /**
   * Required Daily Run Rate (RDRR) to hit monthly target
   * Deficit / Remaining working days
   */
  getRequiredDailyRunRate(monthlyTarget, currentActual, remainingDays) {
    if (remainingDays <= 0) return 0;
    const deficit = Math.max(0, monthlyTarget - currentActual);
    return deficit / remainingDays;
  },

  /**
   * Projected Month-End Achievement based on current daily pace
   */
  getProjectedMonthEnd(currentActual, daysElapsed, totalDaysInMonth) {
    if (!daysElapsed || daysElapsed <= 0) return 0;
    const dailyRate = currentActual / daysElapsed;
    return dailyRate * totalDaysInMonth;
  },

  /**
   * Collection Efficiency %: (Actual Collection / Credit Sales) * 100
   */
  getCollectionEfficiency(collection, sales) {
    if (!sales || sales <= 0) return 0;
    return (collection / sales) * 100;
  },

  /**
   * Closing Outstanding Receivable
   * Opening Due + Current Month Credit Sales - Actual Collection
   */
  getClosingOutstanding(openingDue, currentSales, collection) {
    return Math.max(0, (openingDue || 0) + (currentSales || 0) - (collection || 0));
  },

  /**
   * Net Collection Gap: Current Month Sales - Actual Collection
   * Positive = Receivables expanding (uncollected)
   * Negative = Recovery expanding (collecting past dues!)
   */
  getNetCollectionGap(sales, collection) {
    return (sales || 0) - (collection || 0);
  },

  /**
   * Pace Status: Evaluates achievement against day pass %
   * Ahead: Ach % >= DayPass % + 5%
   * On Track: DayPass - 3% <= Ach % < DayPass + 5%
   * Behind: DayPass - 12% <= Ach % < DayPass - 3%
   * Critical: Ach % < DayPass - 12%
   */
  getPaceStatus(achPct, dayPassPct) {
    const diff = achPct - dayPassPct;
    if (diff >= 5) return { status: 'ahead', label: 'Ahead of Pace', color: 'emerald', badgeClass: 'badge-emerald' };
    if (diff >= -3) return { status: 'on_track', label: 'On Track', color: 'blue', badgeClass: 'badge-blue' };
    if (diff >= -12) return { status: 'behind', label: 'Behind Pace', color: 'amber', badgeClass: 'badge-amber' };
    return { status: 'critical', label: 'Critical Delay', color: 'rose', badgeClass: 'badge-rose' };
  },

  /**
   * Format Currency (BDT) supporting both Lakh/Crore and International K/M/B
   */
  formatCurrency(amount, notation = 'lakh_crore', currencySymbol = '৳') {
    if (amount === null || amount === undefined || isNaN(amount)) {
      return `${currencySymbol} 0`;
    }
    const isNegative = amount < 0;
    const abs = Math.abs(amount);
    const sign = isNegative ? '-' : '';

    if (notation === 'lakh_crore') {
      // Bangladeshi / South Asian Lakh & Crore
      if (abs >= 10000000) {
        // >= 1 Crore (10 Million)
        return `${sign}${currencySymbol} ${(abs / 10000000).toFixed(2)} Cr`;
      } else if (abs >= 100000) {
        // >= 1 Lakh (100 Thousand)
        return `${sign}${currencySymbol} ${(abs / 100000).toFixed(2)} L`;
      } else if (abs >= 1000) {
        // >= 1 Thousand
        return `${sign}${currencySymbol} ${(abs / 1000).toFixed(1)} K`;
      } else {
        return `${sign}${currencySymbol} ${Math.round(abs).toLocaleString('en-IN')}`;
      }
    } else {
      // International notation (K / M / B)
      if (abs >= 1000000000) {
        return `${sign}${currencySymbol} ${(abs / 1000000000).toFixed(2)}B`;
      } else if (abs >= 1000000) {
        return `${sign}${currencySymbol} ${(abs / 1000000).toFixed(2)}M`;
      } else if (abs >= 1000) {
        return `${sign}${currencySymbol} ${(abs / 1000).toFixed(1)}K`;
      } else {
        return `${sign}${currencySymbol} ${Math.round(abs).toLocaleString('en-US')}`;
      }
    }
  },

  /**
   * Format Volume (Metric Tons / Cartons / Pieces)
   */
  formatVolume(volume, unit = 'MT') {
    if (volume === null || volume === undefined || isNaN(volume)) return `0 ${unit}`;
    const abs = Math.abs(volume);
    const sign = volume < 0 ? '-' : '';
    if (unit === 'MT') {
      return `${sign}${abs.toLocaleString('en-US', { minimumFractionDigits: 1, maximumFractionDigits: 1 })} MT`;
    }
    return `${sign}${Math.round(abs).toLocaleString('en-US')} ${unit}`;
  },

  /**
   * Format Percent with +/- symbol
   */
  formatPercent(pct, showSign = false) {
    if (pct === null || pct === undefined || isNaN(pct)) return '0.0%';
    const sign = showSign && pct > 0 ? '+' : '';
    return `${sign}${pct.toFixed(1)}%`;
  }
};

if (typeof module !== 'undefined' && module.exports) {
  module.exports = FMCGMath;
}
