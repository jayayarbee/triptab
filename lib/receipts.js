export const receiptIdPattern = /^[0-9a-f]{8}(?:-[0-9a-f]{4}){3}-[0-9a-f]{12}$/i;
export const maxReceiptBytes = 3 * 1024 * 1024;
export const receiptTypes = ["image/jpeg", "image/png", "image/webp"];

export function receiptFormat(bytes) {
  const matches = (offset, signature) => signature.every((byte, index) => bytes[offset + index] === byte);
  if (matches(0, [255, 216, 255])) return "image/jpeg";
  if (matches(0, [137, 80, 78, 71, 13, 10, 26, 10])) return "image/png";
  if (matches(0, [82, 73, 70, 70]) && matches(8, [87, 69, 66, 80])) return "image/webp";
  return null;
}
