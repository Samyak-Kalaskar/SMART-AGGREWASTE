import { Response } from "express";
import Order from "../models/order.model";
import Waste from "../models/waste.model";
import Negotiation from "../models/negotiation.model";
import { AppError } from "../utils/AppError";
import { asyncHandler } from "../utils/asyncHandler";

interface MonthlyData {
  month: string;
  sales?: number;
  quantity: number;
  earnings?: number;
  spent?: number;
  purchases?: number;
}

interface WasteTypeDistribution {
  name: string;
  value: number;
}

interface NegotiationStat {
  status: string;
  count: number;
}

interface FarmerAnalyticsResponse {
  success: boolean;
  data: {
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
  };
}

interface BuyerAnalyticsResponse {
  success: boolean;
  data: {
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
    purchaseStats: NegotiationStat[];
  };
}

// Farmer Analytics
export const getFarmerAnalytics = asyncHandler(
  async (req: any, res: Response) => {
    const farmerId = req.params.farmerId;

    if (!farmerId) {
      throw new AppError("Farmer ID is required", 400);
    }

    // Get farmer's waste listings
    const wasteListings = await Waste.find({ farmerId });

    // Calculate basic metrics
    const totalWasteListed = wasteListings.length;
    const totalQuantity = wasteListings.reduce(
      (sum: number, waste: any) => sum + (waste.quantity || 0),
      0
    );
    const activeListings = wasteListings.filter(
      (w: any) => w.status !== "sold"
    ).length;
    const soldListings = wasteListings.filter(
      (w: any) => w.status === "sold"
    ).length;

    // Get orders for this farmer
    const orders = await Order.find({ farmerId });
    const totalEarnings = orders.reduce((sum: number, order: any) => sum + (order.totalAmount || 0), 0);

    // Get negotiations
    const negotiations = await Negotiation.find({ farmerId });
    const totalNegotiations = negotiations.length;
    const pendingNegotiations = negotiations.filter(
      (n: any) => n.status === "pending"
    ).length;
    const acceptedNegotiations = negotiations.filter(
      (n: any) => n.status === "accepted"
    ).length;

    // Get waste type distribution
    const wasteTypeDistribution = wasteListings.reduce(
      (acc: any, waste: any) => {
        const type = waste.wasteType || "Other";
        const existing = acc.find((w: any) => w.name === type);
        if (existing) {
          existing.value += waste.quantity || 1;
        } else {
          acc.push({ name: type, value: waste.quantity || 1 });
        }
        return acc;
      },
      []
    );

    // Monthly data from orders
    const monthlyData: any = {};
    orders.forEach((order: any) => {
      const date = new Date(order.createdAt);
      const monthKey = date.toLocaleString("default", {
        month: "short",
      });

      if (!monthlyData[monthKey]) {
        monthlyData[monthKey] = {
          month: monthKey,
          sales: 0,
          quantity: 0,
          earnings: 0,
        };
      }

      monthlyData[monthKey].sales += 1;
      const totalOrderQuantity = order.items?.reduce((sum: number, item: any) => sum + (item.quantity || 0), 0) || 0;
      monthlyData[monthKey].quantity += totalOrderQuantity;
      monthlyData[monthKey].earnings += order.totalAmount || 0;
    });

    const monthlyDataArray = Object.values(monthlyData).slice(-6); // Last 6 months

    // Negotiation stats
    const negotiationStats = [
      { status: "Pending", count: pendingNegotiations },
      { status: "Accepted", count: acceptedNegotiations },
      {
        status: "Rejected",
        count: totalNegotiations - pendingNegotiations - acceptedNegotiations,
      },
    ];

    const response: FarmerAnalyticsResponse = {
      success: true,
      data: {
        totalWasteListed,
        totalQuantity,
        totalEarnings,
        totalNegotiations,
        activeListings,
        soldListings,
        pendingNegotiations,
        acceptedNegotiations,
        monthlyData: monthlyDataArray as MonthlyData[],
        wasteTypeDistribution,
        negotiationStats,
      },
    };

    res.status(200).json(response);
  }
);

