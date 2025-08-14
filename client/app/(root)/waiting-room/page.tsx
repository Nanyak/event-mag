"use client";
import { useEffect, useState, useRef } from "react";
import { Button } from "@/components/ui/button";
import { Skeleton } from "@/components/ui/skeleton";
import { Progress } from "@/components/ui/progress";
import { useSearchParams, useRouter } from "next/navigation";
import { getUserData } from "@/app/utils/cookies";

export default function WaitingRoomPage() {
  const searchParams = useSearchParams();
  const eventId = searchParams.get("eventId");
  const userId = getUserData()?._id;
  const router = useRouter();
  const hasJoined = useRef(false);
  console.log(userId, eventId);
  const [status, setStatus] = useState<
    "idle" | "waiting" | "ready" | "expired"
  >("idle");
  const [position, setPosition] = useState<number | null>(null);
  const [prevPosition, setPrevPosition] = useState<number | null>(null);
  const [posChanged, setPosChanged] = useState(false);
  const [waitTime, setWaitTime] = useState<number | null>(null);
  const [loading, setLoading] = useState(false);
  const [workerStatus, setWorkerStatus] = useState<
    "running" | "stopped" | "error"
  >("stopped");

  // Poll for queue status
  //   useEffect(() => {
  //     if (!eventId) return;
  //     if (status === "idle") return;
  //     const fetchStatus = async () => {
  //       try {
  //         // Remove the incorrect /queue/events/ endpoint
  //         // Only use the correct endpoint below
  //         // const res = await fetch(`http://localhost:3001/queue/events/${eventId}/queue/stats`);
  //         // if (!res.ok) throw new Error("Failed to fetch status");
  //         // const data = await res.json();
  //       } catch {
  //         setStatus("idle");
  //       }
  //     };
  //     fetchStatus();
  //     const interval = setInterval(fetchStatus, 5000);
  //     return () => clearInterval(interval);
  //   }, [status, userId, eventId]);

  // Poll for position
  useEffect(() => {
    if (!eventId) return;
    if (status === "idle") return;
    const fetchPosition = async () => {
      try {
        const res = await fetch(
          `http://localhost:3001/sqs/queue/position/${userId}?eventId=${eventId}`
        );
        if (!res.ok) throw new Error("Failed to fetch position");
        const data = await res.json();
        setPrevPosition(position);
        setPosition(data.position);
        setStatus(data.status);
        setWaitTime(data.estimatedWaitTime);
        if (data.position !== position) {
          setPosChanged(true);
          setTimeout(() => setPosChanged(false), 400);
        }
      } catch {
        setPosition(null);
      }
    };
    fetchPosition();
    const interval = setInterval(fetchPosition, 2000); // 2s polling
    return () => clearInterval(interval);
  }, [status, userId, eventId, position]);

  // Automatically join queue on mount if not already joined
  useEffect(() => {
    if (!eventId || !userId) return;
    if (status === "idle" && !hasJoined.current) {
      hasJoined.current = true;
      joinQueue();
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [eventId, userId]);

  // Join queue
  const joinQueue = async () => {
    if (!userId || !eventId) return;
    setLoading(true);
    try {
      const res = await fetch(`http://localhost:3001/sqs/queue/join`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ userId, eventId }),
      });
      if (!res.ok) throw new Error("Failed to join queue");
      setStatus("waiting");
    } catch {
      setStatus("idle");
      hasJoined.current = false; // Reset the flag if join fails
    }
    setLoading(false);
  };

  // Fetch worker status and queue stats
  useEffect(() => {
    if (!eventId) return;
    const fetchStats = async () => {
      try {
        const res = await fetch(
          `http://localhost:3001/queue/events/${eventId}/queue/stats`
        );
        if (!res.ok) throw new Error("Failed to fetch queue stats");
        const data = await res.json();
        setWorkerStatus(data.workerStatus);
      } catch {
        setWorkerStatus("stopped");
      }
    };
    fetchStats();
    const interval = setInterval(fetchStats, 5000);
    return () => clearInterval(interval);
  }, [eventId]);

  // When user is ready, redirect to event page with expiration time
  useEffect(() => {
    if (status === "ready" && eventId) {
      // Redis expiration time is 10 minutes (600 seconds)
      const expirationTime = Date.now() + 10 * 60 * 1000;
      router.push(`/event/${eventId}?expiresAt=${expirationTime}`);
    }
  }, [status, eventId, router]);

  return (
    <div className="flex flex-col items-center justify-center min-h-screen">
      <h1 className="text-3xl font-bold mb-4">Waiting Room</h1>
      {workerStatus !== "running" ? (
        <div className="text-gray-500 text-center">
          The queue is not active yet.
          <br />
          Please wait for the organizer to start the queue.
        </div>
      ) : (
        <>
          {(loading || status === "idle") && (
            <div className="flex flex-col items-center gap-4 mb-4">
              <Skeleton className="h-12 w-12 rounded-full" />
              <span className="text-gray-500">Joining queue...</span>
            </div>
          )}
          {status === "waiting" && (
            <>
              <div className="flex flex-col items-center gap-2 mb-4">
                <span className="text-lg">You are in the queue.</span>
                <div className="flex gap-4">
                  <div className="flex flex-col items-center">
                    <span className="text-sm text-gray-500">Position</span>
                    <span
                      className={`text-xl font-bold position-animate${
                        posChanged ? " changed" : ""
                      }`}
                    >
                      {position ?? <Skeleton className="h-6 w-10" />}
                    </span>
                  </div>
                  <div className="flex flex-col items-center">
                    <span className="text-sm text-gray-500">
                      Estimated Wait
                    </span>
                    <span className="text-xl font-bold">
                      {waitTime ? (
                        `${waitTime} sec`
                      ) : (
                        <Skeleton className="h-6 w-16" />
                      )}
                    </span>
                  </div>
                </div>
                <div className="w-48 mt-2">
                  <Progress
                    value={position ? Math.max(0, 100 - position * 10) : 10}
                  />
                </div>
              </div>
              <p className="text-yellow-600">Please wait for your turn...</p>
            </>
          )}
          {status === "ready" && (
            <div className="text-green-600 font-bold">
              <p>Your turn! Please proceed to purchase.</p>
            </div>
          )}
          {status === "expired" && (
            <div className="text-red-600 font-bold">
              <p>Your turn has expired.</p>
              <Button onClick={joinQueue}>Rejoin Queue</Button>
            </div>
          )}
        </>
      )}
    </div>
  );
}
