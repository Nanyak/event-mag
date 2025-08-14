"use client";
import { useEffect, useState } from "react";
import { useParams, useRouter } from "next/navigation";
import { Button } from "@/components/ui/button";

export default function VerifyPage() {
  const params = useParams();
  const router = useRouter();
  const [status, setStatus] = useState<"loading" | "success" | "error">(
    "loading"
  );
  const [message, setMessage] = useState("");

  useEffect(() => {
    const verifyEmail = async () => {
      try {
        const response = await fetch(
          `http://localhost:3001/auth/email/verify/${params.code}`,
          {
            method: "GET",
            credentials: "include",
          }
        );

        // Check if response is JSON
        const contentType = response.headers.get("content-type");
        if (!contentType || !contentType.includes("application/json")) {
          const text = await response.text();
          throw new Error("Verification code is invalid or has expired");
        }

        const data = await response.json();

        if (!response.ok) {
          throw new Error(data.message || "Verification failed");
        }

        setStatus("success");
        setMessage("Email verified successfully!");
      } catch (error) {
        setStatus("error");
        setMessage(
          error instanceof Error
            ? error.message
            : "Verification code is invalid or has expired"
        );
      }
    };

    verifyEmail();
  }, [params.code]);

  return (
    <>
      <section className="pink_container !min-h-[100px]">
        <h1 className="heading">Email Verification</h1>
      </section>

      <div className="w-full max-w-md mx-auto mt-10 text-center">
        {status === "loading" && (
          <div className="animate-pulse">
            <p className="text-gray-600">Verifying your email...</p>
          </div>
        )}

        {status === "success" && (
          <div className="space-y-4">
            <div className="p-4 bg-green-50 border border-green-200 rounded-lg">
              <p className="text-green-600 font-medium">{message}</p>
            </div>
            <Button
              onClick={() => router.push("/auth/login")}
              className="startup-form_btn"
            >
              Proceed to Login
            </Button>
          </div>
        )}

        {status === "error" && (
          <div className="space-y-4">
            <div className="p-4 bg-red-50 border border-red-200 rounded-lg">
              <p className="text-red-600 font-medium">{message}</p>
            </div>
            <div className="space-y-2">
              <Button
                onClick={() => router.push("/auth/register")}
                className="startup-form_btn"
              >
                Back to Register
              </Button>
              <p className="text-gray-600 text-sm">
                If you need a new verification code, please register again.
              </p>
            </div>
          </div>
        )}
      </div>
    </>
  );
}
