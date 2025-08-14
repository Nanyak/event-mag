"use client";
import { useState } from "react";
import { Button } from "./ui/button";
import { Input } from "./ui/input";
import { Send } from "lucide-react";
import { useRouter } from "next/navigation";
import { useMutation } from "@tanstack/react-query";
import { getUserData } from "@/app/utils/cookies";
const Register = () => {
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [confirmPassword, setConfirmPassword] = useState("");
  const [name, setName] = useState("");
  const [username, setUsername] = useState("");
  const [success, setSuccess] = useState(false);
  const router = useRouter();
  const user = getUserData();
  if (user) {
    router.push("/");
  }
  const {
    mutate: register,
    isPending,
    isError,
    error,
  } = useMutation({
    mutationFn: async (data: {
      email: string;
      username: string;
      name: string;
      password: string;
      confirmPassword: string;
    }) => {
      const response = await fetch("http://localhost:3001/auth/register", {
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
    onSuccess: () => {
      setSuccess(true);
    },
  });

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    register({ email, username, name, password, confirmPassword });
  };
  return (
    <>
    
      <div className="w-full max-w-md mx-auto mt-10">
        {isError && (
          <div className="mb-4 p-4 bg-red-50 border border-red-200 rounded-lg text-center">
            <p className="text-red-600 font-medium">
              {error instanceof Error
                ? error.message
                : "An error occurred while registering"}
            </p>
          </div>
        )}
        {success && (
        <div className="mb-4 p-4 bg-green-50 border border-green-200 rounded-lg text-center">
          <p className="text-green-600 font-medium">
            Registration successful! Please check your email to verify your account.
          </p>
        </div>
      )}
      </div>
      {!success && (
      <form onSubmit={handleSubmit} className="startup-form">
        <label htmlFor="name" className="startup-form_label">
          Name
        </label>
        <Input
          type="text"
          id="name"
          name="name"
          className="startup-form_input"
          required
          value={name}
          placeholder="name"
          onChange={(e) => {
            setName(e.target.value);
            console.log(`this is name: ${e.target.value}`);
          }}
        ></Input>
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
          placeholder="email"
          onChange={(e) => {
            setEmail(e.target.value);
            console.log(`this is email: ${e.target.value}`);
          }}
        ></Input>
        <label htmlFor="username" className="startup-form_label">
          Username
        </label>
        <Input
          type="text"
          id="username"
          name="username"
          className="startup-form_input"
          required
          value={username}
          placeholder="username"
          onChange={(e) => {
            setUsername(e.target.value);
            console.log(`this is username: ${e.target.value}`);
          }}
        ></Input>
        <label htmlFor="password" className="startup-form_label">
          Password
        </label>
        <Input
          type="password"
          id="password"
          name="password"
          className="startup-form_input"
          required
          value={password}
          placeholder="password"
          onChange={(e) => {
            setPassword(e.target.value);
            console.log(`this is password: ${e.target.value}`);
          }}
        ></Input>
        <label htmlFor="confirmPassword" className="startup-form_label">
          Confirm your password
        </label>
        <Input
          type="password"
          id="confirmPassword"
          name="confirmPassword"
          className="startup-form_input"
          required
          value={confirmPassword}
          placeholder="confirm password"
          onChange={(e) => {
            setConfirmPassword(e.target.value);
            console.log(`this is password2: ${e.target.value}`);
          }}
        ></Input>
        <Button
          type="submit"
          className="startup-form_btn"
          disabled={!email || password.length < 6}
        >
          {" "}
          {isPending ? "Registering..." : "Register"}
          <Send className="size-6 ml-2"></Send>
        </Button>
      </form>
    )}
    
    </>
  );
};
export default Register;
