export const BLOCKSPACE_DATA_URL =
  "https://raw.githubusercontent.com/37ng/bitcoin-private-blockspace/0418c0a15ef16e12d34594b94b6f59560705fa81";

export async function fetchBlockspace<T>(path: string): Promise<T> {
  const url = `${BLOCKSPACE_DATA_URL}/${path}`;
  const res = await fetch(url);
  if (!res.ok) {
    throw new Error(`${url}: ${res.status} ${res.statusText}`);
  }
  return (await res.json()) as T;
}
