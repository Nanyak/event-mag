"use client";

import { useState } from "react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";

const API_URL = process.env.NEXT_PUBLIC_API_URL || "http://localhost:3001";

export default function SQSTestingPage() {
  const [userId, setUserId] = useState("");
  const [eventId, setEventId] = useState("");
  const [result, setResult] = useState<any>(null);
  const [loading, setLoading] = useState(false);

  const handleJoinQueue = async () => {
    try {
      setLoading(true);
      const response = await fetch(`${API_URL}/sqs/queue/join`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ userId, eventId }),
      });
      const data = await response.json();
      setResult(data);
    } catch (error: any) {
      setResult({ error: error?.message || "An error occurred" });
    } finally {
      setLoading(false);
    }
  };

  const handleGetPosition = async () => {
    try {
      setLoading(true);
      const response = await fetch(
        `${API_URL}/sqs/queue/position/${userId}?eventId=${eventId}`
      );
      const data = await response.json();
      setResult(data);
    } catch (error: any) {
      setResult({ error: error?.message || "An error occurred" });
    } finally {
      setLoading(false);
    }
  };

  const handleGetStatus = async () => {
    try {
      setLoading(true);
      const response = await fetch(
        `${API_URL}/sqs/queue/status/${userId}?eventId=${eventId}`
      );
      const data = await response.json();
      setResult(data);
    } catch (error: any) {
      setResult({ error: error?.message || "An error occurred" });
    } finally {
      setLoading(false);
    }
  };

  const handleProcessQueue = async () => {
    try {
      setLoading(true);
      const response = await fetch(`${API_URL}/sqs/queue/process`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ eventId, batchSize: 10 }),
      });
      const data = await response.json();
      setResult(data);
    } catch (error: any) {
      setResult({ error: error?.message || "An error occurred" });
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="container mx-auto p-4">
      <h1 className="text-2xl font-bold mb-6">SQS Testing Page</h1>

      <Card className="mb-6">
        <CardHeader>
          <CardTitle>Input Parameters</CardTitle>
        </CardHeader>
        <CardContent>
          <div className="space-y-4">
            <div>
              <label className="block text-sm font-medium mb-1">User ID</label>
              <Input
                value={userId}
                onChange={(e) => setUserId(e.target.value)}
                placeholder="Enter user ID"
              />
            </div>
            <div>
              <label className="block text-sm font-medium mb-1">Event ID</label>
              <Input
                value={eventId}
                onChange={(e) => setEventId(e.target.value)}
                placeholder="Enter event ID"
              />
            </div>
          </div>
        </CardContent>
      </Card>

      <div className="grid grid-cols-2 gap-4 mb-6">
        <Button
          onClick={handleJoinQueue}
          disabled={loading || !userId || !eventId}
        >
          Join Queue
        </Button>
        <Button
          onClick={handleGetPosition}
          disabled={loading || !userId || !eventId}
        >
          Get Position
        </Button>
        <Button
          onClick={handleGetStatus}
          disabled={loading || !userId || !eventId}
        >
          Get Status
        </Button>
        <Button onClick={handleProcessQueue} disabled={loading || !eventId}>
          Process Queue
        </Button>
      </div>

      {result && (
        <Card>
          <CardHeader>
            <CardTitle>Result</CardTitle>
          </CardHeader>
          <CardContent>
            <pre className="bg-gray-100 p-4 rounded overflow-auto">
              {JSON.stringify(result, null, 2)}
            </pre>
          </CardContent>
        </Card>
      )}
    </div>
  );
}
