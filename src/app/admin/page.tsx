import { redirect } from "next/navigation";
import { isAdminSession } from "@/lib/adminAuth";

export default async function AdminPage() {
  if (await isAdminSession()) redirect("/admin/orders");
  redirect("/admin/login");
}
