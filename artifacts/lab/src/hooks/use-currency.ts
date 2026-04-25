import { useGetSettings } from "@workspace/api-client-react";

export function useCurrency() {
  const { data: settings } = useGetSettings();
  
  return {
    symbol: settings?.currencySymbol || "₹",
    format: (amount: number) => {
      return new Intl.NumberFormat("en-IN", {
        style: "currency",
        currency: "INR",
        currencyDisplay: "symbol",
        minimumFractionDigits: 2,
      }).format(amount).replace("₹", settings?.currencySymbol || "₹");
    }
  };
}