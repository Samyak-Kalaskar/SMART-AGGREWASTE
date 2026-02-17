"use client";

import { useLocale, useTranslations } from "next-intl";
import Link from "next/link";
import Image from "next/image";
import { useSearchParams } from "next/navigation";
import { useRouter } from "@/i18n/navigation";
import { useUser } from "@clerk/nextjs";
import {
  Card,
  CardContent,
  CardHeader,
  CardTitle,
} from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import {
  ArrowLeft,
  MapPin,
  User,
  Phone,
  Mail,
  BadgeCheck,
  Clock,
  Loader2,
  AlertCircle,
  Truck,
  DollarSign,
  Package,
  Calendar,
  CheckCircle,
} from "lucide-react";
import { useGetOrdersByBuyerQuery, useGetOrdersByFarmerQuery, useViewOrderQuery, useCancelOrderMutation, useConfirmOrderMutation, useConfirmDeliveryMutation, useSetOutForDeliveryMutation } from "@/redux/api/orderApi";
import { toast } from "sonner";
import { Order } from "@/components/types/order";

const statusColors: Record<
  string,
  { bg: string; text: string; icon: React.ReactNode }
> = {
  pending: {
    bg: "bg-amber-100",
    text: "text-amber-800",
    icon: <Clock className="h-5 w-5" />,
  },
  confirmed: {
    bg: "bg-blue-100",
    text: "text-blue-800",
    icon: <BadgeCheck className="h-5 w-5" />,
  },
  cancelled: {
    bg: "bg-red-100",
    text: "text-red-800",
    icon: <AlertCircle className="h-5 w-5" />,
  },
};