// Buyer Analytics
export const getBuyerAnalytics = asyncHandler(
  async (req: any, res: Response) => {
    const buyerId = req.params.buyerId;

    if (!buyerId) {
      throw new AppError("Buyer ID is required", 400);
    }

    // Get buyer's orders
    const orders = await Order.find({ buyerId });

    // Calculate basic metrics
    const totalPurchases = orders.length;
    const totalSpent = orders.reduce((sum: number, order: any) => sum + (order.totalAmount || 0), 0);
    const totalQuantity = orders.reduce((sum: number, order: any) => {
      const orderQty = order.items?.reduce((s: number, item: any) => s + (item.quantity || 0), 0) || 0;
      return sum + orderQty;
    }, 0);

    const activePurchases = orders.filter(
      (o: any) => o.status === "pending" || o.status === "confirmed"
    ).length;
    const completedPurchases = orders.filter(
      (o: any) => o.isDelivered === true
    ).length;
    const pendingDeliveries = orders.filter((o: any) => o.isOutForDelivery === true).length;

    // Get buyer's waste in their cart/negotiations for potential savings calculation
    const negotiations = await Negotiation.find({ buyerId });
    const wasteInNegotiations = await Waste.find({
      _id: { $in: negotiations.map((n: any) => n.wasteId) },
    });

    // Calculate savings (assuming 15% discount on negotiated prices)
    const marketValue = wasteInNegotiations.reduce(
      (sum: number, waste: any) => sum + (waste.price || 0) * (waste.quantity || 1),
      0
    );
    const negotiatedValue = negotiations.reduce(
      (sum: number, neg: any) => sum + (neg.offeredPrice || 0),
      0
    );
    const savedAmount = Math.max(0, marketValue - negotiatedValue);

    const averageOrderValue =
      totalPurchases > 0 ? totalSpent / totalPurchases : 0;

    // Get waste category distribution from buyer's purchases
    const categoryDistribution: any = {};
    for (const order of orders) {
      if (order.items && Array.isArray(order.items)) {
        for (const item of order.items) {
          const category = item.wasteType || "Other";
          categoryDistribution[category] = (categoryDistribution[category] || 0) + (item.quantity || 1);
        }
      }
    }

    const categoryArray = Object.entries(categoryDistribution).map(
      ([name, value]: any) => ({
        name,
        value: value as number,
      })
    );

    // Monthly data from buyer's orders
    const monthlyData: any = {};
    orders.forEach((order: any) => {
      const date = new Date(order.createdAt);
      const monthKey = date.toLocaleString("default", {
        month: "short",
      });

      if (!monthlyData[monthKey]) {
        monthlyData[monthKey] = {
          month: monthKey,
          purchases: 0,
          spent: 0,
          quantity: 0,
        };
      }

      monthlyData[monthKey].purchases += 1;
      monthlyData[monthKey].spent += order.totalAmount || 0;
      const totalOrderQuantity = order.items?.reduce((sum: number, item: any) => sum + (item.quantity || 0), 0) || 0;
      monthlyData[monthKey].quantity += totalOrderQuantity;
    });

    const monthlyDataArray = Object.values(monthlyData).slice(-6); // Last 6 months

    // Purchase stats
    const purchaseStats = [
      { status: "Completed", count: completedPurchases },
      { status: "Active", count: activePurchases },
      {
        status: "Cancelled",
        count:
          totalPurchases -
          completedPurchases -
          activePurchases -
          pendingDeliveries,
      },
    ];

    const response: BuyerAnalyticsResponse = {
      success: true,
      data: {
        totalPurchases,
        totalSpent,
        totalQuantity,
        savedAmount,
        activePurchases,
        completedPurchases,
        pendingDeliveries,
        averageOrderValue,
        monthlyData: monthlyDataArray as MonthlyData[],
        categoryDistribution: categoryArray,
        purchaseStats,
      },
    };

    res.status(200).json(response);
  }
);
