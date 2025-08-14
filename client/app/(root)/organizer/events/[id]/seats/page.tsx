"use client";
import { useSearchParams, useParams } from "next/navigation";
import { useQuery } from "@tanstack/react-query";
import { Card } from "@/components/ui/card";

export default function EventSeatsPage() {
  const params = useParams();
  const searchParams = useSearchParams();
  const eventId = params.id;
  const showingId = searchParams.get("showingId");

  const { data, isLoading, error } = useQuery({
    queryKey: ["event-seats", eventId, showingId],
    queryFn: async () => {
      const res = await fetch(
        `http://localhost:3001/events/${eventId}/seats?showingId=${showingId}`,
        { credentials: "include" }
      );
      if (!res.ok) throw new Error("Failed to fetch event seats");
      return res.json();
    },
    enabled: !!eventId && !!showingId,
  });

  if (isLoading) return <div>Loading...</div>;
  if (error) return <div className="text-red-500">Error: {error.message}</div>;

  return (
    <div>
      <h1 className="text-2xl font-bold mb-4">Sơ đồ ghế sự kiện</h1>
      <Card className="p-6 mb-4">
        {data?.seats?.map((seat: any) => (
          <div key={seat.id}>
            Ghế: {seat.label} - {seat.status}
          </div>
        ))}
      </Card>
    </div>
  );
}
