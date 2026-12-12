export const BLOCKSPACE_DATA_URL =
  "https://raw.githubusercontent.com/37ng/bitcoin-private-blockspace/main";

export async function fetchBlockspace<T>(path: string): Promise<T> {
  const url = `${BLOCKSPACE_DATA_URL}/${path}`;
  const res = await fetch(url);
  if (!res.ok) {
    throw new Error(`${url}: ${res.status} ${res.statusText}`);
  }
  return (await res.json()) as T;
}
