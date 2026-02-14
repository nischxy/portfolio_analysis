export function formatCurrency(amount: number): string {
  return new Intl.NumberFormat("en-US", {
    style: "currency",
    currency: "USD",
    minimumFractionDigits: 2,
  }).format(amount);
}

export function formatDate(dateStr: string): string {
  return new Date(dateStr + "T00:00:00").toLocaleDateString("en-US", {
    month: "short",
    day: "numeric",
    year: "numeric",
  });
}

export function getCurrentMonth(): string {
  const now = new Date();
  return `${now.getFullYear()}-${String(now.getMonth() + 1).padStart(2, "0")}`;
}

export function getMonthLabel(monthStr: string): string {
  const [year, month] = monthStr.split("-");
  const date = new Date(Number(year), Number(month) - 1);
  return date.toLocaleDateString("en-US", { month: "long", year: "numeric" });
}

// Category colors for charts
export const CATEGORY_COLORS: Record<string, string> = {
  FOOD_AND_DRINK: "#f97316",
  TRANSPORTATION: "#3b82f6",
  SHOPPING: "#8b5cf6",
  ENTERTAINMENT: "#ec4899",
  RENT_AND_UTILITIES: "#10b981",
  GENERAL_SERVICES: "#6366f1",
  TRAVEL: "#14b8a6",
  PERSONAL_CARE: "#f59e0b",
  GENERAL_MERCHANDISE: "#84cc16",
  LOAN_PAYMENTS: "#ef4444",
  TRANSFER: "#64748b",
  Other: "#94a3b8",
};

export function getCategoryColor(category: string): string {
  return CATEGORY_COLORS[category] || "#94a3b8";
}

export function formatCategory(category: string): string {
  return category
    .replace(/_/g, " ")
    .toLowerCase()
    .replace(/\b\w/g, (c) => c.toUpperCase());
}
