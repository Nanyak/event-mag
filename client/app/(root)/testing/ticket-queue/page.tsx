"use client";

import { useState, useEffect } from "react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { Loader2, Ticket, Users, Clock } from "lucide-react";
import { Progress } from "@/components/ui/progress";

const API_URL = process.env.NEXT_PUBLIC_API_URL || "http://localhost:3001";

export default function TicketQueuePage() {
  const [userId, setUserId] = useState(
    "user-" + Math.random().toString(36).substr(2, 9)
  );
  const [eventId, setEventId] = useState("test-event");
  const [queueStatus, setQueueStatus] = useState<
    "waiting" | "ready" | "expired"
  >("waiting");
  const [position, setPosition] = useState<number | null>(null);
  const [estimatedWait, setEstimatedWait] = useState<number | null>(null);
  const [expirationTime, setExpirationTime] = useState<Date | null>(null);
  const [timeRemaining, setTimeRemaining] = useState<string | null>(null);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  // Join queue on component mount
  useEffect(() => {
    joinQueue();
  }, []);
  console.log(expirationTime);
  // Poll for status updates
  useEffect(() => {
    if (queueStatus === "waiting") {
      const interval = setInterval(checkStatus, 2000);
      return () => clearInterval(interval);
    }
  }, [queueStatus]);

  // Countdown timer for expiration
  useEffect(() => {
    if (expirationTime && queueStatus === "ready") {
      const updateTimer = () => {
        const now = new Date();
        const diff = expirationTime.getTime() - now.getTime();

        if (diff <= 0) {
          setQueueStatus("expired");
          setTimeRemaining("Expired");
          return;
        }

        const minutes = Math.floor(diff / 60000);
        const seconds = Math.floor((diff % 60000) / 1000);
        setTimeRemaining(`${minutes}:${seconds.toString().padStart(2, "0")}`);
      };

      // Update immediately
      updateTimer();

      // Then update every second
      const interval = setInterval(updateTimer, 1000);
      return () => clearInterval(interval);
    }
  }, [expirationTime, queueStatus]);

  const joinQueue = async () => {
    try {
      setLoading(true);
      setError(null);
      const response = await fetch(`${API_URL}/sqs/queue/join`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ userId, eventId }),
      });
      const data = await response.json();
      if (data.success) {
        checkStatus();
      } else {
        setError(data.error || "Failed to join queue");
      }
    } catch (error: any) {
      setError(error?.message || "Failed to join queue");
    } finally {
      setLoading(false);
    }
  };

  const checkStatus = async () => {
    try {
      const response = await fetch(
        `${API_URL}/sqs/queue/status/${userId}?eventId=${eventId}`
      );
      const data = await response.json();

      setQueueStatus(data.isReady ? "ready" : "waiting");
      if (data.expirationTime) {
        setExpirationTime(new Date(data.expirationTime));
      }

      // Get position if still waiting
      if (!data.isReady) {
        const posResponse = await fetch(
          `${API_URL}/sqs/queue/position/${userId}?eventId=${eventId}`
        );
        const posData = await posResponse.json();
        setPosition(posData.position);
        setEstimatedWait(posData.estimatedWaitTime);
      }
    } catch (error: any) {
      console.error("Error checking status:", error);
    }
  };

  const getTimeRemaining = () => {
    return timeRemaining || "Calculating...";
  };

  return (
    <div className="min-h-screen bg-gray-50 flex items-center justify-center p-4">
      <Card className="w-full max-w-2xl">
        <CardHeader>
          <CardTitle className="text-2xl text-center">
            Virtual Waiting Room
          </CardTitle>
        </CardHeader>
        <CardContent>
          {loading ? (
            <div className="flex flex-col items-center justify-center py-8">
              <Loader2 className="h-8 w-8 animate-spin mb-4" />
              <p className="text-gray-600">Joining the queue...</p>
            </div>
          ) : error ? (
            <div className="text-center text-red-600 py-4">
              <p>{error}</p>
              <Button onClick={joinQueue} className="mt-4">
                Try Again
              </Button>
            </div>
          ) : queueStatus === "waiting" ? (
            <div className="space-y-6">
              <div className="flex items-center justify-center space-x-4">
                <Users className="h-6 w-6 text-gray-600" />
                <span className="text-lg">
                  {position
                    ? `Position in queue: ${position}`
                    : "Calculating position..."}
                </span>
              </div>

              <Progress
                value={position ? Math.max(0, 100 - position * 2) : 0}
                className="h-2"
              />

              <div className="flex items-center justify-center space-x-4">
                <Clock className="h-6 w-6 text-gray-600" />
                <span className="text-lg">
                  {estimatedWait
                    ? `Estimated wait: ${estimatedWait} minutes`
                    : "Calculating wait time..."}
                </span>
              </div>

              <p className="text-center text-gray-600">
                Please keep this window open. We'll notify you when it's your
                turn.
              </p>
            </div>
          ) : queueStatus === "ready" ? (
            <div className="text-center space-y-6">
              <div className="bg-green-100 p-4 rounded-lg">
                <Ticket className="h-12 w-12 mx-auto text-green-600 mb-4" />
                <h3 className="text-xl font-semibold text-green-800 mb-2">
                  It's Your Turn!
                </h3>
                <p className="text-green-700 mb-4">
                  You have {getTimeRemaining()} to complete your purchase
                </p>
                <Button className="bg-green-600 hover:bg-green-700">
                  Proceed to Purchase
                </Button>
              </div>
            </div>
          ) : (
            <div className="text-center space-y-6">
              <div className="bg-red-100 p-4 rounded-lg">
                <h3 className="text-xl font-semibold text-red-800 mb-2">
                  Session Expired
                </h3>
                <p className="text-red-700 mb-4">
                  Your time to purchase has expired. Please join the queue
                  again.
                </p>
                <Button onClick={joinQueue} variant="destructive">
                  Rejoin Queue
                </Button>
              </div>
            </div>
          )}
        </CardContent>
      </Card>
    </div>
  );
}
