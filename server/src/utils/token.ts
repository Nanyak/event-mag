import jwt from "jsonwebtoken";
import { SignOptions } from "jsonwebtoken";

export const signToken = (payload: object, options: SignOptions) => {
    return jwt.sign(payload, process.env.JWT_SECRET!, options);
}; 