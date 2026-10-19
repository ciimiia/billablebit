import "server-only";

const FROM_EMAIL = process.env.EMAIL_FROM || "BillableBit <onboarding@resend.dev>";

/** True when RESEND_API_KEY is configured; the app works fully without it, sendEmail just no-ops. */
export const emailEnabled = Boolean(process.env.RESEND_API_KEY);

export async function sendEmail(params: { to: string[]; subject: string; text: string }): Promise<void> {
  const to = params.to.filter(Boolean);
  if (!emailEnabled || to.length === 0) {
    console.log(`[email disabled] ${params.subject} -> ${to.join(", ") || "(no recipients)"}`);
    return;
  }

  try {
    const { Resend } = await import("resend");
    const resend = new Resend(process.env.RESEND_API_KEY);
    await resend.emails.send({ from: FROM_EMAIL, to, subject: params.subject, text: params.text });
  } catch (err) {
    console.error("Failed to send email:", err);
  }
}
