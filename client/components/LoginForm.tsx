"use client";
import { useState } from "react";
import { Button } from "./ui/button";
import { Input } from "./ui/input";
import { Send } from "lucide-react";
import { useRouter } from "next/navigation";
import { useMutation } from "@tanstack/react-query";
import Link from "next/link";
import { setUserData } from "@/app/utils/cookies";
import Cookies from "universal-cookie";

export async function getServerSideProps(context: {
  req: { headers: { cookie: string | object | null | undefined } };
}) {
  const cookies = new Cookies(context.req.headers.cookie);
  const userId = cookies.get("user_token");
  if (!userId) {
    return {
      props: { userIdCookie: null },
    };
  }
  return {
    props: { userIdCookie: userId },
  };
}

const LoginForm = () => {
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const router = useRouter();

  const {
    mutate: login,
    isPending,
    isError,
    error,
  } = useMutation({
    mutationFn: async (data: { email: string; password: string }) => {
      const response = await fetch("http://localhost:3001/auth/login", {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
        },
        credentials: "include",
        body: JSON.stringify(data),
      });

      if (!response.ok) {
        const errorData = await response.json();
        throw new Error(errorData.message || "Login failed");
      }

      return response.json();
    },
    onSuccess: (data) => {
      console.log("Login success data:", data);
      if (data.user) {
        setUserData(data.user);
        console.log("User data stored in cookie:", data.user);
        router.push("/");
      } else {
        console.error("No user data in response");
      }
    },
  });

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    login({ email, password });
  };

  return (
    <>
      <div className="w-full max-w-md mx-auto mt-10">
        {isError && (
          <div className="mb-4 p-4 bg-red-50 border border-red-200 rounded-lg text-center">
            <p className="text-red-600 font-medium">
              {error instanceof Error
                ? error.message
                : "An error occurred while logging in"}
            </p>
          </div>
        )}

        <form onSubmit={handleSubmit} className="startup-form">
          <label htmlFor="email" className="startup-form_label">
            Email
          </label>
          <Input
            type="email"
            id="email"
            name="email"
            value={email}
            className="startup-form_input"
            required
            placeholder="Enter your email"
            onChange={(e) => setEmail(e.target.value)}
          />

          <label htmlFor="password" className="startup-form_label">
            Password
          </label>
          <Input
            type="password"
            id="password"
            name="password"
            value={password}
            className="startup-form_input"
            required
            placeholder="Enter your password"
            onChange={(e) => setPassword(e.target.value)}
          />

          <Button
            type="submit"
            className="startup-form_btn"
            disabled={!email || !password || isPending}
          >
            {isPending ? "Logging in..." : "Login"}
            <Send className="size-6 ml-2" />
          </Button>
        </form>
      </div>
      <div className="max-w-2xl mx-auto bg-white my-10 space-y-8 space-x-6 px-6 text-center">
        <Link
          href="/auth/password/forgot"
          className="text-gray-600 hover:text-gray-900"
        >
          Forgotten password?
        </Link>
        <Link
          href="/auth/register"
          className="text-gray-600 hover:text-gray-900"
        >
          Don't have an account?
        </Link>
      </div>
    </>
  );
};

export default LoginForm;
