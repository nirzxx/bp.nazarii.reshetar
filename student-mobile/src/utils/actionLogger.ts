export function logSuccess(action: string) {
  console.log(`OK ${action}`);
}

export function logFail(action: string, details?: string) {
  if (details) {
    console.log(`FAIL ${action} :: ${details}`);
    return;
  }
  console.log(`FAIL ${action}`);
}
