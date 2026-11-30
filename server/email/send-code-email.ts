import "server-only";
import { Resend } from "resend";
import { CODE_TTL_MS } from "@/server/auth/constants";

type Locale = "ka" | "en";

const texts = {
  en: {
    subject: "Your Car Cinema code",
    intro: "Your code is:",
    expires: (minutes: number) => `It expires in ${minutes} minutes.`,
    ignore: "If you did not ask for this code, ignore this email.",
  },
  ka: {
    subject: "თქვენი Car Cinema კოდი",
    intro: "თქვენი კოდია:",
    expires: (minutes: number) => `ის ${minutes} წუთში იწურება.`,
    ignore: "თუ ეს კოდი თქვენ არ მოგითხოვიათ, უგულებელყავით ეს წერილი.",
  },
};

export async function sendCodeEmail({
  email,
  code,
  locale,
}: {
  email: string;
  code: string;
  locale: Locale;
}) {
  const apiKey = process.env.RESEND_API_KEY;
  const from = process.env.EMAIL_FROM;

  if (!apiKey || !from) {
    throw new Error("RESEND_API_KEY or EMAIL_FROM is not set");
  }

  const resend = new Resend(apiKey);
  const t = texts[locale];
  const minutes = Math.round(CODE_TTL_MS / 60000);

  const { error } = await resend.emails.send({
    from,
    to: email,
    subject: t.subject,
    text: `${t.intro} ${code}\n${t.expires(minutes)}\n${t.ignore}`,
    html: `
      <div style="font-family:Arial,sans-serif;max-width:420px">
        <p>${t.intro}</p>
        <p style="font-size:32px;font-weight:bold;letter-spacing:8px">${code}</p>
        <p>${t.expires(minutes)}</p>
        <p style="color:#666;font-size:13px">${t.ignore}</p>
      </div>
    `,
  });

  if (error) {
    throw new Error(`Failed to send email: ${error.message}`);
  }
}