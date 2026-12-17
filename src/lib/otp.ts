export const OTP_MOBILE_KEY = "sc-otp-mobile";
export const OTP_NAME_KEY = "sc-otp-name";
export const REMEMBER_MOBILE_KEY = "sc-remember-mobile";

// DEMO ONLY: replace both functions with calls to your backend.
export async function sendOtp(mobile: string): Promise<void> {
  console.info(`Demo OTP for +91 ${mobile}: 123456`);
}

export async function verifyOtp(mobile: string, otp: string): Promise<void> {
  if (!mobile || otp !== "123456") throw new Error("Incorrect OTP. Please try again.");
}
