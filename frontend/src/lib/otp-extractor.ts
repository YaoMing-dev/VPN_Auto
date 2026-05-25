export function extractOtp(text: string) {
  const priority = text.match(
    /(?:code|otp|verification|verify|ma|mã|xac minh|xác minh)[^\d]{0,20}(\d{4,8})/iu,
  );
  if (priority?.[1]) return priority[1];
  return text.match(/\b\d{4,8}\b/)?.[0] || null;
}
