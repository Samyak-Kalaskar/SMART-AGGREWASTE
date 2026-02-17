import { baseApi } from "./baseApi";

export interface MonthlyData {
  month: string;
  sales?: number;
  quantity: number;
  earnings?: number;
  spent?: number;
  purchases?: number;
}

export interface WasteTypeDistribution {
  name: string;
  value: number;
}

export interface NegotiationStat {
  status: string;
  count: number;
}

export interface PurchaseStat {
  status: string;
  count: number;
}

export interface FarmerAnalyticsData {
  totalWasteListed: number;
  totalQuantity: number;
  totalEarnings: number;
  totalNegotiations: number;
  activeListings: number;
  soldListings: number;
  pendingNegotiations: number;
  acceptedNegotiations: number;
  monthlyData: MonthlyData[];
  wasteTypeDistribution: WasteTypeDistribution[];
  negotiationStats: NegotiationStat[];
}

export interface BuyerAnalyticsData {
  totalPurchases: number;
  totalSpent: number;
  totalQuantity: number;
  savedAmount: number;
  activePurchases: number;
  completedPurchases: number;
  pendingDeliveries: number;
  averageOrderValue: number;
  monthlyData: MonthlyData[];
  categoryDistribution: WasteTypeDistribution[];
  purchaseStats: PurchaseStat[];
}

export interface FarmerAnalyticsResponse {
  success: boolean;
  data: FarmerAnalyticsData;
}

export interface BuyerAnalyticsResponse {
  success: boolean;
  data: BuyerAnalyticsData;
}

export const analyticsApi = baseApi.injectEndpoints({
  endpoints: (builder) => ({
    getFarmerAnalytics: builder.query<FarmerAnalyticsResponse, string>({
      query: (farmerId) => `/analytics/farmer/${farmerId}`,
      providesTags: ["Analytics"],
    }),

    getBuyerAnalytics: builder.query<BuyerAnalyticsResponse, string>({
      query: (buyerId) => `/analytics/buyer/${buyerId}`,
      providesTags: ["Analytics"],
    }),
  }),
});

export const { useGetFarmerAnalyticsQuery, useGetBuyerAnalyticsQuery } =
  analyticsApi;
