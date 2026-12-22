export type Health = { status: string };

async function getJson<T>(path: string): Promise<T> {
  const response = await fetch(path);
  if (!response.ok) {
    throw new Error(`GET ${path} respondió HTTP ${response.status}`);
  }
  return response.json();
}

export const getHealth = () => getJson<Health>("/api/health");
