import { notFound } from "next/navigation";

/** Keep a small helper for API 404 handling now that section flags are gone. */
export async function creditCardOrNotFound<T>(load: () => Promise<T>): Promise<T> {
  try {
    return await load();
  } catch (error) {
    if (error instanceof Error && "status" in error && (error as { status?: unknown }).status === 404) {
      notFound();
    }
    throw error;
  }
}
