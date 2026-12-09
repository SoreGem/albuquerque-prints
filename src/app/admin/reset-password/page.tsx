import type { Metadata } from "next";
import { MIN_ADMIN_PASSWORD_LENGTH } from "@/lib/adminAuth";
import { ResetPasswordForm } from "./ResetPasswordForm";

export const metadata: Metadata = {
  title: "Reset admin password",
  // The token is in the URL; keep it out of search engines and referrers.
  robots: { index: false, follow: false },
  referrer: "no-referrer",
};

export default async function AdminResetPasswordPage({
  searchParams,
}: {
  searchParams: Promise<{ token?: string | string[] }>;
}) {
  const { token } = await searchParams;
  return (
    <ResetPasswordForm
      token={typeof token === "string" ? token : ""}
      minLength={MIN_ADMIN_PASSWORD_LENGTH}
    />
  );
}
