import { useEffect } from "react";
import { useLocation } from "wouter";

const CHECKOUT_URL = import.meta.env.VITE_OSCAR_CHECKOUT_URL || "";
const SUPPORT_EMAIL = "oscar@humanheartbeatai.co.uk";

export default function AccessBlocked() {
  const [, setLocation] = useLocation();

  useEffect(() => {
    if (CHECKOUT_URL) {
      if (CHECKOUT_URL.startsWith("/")) {
        setLocation(CHECKOUT_URL);
      } else {
        window.location.href = CHECKOUT_URL;
      }
    }
  }, []);

  return (
    <div
      className="min-h-screen bg-background text-foreground flex items-center justify-center px-6"
      data-testid="page-access-blocked"
    >
      <div className="max-w-sm w-full flex flex-col items-center gap-6 text-center">

        <div className="flex items-center justify-center w-10 h-10 rounded-xl bg-primary/10">
          <span className="font-display font-bold text-base text-primary">O</span>
        </div>

        <div className="flex flex-col gap-3">
          <p
            className="text-base font-semibold text-foreground"
            data-testid="text-blocked-headline"
          >
            OSCAR is a paid diagnostic experience.
          </p>
          <p
            className="text-sm text-muted-foreground leading-relaxed"
            data-testid="text-blocked-body"
          >
            If you have already purchased access, use the secure link sent to
            your email.
          </p>
          <p
            className="text-sm text-muted-foreground"
            data-testid="text-blocked-support"
          >
            For support, contact{" "}
            <a
              href={`mailto:${SUPPORT_EMAIL}`}
              className="underline underline-offset-4 hover:text-foreground transition-colors"
              data-testid="link-support-email"
            >
              {SUPPORT_EMAIL}
            </a>
          </p>
        </div>

        {CHECKOUT_URL && (
          <a
            href={CHECKOUT_URL}
            className="text-sm font-medium text-primary hover:underline underline-offset-4 transition-colors"
            data-testid="link-purchase-access"
          >
            Purchase access →
          </a>
        )}
      </div>
    </div>
  );
}
