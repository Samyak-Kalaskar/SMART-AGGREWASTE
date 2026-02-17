"use client";

import { useEffect, useState } from "react";
import { useLocale, useTranslations } from "next-intl";
import { useRouter } from "next/navigation";
import { useDispatch, useSelector } from "react-redux";
import type { RootState } from "@/redux/store";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { Badge } from "@/components/ui/badge";
import {
  ShoppingCart,
  MapPin,
  Truck,
  DollarSign,
  X,
  Loader2,
  CheckCircle,
  AlertCircle,
  Phone,
} from "lucide-react";
import { useCreateOrderMutation } from "@/redux/api/orderApi";
import { clearCart } from "@/redux/features/cartSlice";
import { useUser } from "@clerk/nextjs";
import Link from "next/link";

interface AddressForm {
  houseBuildingName: string;
  roadarealandmarkName: string;
  state: string;
  district: string;
  taluka: string;
  village: string;
}

type DeliveryMode = "PICKUPBYBUYER" | "DELIVERYBYFARMER";

export default function Checkout() {
  const locale = useLocale() as "en" | "hi" | "mr";
  const t = useTranslations("checkout");
  const router = useRouter();
  const dispatch = useDispatch();
  const { user, isLoaded } = useUser();

  // Redux cart state
  const cartItems = useSelector((state: RootState) => state.cart.cart);
  const cartTotal = useSelector((state: RootState) => {
    return state.cart.cart.reduce((sum, item) => sum + item.price * item.quantity, 0);
  });
  const [deliveryMode, setDeliveryMode] = useState<DeliveryMode>("DELIVERYBYFARMER");
  const [address, setAddress] = useState<AddressForm>({
    houseBuildingName: "",
    roadarealandmarkName: "",
    state: "",
    district: "",
    taluka: "",
    village: "",
  });

  const [phone, setPhone] = useState("");
  const [isProcessing, setIsProcessing] = useState(false);
  const [orderSuccess, setOrderSuccess] = useState(false);
  const [paymentMethod, setPaymentMethod] = useState<"UPI" | "CASH">("UPI");

  // RTK Query mutation
  const [createOrder] = useCreateOrderMutation();

  // Redirect if no items
  useEffect(() => {
    if (isLoaded && (!cartItems || cartItems.length === 0)) {
      router.push("/marketplace");
    }
  }, [cartItems, isLoaded, router]);

  // Calculate totals
  const subtotal = cartItems?.reduce((sum, item) => sum + item.price * item.quantity, 0) || 0;
  const deliveryFee = deliveryMode === "DELIVERYBYFARMER" ? 50 : 0;
  const total = subtotal + deliveryFee;

  const handleAddressChange = (field: keyof AddressForm, value: string) => {
    setAddress((prev) => ({ ...prev, [field]: value }));
  };

  const validateForm = (): boolean => {
    if (!phone || phone.length < 10) {
      alert(t("errors.phoneRequired"));
      return false;
    }
    if (!address.houseBuildingName || !address.village || !address.district) {
      alert(t("errors.addressRequired"));
      return false;
    }
    return true;
  };

  const handleCheckout = async () => {
    if (!validateForm() || !user?.id) return;

    setIsProcessing(true);
    try {
      // Get farmerId from first item
      const farmerId = cartItems?.[0]?.sellerInfo?.seller?.farmerId || "";
      
      // Backend expects wrapped in data array
      const orderPayload = {
        data: [
          {
            buyerId: user.id,
            farmerId,
            items: cartItems,
            deliveryMode,
            paymentMethod,
            totalAmount: total,
            buyerInfo: {
              buyerName: user.fullName || "Buyer",
              buyerMobile: phone,
              address,
            },
          }
        ]
      };

      const response = await createOrder(orderPayload).unwrap();
      
      setOrderSuccess(true);
      dispatch(clearCart());

      // Redirect to order confirmation after 2 seconds
      setTimeout(() => {
        router.push(`/profile/buyer/my-purchases?orderId=${response.orders?.[0]?._id}`);
      }, 2000);
    } catch (error: any) {
      console.error("Order error:", error);
      alert(t("errors.orderFailed") + ": " + (error?.data?.message || error?.message || "Unknown error"));
      setIsProcessing(false);
    }
  };

  if (!isLoaded) {
    return (
      <div className="flex justify-center items-center h-screen">
        <Loader2 className="h-8 w-8 animate-spin text-blue-600" />
      </div>
    );
  }

  if (orderSuccess) {
    return (
      <main className="min-h-screen bg-gradient-to-br from-blue-50 via-white to-cyan-50 p-4 md:p-6 flex items-center justify-center">
        <Card className="max-w-md border-0 shadow-lg">
          <CardContent className="p-8 text-center space-y-4">
            <CheckCircle className="h-16 w-16 text-green-500 mx-auto" />
            <h2 className="text-2xl font-bold text-gray-900">{t("success.title")}</h2>
            <p className="text-gray-600">{t("success.message")}</p>
            <p className="text-sm text-gray-500">{t("success.redirecting")}</p>
          </CardContent>
        </Card>
      </main>
    );
  }

  return (
    <main className="min-h-screen bg-gradient-to-br from-blue-50 via-white to-cyan-50 p-4 md:p-6">
      <div className="max-w-6xl mx-auto">
        {/* Header */}
        <div className="mb-8">
          <h1 className="text-4xl font-bold text-gray-900 mb-2">{t("title")}</h1>
          <p className="text-gray-600">{t("subtitle")}</p>
        </div>

        <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
          {/* Order Items */}
          <div className="lg:col-span-2 space-y-4">
            {/* Items Summary */}
            <Card className="border-0 shadow-sm">
              <CardHeader>
                <CardTitle className="flex items-center gap-2">
                  <ShoppingCart className="h-5 w-5 text-blue-600" />
                  {t("items.title")}
                </CardTitle>
              </CardHeader>
              <CardContent className="space-y-4">
                {cartItems?.map((item) => (
                  <div
                    key={item.prodId}
                    className="flex gap-4 pb-4 border-b last:border-b-0 last:pb-0"
                  >
                    {item.image && (
                      <img
                        src={item.image}
                        alt={item.title?.[locale] || item.title?.en}
                        className="h-20 w-20 object-cover rounded-lg"
                      />
                    )}
                    <div className="flex-1">
                      <p className="font-semibold text-gray-900">
                        {item.title?.[locale] || item.title?.en}
                      </p>
                      <p className="text-sm text-gray-600 mt-1">
                        {item.quantity} {item.unit} × ₹{item.price}
                      </p>
                      <p className="text-sm font-semibold text-blue-600 mt-2">
                        ₹{(item.price * item.quantity).toLocaleString()}
                      </p>
                    </div>
                  </div>
                ))}
              </CardContent>
            </Card>

            {/* Delivery Options */}
            <Card className="border-0 shadow-sm">
              <CardHeader>
                <CardTitle className="flex items-center gap-2">
                  <Truck className="h-5 w-5 text-amber-600" />
                  {t("delivery.title")}
                </CardTitle>
              </CardHeader>
              <CardContent className="space-y-3">
                <label className="flex items-center gap-3 p-4 border-2 rounded-lg cursor-pointer border-blue-500 bg-blue-50">
                  <input
                    type="radio"
                    value="DELIVERYBYFARMER"
                    checked={deliveryMode === "DELIVERYBYFARMER"}
                    onChange={(e) => setDeliveryMode(e.target.value as DeliveryMode)}
                    className="w-4 h-4"
                  />
                  <div className="flex-1">
                    <p className="font-semibold text-gray-900">{t("delivery.farmerDelivery")}</p>
                    <p className="text-sm text-gray-600">{t("delivery.farmerDescription")}</p>
                  </div>
                  <Badge className="bg-amber-100 text-amber-800">+₹50</Badge>
                </label>

                <label className="flex items-center gap-3 p-4 border-2 rounded-lg cursor-pointer border-gray-200">
                  <input
                    type="radio"
                    value="PICKUPBYBUYER"
                    checked={deliveryMode === "PICKUPBYBUYER"}
                    onChange={(e) => setDeliveryMode(e.target.value as DeliveryMode)}
                    className="w-4 h-4"
                  />
                  <div className="flex-1">
                    <p className="font-semibold text-gray-900">{t("delivery.buyerPickup")}</p>
                    <p className="text-sm text-gray-600">{t("delivery.buyerDescription")}</p>
                  </div>
                  <Badge className="bg-green-100 text-green-800">{t("delivery.free")}</Badge>
                </label>
              </CardContent>
            </Card>

            {/* Delivery Address */}
            <Card className="border-0 shadow-sm">
              <CardHeader>
                <CardTitle className="flex items-center gap-2">
                  <MapPin className="h-5 w-5 text-green-600" />
                  {t("address.title")}
                </CardTitle>
              </CardHeader>
              <CardContent className="space-y-4">
                <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                  <div>
                    <label className="block text-sm font-medium text-gray-700 mb-1">
                      {t("address.houseName")}
                    </label>
                    <Input
                      value={address.houseBuildingName}
                      onChange={(e) => handleAddressChange("houseBuildingName", e.target.value)}
                      placeholder={t("address.houseNamePlaceholder")}
                      className="border-gray-200 focus:border-blue-500"
                    />
                  </div>
                  <div>
                    <label className="block text-sm font-medium text-gray-700 mb-1">
                      {t("address.road")}
                    </label>
                    <Input
                      value={address.roadarealandmarkName}
                      onChange={(e) => handleAddressChange("roadarealandmarkName", e.target.value)}
                      placeholder={t("address.roadPlaceholder")}
                      className="border-gray-200 focus:border-blue-500"
                    />
                  </div>
                </div>

                <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                  <div>
                    <label className="block text-sm font-medium text-gray-700 mb-1">
                      {t("address.village")}
                    </label>
                    <Input
                      value={address.village}
                      onChange={(e) => handleAddressChange("village", e.target.value)}
                      placeholder={t("address.villagePlaceholder")}
                      className="border-gray-200 focus:border-blue-500"
                    />
                  </div>
                  <div>
                    <label className="block text-sm font-medium text-gray-700 mb-1">
                      {t("address.taluka")}
                    </label>
                    <Input
                      value={address.taluka}
                      onChange={(e) => handleAddressChange("taluka", e.target.value)}
                      placeholder={t("address.talukaPlaceholder")}
                      className="border-gray-200 focus:border-blue-500"
                    />
                  </div>
                </div>

                <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                  <div>
                    <label className="block text-sm font-medium text-gray-700 mb-1">
                      {t("address.district")}
                    </label>
                    <Input
                      value={address.district}
                      onChange={(e) => handleAddressChange("district", e.target.value)}
                      placeholder={t("address.districtPlaceholder")}
                      className="border-gray-200 focus:border-blue-500"
                    />
                  </div>
                  <div>
                    <label className="block text-sm font-medium text-gray-700 mb-1">
                      {t("address.state")}
                    </label>
                    <Input
                      value={address.state}
                      onChange={(e) => handleAddressChange("state", e.target.value)}
                      placeholder={t("address.statePlaceholder")}
                      className="border-gray-200 focus:border-blue-500"
                    />
                  </div>
                </div>

                {/* Phone */}
                <div>
                  <label className="block text-sm font-medium text-gray-700 mb-1">
                    {t("address.phone")}
                  </label>
                  <div className="flex gap-2">
                    <span className="flex items-center px-3 bg-gray-100 rounded-lg border border-gray-200 text-sm text-gray-600 font-medium">
                      +91
                    </span>
                    <Input
                      value={phone}
                      onChange={(e) => setPhone(e.target.value.slice(0, 10))}
                      placeholder={t("address.phonePlaceholder")}
                      maxLength={10}
                      className="flex-1 border-gray-200 focus:border-blue-500"
                    />
                  </div>
                </div>
              </CardContent>
            </Card>
          </div>

          {/* Order Summary Sidebar */}
          <div>
            <Card className="border-0 shadow-sm sticky top-4">
              <CardHeader>
                <CardTitle className="flex items-center gap-2">
                  <DollarSign className="h-5 w-5 text-green-600" />
                  {t("summary.title")}
                </CardTitle>
              </CardHeader>
              <CardContent className="space-y-4">
                {/* Breakdown */}
                <div className="space-y-2 pb-4 border-b">
                  <div className="flex justify-between text-sm">
                    <span className="text-gray-600">{t("summary.subtotal")}</span>
                    <span className="font-medium text-gray-900">₹{subtotal.toLocaleString()}</span>
                  </div>
                  <div className="flex justify-between text-sm">
                    <span className="text-gray-600">{t("summary.delivery")}</span>
                    <span className="font-medium text-gray-900">
                      {deliveryFee === 0 ? t("summary.free") : `₹${deliveryFee}`}
                    </span>
                  </div>
                  {/* Tax */}
                  <div className="flex justify-between text-sm">
                    <span className="text-gray-600">{t("summary.tax")}</span>
                    <span className="font-medium text-gray-900">₹0</span>
                  </div>
                </div>

                {/* Total */}
                <div className="flex justify-between items-center py-4 bg-blue-50 px-4 rounded-lg">
                  <span className="font-semibold text-gray-900">{t("summary.total")}</span>
                  <span className="text-2xl font-bold text-blue-600">₹{total.toLocaleString()}</span>
                </div>

                {/* Items Count */}
                <div className="bg-gray-50 p-3 rounded-lg">
                  <p className="text-sm text-gray-600">
                    {t("summary.items")}: <span className="font-semibold">{cartItems?.length}</span>
                  </p>
                </div>

                {/* Payment Method */}
                <div className="p-3 bg-white rounded-lg border border-gray-200">
                  <p className="text-sm font-medium text-gray-700 mb-2">Payment Method</p>
                  <label className="flex items-center gap-3 p-2 rounded-lg cursor-pointer">
                    <input
                      type="radio"
                      name="paymentMethod"
                      value="UPI"
                      checked={paymentMethod === "UPI"}
                      onChange={() => setPaymentMethod("UPI")}
                      className="w-4 h-4"
                    />
                    <div className="flex-1 text-sm">
                      <p className="font-semibold">UPI</p>
                      <p className="text-xs text-gray-500">Pay using UPI (scan/collect)</p>
                    </div>
                  </label>
                  <label className="flex items-center gap-3 p-2 rounded-lg cursor-pointer">
                    <input
                      type="radio"
                      name="paymentMethod"
                      value="CASH"
                      checked={paymentMethod === "CASH"}
                      onChange={() => setPaymentMethod("CASH")}
                      className="w-4 h-4"
                    />
                    <div className="flex-1 text-sm">
                      <p className="font-semibold">Cash on Delivery</p>
                      <p className="text-xs text-gray-500">Pay in cash when the order is delivered</p>
                    </div>
                  </label>
                </div>

                {/* Checkout Button */}
                <Button
                  onClick={handleCheckout}
                  disabled={isProcessing || !address.village || !phone}
                  className="w-full h-12 bg-blue-600 hover:bg-blue-700 text-white font-semibold rounded-lg"
                >
                  {isProcessing ? (
                    <>
                      <Loader2 className="h-4 w-4 animate-spin mr-2" />
                      {t("button.processing")}
                    </>
                  ) : (
                    t("button.placeOrder")
                  )}
                </Button>

                {/* Continue Shopping */}
                <Link href="/marketplace">
                  <Button
                    variant="outline"
                    className="w-full h-12 border-gray-200 text-gray-700 font-semibold hover:bg-gray-50"
                  >
                    {t("button.continueShopping")}
                  </Button>
                </Link>

                {/* Info Box */}
                <div className="bg-amber-50 border border-amber-200 rounded-lg p-3">
                  <p className="text-xs text-amber-800 flex gap-2">
                    <AlertCircle className="h-4 w-4 flex-shrink-0 mt-0.5" />
                    <span>{t("info.securePayment")}</span>
                  </p>
                </div>
              </CardContent>
            </Card>
          </div>
        </div>
      </div>
    </main>
  );
}
