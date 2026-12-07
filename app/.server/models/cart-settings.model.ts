import mongoose, { type Document, type Model, Schema } from "mongoose";

export type CartTierType = "amount" | "items";
export type CartDiscountType = "percentage" | "fixed_amount" | "free_shipping" | "none";

export interface ICartTier {
  threshold: number;
  type: CartTierType;
  discountType: CartDiscountType;
  discountValue: number;
  label: string;
  belowMessage: string;
  reachedMessage: string;
}

export type RecommendationMode = "auto" | "manual" | "collection";

export interface IManualProduct {
  shopifyProductId: string;
  title: string;
  handle: string;
  imageUrl: string;
  price: number;
  compareAtPrice?: number;
  variantId: string;
  /** Manual-mode only — each product gets its own badge, unlike collection
      mode where recommendationsCollectionBadgeText applies to all of them. */
  badgeText?: string;
  /** "free" replaces the price row with "FREE" on the storefront card,
      without changing the stored price used at checkout. */
  priceDisplay?: "price" | "free";
}

/** One trigger product with its own quantity threshold — "products" mode
    lets each product in the list require a different quantity. */
export interface ITriggerProduct {
  shopifyProductId: string;
  title: string;
  handle: string;
  imageUrl: string;
  minQuantity: number;
}

/**
 * A trigger-based recommendation override — when the trigger condition is
 * met, the recommendation section shows recommendedProducts instead of the
 * normal auto/manual/collection list. Adding any OTHER product to the cart
 * never changes recommendations; only this offer's own trigger does.
 *
 * Two trigger types: "products" checks each listed product against its own
 * minQuantity (any one meeting its threshold fires the offer). "collection"
 * checks every product in the chosen collection against one shared
 * threshold — any single product from that collection reaching it fires
 * the offer.
 */
export interface IOfferRule {
  id: string;
  triggerType: "products" | "collection";
  triggerProducts: ITriggerProduct[];
  triggerCollectionId: string;
  triggerCollectionHandle: string;
  triggerCollectionTitle: string;
  triggerCollectionMinQuantity: number;
  /** Hides the tiered progress bar/card while this offer's recommendations
      are the ones showing — independent of the global showProgressBar
      setting, which still governs every other state. */
  hideProgressBarWhenActive: boolean;
  recommendedProducts: IManualProduct[];
}

/**
 * A merchant-facing "Cart Drawer Offer" — mirrors the same offer the
 * merchant already created as a real discount elsewhere (Shopify Discounts
 * or a platform like Shiprocket) so it's visible AND applied consistently
 * inside the cart drawer, not just at checkout.
 *
 * Only "amountOffProducts", "buyXGetY", "freebie" and "bankOffer" have
 * real logic here — "amountOffCart"/"tiered" are already covered by the
 * Progress Tiers section above, "bundle" by Bundle Genie, and "upselling"
 * by the Steal Deals section, so those four types just link back to their
 * existing dedicated settings instead of a second, conflicting system.
 */
export type CartOfferType =
  | "amountOffProducts"
  | "amountOffCart"
  | "tiered"
  | "buyXGetY"
  | "bundle"
  | "upselling"
  | "bankOffer"
  | "freebie";

export interface ICartOffer {
  id: string;
  enabled: boolean;
  type: CartOfferType;
  /** Shown as the offer's badge/heading in the cart drawer. */
  title: string;

  // amountOffProducts — % or fixed amount off specific products/collection.
  discountValueType: "percentage" | "fixed_amount";
  discountValue: number;
  targetProducts: ITriggerProduct[];
  targetCollectionId: string;
  targetCollectionHandle: string;
  targetCollectionTitle: string;

  // buyXGetY — buy N of these (products or a collection), get M of the
  // reward products free/discounted. Same trigger shape as IOfferRule.
  buyProducts: ITriggerProduct[];
  buyCollectionId: string;
  buyCollectionHandle: string;
  buyCollectionTitle: string;
  buyQuantity: number;
  getProducts: IManualProduct[];
  getQuantity: number;
  getDiscountType: "free" | "percentage" | "fixed_amount";
  getDiscountValue: number;

