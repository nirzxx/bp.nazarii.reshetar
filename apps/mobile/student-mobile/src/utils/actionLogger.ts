export function logSuccess(action: string) {
  if (__DEV__) {
    console.log(`OK ${action}`);
  }
}

export function logFail(action: string) {
  if (__DEV__) {
    console.log(`FAIL ${action}`);
  }
}
