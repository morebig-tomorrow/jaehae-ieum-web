export async function inspectorDraft<T>(reportId: number, change?: { draft: T | null }): Promise<T | undefined> {
  const database = await new Promise<IDBDatabase>((resolve, reject) => {
    const request = indexedDB.open("jaehae-ieum-inspection", 1);
    request.onupgradeneeded = () => request.result.createObjectStore("drafts");
    request.onsuccess = () => resolve(request.result);
    request.onerror = () => reject(request.error);
  });

  try {
    return await new Promise<T | undefined>((resolve, reject) => {
      const transaction = database.transaction("drafts", change ? "readwrite" : "readonly");
      const store = transaction.objectStore("drafts");
      const request = !change
        ? store.get(reportId)
        : change.draft == null
          ? store.delete(reportId)
          : store.put(change.draft, reportId);
      transaction.oncomplete = () => resolve(change ? undefined : request.result as T | undefined);
      transaction.onerror = () => reject(transaction.error);
      transaction.onabort = () => reject(transaction.error);
    });
  } finally {
    database.close();
  }
}
