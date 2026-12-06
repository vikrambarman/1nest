export interface OtpProvider {
  sendOtp: (phone: string, code: string) => Promise<void>;
}

class ConsoleOtpProvider implements OtpProvider {
  async sendOtp(phone: string, code: string): Promise<void> {
    console.log(`[DEV OTP] phone=${phone} code=${code}`);
  }
}

export function getOtpProvider(): OtpProvider {
  // Later:
  // if (process.env.OTP_MODE === "sms") return new Fast2SmsOtpProvider();

  return new ConsoleOtpProvider();
}