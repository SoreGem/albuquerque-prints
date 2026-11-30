export type OrderStatus = "received" | "processing" | "shipped" | "delivered";

export interface OrderItem {
  posterId: string;
  title: string;
  slug: string;
  imageUrl: string;
  chemicalCode: string;
  size: "A4" | "A3" | "A2";
  frame: "Unframed" | "Matte Black" | "Crystal Acrylic" | "Hazmat Yellow";
  unitPrice: number;
  quantity: number;
}

export interface CustomerDetails {
  name: string;
  email: string;
  phone: string;
  address: string;
  city: string;
  postalCode: string;
}

export interface StoreOrder {
  id: string;
  tracking_code: string;
  status: OrderStatus;
  customer: CustomerDetails;
  items: OrderItem[];
  subtotal: number;
  courier_name: string | null;
  tracking_url: string | null;
  created_at: string;
  updated_at: string;
}
