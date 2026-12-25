// Browser previews hold sessions in memory only.
export async function openVault() {
  const items = new Map<string, string>();
  return {
    getString: (k: string) => items.get(k),
    set: (k: string, v: string) => items.set(k, v),
    clearAll: () => items.clear(),
  };
}
