"use client";
import { useState, useRef, useEffect } from "react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import Image from "next/image";
import { getUserData } from "@/app/utils/cookies";
import QrScanner from "qr-scanner";

export default function UploadPage() {
  const [file, setFile] = useState<File | null>(null);
  const [preview, setPreview] = useState<string>("");
  const [uploading, setUploading] = useState(false);
  const [uploadedUrl, setUploadedUrl] = useState<string>("");
  const [qrResult, setQrResult] = useState<string | null>(null);
  const [checkinStatus, setCheckinStatus] = useState<string | null>(null);
  const user = getUserData();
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
              if (
                error.message &&
                error.message.includes("after the event date")
              ) {
                setCheckinStatus(
                  "Check-in is only allowed within 11 hours before the event date."
                );
              } else {
                setCheckinStatus("Check-in failed or already checked in.");
              }
              return;
            }
            setCheckinStatus("Check-in successful!");
          } catch (err) {
            setCheckinStatus("Check-in failed or already checked in.");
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

  const handleFileChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    const selectedFile = e.target.files?.[0];
    if (selectedFile) {
      setFile(selectedFile);
      // Create preview URL
      const previewUrl = URL.createObjectURL(selectedFile);
      setPreview(previewUrl);
    }
  };

  const handleUpload = async () => {
    if (!file) return;

    try {
      setUploading(true);
      // Get signed URL from server
      const response = await fetch("http://localhost:3001/s3/upload-url", {
        method: "POST",
        credentials: "include",
        body: JSON.stringify({ key: file.name + user.username }),
      });

      if (!response.ok) {
        throw new Error("Failed to get upload URL");
      }

      const res = await response.json();
      console.log(res.uploadURL.url);
      // Upload file to S3
      const uploadResponse = await fetch(res.uploadURL.url, {
        method: "PUT",
        body: file,
        headers: {
          "Content-Type": file.type,
        },
      });

      if (!uploadResponse.ok) {
        throw new Error("Failed to upload file");
      }

      // Get the file URL from the response
      const fileUrl = res.uploadURL.url.split("?")[0];
      setUploadedUrl(fileUrl);
      console.log("File uploaded successfully:", fileUrl);

      // Clear the form
      setFile(null);
      setPreview("");
    } catch (error) {
      console.error("Error uploading file:", error);
    } finally {
      setUploading(false);
    }
  };

  return (
    <div className="container mx-auto py-8">
      <h1 className="text-2xl font-bold mb-6">Test S3 Upload</h1>

      <div className="space-y-4">
        <div className="flex items-center gap-4">
          <Input
            type="file"
            accept="image/*"
            onChange={handleFileChange}
            className="max-w-xs"
          />
          <Button onClick={handleUpload} disabled={!file || uploading}>
            {uploading ? "Uploading..." : "Upload"}
          </Button>
        </div>

        {preview && (
          <div className="mt-4">
            <p className="text-sm text-muted-foreground mb-2">Preview:</p>
            <div className="relative w-40 h-40">
              <Image
                src={preview}
                alt="Preview"
                fill
                className="object-cover rounded-lg"
              />
            </div>
          </div>
        )}

        {uploadedUrl && (
          <div className="mt-4">
            <p className="text-sm text-muted-foreground mb-2">
              Uploaded Image:
            </p>
            <div className="relative w-40 h-40">
              <Image
                src={uploadedUrl}
                alt="Uploaded"
                fill
                className="object-cover rounded-lg"
              />
            </div>
            <p className="text-xs text-muted-foreground mt-2 break-all">
              {uploadedUrl}
            </p>
          </div>
        )}
      </div>

      {/* QR Scanner Section */}
      <div className="mt-8">
        <h2 className="text-xl font-bold mb-2">QR Scanner</h2>
        <div className="w-64 h-64 bg-gray-100 rounded-lg overflow-hidden flex items-center justify-center">
          <video ref={videoRef} style={{ width: 256, height: 256 }} />
        </div>
        {qrResult && (
          <div className="mt-2 text-green-600 font-semibold">
            QR Result: {qrResult}
          </div>
        )}
        {checkinStatus && (
          <div className="mt-2 font-semibold">{checkinStatus}</div>
        )}
      </div>
      {/* QR Scan from Image Section */}
      <div className="mt-8">
        <h2 className="text-xl font-bold mb-2">Scan QR from Image</h2>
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
                setQrResult(result.data);
                // Call check-in API
                try {
                  const res = await fetch(
                    "http://localhost:3001/purchases/qr/checkin",
                    {
                      method: "PUT",
                      headers: { "Content-Type": "application/json" },
                      body: JSON.stringify({ qrToken: result.data }),
                      credentials: "include",
                    }
                  );
                  if (!res.ok) {
                    const error = await res.json();
                    if (
                      error.message &&
                      error.message.includes("after the event date")
                    ) {
                      setCheckinStatus(
                        "Check-in is only allowed within 11 hours before the event date."
                      );
                    } else {
                      setCheckinStatus(
                        "Check-in failed or already checked in."
                      );
                    }
                    return;
                  }
                  setCheckinStatus("Check-in successful!");
                } catch (err) {
                  setCheckinStatus("Check-in failed or already checked in.");
                }
              } catch (err) {
                setQrResult("No QR code found in image.");
                setCheckinStatus(null);
              } finally {
                setTimeout(() => {
                  isCheckingInRef.current = false;
                }, 2000);
              }
            }
          }}
          className="mb-2"
        />
      </div>
    </div>
  );
}
