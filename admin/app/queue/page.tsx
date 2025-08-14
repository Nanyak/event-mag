"use client";
import { useState, useEffect } from "react";
import { Card } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from "@/components/ui/table";
import { Input } from "@/components/ui/input";
import { toast } from "sonner";
import { Switch } from "@/components/ui/switch";
import { Label } from "@/components/ui/label";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";

interface Event {
  _id: string;
  title: string;
  eventDate: string;
  category: string;
}

interface QueueStats {
  queueSize: number;
  activeUsers: number;
  processedUsers: number;
  lastProcessed: string;
  workerStatus: "running" | "stopped" | "error";
  batchSize: number;
  processingInterval: number;
}

interface QueueUser {
  _id: string;
  userId: string;
  position: number;
  status: "waiting" | "ready" | "processing" | "completed" | "expired";
  entryTime: string;
}

export default function QueueManagementPage() {
  const [events, setEvents] = useState<Event[]>([]);
  const [selectedEventId, setSelectedEventId] = useState<string | null>(null);
  const [stats, setStats] = useState<QueueStats | null>(null);
  const [users, setUsers] = useState<QueueUser[]>([]);
  const [loading, setLoading] = useState(true);
  const [batchSize, setBatchSize] = useState(10);
  const [processingInterval, setProcessingInterval] = useState(30);
  const [isWorkerRunning, setIsWorkerRunning] = useState(false);

  // Fetch all events
  const fetchEvents = async () => {
    try {
      const res = await fetch("http://localhost:3001/admin/events");
      const data = await res.json();
      setEvents(data);
    } catch (error) {
      console.error("Error fetching events:", error);
      toast.error("Failed to fetch events");
    }
  };

  const fetchQueueStats = async () => {
    if (!selectedEventId) return;
    try {
      const res = await fetch(
        `http://localhost:3001/admin/queue/events/${selectedEventId}/queue/stats`
      );
      const data = await res.json();
      setStats(data);
      setIsWorkerRunning(data.workerStatus === "running");
    } catch (error) {
      console.error("Error fetching queue stats:", error);
      toast.error("Failed to fetch queue stats");
    }
  };

  const fetchQueueUsers = async () => {
    if (!selectedEventId) return;
    try {
      const res = await fetch(
        `http://localhost:3001/admin/queue/events/${selectedEventId}/queue/users`
      );
      const data = await res.json();
      setUsers(data);
    } catch (error) {
      console.error("Error fetching queue users:", error);
      toast.error("Failed to fetch queue users");
    }
  };

  const startWorker = async () => {
    if (!selectedEventId) return;
    try {
      const res = await fetch(
        `http://localhost:3001/admin/queue/events/${selectedEventId}/queue/worker/start`,
        {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({
            batchSize,
            processingInterval,
          }),
        }
      );
      const data = await res.json();
      if (data.success) {
        toast.success("Queue worker started");
        setIsWorkerRunning(true);
        fetchQueueStats();
      }
    } catch (error) {
      console.error("Error starting worker:", error);
      toast.error("Failed to start queue worker");
    }
  };

  const stopWorker = async () => {
    if (!selectedEventId) return;
    try {
      const res = await fetch(
        `http://localhost:3001/admin/queue/events/${selectedEventId}/queue/worker/stop`,
        {
          method: "POST",
        }
      );
      const data = await res.json();
      if (data.success) {
        toast.success("Queue worker stopped");
        setIsWorkerRunning(false);
        fetchQueueStats();
      }
    } catch (error) {
      console.error("Error stopping worker:", error);
      toast.error("Failed to stop queue worker");
    }
  };

  const updateWorkerSettings = async () => {
    if (!selectedEventId) return;
    try {
      const res = await fetch(
        `http://localhost:3001/admin/queue/events/${selectedEventId}/queue/worker/settings`,
        {
          method: "PUT",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({
            batchSize,
            processingInterval,
          }),
        }
      );
      const data = await res.json();
      if (data.success) {
        toast.success("Worker settings updated");
        fetchQueueStats();
      }
    } catch (error) {
      console.error("Error updating worker settings:", error);
      toast.error("Failed to update worker settings");
    }
  };

  const processQueueBatch = async () => {
    if (!selectedEventId) return;
    try {
      const res = await fetch(
        `http://localhost:3001/admin/queue/events/${selectedEventId}/queue/process`,
        {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({ batchSize }),
        }
      );
      const data = await res.json();
      if (data.success) {
        toast.success(`Processed ${data.processed} users`);
        fetchQueueStats();
        fetchQueueUsers();
      }
    } catch (error) {
      console.error("Error processing queue batch:", error);
      toast.error("Failed to process queue batch");
    }
  };

  const clearQueue = async () => {
    if (!selectedEventId) return;
    if (
      !confirm(
        "Are you sure you want to clear the queue? This cannot be undone."
      )
    ) {
      return;
    }
    try {
      const res = await fetch(
        `http://localhost:3001/admin/queue/events/${selectedEventId}/queue/clear`,
        {
          method: "POST",
        }
      );
      const data = await res.json();
      if (data.success) {
        toast.success("Queue cleared successfully");
        fetchQueueStats();
        fetchQueueUsers();
      }
    } catch (error) {
      console.error("Error clearing queue:", error);
      toast.error("Failed to clear queue");
    }
  };

  useEffect(() => {
    fetchEvents();
  }, []);

  // Only fetch stats to get worker status when event changes
  useEffect(() => {
    if (!selectedEventId) return;
    fetchQueueStats();
  }, [selectedEventId]);

  // Only fetch queue data when worker is running
  useEffect(() => {
    if (!selectedEventId) return;
    fetchQueueStats();
    fetchQueueUsers();
    const interval = setInterval(() => {
      fetchQueueStats();
      fetchQueueUsers();
    }, 5000);
    return () => clearInterval(interval);
  }, [selectedEventId, isWorkerRunning]);

  return (
    <div className="container mx-auto py-6 space-y-6">
      <div className="flex justify-between items-center">
        <h1 className="text-2xl font-bold">Queue Management</h1>
      </div>

      {/* Event Selection */}
      <Card className="p-4">
        <div className="space-y-4">
          <Label>Select Event</Label>
          <Select
            value={selectedEventId || ""}
            onValueChange={(value) => {
              setSelectedEventId(value);
              setStats(null);
              setUsers([]);
            }}
          >
            <SelectTrigger className="w-[300px]">
              <SelectValue placeholder="Select an event" />
            </SelectTrigger>
            <SelectContent>
              {events.map((event) => (
                <SelectItem key={event._id} value={event._id}>
                  {event.title} (
                  {new Date(event.eventDate).toLocaleDateString()})
                </SelectItem>
              ))}
            </SelectContent>
          </Select>
        </div>
      </Card>

      {selectedEventId && (
        <>
          {/* Worker Control Panel */}
          <Card className="p-4">
            <h2 className="text-xl font-bold mb-4">Queue Worker Control</h2>
            <div className="grid grid-cols-2 gap-4">
              <div className="space-y-4">
                <div className="flex items-center space-x-2">
                  <Switch
                    checked={isWorkerRunning}
                    onCheckedChange={(checked) => {
                      if (checked) {
                        startWorker();
                      } else {
                        stopWorker();
                      }
                    }}
                  />
                  <Label>
                    Worker Status: {isWorkerRunning ? "Running" : "Stopped"}
                  </Label>
                </div>
                <div className="space-y-2">
                  <Label>Batch Size</Label>
                  <Input
                    type="number"
                    value={batchSize}
                    onChange={(e) => setBatchSize(Number(e.target.value))}
                    min={1}
                    max={50}
                  />
                </div>
                <div className="space-y-2">
                  <Label>Processing Interval (seconds)</Label>
                  <Input
                    type="number"
                    value={processingInterval}
                    onChange={(e) =>
                      setProcessingInterval(Number(e.target.value))
                    }
                    min={5}
                    max={300}
                  />
                </div>
                <Button onClick={updateWorkerSettings}>Update Settings</Button>
              </div>
              <div className="space-y-4">
                <div className="flex gap-2">
                  <Button
                    onClick={processQueueBatch}
                    disabled={!isWorkerRunning}
                  >
                    Process Batch
                  </Button>
                  <Button
                    variant="destructive"
                    onClick={clearQueue}
                    disabled={!isWorkerRunning}
                  >
                    Clear Queue
                  </Button>
                </div>
                <div className="text-sm text-gray-500">
                  <p>Last Processed: {stats?.lastProcessed || "Never"}</p>
                  <p>Current Batch Size: {stats?.batchSize || batchSize}</p>
                  <p>
                    Processing Interval:{" "}
                    {stats?.processingInterval || processingInterval}s
                  </p>
                </div>
              </div>
            </div>
          </Card>

          {/* Only show queue stats and users if worker is running */}
          {
            <>
              {/* Queue Statistics */}
              <Card className="p-4">
                <h2 className="text-xl font-bold mb-4">Queue Statistics</h2>
                <div className="grid grid-cols-4 gap-4">
                  <div>
                    <p className="text-sm text-gray-500">Queue Size</p>
                    <p className="text-2xl font-bold">
                      {stats?.queueSize || 0}
                    </p>
                  </div>
                  <div>
                    <p className="text-sm text-gray-500">Active Users</p>
                    <p className="text-2xl font-bold">
                      {stats?.activeUsers || 0}
                    </p>
                  </div>
                  <div>
                    <p className="text-sm text-gray-500">Processed Users</p>
                    <p className="text-2xl font-bold">
                      {stats?.processedUsers || 0}
                    </p>
                  </div>
                  <div>
                    <p className="text-sm text-gray-500">Last Processed</p>
                    <p className="text-2xl font-bold">
                      {stats?.lastProcessed || "Never"}
                    </p>
                  </div>
                </div>
              </Card>

              {/* Queue Users Table */}
              <Card className="p-4">
                <h2 className="text-xl font-bold mb-4">Queue Users</h2>
                <Table>
                  <TableHeader>
                    <TableRow>
                      <TableHead>Position</TableHead>
                      <TableHead>User ID</TableHead>
                      <TableHead>Status</TableHead>
                      <TableHead>Entry Time</TableHead>
                    </TableRow>
                  </TableHeader>
                  <TableBody>
                    {users.map((user) => (
                      <TableRow key={user._id}>
                        <TableCell>{user.position}</TableCell>
                        <TableCell>{user.userId}</TableCell>
                        <TableCell>
                          <span
                            className={`px-2 py-1 rounded-full text-xs ${
                              user.status === "ready"
                                ? "bg-green-100 text-green-800"
                                : user.status === "processing"
                                ? "bg-blue-100 text-blue-800"
                                : user.status === "completed"
                                ? "bg-gray-100 text-gray-800"
                                : "bg-yellow-100 text-yellow-800"
                            }`}
                          >
                            {user.status}
                          </span>
                        </TableCell>
                        <TableCell>
                          {new Date(user.entryTime).toLocaleString()}
                        </TableCell>
                      </TableRow>
                    ))}
                  </TableBody>
                </Table>
              </Card>
            </>
          }
        </>
      )}
    </div>
  );
}
