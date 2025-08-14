import { Router } from "express";
import { getUploadURL } from "../controllers/s3.controller";

const s3Router = Router();

s3Router.post("/upload-url", getUploadURL);

export default s3Router;
