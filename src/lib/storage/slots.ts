/** The only two things the save code needs from a database. */
export interface Slots {
  get(key: string): Promise<unknown>
  put(key: string, value: unknown): Promise<void>
}

const STORE = 'slots'

export function openSlots(name = 'zudrat'): Promise<Slots> {
  return new Promise((resolve, reject) => {
    const open = indexedDB.open(name, 1)
    open.onupgradeneeded = () => open.result.createObjectStore(STORE)
    open.onerror = () => reject(open.error)
    open.onsuccess = () => {
      const db = open.result
      resolve({
        get: (key) =>
          new Promise((done, fail) => {
            const request = db.transaction(STORE).objectStore(STORE).get(key)
            request.onsuccess = () => done(request.result)
            request.onerror = () => fail(request.error)
          }),
        put: (key, value) =>
          new Promise((done, fail) => {
            const tx = db.transaction(STORE, 'readwrite', { durability: 'strict' })
            tx.objectStore(STORE).put(value, key)
            tx.oncomplete = () => done()
            tx.onabort = tx.onerror = () => fail(tx.error)
          }),
      })
    }
  })
}
