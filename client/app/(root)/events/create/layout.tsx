"use client";
import React, { createContext, useContext, useState } from "react";

// Define the shape of your event creation data
interface EventCreateData {
  info: {
    title: string;
    description: string;
    image: string;
    category: { _id: string; name: string };
    eventDate: string;
    location: string;
    [key: string]: any;
  };
  tickets: any[];
}

interface EventCreateContextType {
  data: EventCreateData;
  setData: React.Dispatch<React.SetStateAction<EventCreateData>>;
}

const EventCreateContext = createContext<EventCreateContextType | undefined>(
  undefined
);

export function useEventCreateContext() {
  const ctx = useContext(EventCreateContext);
  if (!ctx)
    throw new Error(
      "useEventCreateContext must be used within EventCreateProvider"
    );
  return ctx;
}

export default function CreateEventLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  const [data, setData] = useState<EventCreateData>({
    info: {
      title: "",
      description: "",
      image: "",
      category: { _id: "", name: "" },
      eventDate: "",
      location: "",
    },
    tickets: [],
  });

  return (
    <EventCreateContext.Provider value={{ data, setData }}>
      <div className="min-h-screen bg-gradient-to-br from-pink-50 to-white">
        <main className="flex flex-col items-center justify-center py-12 px-4">
          <div className="w-full max-w-2xl bg-white rounded-xl shadow-lg p-8">
            {children}
          </div>
        </main>
      </div>
    </EventCreateContext.Provider>
  );
}
