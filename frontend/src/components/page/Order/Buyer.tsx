"use client";

import { useEffect, useState } from "react";
import { useLocale, useTranslations } from "next-intl";
import { useUser } from "@clerk/nextjs";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import {
  ShoppingCart,
  MapPin,
  User,
  BadgeCheck,
  Clock,
  Loader2,
  Search,
  X,
  DollarSign,
  Truck,
  AlertCircle,
} from "lucide-react";
import { useGetOrdersByBuyerQuery } from "@/redux/api/orderApi";
import Paginations from "@/components/common/Pagination";
import { Order } from "@/components/types/order";
import Link from "next/link";

const PAGE_SIZE = 8;

const statusColors: Record<string, { bg: string; text: string; icon: React.ReactNode }> = {
  pending: {
    bg: "bg-amber-100",
    text: "text-amber-800",
    icon: <Clock className="h-4 w-4" />,
  },
  confirmed: {
    bg: "bg-blue-100",
    text: "text-blue-800",
    icon: <BadgeCheck className="h-4 w-4" />,
  },
  cancelled: {
    bg: "bg-red-100",
    text: "text-red-800",
    icon: <AlertCircle className="h-4 w-4" />,
  },
};

export default function BuyerOrders() {
  const locale = useLocale() as "en" | "hi" | "mr";
  const t = useTranslations("profile.buyer.Orders");
  const { user, isLoaded } = useUser();

  const [page, setPage] = useState(1);
  const [statusFilter, setStatusFilter] = useState<"all" | "pending" | "confirmed" | "cancelled">(
    "all"
  );
  const [searchTerm, setSearchTerm] = useState("");

  const [cursorMap, setCursorMap] = useState<Record<number, string | undefined>>({
    1: undefined,
  });

  const cursor = cursorMap[page];

  const { data, isFetching } = useGetOrdersByBuyerQuery(
    { buyerId: user?.id || "", cursor, limit: PAGE_SIZE },
    { skip: !user?.id || !isLoaded }
  );

  /* 🔁 Reset pagination on filter change */
  useEffect(() => {
    setPage(1);
    setCursorMap({ 1: undefined });
  }, [statusFilter, searchTerm]);

  /* ➡️ Track next cursor */
  useEffect(() => {
    const nextCursor = data?.pagination?.nextCursor;
    if (data?.pagination?.hasNext && nextCursor) {
      setCursorMap((prev) => ({
        ...prev,
        [page + 1]: nextCursor,
      }));
    }
  }, [data, page]);

  // Filter orders by status and search
  const filteredOrders = data?.orderdata?.filter((order) => {
    const matchesStatus = statusFilter === "all" || order.status === statusFilter;
    // For buyers, search by seller name from first item's sellerInfo or by order ID
    const sellerName = order.items?.[0]?.sellerInfo?.seller?.farmerName || "N/A";
    const matchesSearch =
      searchTerm === "" ||
      sellerName.toLowerCase().includes(searchTerm.toLowerCase()) ||
      order._id.toLowerCase().includes(searchTerm.toLowerCase());
    return matchesStatus && matchesSearch;
  });

  if (!isLoaded || isFetching) {
    return (
      <div className="flex justify-center items-center h-[60vh]">
        <Loader2 className="h-8 w-8 animate-spin text-blue-600" />
      </div>
    );
  }

  const pendingCount = data?.orderdata?.filter((o) => o.status === "pending").length || 0;
  const confirmedCount = data?.orderdata?.filter((o) => o.status === "confirmed").length || 0;

  return (
    <main className="min-h-screen bg-gradient-to-br from-blue-50 via-white to-cyan-50 p-4 md:p-6">
      <div className="max-w-7xl mx-auto space-y-6">
        {/* Header */}
        <div className="flex justify-between items-center mb-8">
          <div>
            <h1 className="text-4xl font-bold text-gray-900 mb-2">{t("title")}</h1>
            <p className="text-gray-600">{t("subtitle")}</p>
          </div>
          <div className="text-right space-y-1">
            {pendingCount > 0 && (
              <div className="text-sm">
                <Badge className="bg-amber-100 text-amber-800">{pendingCount} Pending</Badge>
              </div>
            )}
            {confirmedCount > 0 && (
              <div className="text-sm">
                <Badge className="bg-blue-100 text-blue-800">{confirmedCount} Confirmed</Badge>
              </div>
            )}
          </div>
        </div>

        {/* Search and Filters */}
        <Card className="border-0 shadow-sm">
          <CardContent className="p-6 space-y-4">
            {/* Search Bar */}
            <div className="relative">
              <Search className="absolute left-4 top-1/2 -translate-y-1/2 h-5 w-5 text-gray-400" />
              <Input
                placeholder={t("placeholders.search")}
                value={searchTerm}
                onChange={(e) => setSearchTerm(e.target.value)}
                className="pl-12 h-12 bg-white border-gray-200 focus:border-blue-500"
              />
              {searchTerm && (
                <button
                  onClick={() => setSearchTerm("")}
                  className="absolute right-4 top-1/2 -translate-y-1/2 text-gray-400 hover:text-gray-600"
                >
                  <X className="h-5 w-5" />
                </button>
              )}
            </div>

            {/* Status Filters */}
            <div className="flex flex-wrap gap-2">
              {(["all", "pending", "confirmed", "cancelled"] as const).map((status) => (
                <button
                  key={status}
                  onClick={() => setStatusFilter(status)}
                  className={`px-4 py-2 rounded-lg font-medium transition ${
                    statusFilter === status
                      ? "bg-blue-600 text-white shadow-md"
                      : "bg-white text-gray-700 border border-gray-200 hover:border-blue-500"
                  }`}
                >
                  {t(`filters.${status}`)}
                </button>
              ))}
            </div>
          </CardContent>
        </Card>

        {/* Orders List */}
        <div className="space-y-4">
          {!filteredOrders || filteredOrders.length === 0 ? (
            <div className="text-center py-16">
              <ShoppingCart className="h-16 w-16 text-gray-300 mx-auto mb-4" />
              <p className="text-gray-600 text-lg">{t("empty")}</p>
            </div>
          ) : (
            filteredOrders.map((order) => (
              <Card key={order._id} className="border-0 shadow-sm hover:shadow-md transition">
                <CardContent className="p-6">
                  <div className="grid grid-cols-1 lg:grid-cols-4 gap-6">
                    {/* Order Info */}
                    <div className="space-y-4">
                      <div>
                        <p className="text-xs text-gray-600 mb-1">{t("labels.orderId")}</p>
                        <p className="text-sm font-semibold text-gray-900">{order._id.slice(-8)}</p>
                      </div>
                      <div>
                        <p className="text-xs text-gray-600 mb-1">{t("labels.createdAt")}</p>
                        <p className="text-sm font-semibold text-gray-900">
                          {new Date(order.createdAt).toLocaleDateString(locale)}
                        </p>
                      </div>
                    </div>

                    {/* Seller/Farmer Info */}
                    <div className="space-y-4">
                      <div>
                        <div className="flex items-center gap-2 mb-2">
                          <User className="h-4 w-4 text-blue-600" />
                          <p className="text-xs text-gray-600">{t("labels.seller")}</p>
                        </div>
                        <p className="text-sm font-semibold text-gray-900">
                          {order.items?.[0]?.sellerInfo?.seller?.farmerName || "N/A"}
                        </p>
                        <p className="text-xs text-gray-600 mt-1">
                          {order.items?.[0]?.sellerInfo?.address?.village || order.items?.[0]?.sellerInfo?.address?.district || "N/A"}
                        </p>
                      </div>
                    </div>

                    {/* Delivery & Amount */}
                    <div className="space-y-4">
                      <div>
                        <div className="flex items-center gap-2 mb-2">
                          <Truck className="h-4 w-4 text-amber-600" />
                          <p className="text-xs text-gray-600">{t("labels.delivery")}</p>
                        </div>
                        <p className="text-sm font-semibold text-gray-900">
                          {order.deliveryMode === "PICKUPBYBUYER" ? "Pickup" : "Delivery"}
                        </p>
                      </div>
                      <div>
                        <div className="flex items-center gap-2 mb-2">
                          <DollarSign className="h-4 w-4 text-blue-600" />
                          <p className="text-xs text-gray-600">{t("labels.total")}</p>
                        </div>
                        <p className="text-lg font-bold text-blue-600">
                          ₹{order.totalAmount.toLocaleString()}
                        </p>
                      </div>
                    </div>

                    {/* Status & Action */}
                    <div className="space-y-4 flex flex-col justify-between">
                      <div>
                        <p className="text-xs text-gray-600 mb-2">{t("labels.status")}</p>
                        <Badge
                          className={`${
                            statusColors[order.status] ? statusColors[order.status].bg : "bg-gray-100"
                          } ${
                            statusColors[order.status]
                              ? statusColors[order.status].text
                              : "text-gray-800"
                          } flex items-center gap-1 w-fit`}
                        >
                          {statusColors[order.status]?.icon}
                          {t(`status.${order.status}`)}
                        </Badge>
                      </div>
                      <Link href={`/profile/buyer/orders/${order._id}?id=${order._id}`}>
                        <Button
                          variant="outline"
                          size="sm"
                          className="w-full border-blue-200 hover:bg-blue-50 text-blue-600"
                        >
                          {t("actions.view")} →
                        </Button>
                      </Link>
                    </div>
                  </div>

                  {/* Items Preview */}
                  <div className="mt-6 pt-6 border-t border-gray-100">
                    <p className="text-xs text-gray-600 mb-3">{t("labels.items")}</p>
                    <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-3">
                      {order.items?.map((item) => (
                        <div
                          key={item.prodId}
                          className="bg-gray-50 rounded-lg p-3 text-sm"
                        >
                          <p className="font-semibold text-gray-900 line-clamp-1">
                            {item.title?.[locale] || item.title?.en}
                          </p>
                          <p className="text-xs text-gray-600 mt-1">
                            {item.quantity} {item.unit} @ ₹{item.price}
                          </p>
                        </div>
                      ))}
                    </div>
                  </div>
                </CardContent>
              </Card>
            ))
          )}
        </div>

        {/* Pagination */}
        {data?.orderdata && data.orderdata.length > 0 && (
          <div className="p-6">
            <Paginations
              page={page}
              onPageChange={setPage}
              hasNext={!!data?.pagination?.hasNext}
            />
          </div>
        )}
      </div>
    </main>
  );
}
