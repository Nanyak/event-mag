"use client";

import { getUserData, setUserData } from "@/app/utils/cookies";
import CreateEventForm from "@/components/CreateEventForm";
import CreateEventTickets from "@/components/CreateEventTickets";
import { UserType } from "@/components/type";
import { useRouter, useSearchParams } from "next/navigation";
import { useEffect, useState } from "react";
async function refreshToken() {
  const res = await fetch("http://localhost:3001/auth/refresh", {
    credentials: "include",
  });
  if (!res.ok) {
    throw new Error("Failed to refresh token");
  }
  return res.json();
}
export default function CreateEventPage() {
  const searchParams = useSearchParams();
  const rawStep = searchParams.get("step");
const step = rawStep || "info";
  const router = useRouter();
  useEffect(() => {
    const checkAndRefresh = async () => {
      const userData = getUserData();
      if (userData) {
        setUserData(userData);
        await refreshToken();
      } else {
        console.log("Redirecting to /auth/login");
        router.push("/auth/login");
      }
    };
    checkAndRefresh();
  }, [router]);
  useEffect(() => {
    if (!rawStep) {
      // Only redirect if not already on ?step=info
      router.replace("/events/create?step=info");
    }
  }, [rawStep, router]);
  return (
    <>
      <section className="pink_container !min-h-[230px]">
        <h1 className="heading">Create New Event</h1>
        <p className="sub-heading">Share your event with the community</p>
      </section>
      <section className="section_container">
        <div className="max-w-2xl mx-auto">
          {
            step === "info" &&  <CreateEventForm />
          }
          {
            step === "tickets" && <CreateEventTickets />
          }
        </div>
      </section>
    </>
  );
}
