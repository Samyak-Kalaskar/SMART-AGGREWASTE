"use client";

import { useEffect, useState } from "react";
import { useLocale, useTranslations } from "next-intl";
import { useUser } from "@clerk/nextjs";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import {
  LineChart,
  Line,
  BarChart,
  Bar,
  PieChart,
  Pie,
  Cell,
  XAxis,
  YAxis,
  CartesianGrid,
  Tooltip,
  Legend,
  ResponsiveContainer,
  AreaChart,
  Area,
} from "recharts";
import {
  TrendingUp,
  ShoppingCart,
  DollarSign,
  Package,
  Loader2,
  TrendingDown,
  CheckCircle,
  Clock,
} from "lucide-react";
import { useGetBuyerAnalyticsQuery } from "@/redux/api/analyticsApi";

const COLORS = ["#10b981", "#f59e0b", "#ef4444", "#3b82f6"];

export default function BuyerAnalytics() {
  const { user, isLoaded } = useUser();
  const locale = useLocale() as "en" | "hi" | "mr";
  const t = useTranslations("profile.buyer.Analytics");

  // Fetch analytics data
  const { data: analyticsResponse, isLoading, isFetching } = useGetBuyerAnalyticsQuery(
    user?.id || "",
    { skip: !user?.id || !isLoaded }
  );

  const analyticsData = analyticsResponse?.data;

  if (!isLoaded || (!analyticsData && (isLoading || isFetching))) {
    return (
      <div className="flex justify-center items-center h-[60vh]">
        <Loader2 className="h-8 w-8 animate-spin text-green-600" />
      </div>
    );
  }

  if (!analyticsData) {
    return (
      <div className="flex justify-center items-center h-[60vh]">
        <div className="text-center">
          <p className="text-gray-600">{t("title")}</p>
        </div>
      </div>
    );
  }

  return (
    <main className="min-h-screen bg-gradient-to-br from-blue-50 via-white to-cyan-50 p-4 md:p-6">
      <div className="max-w-7xl mx-auto space-y-8">
        {/* Header */}
        <div className="mb-8">
          <h1 className="text-4xl font-bold text-gray-900 mb-2">
            {t("title")}
          </h1>
          <p className="text-gray-600">{t("subtitle")}</p>
        </div>

        {/* Key Metrics Grid */}
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-4">
          {/* Total Purchases */}
          <Card className="border-0 shadow-sm hover:shadow-md transition-shadow bg-white">
            <CardHeader className="pb-3">
              <CardTitle className="text-sm font-medium text-gray-600 flex items-center gap-2">
                <ShoppingCart className="h-5 w-5 text-blue-600" />
                {t("metrics.totalPurchases")}
              </CardTitle>
            </CardHeader>
            <CardContent>
              <div className="text-3xl font-bold text-gray-900">
                {analyticsData.totalPurchases}
              </div>
              <p className="text-xs text-gray-500 mt-1">
                {analyticsData.completedPurchases} {t("metrics.completed")}
              </p>
            </CardContent>
          </Card>

          {/* Total Spent */}
          <Card className="border-0 shadow-sm hover:shadow-md transition-shadow bg-white">
            <CardHeader className="pb-3">
              <CardTitle className="text-sm font-medium text-gray-600 flex items-center gap-2">
                <DollarSign className="h-5 w-5 text-emerald-600" />
                {t("metrics.totalSpent")}
              </CardTitle>
            </CardHeader>
            <CardContent>
              <div className="text-3xl font-bold text-gray-900">
                ₹{analyticsData.totalSpent.toLocaleString()}
              </div>
              <p className="text-xs text-gray-500 mt-1">
                {t("metrics.onWaste")}
              </p>
            </CardContent>
          </Card>

          {/* Total Quantity */}
          <Card className="border-0 shadow-sm hover:shadow-md transition-shadow bg-white">
            <CardHeader className="pb-3">
              <CardTitle className="text-sm font-medium text-gray-600 flex items-center gap-2">
                <Package className="h-5 w-5 text-amber-600" />
                {t("metrics.totalQuantity")}
              </CardTitle>
            </CardHeader>
            <CardContent>
              <div className="text-3xl font-bold text-gray-900">
                {analyticsData.totalQuantity}
                <span className="text-lg text-gray-500 ml-2">kg</span>
              </div>
              <p className="text-xs text-gray-500 mt-1">
                {t("metrics.purchased")}
              </p>
            </CardContent>
          </Card>

          {/* Savings */}
          <Card className="border-0 shadow-sm hover:shadow-md transition-shadow bg-white">
            <CardHeader className="pb-3">
              <CardTitle className="text-sm font-medium text-gray-600 flex items-center gap-2">
                <TrendingDown className="h-5 w-5 text-green-600" />
                {t("metrics.savings")}
              </CardTitle>
            </CardHeader>
            <CardContent>
              <div className="text-3xl font-bold text-gray-900">
                ₹{analyticsData.savedAmount.toLocaleString()}
              </div>
              <div className="text-xs text-green-600 mt-1 font-medium">
                {((analyticsData.savedAmount / analyticsData.totalSpent) * 100).toFixed(0)}% {t("metrics.discount")}
              </div>
            </CardContent>
          </Card>
        </div>

        {/* Charts Section */}
        <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
          {/* Monthly Purchases Trend */}
          <Card className="col-span-1 lg:col-span-2 border-0 shadow-sm">
            <CardHeader>
              <CardTitle className="flex items-center gap-2">
                <TrendingUp className="h-5 w-5 text-blue-600" />
                {t("charts.monthlyPurchases")}
              </CardTitle>
            </CardHeader>
            <CardContent>
              <ResponsiveContainer width="100%" height={300}>
                <AreaChart data={analyticsData.monthlyData}>
                  <defs>
                    <linearGradient id="colorPurchases" x1="0" y1="0" x2="0" y2="1">
                      <stop offset="5%" stopColor="#3b82f6" stopOpacity={0.8} />
                      <stop offset="95%" stopColor="#3b82f6" stopOpacity={0} />
                    </linearGradient>
                  </defs>
                  <CartesianGrid strokeDasharray="3 3" stroke="#e5e7eb" />
                  <XAxis dataKey="month" />
                  <YAxis />
                  <Tooltip
                    contentStyle={{ backgroundColor: "#f9fafb", border: "1px solid #e5e7eb" }}
                  />
                  <Area
                    type="monotone"
                    dataKey="purchases"
                    stroke="#3b82f6"
                    fillOpacity={1}
                    fill="url(#colorPurchases)"
                  />
                </AreaChart>
              </ResponsiveContainer>
            </CardContent>
          </Card>

          {/* Waste Type Distribution */}
          <Card className="border-0 shadow-sm">
            <CardHeader>
              <CardTitle className="flex items-center gap-2">
                <Package className="h-5 w-5 text-amber-600" />
                {t("charts.wasteType")}
              </CardTitle>
            </CardHeader>
            <CardContent>
              <ResponsiveContainer width="100%" height={300}>
                <PieChart>
                  <Pie
                    data={analyticsData.categoryDistribution}
                    cx="50%"
                    cy="50%"
                    innerRadius={60}
                    outerRadius={100}
                    paddingAngle={2}
                    dataKey="value"
                  >
                    {analyticsData.categoryDistribution.map((_, index) => (
                      <Cell key={`cell-${index}`} fill={COLORS[index]} />
                    ))}
                  </Pie>
                  <Tooltip />
                </PieChart>
              </ResponsiveContainer>
            </CardContent>
          </Card>
        </div>

        {/* Additional Charts */}
        <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
          {/* Spending Trend */}
          <Card className="border-0 shadow-sm">
            <CardHeader>
              <CardTitle className="flex items-center gap-2">
                <DollarSign className="h-5 w-5 text-emerald-600" />
                {t("charts.spendingTrend")}
              </CardTitle>
            </CardHeader>
            <CardContent>
              <ResponsiveContainer width="100%" height={250}>
                <LineChart data={analyticsData.monthlyData}>
                  <CartesianGrid strokeDasharray="3 3" stroke="#e5e7eb" />
                  <XAxis dataKey="month" />
                  <YAxis />
                  <Tooltip
                    contentStyle={{ backgroundColor: "#f9fafb", border: "1px solid #e5e7eb" }}
                  />
                  <Line
                    type="monotone"
                    dataKey="spent"
                    stroke="#10b981"
                    strokeWidth={2}
                    dot={{ fill: "#10b981", r: 5 }}
                  />
                </LineChart>
              </ResponsiveContainer>
            </CardContent>
          </Card>

          {/* Quantity Purchased */}
          <Card className="border-0 shadow-sm">
            <CardHeader>
              <CardTitle className="flex items-center gap-2">
                <Package className="h-5 w-5 text-blue-600" />
                {t("charts.quantityTrend")}
              </CardTitle>
            </CardHeader>
            <CardContent>
              <ResponsiveContainer width="100%" height={250}>
                <BarChart data={analyticsData.monthlyData}>
                  <CartesianGrid strokeDasharray="3 3" stroke="#e5e7eb" />
                  <XAxis dataKey="month" />
                  <YAxis />
                  <Tooltip
                    contentStyle={{ backgroundColor: "#f9fafb", border: "1px solid #e5e7eb" }}
                  />
                  <Bar dataKey="quantity" fill="#3b82f6" radius={[8, 8, 0, 0]} />
                </BarChart>
              </ResponsiveContainer>
            </CardContent>
          </Card>
        </div>

        {/* Status Overview */}
        <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
          {/* Active Purchases */}
          <Card className="border-0 shadow-sm bg-gradient-to-br from-blue-50 to-cyan-50">
            <CardHeader>
              <CardTitle className="flex items-center gap-2 text-blue-900">
                <ShoppingCart className="h-5 w-5 text-blue-600" />
                {t("status.active")}
              </CardTitle>
            </CardHeader>
            <CardContent>
              <div className="text-4xl font-bold text-blue-900">
                {analyticsData.activePurchases}
              </div>
              <p className="text-sm text-blue-700 mt-2">
                {t("status.activePurchase")}
              </p>
              <div className="mt-4 p-3 bg-white rounded-lg">
                <p className="text-2xl font-semibold text-blue-600">
                  {analyticsData.pendingDeliveries}
                </p>
                <p className="text-xs text-gray-600">{t("status.pending")}</p>
              </div>
            </CardContent>
          </Card>

          {/* Completed Purchases */}
          <Card className="border-0 shadow-sm bg-gradient-to-br from-emerald-50 to-green-50">
            <CardHeader>
              <CardTitle className="flex items-center gap-2 text-emerald-900">
                <CheckCircle className="h-5 w-5 text-emerald-600" />
                {t("status.completed")}
              </CardTitle>
            </CardHeader>
            <CardContent>
              <div className="text-4xl font-bold text-emerald-900">
                {analyticsData.completedPurchases}
              </div>
              <p className="text-sm text-emerald-700 mt-2">
                {t("status.completedPurchase")}
              </p>
              <div className="mt-4 p-3 bg-white rounded-lg">
                <p className="text-2xl font-semibold text-emerald-600">
                  {((analyticsData.completedPurchases / analyticsData.totalPurchases) * 100).toFixed(0)}%
                </p>
                <p className="text-xs text-gray-600">{t("status.completion")}</p>
              </div>
            </CardContent>
          </Card>

          {/* Average Order Value */}
          <Card className="border-0 shadow-sm bg-gradient-to-br from-purple-50 to-pink-50">
            <CardHeader>
              <CardTitle className="flex items-center gap-2 text-purple-900">
                <TrendingUp className="h-5 w-5 text-purple-600" />
                {t("status.avgOrder")}
              </CardTitle>
            </CardHeader>
            <CardContent>
              <div className="text-4xl font-bold text-purple-900">
                ₹{analyticsData.averageOrderValue.toLocaleString()}
              </div>
              <p className="text-sm text-purple-700 mt-2">
                {t("status.averageValue")}
              </p>
              <div className="mt-4 p-3 bg-white rounded-lg">
                <p className="text-2xl font-semibold text-purple-600">
                  {(analyticsData.totalQuantity / analyticsData.totalPurchases).toFixed(1)} kg
                </p>
                <p className="text-xs text-gray-600">{t("status.perOrder")}</p>
              </div>
            </CardContent>
          </Card>
        </div>
      </div>
    </main>
  );
}
