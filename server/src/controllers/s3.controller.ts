import { generateUploadURL } from "../services/s3.service";
import catchErrors from "../utils/catchErrors";

export const getUploadURL = catchErrors(async (req, res) => {
  console.log("Request body:", req.body); // Debug log
  const { key } = req.body;
  console.log("Extracted key:", key); // Debug log
  
  if (!key) {
    throw new Error("Key is required in request body");
  }
  const uploadURL = await generateUploadURL(key);
  res.json({ uploadURL });
});
