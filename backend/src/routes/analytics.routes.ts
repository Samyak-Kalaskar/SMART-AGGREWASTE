import { Router } from "express";
import { asyncHandler } from "../utils/asyncHandler";
import {
  getFarmerAnalytics,
  getBuyerAnalytics,
} from "../controllers/analytics.controller";

const router = Router();

// Farmer analytics endpoint
router.get("/farmer/:farmerId", asyncHandler(getFarmerAnalytics));

// Buyer analytics endpoint
router.get("/buyer/:buyerId", asyncHandler(getBuyerAnalytics));

export default router;
