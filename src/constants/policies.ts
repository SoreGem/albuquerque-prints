import { STORE_DETAILS as S } from "./storeDetails";
import { COD_ADVANCE } from "@/lib/orderPricing";

export interface PolicySection {
  heading: string;
  body: string[];
}

export interface PolicyPage {
  slug: "terms" | "privacy" | "refunds" | "shipping" | "contact";
  title: string;
  summary: string;
  sections: PolicySection[];
}

const business = S.legalName || S.brandName;
const contactLine = S.email
  ? `email us at ${S.email}${S.phoneDisplay ? ` or call ${S.phoneDisplay}` : ""}`
  : "use the details on our Contact page";

// Template wording: review it for your business (and with an advisor if needed) before going live.
export const POLICY_PAGES: PolicyPage[] = [
  {
    slug: "terms",
    title: "Terms & Conditions",
    summary: `These terms apply to every purchase from ${S.brandName}.`,
    sections: [
      {
        heading: "About us",
        body: [`${S.brandName} is operated by ${business}. By using this website or placing an order you agree to these terms.`],
      },
      {
        heading: "Products and pricing",
        body: [
          "All prices are in Indian Rupees (INR). Colours on screen may differ slightly from the printed result.",
          "We may correct pricing errors and change prices or availability at any time. The price you pay is the price shown at checkout.",
        ],
      },
      {
        heading: "Orders and payment",
        body: [
          "An order is confirmed once payment is received. Online payments are processed securely by Razorpay; we never see or store your card or UPI details.",
          "We may cancel an order that cannot be fulfilled. If that happens after payment, you will receive a full refund.",
        ],
      },
      {
        heading: "Artwork",
        body: [
          "Designs on this site are original artwork. Purchasing a print gives you the physical print for personal use; it does not transfer any copyright or reproduction rights.",
        ],
      },
      {
        heading: "Liability and law",
        body: [
          "Our liability for any order is limited to the amount paid for that order.",
          "These terms are governed by the laws of India.",
        ],
      },
      { heading: "Questions", body: [`To ask about these terms, ${contactLine}.`] },
    ],
  },
  {
    slug: "privacy",
    title: "Privacy Policy",
    summary: "What we collect, why, and how we protect it.",
    sections: [
      {
        heading: "What we collect",
        body: [
          "When you order, we collect your name, email, phone number and delivery address. We use them only to process, ship and support your order.",
          "Payments are handled by Razorpay. Card, UPI and bank details are entered on Razorpay's secure checkout and are never stored by us.",
        ],
      },
      {
        heading: "Sharing",
        body: [
          "We share delivery details only with our courier partners and payment details only with Razorpay, as needed to complete your order. We do not sell your data.",
        ],
      },
      {
        heading: "Storage and retention",
        body: [
          "Order records are kept for as long as needed for delivery, support, accounting and legal requirements.",
          "This site stores your cart in your browser and uses a cookie only for the store administrator's login.",
        ],
      },
      { heading: "Your choices", body: [`To access, correct or delete your information, ${contactLine}.`] },
    ],
  },
  {
    slug: "refunds",
    title: "Cancellation & Refund Policy",
    summary: "How cancellations, damaged deliveries and refunds work.",
    sections: [
      {
        heading: "Cancellations",
        body: [
          "You can cancel an order for a full refund before it moves to \"Processing\" (printing). Once printing starts, each poster is made for you and the order cannot be cancelled.",
        ],
      },
      {
        heading: "Cash on delivery",
        body: [
          `Cash-on-delivery orders are confirmed with an advance of ₹${COD_ADVANCE}, paid online when you order. The advance is adjusted against your order total, and the remaining amount is paid in cash on delivery.`,
          `The ₹${COD_ADVANCE} advance is non-refundable if you cancel a cash-on-delivery order or refuse the parcel at delivery, as it covers printing and shipping costs already incurred. If we cancel the order, or the item arrives damaged or incorrect, the advance is refunded in full.`,
        ],
      },
      {
        heading: "Damaged or incorrect items",
        body: [
          `If your print arrives damaged or is not what you ordered, contact us within ${S.returnWindowDays} days of delivery with your tracking code and photos of the item and packaging. We will send a free replacement or a full refund.`,
        ],
      },
      {
        heading: "Refunds",
        body: [
          `Approved refunds are issued to the original payment method within ${S.refundDays}. Your bank may take a few extra days to show the credit.`,
          "We do not accept returns of undamaged prints for change of mind, as every order is printed on demand.",
        ],
      },
      { heading: "Contact", body: [`To request a cancellation or refund, ${contactLine}.`] },
    ],
  },
  {
    slug: "shipping",
    title: "Shipping & Delivery Policy",
    summary: "Where we ship and how long it takes.",
    sections: [
      {
        heading: "Where we ship",
        body: [`We currently ship within ${S.shippingRegion}.`],
      },
      {
        heading: "Timelines",
        body: [
          `Orders are printed and packed within ${S.processingDays} of payment confirmation.`,
          `Delivery usually takes ${S.deliveryDays} after dispatch, depending on your location and the courier.`,
        ],
      },
      {
        heading: "Tracking",
        body: [
          "Every order gets a tracking code at checkout. Use the Track Order page to follow its status; courier details are added once it ships.",
        ],
      },
      {
        heading: "Packaging",
        body: ["Every poster ships framed, with the glass or fiber front cover you chose, in a protective padded box."],
      },
    ],
  },
  {
    slug: "contact",
    title: "Contact Us",
    summary: "Questions about an order or a print? Reach us here.",
    sections: [
      {
        heading: "Business",
        body: [business, S.location || "Address will be published soon."],
      },
      {
        heading: "Get in touch",
        body: [
          S.email ? `Email: ${S.email}` : "Email: coming soon",
          S.phoneDisplay ? `Phone: ${S.phoneDisplay}` : "Phone: coming soon",
          ...(S.supportHours ? [`Support hours: ${S.supportHours}`] : []),
        ],
      },
      {
        heading: "Orders",
        body: ["Please include your tracking code (it starts with \"AP\") so we can help faster."],
      },
    ],
  },
];

export function getPolicyPage(slug: string) {
  return POLICY_PAGES.find((page) => page.slug === slug) ?? null;
}
