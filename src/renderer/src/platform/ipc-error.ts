/** IPC errors come wrapped by Electron: the rider only needs main's own words. */
export const ipcErrorText = (e: unknown): string =>
  (e instanceof Error ? e.message : String(e)).replace(/^Error invoking remote method '[^']+': /, '').replace(/^Error: /, '')
