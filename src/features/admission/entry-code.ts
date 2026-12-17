const prefix = "casuum:entry:";

export function parseEntryCode(code: string) {
  const pass = code.startsWith(prefix) ? code.slice(prefix.length) : "";
  return /^[a-f0-9]{64}$/.test(pass) ? pass : null;
}

export function validAdmissionCount(count: number, max: number) {
  return Number.isSafeInteger(count) && count >= 1 && count <= max;
}
