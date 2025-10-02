// Here are some example constants that might go here:
export const API_BASE_URL =
    import.meta.env.VITE_API_BASE_URL || "http://localhost:8000";
export const DEFAULT_CURRENCY = "USD";
export const ITEMS_PER_PAGE = 20;
export const SUPPORTED_CURRENCIES = ["USD", "EUR", "GBP", "JPY", "AUD", "CAD"];
export const CURRENCY_SYMBOLS: Record<string, string> = {
    USD: "$",
    EUR: "€",
    GBP: "£",
    JPY: "¥",
    AUD: "A$",
    CAD: "C$",
};
export const CONDITIONS = ["new", "like new", "excellent", "good", "fair"];
export type Condition = "new" | "like new" | "excellent" | "good" | "fair";

export const CONDITION_COLORS: Record<Condition, string> = {
    new: "bg-green-100 text-green-800",
    "like new": "bg-lime-100 text-lime-800",
    excellent: "bg-yellow-100 text-yellow-800",
    good: "bg-orange-100 text-orange-800",
    fair: "bg-red-100 text-red-800",
};
