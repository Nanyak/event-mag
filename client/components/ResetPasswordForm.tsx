"use client";
import { useState } from "react";
import { Button } from "./ui/button";
import { Input } from "./ui/input";
import { Send } from "lucide-react";
import { useRouter } from "next/navigation";
import { useMutation } from "@tanstack/react-query";
import Link from "next/link";

interface ResetPasswordFormProps {
  code: string;
  exp: number;
}

const ResetPasswordForm = ({ code, exp }: ResetPasswordFormProps) => {
  const [newPassword, setNewPassword] = useState("");
  const [confirmPassword, setConfirmPassword] = useState("");
  const router = useRouter();

  const {
    mutate: resetPassword,
    isPending,
    isError,
    error,
    isSuccess,
  } = useMutation({
    mutationFn: async (data: { password: string }) => {
      try {
        const response = await fetch(
          "http://localhost:3001/auth/password/reset",
          {
            method: "POST",
            headers: { "Content-Type": "application/json" },
            credentials: "include",
            body: JSON.stringify({
              password: data.password,
              verificationCode: code,
              exp: exp,
            }),
          }
        );

        // Check if response is JSON
        const contentType = response.headers.get("content-type");
        if (!contentType || !contentType.includes("application/json")) {
          const text = await response.text();
          throw new Error("Verification code is invalid or has expired");
        }

        const responseData = await response.json();

        if (!response.ok) {
          throw new Error(responseData.message || "Password reset failed");
        }

        return responseData;
      } catch (error) {
        if (error instanceof Error) {
          throw error;
        }
        throw new Error("An unexpected error occurred");
      }
    },
  });

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (newPassword !== confirmPassword) {
      return;
    }
    resetPassword({ password: newPassword });
  };

  return (
    <>
      <div className="w-full max-w-md mx-auto mt-10">
        {isError && (
          <div className="mb-4 p-4 bg-red-50 border border-red-200 rounded-lg text-center">
            <p className="text-red-600 font-medium">
              {error instanceof Error
                ? error.message
                : "An error occurred while resetting your password"}
            </p>
          </div>
        )}

        {isSuccess && (
          <div className="mb-4 p-4 bg-green-50 border border-green-200 rounded-lg text-center">
            <p className="text-green-600 font-medium">
              Password has been reset successfully!
            </p>
            <Link
              href="/auth/login"
              className="text-green-600 hover:text-green-800 underline mt-4 inline-block"
            >
              Proceed to Login
            </Link>
          </div>
        )}

        <form onSubmit={handleSubmit} className="startup-form">
          <label htmlFor="newPassword" className="startup-form_label">
            New Password
          </label>
          <Input
            type="password"
            id="newPassword"
            name="newPassword"
            value={newPassword}
            className="startup-form_input"
            required
            minLength={6}
            placeholder="Enter new password"
            onChange={(e) => setNewPassword(e.target.value)}
          />

          <label htmlFor="confirmPassword" className="startup-form_label">
            Confirm New Password
          </label>
          <Input
            type="password"
            id="confirmPassword"
            name="confirmPassword"
            value={confirmPassword}
            className="startup-form_input"
            required
            minLength={6}
            placeholder="Confirm new password"
            onChange={(e) => setConfirmPassword(e.target.value)}
          />

          <Button
            type="submit"
            className="startup-form_btn"
            disabled={
              !newPassword ||
              !confirmPassword ||
              newPassword.length < 6 ||
              newPassword !== confirmPassword ||
              isPending
            }
          >
            {isPending ? "Resetting..." : "Reset Password"}
            <Send className="size-6 ml-2" />
          </Button>
        </form>
      </div>
    </>
  );
};

export default ResetPasswordForm;
