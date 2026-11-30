import { NextResponse } from "next/server";
import { ZodError } from "zod";
import { ServiceError } from "@/server/services/artworkService";

export function handleApiError(err: unknown) {
  if (err instanceof ServiceError) {
    return NextResponse.json({ error: err.message }, { status: err.status });
  }

  if (err instanceof ZodError) {
    const firstIssue = err.issues[0]?.message ?? "Invalid request payload";
    return NextResponse.json({ error: firstIssue }, { status: 400 });
  }

  const message =
    err instanceof Error ? err.message : "An unexpected error occurred";
  return NextResponse.json({ error: message }, { status: 500 });
}
