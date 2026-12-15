import { toNextJsHandler } from "better-auth/next-js";
import { auth } from "@/lib/auth/server";

/** Serves every Better Auth endpoint under `/api/auth/*`. */
export const { POST, GET } = toNextJsHandler(auth);
