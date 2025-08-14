"use client";
import { Card } from "@/components/ui/card";
import { CircularProgress } from "@mui/material";
import { useMemo } from "react";
import {
  Chart as ChartJS,
  CategoryScale,
  LinearScale,
  PointElement,
  LineElement,
  Title,
  Tooltip,
  Legend,
} from "chart.js";
import { Line } from "react-chartjs-2";
import { useParams } from "next/navigation";
import { useQuery } from "@tanstack/react-query";

ChartJS.register(
  CategoryScale,
  LinearScale,
  PointElement,
  LineElement,
  Title,
  Tooltip,
  Legend
);

type EventSummary = {
  revenue: number;
  totalRevenue: number;
  ticketsSold: number;
  totalTickets: number;
  ticketsByType: {
    name: string;
    price: number;
    sold: number;
    total: number;
    locked?: number;
  }[];
  views: number;
  chart?: {
    labels: string[];
    revenue: number[];
    tickets: number[];
  };
};

async function fetchEventSummary(eventId: string): Promise<EventSummary> {
  const res = await fetch(`http://localhost:3001/events/${eventId}/summary`);
  if (!res.ok) throw new Error("Failed to fetch event summary");
  return res.json();
}

export default function EventSummaryPage() {
  const params = useParams();
  const eventId = params.id as string;
  const { data, isLoading, error } = useQuery<EventSummary>({
    queryKey: ["event-summary", eventId],
    queryFn: () => fetchEventSummary(eventId),
    enabled: !!eventId,
  });

  // Move hooks before any return
  const revenuePercent = useMemo(
    () =>
      data && data.totalRevenue
        ? Math.round((data.revenue / data.totalRevenue) * 100)
        : 0,
    [data]
  );
  const ticketsPercent = useMemo(
    () =>
      data && data.totalTickets
        ? Math.round((data.ticketsSold / data.totalTickets) * 100)
        : 0,
    [data]
  );

  if (isLoading) return <div>Loading...</div>;
  if (error)
    return (
      <div className="text-red-500">
        Error: {error instanceof Error ? error.message : String(error)}
      </div>
    );
  if (!data) return null;

  const getProgressColor = (value: number) => {
    if (value < 33) return "#FF3B30"; // red
    if (value < 66) return "#FFA800"; // yellow
    return "#4CD964"; // green
  };

  return (
    <div className="px-8 py-6">
      <h1 className="text-2xl font-bold mb-6 text-gray-900">Event Summary</h1>
      <div className="flex gap-6 mb-8">
        <Card className="bg-white shadow-md rounded-xl flex-1 flex flex-col justify-between p-6">
          <div className="text-lg font-semibold mb-2 text-gray-700">
            Revenue
          </div>
          <div className="text-2xl font-bold text-indigo-600">
            {data.revenue.toLocaleString()} ₫
          </div>
          <div className="text-sm text-gray-400">
            Total:{" "}
            <span className="font-semibold text-gray-700">
              {data.totalRevenue.toLocaleString()} ₫
            </span>
          </div>
        </Card>
        <div
          className="relative flex items-center justify-center bg-white shadow-md rounded-xl"
          style={{ width: 100, height: 100 }}
        >
          {/* Track (background) */}
          <CircularProgress
            variant="determinate"
            value={100}
            size={100}
            thickness={8}
            sx={{ color: "#e5e7eb" }}
          />
          {/* Progress arc */}
          <CircularProgress
            variant="determinate"
            value={revenuePercent}
            size={100}
            thickness={8}
            sx={{
              color: getProgressColor(revenuePercent),
              position: "absolute",
              left: 0,
              top: 0,
            }}
          />
          <span
            className="absolute text-xl font-bold"
            style={{ color: getProgressColor(revenuePercent) }}
          >
            {revenuePercent}%
          </span>
        </div>
        <Card className="bg-white shadow-md rounded-xl flex-1 flex flex-col justify-between p-6">
          <div className="text-lg font-semibold mb-2 text-gray-700">
            Tickets Sold
          </div>
          <div className="text-2xl font-bold text-indigo-600">
            {data.ticketsSold} tickets
          </div>
          <div className="text-sm text-gray-400">
            Total:{" "}
            <span className="font-semibold text-gray-700">
              {data.totalTickets}
            </span>{" "}
            tickets
          </div>
        </Card>
        <div
          className="relative flex items-center justify-center bg-white shadow-md rounded-xl"
          style={{ width: 100, height: 100 }}
        >
          {/* Track (background) */}
          <CircularProgress
            variant="determinate"
            value={100}
            size={100}
            thickness={8}
            sx={{ color: "#e5e7eb" }}
          />
          {/* Progress arc */}
          <CircularProgress
            variant="determinate"
            value={ticketsPercent}
            size={100}
            thickness={8}
            sx={{
              color: getProgressColor(ticketsPercent),
              position: "absolute",
              left: 0,
              top: 0,
            }}
          />
          <span
            className="absolute text-xl font-bold"
            style={{ color: getProgressColor(ticketsPercent) }}
          >
            {ticketsPercent}%
          </span>
        </div>
      </div>
      {/* Chart */}
      <Card className="bg-white rounded-xl p-6 mb-6 shadow">
        <div className="text-gray-800 mb-2 font-semibold">
          Revenue & Tickets Sold Chart
        </div>
        <Line
          data={{
            labels: data.chart?.labels || [],
            datasets: [
              {
                label: "Revenue",
                data: data.chart?.revenue || [],
                borderColor: "#6366f1", // indigo
                backgroundColor: "#6366f1",
                yAxisID: "y",
                tension: 0.4,
                borderWidth: 3,
                pointRadius: 5,
                pointBackgroundColor: "#fff",
                pointBorderColor: "#6366f1",
                fill: false,
              },
              {
                label: "Tickets Sold",
                data: data.chart?.tickets || [],
                borderColor: "#ff9800", // strong orange
                backgroundColor: "#ff9800",
                yAxisID: "y1",
                tension: 0.4,
                borderWidth: 3,
                pointRadius: 5,
                pointBackgroundColor: "#fff",
                pointBorderColor: "#ff9800",
                fill: false,
              },
            ],
          }}
          options={{
            responsive: true,
            interaction: {
              mode: "index",
              intersect: false,
            },
            plugins: {
              title: {
                display: true,
                text: "Revenue & Tickets Sold by Day Chart",
              },
              legend: {
                display: true,
                position: "top",
                align: "center",
                labels: {
                  color: "#222",
                  font: { size: 16, weight: "bold" },
                  usePointStyle: true,
                  padding: 20,
                },
              },
            },
            scales: {
              x: {
                ticks: { color: "#222", font: { size: 14 } },
                grid: { color: "#eee" },
              },
              y: {
                type: "linear",
                display: true,
                position: "left",
                title: {
                  display: true,
                  text: "Revenue",
                  color: "#6366f1",
                  font: { size: 14 },
                },
                ticks: { color: "#6366f1", font: { size: 14 } },
                grid: { color: "#eee" },
              },
              y1: {
                type: "linear",
                display: true,
                position: "right",
                title: {
                  display: true,
                  text: "Tickets Sold",
                  color: "#ff9800",
                  font: { size: 14 },
                },
                ticks: { color: "#ff9800", font: { size: 14 } },
                grid: { drawOnChartArea: false },
              },
            },
          }}
        />
      </Card>
      {/* Ticket type table */}
      <Card className="bg-white rounded-xl p-6 shadow">
        <div className="text-lg font-semibold mb-4 text-gray-800">
          Tickets Sold
        </div>
        <table className="w-full text-gray-800">
          <thead>
            <tr className="bg-gray-100 text-gray-800">
              <th className="py-2 px-4 text-left">Ticket Type</th>
              <th className="py-2 px-4 text-left">Price</th>
              <th className="py-2 px-4 text-left">Sold</th>
              <th className="py-2 px-4 text-left">Locked</th>
              <th className="py-2 px-4 text-left">Sold Percentage</th>
            </tr>
          </thead>
          <tbody>
            {data.ticketsByType.map((ticket, i) => {
              const percent = ticket.total
                ? Math.round((ticket.sold / ticket.total) * 100)
                : 0;
              return (
                <tr key={i} className="border-b border-gray-200 text-gray-700">
                  <td className="py-2 px-4">{ticket.name}</td>
                  <td className="py-2 px-4">
                    {ticket.price.toLocaleString()} ₫
                  </td>
                  <td className="py-2 px-4">
                    {ticket.sold} / {ticket.total}
                  </td>
                  <td className="py-2 px-4">{ticket.locked}</td>
                  <td className="py-2 px-4">
                    <div className="flex items-center gap-2">
                      <div className="w-32 h-2 bg-gray-200 rounded-full overflow-hidden">
                        <div
                          style={{ width: `${percent}%` }}
                          className="h-2 bg-indigo-500"
                        />
                      </div>
                      <span className="text-indigo-600 font-bold">
                        {percent}%
                      </span>
                    </div>
                  </td>
                </tr>
              );
            })}
          </tbody>
        </table>
      </Card>
    </div>
  );
}
