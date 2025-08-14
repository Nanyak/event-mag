"use client";
import { useState, useRef, useEffect } from "react";
import { Button } from "@/components/ui/button";
import QrScanner from "qr-scanner";
import Sidebar from "@/components/organizer/Sidebar";

export default function CheckinPage() {
  const [qrResult, setQrResult] = useState<string | null>(null);
  const [checkinStatus, setCheckinStatus] = useState<string | null>(null);
  const videoRef = useRef<HTMLVideoElement>(null);
  const lastQrRef = useRef<{ value: string | null; time: number }>({
    value: null,
    time: 0,
  });
  const isCheckingInRef = useRef(false);

  useEffect(() => {
    let scanner: QrScanner | null = null;
    if (videoRef.current) {
      scanner = new QrScanner(
        videoRef.current,
        async (decodedText) => {
          const qrToken =
            typeof decodedText === "string" ? decodedText : decodedText.data;
          const now = Date.now();
          // Ignore if same QR scanned within last 5 seconds
          if (
            lastQrRef.current.value === qrToken &&
            now - lastQrRef.current.time < 5000
          )
            return;
          lastQrRef.current = { value: qrToken, time: now };
          setQrResult(qrToken);
          if (isCheckingInRef.current) return;
          isCheckingInRef.current = true;
          // Call check-in API
          try {
            const res = await fetch(
              "http://localhost:3001/purchases/qr/checkin",
              {
                method: "PUT",
                headers: { "Content-Type": "application/json" },
                body: JSON.stringify({ qrToken }),
                credentials: "include",
              }
            );
            if (!res.ok) {
              const error = await res.json();
              if (error.message && error.message.includes("event creator")) {
                setCheckinStatus(
                  "Only the event creator can check in tickets for this event."
                );
              } else if (
                error.message &&
                error.message.includes("after the event date")
              ) {
                setCheckinStatus(
                  "Check-in is only allowed within 11 hours before the event date."
                );
              } else {
                setCheckinStatus(
                  "Check-in failed or ticket has already been checked in."
                );
              }
              return;
            }
            setCheckinStatus("Check-in successful!");
          } catch (err) {
            setCheckinStatus(
              "Check-in failed or ticket has already been checked in."
            );
          } finally {
            setTimeout(() => {
              isCheckingInRef.current = false;
            }, 2000);
          }
        },
        { highlightScanRegion: true }
      );
      scanner.start();
    }
    return () => {
      scanner?.stop();
    };
  }, []);

  return (
    <div className="flex min-h-screen bg-gray-50">
      <Sidebar />
      <div className="flex-1 flex flex-col items-center py-10">
        <div className="w-full max-w-xl bg-white rounded-xl shadow-lg p-8">
          <h1 className="text-3xl font-bold mb-6 text-gray-800">
            Event Ticket Check-in
          </h1>
          {/* QR Scanner Section */}
          <div className="mb-8">
            <h2 className="text-lg font-semibold mb-3 text-gray-700">
              Scan QR code with camera
            </h2>
            <div className="w-72 h-72 bg-gray-100 rounded-lg overflow-hidden flex items-center justify-center border border-gray-200">
              <video ref={videoRef} style={{ width: 288, height: 288 }} />
            </div>
            {qrResult && (
              <div className="mt-3 text-green-700 font-semibold text-sm">
                QR: {qrResult}
              </div>
            )}
            {checkinStatus && (
              <div className="mt-2 font-semibold text-sm text-pink-600">
                {checkinStatus}
              </div>
            )}
          </div>
          {/* QR Scan from Image Section */}
          <div className="mb-2">
            <h2 className="text-lg font-semibold mb-3 text-gray-700">
              Or upload QR image
            </h2>
            <input
              type="file"
              accept="image/*"
              onChange={async (e) => {
                const file = e.target.files?.[0];
                if (file) {
                  if (isCheckingInRef.current) return;
                  isCheckingInRef.current = true;
                  try {
                    const result = await QrScanner.scanImage(file, {
                      returnDetailedScanResult: true,
                    });
                    const qrToken = result.data;
                    setQrResult(qrToken);
                    // Call check-in API
                    try {
                      const res = await fetch(
                        "http://localhost:3001/purchases/qr/checkin",
                        {
                          method: "PUT",
                          headers: { "Content-Type": "application/json" },
                          body: JSON.stringify({ qrToken }),
                          credentials: "include",
                        }
                      );
                      if (!res.ok) {
                        const error = await res.json();
                        if (
                          error.message &&
                          error.message.includes("event creator")
                        ) {
                          setCheckinStatus(
                            "Only the event creator can check in tickets for this event."
                          );
                        } else if (
                          error.message &&
                          error.message.includes("after the event date")
                        ) {
                          setCheckinStatus(
                            "Check-in is only allowed within 11 hours before the event date."
                          );
                        } else {
                          setCheckinStatus(
                            "Check-in failed or ticket has already been checked in."
                          );
                        }
                        return;
                      }
                      setCheckinStatus("Check-in successful!");
                    } catch (err) {
                      setCheckinStatus(
                        "Check-in failed or ticket has already been checked in."
                      );
                    }
                  } catch (err) {
                    setQrResult("No QR code found in the image.");
                    setCheckinStatus(null);
                  } finally {
                    setTimeout(() => {
                      isCheckingInRef.current = false;
                    }, 2000);
                  }
                }
              }}
              className="mb-2 block w-full text-sm text-gray-600 file:mr-4 file:py-2 file:px-4 file:rounded-lg file:border-0 file:text-sm file:font-semibold file:bg-pink-50 file:text-pink-700 hover:file:bg-pink-100"
            />
          </div>
        </div>
      </div>
    </div>
  );
}
