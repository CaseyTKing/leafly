// Error reporting for real failures. Dev builds print to the console;
// release builds stay quiet (no uids or error details in device logs).
// This is the one place to plug in a crash reporter (e.g. Sentry) later.
export function logError(context, err) {
  if (__DEV__) console.warn(`[${context}]`, err?.code ?? '', err?.message ?? err);
}
