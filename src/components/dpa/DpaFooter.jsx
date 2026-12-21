import { Link } from "react-router-dom";

// Minimal footer for the DPA public portal. Legal links point at the portal's
// own config-driven pages; the platform footer is not reused so the portal
// stays clearly scoped to the agent programme.
export default function DpaFooter() {
  return (
    <footer className="border-t border-border/60 bg-muted/30">
      <div className="container flex flex-col items-center justify-between gap-4 py-8 text-sm text-muted-foreground sm:flex-row">
        <p>
          i-SourcePlus Digital Procurement Agent Programme · Hyve Management
          Systems Limited
        </p>
        <div className="flex items-center gap-5">
          <Link to="/dpa/support" className="hover:text-foreground">
            Application Support
          </Link>
          <Link to="/dpa/privacy-notice" className="hover:text-foreground">
            Applicant Privacy Notice
          </Link>
          <Link to="/dpa/terms" className="hover:text-foreground">
            Terms of Participation
          </Link>
        </div>
      </div>
    </footer>
  );
}