  // freebie — a free gift once the cart reaches a spend threshold. Shown as
  // a recommendation the customer adds themselves (this app can't silently
  // add items to someone's cart), marked free once added.
  freebieMinCartAmount: number;
  freebieProducts: IManualProduct[];

  // bankOffer — pure display banner, no cart logic.
  bankOfferText: string;
}

export interface ICartDrawerSettings extends Document {
  shopId: string;
  enabled: boolean;
  /** Checkout accelerator to trigger from the checkout button, if its script
      is present on the page — "native" always falls back to plain /checkout.
      Only add a new value here once its trigger function is verified working
      (see shiprocketCheckoutBuyCartHandler precedent) — never guessed. */
  checkoutProvider: "native" | "shiprocket";
  tiers: ICartTier[];
  /** Hides the whole tiered progress bar/card in the cart drawer. */
  showProgressBar: boolean;
  showRecommendations: boolean;
  recommendationsTitle: string;
  recommendationsCount: number;
  recommendationMode: RecommendationMode;
  recommendationsSlider: boolean;
  /** "Add to Cart" button on recommendation cards. Empty = use the default accent color. */
  recommendationsAddToCartBg: string;
  recommendationsAddToCartText: string;
  /** Product card badge (manual per-product / collection shared text).
      Empty color = default accent. */
  recommendationsBadgeBg: string;
  recommendationsBadgeTextColor: string;
  recommendationsBadgeAlign: "left" | "right";
  /** Collection mode: every product in this collection is shown, with the
      same badge text on all of them (contrast manual mode's per-product
      badgeText on IManualProduct). */
  recommendationsCollectionId: string;
  recommendationsCollectionHandle: string;
  recommendationsCollectionTitle: string;
  recommendationsCollectionBadgeText: string;
  manualProducts: IManualProduct[];
  offers: IOfferRule[];
  cartOffers: ICartOffer[];
  showSavings: boolean;
  checkoutButtonText: string;
  prepaidBannerText: string;
  showPrepaidBanner: boolean;
  /** Green banner under the header. Hidden when empty. Legacy single-text
      fallback — superseded by announcementTexts when that's set. */
  shippingBannerText: string;
  /** Announcement bar under the header — multiple messages that slide/rotate.
      Falls back to shippingBannerText (as a single slide) when empty. */
  announcementTexts: string[];
  /** Seconds between slides. 0/unset = built-in default (4s). */
  announcementDelay: number;
  announcementTextColor: string;
  announcementBgColor: string;
  /** Disclaimer line shown above the reward progress message. Hidden when empty. */
  progressBannerText: string;
  /** Extra line shown below the tier checkpoint row — hidden unless both
      set AND the cart total (in paise) has reached progressExtraLineMinAmount. */
  progressExtraLineText: string;
  progressExtraLineMinAmount: number;
  /** Small print under the checkout button, e.g. accepted payment methods. */
  paymentMethodsText: string;
  /** Dashed coupon card. Hidden unless enabled AND a code is set. */
  couponEnabled: boolean;
  couponCode: string;
  couponDescription: string;
  couponOffersUrl: string;
  primaryColor: string;
  interceptAddToCart: boolean;
  showUpsell: boolean;
  upsellHeadline: string;
  /** "percentage" (default) uses upsellDiscount as a 0-70% cut. "amount"
      uses upsellDiscountAmount, a fixed paise amount off. "none" shows the
      product at its normal price with no discount applied at all. */
  upsellDiscountType: "percentage" | "amount" | "none";
  upsellDiscount: number;
  /** Fixed discount, in paise (matches IManualProduct.price's unit) — only
      used when upsellDiscountType is "amount". */
  upsellDiscountAmount: number;
  upsellProducts: IManualProduct[];
  /** Gates the Steal Deals section on cart contents, same rule as
      IOfferRule's "products" trigger — empty means always eligible
      (backward compatible), non-empty requires at least one listed
      product to be in the cart at its own minQuantity. */
  upsellTriggerProducts: ITriggerProduct[];
  /** Appearance overrides. Empty string = use the built-in default. */
  fontFamily: string;
  fontSize: number;
  progressBarColor: string;
  drawerBgColor: string;
  offerLineBg: string;
  offerLineTextColor: string;
  buttonColor: string;
  buttonHoverColor: string;
  buttonHoverTextColor: string;
  /** Diameter (px) of the item-count circle next to "Your Cart" in the header. */
  headerCountSize: number;
  /** Drawer panel width (px) on desktop/tablet. 0 = use the built-in default (420px). */
  drawerWidth: number;
  /** Reached milestone pill (tier label badge) colors. */
  pillColor: string;
  pillTextColor: string;
  /** Reached milestone node (checkmark circle) colors. */
  nodeColor: string;
  nodeTextColor: string;
  createdAt: Date;
  updatedAt: Date;
}

