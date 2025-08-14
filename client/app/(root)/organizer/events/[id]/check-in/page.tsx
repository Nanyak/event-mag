"use client";
import { useParams } from "next/navigation";
import { useQuery } from "@tanstack/react-query";
import { Card } from "@/components/ui/card";

export default function EventCheckinStatsPage() {
  const params = useParams();
  const eventId = params.id as string;

  // Fetch check-in stats for the event
  const {
    data: stats,
    isLoading,
    error,
  } = useQuery({
    queryKey: ["event-checkin-stats", eventId],
    queryFn: async () => {
      const res = await fetch(
        `http://localhost:3001/events/${eventId}/checkin-stats`,
        { credentials: "include" }
      );
      if (!res.ok) throw new Error("Failed to fetch check-in stats");
      return res.json();
    },
    enabled: !!eventId,
  });

  if (isLoading) return <div>Loading...</div>;
  if (error || !stats) return <div>Error loading data</div>;

  return (
    <div className="px-8 py-6">
      <h1 className="text-2xl font-bold mb-6 text-gray-900">
        Check-in Summary
      </h1>
      {/* Overview */}
      <div className="flex gap-6 mb-8">
        <Card className="bg-white shadow-md rounded-xl p-6 flex-1 flex items-center gap-8">
          <div>
            <div className="text-gray-500 mb-2">Checked-in</div>
            <div className="text-3xl font-bold text-primary">
              {stats.totalCheckedIn} tickets
            </div>
            <div className="text-gray-400 mt-2">
              Sold{" "}
              <span className="font-semibold text-gray-700">
                {stats.totalSold}
              </span>{" "}
              tickets
            </div>
          </div>
          <div className="flex items-center justify-center">
            <div className="relative w-24 h-24">
              <svg viewBox="0 0 100 100" className="w-full h-full">
                <circle
                  cx="50"
                  cy="50"
                  r="45"
                  fill="none"
                  stroke="#e5e7eb"
                  strokeWidth="10"
                />
                <circle
                  cx="50"
                  cy="50"
                  r="45"
                  fill="none"
                  stroke="#6366f1"
                  strokeWidth="10"
                  strokeDasharray={2 * Math.PI * 45}
                  strokeDashoffset={
                    2 * Math.PI * 45 * (1 - stats.checkinRate / 100)
                  }
                  strokeLinecap="round"
                  style={{ transition: "stroke-dashoffset 0.5s" }}
                />
                <text
                  x="50"
                  y="54"
                  textAnchor="middle"
                  fontSize="22"
                  fill="#6366f1"
                  fontWeight="bold"
                >
                  {stats.checkinRate}%
                </text>
              </svg>
            </div>
          </div>
        </Card>
      </div>
      {/* Details */}
      <Card className="p-6 bg-white shadow-md rounded-xl">
        <div className="text-lg font-semibold mb-3 text-gray-900">Details</div>
        <div className="rounded-xl overflow-hidden">
          <table className="w-full text-gray-900 bg-white">
            <thead>
              <tr className="bg-gray-100 text-gray-600">
                <th className="py-3 px-4 text-left">Ticket Type</th>
                <th className="py-3 px-4 text-left">Price</th>
                <th className="py-3 px-4 text-left">Checked-in</th>
                <th className="py-3 px-4 text-left">Check-in Rate</th>
              </tr>
            </thead>
            <tbody>
              {stats.byType.map((t: any) => (
                <tr key={t.name} className="border-b border-gray-200">
                  <td className="py-3 px-4">{t.name}</td>
                  <td className="py-3 px-4">
                    {Number(t.price).toLocaleString()}đ
                  </td>
                  <td className="py-3 px-4">
                    {t.checkedIn} / {t.sold}
                  </td>
                  <td className="py-3 px-4">
                    <div className="flex items-center gap-2">
                      <div className="w-48 h-2 bg-gray-200 rounded-full overflow-hidden">
                        <div
                          style={{ width: `${t.checkinRate}%` }}
                          className="h-2 bg-indigo-500"
                        />
                      </div>
                      <span className="text-indigo-600 font-bold">
                        {t.checkinRate}%
                      </span>
                    </div>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </Card>
    </div>
  );
}
