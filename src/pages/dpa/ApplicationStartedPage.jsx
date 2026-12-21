// P14 — Application started successfully. Shown after contact verification
// completes and tokens are issued. Continue → the (minimal) application view.
import { useEffect } from "react";
import { Link, useLocation } from "react-router-dom";
import { CheckCircle2 } from "lucide-react";

import DpaNav from "@/components/dpa/DpaNav";
import DpaFooter from "@/components/dpa/DpaFooter";
import { Button } from "@/components/ui/button";
import { Card, CardContent } from "@/components/ui/card";
import { getDpaAccessToken } from "@/services/api/dpa.service";

export default function ApplicationStartedPage() {
  const location = useLocation();
  const reference = location.state?.reference ?? null;

  useEffect(() => {
    document.title = "Application started — Digital Procurement Agents";
  }, []);

  return (
    <div className="font-montserrat">
      <DpaNav />
      <main className="container flex max-w-md flex-col py-16 sm:py-24">
        <Card>
          <CardContent className="flex flex-col items-center pt-10 text-center">
            <CheckCircle2 className="h-14 w-14 text-green-600 dark:text-green-400" />
            <h1 className="mt-4 font-display text-2xl font-bold">
              Application started successfully
            </h1>
            <p className="mt-2 text-sm text-muted-foreground">
              Your account has been verified and a draft application created.
              Continue to complete your application, review the information
              before submitting, then track your status.
            </p>
            {reference && (
              <p className="mt-4 rounded-lg bg-muted/60 px-4 py-2 text-sm">
                Application reference:{" "}
                <span className="font-semibold">{reference}</span>
              </p>
            )}
            <Button asChild className="mt-6 w-full bg-brand-gradient text-brand-foreground">
              <Link to={getDpaAccessToken() ? "/dpa/application" : "/dpa/login"}>
                Continue application
              </Link>
            </Button>
            <p className="mt-4 text-xs text-muted-foreground">
              You can save your application and continue later, subject to the
              application deadline.
            </p>
          </CardContent>
        </Card>
      </main>
      <DpaFooter />
    </div>
  );
}
