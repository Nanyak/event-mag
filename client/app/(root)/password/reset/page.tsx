"use client";
import { useSearchParams } from "next/navigation";
import ResetPasswordForm from "@/components/ResetPasswordForm";
import Link from "next/link";

export default function ResetPassword() {
  const searchParams = useSearchParams();
  const code = searchParams.get("code");
  const exp = Number(searchParams.get("exp"));
  const now = Date.now();
  const linkIsValid = code && exp && exp > now;

  return (
    <>
      <section className="pink_container !min-h-[100px]">
        <h1 className="heading"> Reset Password </h1>
      </section>
      <div className="w-full max-w-md mx-auto py-12 px-6 text-center">
        {linkIsValid ? (
          <ResetPasswordForm code={code} exp={exp} />
        ) : (
          <div className="space-y-6">
            <div className="p-4 bg-red-50 border border-red-200 rounded-lg">
              <p className="text-red-600 font-medium">Invalid Link</p>
            </div>
            <p className="text-gray-600">
              The link is either invalid or expired.
            </p>
            <Link
              href="/auth/password/forgot"
              className="text-blue-600 hover:text-blue-800 underline"
            >
              Request a new password reset link
            </Link>
          </div>
        )}
      </div>
    </>
  );
}
