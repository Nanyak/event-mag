import { PutObjectCommand, S3Client } from "@aws-sdk/client-s3";
import crypto from "crypto";
import { promisify } from "util";
const randomBytes = promisify(crypto.randomBytes);
import { getSignedUrl } from "@aws-sdk/s3-request-presigner";
// Get credentials from environment variables
const region = process.env.AWS_REGION || "us-east-1";
const bucketName = process.env.AWS_BUCKET_NAME;
const accessKey = process.env.AWS_ACCESS_KEY;
const secretAccessKey = process.env.AWS_SECRET_ACCESS_KEY;

if (!accessKey || !secretAccessKey || !bucketName) {
  throw new Error("AWS credentials or bucket name are not defined");
}
// Create S3 service object with path style URLs
const s3 = new S3Client({
  region,
  credentials: {
    accessKeyId: accessKey,
    secretAccessKey: secretAccessKey,
  },
});

export async function generateUploadURL(key: string) {
  if (!key) {
    throw new Error("Key is required for S3 upload");
  }

  const putObjectCommand = new PutObjectCommand({
    Bucket: bucketName,
    Key: key,
  });

  const signedUrl = await getSignedUrl(s3, putObjectCommand, {
    expiresIn: 60 * 5, // URL expires in 5 minutes
  });

  return { url: signedUrl };
}