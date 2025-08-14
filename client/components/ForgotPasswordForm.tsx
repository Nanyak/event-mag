"use client";
import { useState } from "react";
import { Button } from "./ui/button";
import { Input } from "./ui/input";
import { Send } from "lucide-react";
import { useRouter } from "next/navigation";
import { useMutation } from "@tanstack/react-query";

const ForgotPassword = () => {
  const [email, setEmail] = useState("");
  const router = useRouter();

  const {
    mutate: sendResetLink,
    isPending,
    isError,
    isSuccess,
    error,
  } = useMutation({
    mutationFn: async (data: { email: string }) => {
      const response = await fetch(
        "http://localhost:3001/auth/password/forgot",
        {
          method: "POST",
          headers: {
            "Content-Type": "application/json",
          },
          credentials: "include",
          body: JSON.stringify(data),
        }
      );

      if (!response.ok) {
        const errorData = await response.json();
        throw new Error(errorData.message || "Failed to send reset link");
      }

      return response.json();
    },
  });

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    sendResetLink({ email });
  };

  return (
    <>
      <div className="w-full max-w-md mx-auto mt-10">
        {isError && (
          <div className="mb-4 p-4 bg-red-50 border border-red-200 rounded-lg text-center">
            <p className="text-red-600 font-medium">
              {error instanceof Error
                ? JSON.parse(error.message)[0].message
                : "An error occurred while sending reset link"}
            </p>
          </div>
        )}
        {isSuccess && (
          <div className="mb-4 p-4 bg-green-50 border border-green-200 rounded-lg text-center">
            <p className="text-green-600 font-medium">
              Password reset link has been sent to your email
            </p>
          </div>
        )}
      </div>
      <form onSubmit={handleSubmit} className="startup-form">
        <label htmlFor="email" className="startup-form_label">
          Email
        </label>
        <Input
          type="email"
          id="email"
          name="email"
          className="startup-form_input"
          required
          value={email}
          placeholder="Enter your email address"
          onChange={(e) => setEmail(e.target.value)}
        />
        <Button
          type="submit"
          className="startup-form_btn"
          disabled={!email || isPending}
        >
          {isPending ? "Sending..." : "Send Reset Link"}
          <Send className="size-6 ml-2" />
        </Button>
      </form>
    </>
  );
};

export default ForgotPassword;