const cartTierSchema = new Schema<ICartTier>(
  {
    threshold: { type: Number, required: true },
    type: { type: String, enum: ["amount", "items"], default: "items" },
    discountType: {
      type: String,
      enum: ["percentage", "fixed_amount", "free_shipping", "none"],
      default: "percentage",
    },
    discountValue: { type: Number, default: 0 },
    label: { type: String, default: "FLAT 5% OFF" },
    belowMessage: { type: String, default: "Add {remaining} more to get {label}" },
    reachedMessage: { type: String, default: "{label} unlocked!" },
  },
  { _id: false },
);

const cartDrawerSettingsSchema = new Schema<ICartDrawerSettings>(
  {
    shopId: { type: String, required: true, unique: true },
    enabled: { type: Boolean, default: false },
    checkoutProvider: { type: String, enum: ["native", "shiprocket"], default: "native" },
    showProgressBar: { type: Boolean, default: true },
    tiers: {
      type: [cartTierSchema],
      default: [
        {
          threshold: 1,
          type: "items",
          discountType: "percentage",
          discountValue: 5,
          label: "FLAT 5% OFF",
          belowMessage: "Add {remaining} more item to get {label}",
          reachedMessage: "{label} unlocked!",
        },
        {
          threshold: 2,
          type: "items",
          discountType: "percentage",
          discountValue: 10,
          label: "FLAT 10% OFF",
          belowMessage: "Add {remaining} more to get {label}",
          reachedMessage: "{label} unlocked!",
        },
        {
          threshold: 3,
          type: "items",
          discountType: "fixed_amount",
          discountValue: 999,
          label: "FLAT ₹999",
          belowMessage: "Add {remaining} more to buy 3 @ ₹999",
          reachedMessage: "Buy 3 @ ₹999 unlocked!",
        },
      ],
    },
    showRecommendations: { type: Boolean, default: true },
    recommendationsTitle: { type: String, default: "People Also Bought" },
    recommendationsCount: { type: Number, default: 4, min: 2, max: 8 },
    recommendationMode: { type: String, enum: ["auto", "manual", "collection"], default: "auto" },
    recommendationsSlider: { type: Boolean, default: false },
    recommendationsAddToCartBg: { type: String, default: "" },
    recommendationsAddToCartText: { type: String, default: "" },
    recommendationsBadgeBg: { type: String, default: "" },
    recommendationsBadgeTextColor: { type: String, default: "" },
    recommendationsBadgeAlign: { type: String, enum: ["left", "right"], default: "right" },
    recommendationsCollectionId: { type: String, default: "" },
    recommendationsCollectionHandle: { type: String, default: "" },
    recommendationsCollectionTitle: { type: String, default: "" },
    recommendationsCollectionBadgeText: { type: String, default: "", maxlength: 30 },
    manualProducts: {
      type: [{
        shopifyProductId: { type: String, required: true },
        title: { type: String },
        handle: { type: String },
        imageUrl: { type: String },
        price: { type: Number },
        compareAtPrice: { type: Number },
        variantId: { type: String },
        badgeText: { type: String, default: "", maxlength: 30 },
        priceDisplay: { type: String, enum: ["price", "free"], default: "price" },
      }],
      default: [],
    },
    offers: {
      type: [{
        id: { type: String, required: true },
        triggerType: { type: String, enum: ["products", "collection"], default: "products" },
        triggerProducts: {
          type: [{
            shopifyProductId: { type: String, required: true },
            title: { type: String, default: "" },
            handle: { type: String, default: "" },
            imageUrl: { type: String, default: "" },
            minQuantity: { type: Number, default: 1, min: 1 },
          }],
          default: [],
        },
        triggerCollectionId: { type: String, default: "" },
        triggerCollectionHandle: { type: String, default: "" },
        triggerCollectionTitle: { type: String, default: "" },
        triggerCollectionMinQuantity: { type: Number, default: 1, min: 1 },
        hideProgressBarWhenActive: { type: Boolean, default: false },
        recommendedProducts: {
          type: [{
            shopifyProductId: { type: String, required: true },
            title: { type: String },
            handle: { type: String },
            imageUrl: { type: String },
            price: { type: Number },
            compareAtPrice: { type: Number },
            variantId: { type: String },
            badgeText: { type: String, default: "", maxlength: 30 },
            priceDisplay: { type: String, enum: ["price", "free"], default: "price" },
          }],
          default: [],
        },
      }],
      default: [],
    },
    cartOffers: {
      type: [{
        id: { type: String, required: true },
        enabled: { type: Boolean, default: true },
        type: {
          type: String,
          enum: [
            "amountOffProducts", "amountOffCart", "tiered", "buyXGetY",
            "bundle", "upselling", "bankOffer", "freebie",
          ],
          default: "buyXGetY",
        },
        title: { type: String, default: "", maxlength: 60 },
        discountValueType: { type: String, enum: ["percentage", "fixed_amount"], default: "percentage" },
        discountValue: { type: Number, default: 0, min: 0 },
        targetProducts: {
          type: [{
            shopifyProductId: { type: String, required: true },
            title: { type: String, default: "" },
            handle: { type: String, default: "" },
            imageUrl: { type: String, default: "" },
            minQuantity: { type: Number, default: 1, min: 1 },
          }],
          default: [],
        },
        targetCollectionId: { type: String, default: "" },
        targetCollectionHandle: { type: String, default: "" },
        targetCollectionTitle: { type: String, default: "" },
        buyProducts: {
          type: [{
            shopifyProductId: { type: String, required: true },
            title: { type: String, default: "" },
            handle: { type: String, default: "" },
            imageUrl: { type: String, default: "" },
            minQuantity: { type: Number, default: 1, min: 1 },
          }],
          default: [],
        },
        buyCollectionId: { type: String, default: "" },
        buyCollectionHandle: { type: String, default: "" },
        buyCollectionTitle: { type: String, default: "" },
        buyQuantity: { type: Number, default: 1, min: 1 },
        getProducts: {
          type: [{
            shopifyProductId: { type: String, required: true },
            title: { type: String },
            handle: { type: String },
            imageUrl: { type: String },
            price: { type: Number },
            compareAtPrice: { type: Number },
            variantId: { type: String },
            badgeText: { type: String, default: "", maxlength: 30 },
            priceDisplay: { type: String, enum: ["price", "free"], default: "price" },
          }],
          default: [],
        },
        getQuantity: { type: Number, default: 1, min: 1 },
        getDiscountType: { type: String, enum: ["free", "percentage", "fixed_amount"], default: "free" },
        getDiscountValue: { type: Number, default: 0, min: 0 },
        freebieMinCartAmount: { type: Number, default: 0, min: 0 },
        freebieProducts: {
          type: [{
            shopifyProductId: { type: String, required: true },
            title: { type: String },
            handle: { type: String },
            imageUrl: { type: String },
            price: { type: Number },
            compareAtPrice: { type: Number },
            variantId: { type: String },
            badgeText: { type: String, default: "", maxlength: 30 },
            priceDisplay: { type: String, enum: ["price", "free"], default: "free" },
          }],
          default: [],
        },
        bankOfferText: { type: String, default: "", maxlength: 140 },
      }],
      default: [],
    },
    showSavings: { type: Boolean, default: true },
    checkoutButtonText: { type: String, default: "CHECKOUT" },
    prepaidBannerText: { type: String, default: "5% Off on Prepaid Orders!" },
    showPrepaidBanner: { type: Boolean, default: true },

    // Empty by default: the drawer hides these sections entirely rather than
    // making a shipping or discount promise the merchant hasn't opted into.
    shippingBannerText: { type: String, default: "", maxlength: 80 },
    announcementTexts: { type: [String], default: [] },
    announcementDelay: { type: Number, default: 0, min: 0, max: 30 },
    announcementTextColor: { type: String, default: "" },
    announcementBgColor: { type: String, default: "" },
    progressBannerText: { type: String, default: "", maxlength: 100 },
    progressExtraLineText: { type: String, default: "", maxlength: 100 },
    progressExtraLineMinAmount: { type: Number, default: 0, min: 0 },
    paymentMethodsText: { type: String, default: "", maxlength: 120 },
    couponEnabled: { type: Boolean, default: false },
    couponCode: { type: String, default: "", maxlength: 40 },
    couponDescription: { type: String, default: "", maxlength: 80 },
    couponOffersUrl: { type: String, default: "", maxlength: 500 },
    primaryColor: { type: String, default: "#5C6AC4" },
    interceptAddToCart: { type: Boolean, default: true },
    showUpsell: { type: Boolean, default: false },
    upsellHeadline: { type: String, default: "Special Offer Just For You!" },
    upsellDiscountType: { type: String, enum: ["percentage", "amount", "none"], default: "percentage" },
    upsellDiscount: { type: Number, default: 10, min: 0, max: 70 },
    upsellDiscountAmount: { type: Number, default: 0, min: 0 },
    upsellProducts: {
      type: [{
        shopifyProductId: { type: String, required: true },
        title: { type: String },
        handle: { type: String },
        imageUrl: { type: String },
        price: { type: Number },
        compareAtPrice: { type: Number },
        variantId: { type: String },
      }],
      default: [],
    },
    upsellTriggerProducts: {
      type: [{
        shopifyProductId: { type: String, required: true },
        title: { type: String, default: "" },
        handle: { type: String, default: "" },
        imageUrl: { type: String, default: "" },
        minQuantity: { type: Number, default: 1, min: 1 },
      }],
      default: [],
    },
    fontFamily: { type: String, default: "" },
    fontSize: { type: Number, default: 0, min: 0, max: 24 },
    progressBarColor: { type: String, default: "" },
    drawerBgColor: { type: String, default: "" },
    offerLineBg: { type: String, default: "" },
    offerLineTextColor: { type: String, default: "" },
    buttonColor: { type: String, default: "" },
    buttonHoverColor: { type: String, default: "" },
    buttonHoverTextColor: { type: String, default: "" },
    headerCountSize: { type: Number, default: 0, min: 0, max: 60 },
    drawerWidth: { type: Number, default: 0, min: 0, max: 640 },
    pillColor: { type: String, default: "" },
    pillTextColor: { type: String, default: "" },
    nodeColor: { type: String, default: "" },
    nodeTextColor: { type: String, default: "" },
  },
  { timestamps: true },
);

export const CartDrawerSettings: Model<ICartDrawerSettings> =
  mongoose.models.CartDrawerSettings ||
  mongoose.model<ICartDrawerSettings>("CartDrawerSettings", cartDrawerSettingsSchema);

export async function getOrCreateCartSettings(
  shopId: string,
): Promise<ICartDrawerSettings> {
  let settings = await CartDrawerSettings.findOne({ shopId });
  if (!settings) {
    settings = await CartDrawerSettings.create({ shopId });
  }
  return settings;
}