export default function ViewOrder() {
  const locale = useLocale() as "en" | "hi" | "mr";
  const t = useTranslations("profile.order.ViewOrder");
  const searchParams = useSearchParams();
  const router = useRouter();
  const { user, isLoaded } = useUser();

  const orderId = searchParams.get("id");
  const role = user?.unsafeMetadata?.role || "buyer";

  const { data: order, isFetching, isError } = useViewOrderQuery(
    orderId || "",
    {
      skip: !orderId || !isLoaded,
    }
  );

  const [cancelOrder, { isLoading: isCancelling }] = useCancelOrderMutation();
  const [confirmOrder, { isLoading: isConfirming }] = useConfirmOrderMutation();
  const [setOutForDelivery, { isLoading: isSettingOutForDelivery }] = useSetOutForDeliveryMutation();
  const [confirmDelivery, { isLoading: isConfirmingDelivery }] = useConfirmDeliveryMutation();

  const handleConfirm = async () => {
    if (!order) return;
    const ok = window.confirm("Are you sure you want to confirm this order?");
    if (!ok) return;

    try {
      await confirmOrder(order._id).unwrap();
      toast.success("Order confirmed successfully");
      setTimeout(() => {
        window.location.reload();
      }, 600);
    } catch (err) {
      console.error("Confirm error:", err);
      toast.error("Failed to confirm order");
    }
  };

  const handleSetOutForDelivery = async () => {
    if (!order) return;
    const ok = window.confirm("Mark this order as out for delivery?");
    if (!ok) return;

    try {
      await setOutForDelivery(order._id).unwrap();
      toast.success("Order marked as out for delivery");
      setTimeout(() => {
        window.location.reload();
      }, 600);
    } catch (err) {
      console.error("Out for delivery error:", err);
      toast.error("Failed to update order status");
    }
  };

  const handleConfirmDelivery = async () => {
    if (!order) return;
    const message = order.deliveryMode === "PICKUPBYBUYER" 
      ? "Confirm that you have picked up the order?" 
      : "Confirm that the order has been delivered?";
    
    const ok = window.confirm(message);
    if (!ok) return;

    try {
      await confirmDelivery(order._id).unwrap();
      toast.success("Order marked as delivered successfully");
      setTimeout(() => {
        window.location.reload();
      }, 600);
    } catch (err) {
      console.error("Delivery confirmation error:", err);
      toast.error("Failed to confirm delivery");
    }
  };

  const handleCancel = async () => {
    if (!order) return;
    const ok = window.confirm("Are you sure you want to cancel this order?");
    if (!ok) return;

    try {
      await cancelOrder(order._id).unwrap();
      toast.success("Order cancelled");
      // navigate back to appropriate list
      setTimeout(() => {
        if (role === "farmer") {
          router.push("/profile/farmer/orders");
        } else {
          router.push("/profile/buyer/orders");
        }
      }, 600);
    } catch (err) {
      console.error("Cancel error:", err);
      toast.error("Failed to cancel order");
    }
  };

  if (!isLoaded || isFetching) {
    return (
      <div className="flex justify-center items-center min-h-screen">
        <Loader2 className="h-8 w-8 animate-spin text-blue-600" />
      </div>
    );
  }

  if (isError || !order) {
    return (
      <main className="min-h-screen bg-gradient-to-br from-blue-50 via-white to-cyan-50 p-4 md:p-6">
        <div className="max-w-6xl mx-auto">
          <Link href={role === "farmer" ? "/profile/farmer/my-orders" : "/profile/buyer/my-purchases"}>
            <Button variant="ghost" className="mb-6">
              <ArrowLeft className="h-4 w-4 mr-2" />
              {t("actions.back")}
            </Button>
          </Link>
          <div className="text-center py-16">
            <AlertCircle className="h-16 w-16 text-gray-300 mx-auto mb-4" />
            <p className="text-gray-600 text-lg">{t("notFound")}</p>
          </div>
        </div>
      </main>
    );
  }

  const itemTotal = order.items.reduce(
    (sum, item) => sum + item.price * item.quantity,
    0
  );
  const deliveryFee = order.deliveryMode === "DELIVERYBYFARMER" ? 50 : 0;
  const finalTotal = itemTotal + deliveryFee;

  return (
    <main
      className={`min-h-screen p-4 md:p-6 ${
        role === "farmer"
          ? "bg-gradient-to-br from-green-50 via-white to-emerald-50"
          : "bg-gradient-to-br from-blue-50 via-white to-cyan-50"
      }`}
    >
      <div className="max-w-6xl mx-auto space-y-6">
        {/* Header & Back Button */}
        <div className="flex justify-between items-center">
          <Link href={role === "farmer" ? "/profile/farmer/my-orders" : "/profile/buyer/my-purchases"}>
            <Button variant="ghost" className="hover:bg-white/60 -ml-2">
              <ArrowLeft className="h-4 w-4 mr-2" />
              {t("actions.back")}
            </Button>
          </Link>
          <div className="text-right flex items-center gap-3 flex-wrap justify-end">
            <Badge
              className={`${statusColors[order.status].bg} ${
                statusColors[order.status].text
              } flex items-center gap-1 w-fit ml-auto`}
            >
              {statusColors[order.status].icon}
              {t(`status.${order.status}`)}
            </Badge>
            
            {/* Farmer Actions */}
            {role === "farmer" && order.status === "confirmed" && !order.isOutForDelivery && (
              <Button
                className="bg-blue-600 hover:bg-blue-700 text-white"
                onClick={handleSetOutForDelivery}
                disabled={isSettingOutForDelivery}
              >
                {isSettingOutForDelivery ? (
                  <>
                    <Loader2 className="h-4 w-4 animate-spin mr-2" />
                    Updating...
                  </>
                ) : (
                  "Out for Delivery"
                )}
              </Button>
            )}

            {role === "farmer" && order.isOutForDelivery && !order.isDelivered && (
              <Button
                className="bg-green-600 hover:bg-green-700 text-white"
                onClick={handleConfirmDelivery}
                disabled={isConfirmingDelivery}
              >
                {isConfirmingDelivery ? (
                  <>
                    <Loader2 className="h-4 w-4 animate-spin mr-2" />
                    Completing...
                  </>
                ) : (
                  "Mark Delivered"
                )}
              </Button>
            )}

            {/* Buyer Actions */}
            {role === "buyer" && order.status === "confirmed" && order.deliveryMode === "PICKUPBYBUYER" && !order.isDelivered && (
              <Button
                className="bg-green-600 hover:bg-green-700 text-white"
                onClick={handleConfirmDelivery}
                disabled={isConfirmingDelivery}
              >
                {isConfirmingDelivery ? (
                  <>
                    <Loader2 className="h-4 w-4 animate-spin mr-2" />
                    Confirming...
                  </>
                ) : (
                  "Confirm Pickup"
                )}
              </Button>
            )}

            {role === "buyer" && order.isOutForDelivery && !order.isDelivered && (
              <Button
                className="bg-green-600 hover:bg-green-700 text-white"
                onClick={handleConfirmDelivery}
                disabled={isConfirmingDelivery}
              >
                {isConfirmingDelivery ? (
                  <>
                    <Loader2 className="h-4 w-4 animate-spin mr-2" />
                    Confirming...
                  </>
                ) : (
                  "Confirm Received"
                )}
              </Button>
            )}

            {/* Farmer Confirm Order */}
            {role === "farmer" && order.status === "pending" && (
              <Button
                className="bg-green-600 hover:bg-green-700 text-white"
                onClick={handleConfirm}
                disabled={isConfirming}
              >
                {isConfirming ? (
                  <>
                    <Loader2 className="h-4 w-4 animate-spin mr-2" />
                    Confirming...
                  </>
                ) : (
                  "Confirm Order"
                )}
              </Button>
            )}

            {/* Cancel Button */}
            {(role === "buyer" || role === "farmer") && order.status === "pending" && (
              <Button
                variant="outline"
                className="border-red-200 text-red-600"
                onClick={handleCancel}
                disabled={isCancelling}
              >
                {t("actions.cancel")}
              </Button>
            )}
          </div>
        </div>

        {/* Order Header Card */}
        <Card className="border-0 shadow-sm">
          <CardContent className="p-6">
            <div className="grid grid-cols-1 md:grid-cols-4 gap-6">
              {/* Order ID */}
              <div>
                <p className="text-xs text-gray-600 mb-2">{t("labels.orderId")}</p>
                <p className="text-lg font-bold text-gray-900">{order._id.slice(-12)}</p>
              </div>

              {/* Order Date */}
              <div>
                <div className="flex items-center gap-2 mb-2">
                  <Calendar className="h-4 w-4 text-blue-600" />
                  <p className="text-xs text-gray-600">{t("labels.orderDate")}</p>
                </div>
                <p className="text-sm font-semibold text-gray-900">
                  {new Date(order.createdAt).toLocaleDateString(locale, {
                    year: "numeric",
                    month: "long",
                    day: "numeric",
                  })}
                </p>
              </div>

              {/* Delivery Mode */}
              <div>
                <div className="flex items-center gap-2 mb-2">
                  <Truck className="h-4 w-4 text-amber-600" />
                  <p className="text-xs text-gray-600">{t("labels.delivery")}</p>
                </div>
                <p className="text-sm font-semibold text-gray-900">
                  {order.deliveryMode === "PICKUPBYBUYER" ? "Pickup" : "Delivery"}
                </p>
              </div>

              {/* Total Amount */}
              <div>
                <div className="flex items-center gap-2 mb-2">
                  <DollarSign className="h-4 w-4 text-green-600" />
                  <p className="text-xs text-gray-600">{t("labels.total")}</p>
                </div>
                <p className="text-2xl font-bold text-green-600">
                  ₹{order.totalAmount.toLocaleString()}
                </p>
              </div>
            </div>
          </CardContent>
        </Card>

        <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
          {/* Main Content */}
          <div className="lg:col-span-2 space-y-6">
            {/* Order Items */}
            <Card className="border-0 shadow-sm">
              <CardHeader className="border-b">
                <CardTitle className="flex items-center gap-2 text-lg">
                  <Package className="h-5 w-5 text-blue-600" />
                  {t("sections.orderItems")}
                </CardTitle>
              </CardHeader>
              <CardContent className="p-6">
                <div className="space-y-4">
                  {order.items.map((item, idx) => (
                    <div
                      key={idx}
                      className="flex gap-4 p-4 bg-gray-50 rounded-lg border border-gray-200 hover:border-blue-300 transition"
                    >
                      {/* Product Image */}
                      <div className="h-24 w-24 flex-shrink-0 rounded-lg overflow-hidden bg-white border border-gray-200">
                        {item.image ? (
                          <Image
                            src={item.image}
                            alt={item.title[locale]}
                            width={96}
                            height={96}
                            className="w-full h-full object-cover"
                          />
                        ) : (
                          <div className="w-full h-full flex items-center justify-center bg-gray-100">
                            <Package className="h-8 w-8 text-gray-300" />
                          </div>
                        )}
                      </div>

                      {/* Product Info */}
                      <div className="flex-1">
                        <h3 className="text-sm font-bold text-gray-900 mb-1">
                          {item.title[locale]}
                        </h3>
                        <div className="grid grid-cols-2 gap-2 text-xs text-gray-600 mb-2">
                          <div>
                            <span className="font-medium">Unit:</span> {item.unit}
                          </div>
                          <div>
                            <span className="font-medium">Moisture:</span>{" "}
                            {item.moisture}
                          </div>
                          <div>
                            <span className="font-medium">Type:</span>{" "}
                            {item.wasteType}
                          </div>
                          <div>
                            <span className="font-medium">Product:</span>{" "}
                            {item.wasteProduct}
                          </div>
                        </div>

                        {/* Quantity & Price */}
                        <div className="flex items-center justify-between">
                          <div className="text-sm">
                            <span className="text-gray-600">Qty: </span>
                            <span className="font-semibold text-gray-900">
                              {item.quantity}
                            </span>
                          </div>
                          <div className="text-right">
                            <p className="text-xs text-gray-600">
                              ₹{item.price}/{item.unit}
                            </p>
                            <p className="text-sm font-bold text-blue-600">
                              ₹{(item.price * item.quantity).toFixed(2)}
                            </p>
                          </div>
                        </div>
                      </div>
                    </div>
                  ))}
                </div>
              </CardContent>
            </Card>

            {/* Buyer Information */}
            <Card className="border-0 shadow-sm">
              <CardHeader className="border-b">
                <CardTitle className="flex items-center gap-2 text-lg">
                  <User className="h-5 w-5 text-blue-600" />
                  {t("sections.buyerInfo")}
                </CardTitle>
              </CardHeader>
              <CardContent className="p-6">
                <div className="space-y-4">
                  <div>
                    <p className="text-sm font-medium text-gray-600 mb-1">
                      {t("labels.buyerName")}
                    </p>
                    <p className="text-base font-semibold text-gray-900">
                      {order.buyerInfo.buyerName}
                    </p>
                  </div>

                  <div>
                    <p className="text-sm font-medium text-gray-600 mb-1">
                      {t("labels.phone")}
                    </p>
                    <a
                      href={`tel:${order.buyerInfo.buyerMobile}`}
                      className="text-base font-semibold text-blue-600 hover:underline"
                    >
                      {order.buyerInfo.buyerMobile}
                    </a>
                  </div>

                  <div>
                    <p className="text-sm font-medium text-gray-600 mb-2">
                      {t("labels.address")}
                    </p>
                    <div className="text-sm text-gray-700 bg-gray-50 p-3 rounded-lg">
                      <p>{order.buyerInfo.address.houseBuildingName},</p>
                      <p>{order.buyerInfo.address.roadarealandmarkName},</p>
                      <p>
                        {order.buyerInfo.address.village},{" "}
                        {order.buyerInfo.address.taluka},
                      </p>
                      <p>
                        {order.buyerInfo.address.district},{" "}
                        {order.buyerInfo.address.state}
                      </p>
                    </div>
                  </div>
                </div>
              </CardContent>
            </Card>
          </div>

          {/* Sidebar */}
          <div className="space-y-6">
            {/* Seller/Farmer Information */}
            {order.items[0]?.sellerInfo && (
              <Card className={`border-0 shadow-sm ${
                role === "farmer" ? "bg-green-50" : ""
              }`}>
                <CardHeader className="border-b">
                  <CardTitle className="flex items-center gap-2 text-lg">
                    <User className="h-5 w-5 text-green-600" />
                    {role === "farmer"
                      ? t("sections.yourInfo")
                      : t("sections.sellerInfo")}
                  </CardTitle>
                </CardHeader>
                <CardContent className="p-6 space-y-4">
                  <div>
                    <p className="text-sm font-medium text-gray-600 mb-1">
                      {t("labels.farmerName")}
                    </p>
                    <p className="text-base font-semibold text-gray-900">
                      {order.items[0].sellerInfo.seller.farmerName}
                    </p>
                  </div>

                  <div>
                    <p className="text-sm font-medium text-gray-600 mb-2">
                      {t("labels.location")}
                    </p>
                    <div className="flex items-start gap-2 text-sm text-gray-700 bg-white p-2 rounded border border-gray-200">
                      <MapPin className="h-4 w-4 text-amber-600 flex-shrink-0 mt-0.5" />
                      <div>
                        <p>{order.items[0].sellerInfo.address.village},</p>
                        <p>{order.items[0].sellerInfo.address.district}</p>
                      </div>
                    </div>
                  </div>
                </CardContent>
              </Card>
            )}

            {/* Order Summary */}
            <Card className="border-0 shadow-sm">
              <CardHeader className="border-b">
                <CardTitle className="text-lg">
                  {t("sections.orderSummary")}
                </CardTitle>
              </CardHeader>
              <CardContent className="p-6 space-y-3">
                <div className="flex justify-between text-sm">
                  <span className="text-gray-600">{t("labels.itemsTotal")}</span>
                  <span className="font-medium text-gray-900">
                    ₹{itemTotal.toFixed(2)}
                  </span>
                </div>

                {order.deliveryMode === "DELIVERYBYFARMER" && (
                  <div className="flex justify-between text-sm border-t border-b py-2">
                    <span className="text-gray-600">
                      {t("labels.deliveryFee")}
                    </span>
                    <span className="font-medium text-gray-900">₹50</span>
                  </div>
                )}

                <div className="flex justify-between text-base font-bold border-t pt-3">
                  <span className="text-gray-900">{t("labels.finalTotal")}</span>
                  <span className="text-green-600">₹{finalTotal.toFixed(2)}</span>
                </div>

                <div className="mt-4 pt-3 border-t">
                  <p className="text-xs text-gray-600 mb-2">
                    {t("labels.paymentStatus")}
                  </p>
                  <Badge
                    className={`w-full justify-center py-1 text-xs font-medium ${
                      order.hasPayment
                        ? "bg-green-100 text-green-800"
                        : "bg-gray-100 text-gray-800"
                    }`}
                  >
                    {order.hasPayment ? "Paid" : "Pending"}
                  </Badge>
                </div>
                <div className="mt-3">
                  <p className="text-xs text-gray-600 mb-2">Payment Method</p>
                  <div className="text-sm font-medium text-gray-900">
                    {order.paymentMethod || "CASH"}
                  </div>
                </div>
              </CardContent>
            </Card>

            {/* Delivery Status Timeline */}
            <Card className="border-0 shadow-sm">
              <CardHeader className="border-b">
                <CardTitle className="text-lg">
                  {t("sections.deliveryStatus")}
                </CardTitle>
              </CardHeader>
              <CardContent className="p-6">
                <div className="space-y-3">
                  {/* Order Placed */}
                  <div className="flex gap-4">
                    <div className="flex flex-col items-center">
                      <div className="h-8 w-8 rounded-full flex items-center justify-center bg-green-100">
                        <CheckCircle className="h-5 w-5 text-green-600" />
                      </div>
                      {order.status !== "cancelled" && (
                        <div className="w-1 h-12 bg-green-300 my-1" />
                      )}
                    </div>
                    <div>
                      <p className="text-sm font-semibold text-gray-900">
                        {t("timeline.orderPlaced")}
                      </p>
                      <p className="text-xs text-gray-600">
                        {new Date(order.createdAt).toLocaleDateString(locale)}
                      </p>
                    </div>
                  </div>

                  {/* Order Confirmed */}
                  {order.status !== "cancelled" && (
                    <div className="flex gap-4">
                      <div className="flex flex-col items-center">
                        <div className={`h-8 w-8 rounded-full flex items-center justify-center ${
                          order.status === "confirmed" ? "bg-green-100" : "bg-gray-100"
                        }`}>
                          <CheckCircle className={`h-5 w-5 ${
                            order.status === "confirmed" ? "text-green-600" : "text-gray-400"
                          }`} />
                        </div>
                        {order.isOutForDelivery && (
                          <div className="w-1 h-12 bg-blue-300 my-1" />
                        )}
                      </div>
                      <div>
                        <p className="text-sm font-semibold text-gray-900">
                          {t("timeline.orderConfirmed")}
                        </p>
                        <p className="text-xs text-gray-600">
                          {order.status === "confirmed" ? "Confirmed by farmer" : "Pending confirmation"}
                        </p>
                      </div>
                    </div>
                  )}

                  {/* Out for Delivery */}
                  {order.isOutForDelivery && (
                    <div className="flex gap-4">
                      <div className="flex flex-col items-center">
                        <div className="h-8 w-8 rounded-full flex items-center justify-center bg-blue-100">
                          <Truck className="h-5 w-5 text-blue-600" />
                        </div>
                        {order.isDelivered && (
                          <div className="w-1 h-12 bg-green-300 my-1" />
                        )}
                      </div>
                      <div>
                        <p className="text-sm font-semibold text-gray-900">
                          {t("timeline.outForDelivery")}
                        </p>
                        <p className="text-xs text-gray-600">In progress...</p>
                      </div>
                    </div>
                  )}

                  {/* Delivered */}
                  {order.isDelivered && (
                    <div className="flex gap-4">
                      <div className="flex flex-col items-center">
                        <div className="h-8 w-8 rounded-full flex items-center justify-center bg-green-100">
                          <CheckCircle className="h-5 w-5 text-green-600" />
                        </div>
                      </div>
                      <div>
                        <p className="text-sm font-semibold text-gray-900">
                          {t("timeline.delivered")}
                        </p>
                        <p className="text-xs text-gray-600">
                          Order completed successfully
                        </p>
                      </div>
                    </div>
                  )}

                  {/* Cancelled */}
                  {order.status === "cancelled" && (
                    <div className="flex gap-4">
                      <div className="flex flex-col items-center">
                        <div className="h-8 w-8 rounded-full flex items-center justify-center bg-red-100">
                          <AlertCircle className="h-5 w-5 text-red-600" />
                        </div>
                      </div>
                      <div>
                        <p className="text-sm font-semibold text-gray-900">
                          {t("timeline.cancelled")}
                        </p>
                        <p className="text-xs text-gray-600">This order has been cancelled</p>
                      </div>
                    </div>
                  )}
                </div>
              </CardContent>
            </Card>
          </div>
        </div>
      </div>
    </main>
  );
}
