import { PageHeader } from "@/components/layout/PageHeader";
import { PageThemeScope } from "@/components/layout/PageThemeScope";

// Bump these on each release — the only values this page should ever need
// updated.
const APP_VERSION = "1.0.0";
const BUILD_LABEL = "July 2026";
const COPYRIGHT_YEAR = 2026;
const COMPANY_NAME = "Ciesta";

export default function Settings() {
  return (
    <PageThemeScope theme="settings">
      <PageHeader title="Settings" />

      <div className="flex min-h-[60vh] flex-col items-center justify-center gap-6 px-4 text-center">
        <h2 className="text-2xl font-semibold tracking-tight">
          Executive Sales Dashboard
        </h2>

        <p className="text-muted-foreground text-sm">Version {APP_VERSION}</p>

        <div>
          <p className="text-muted-foreground text-sm">Developed by</p>
          <p className="text-base font-medium">{COMPANY_NAME}</p>
        </div>

        <div>
          <p className="text-muted-foreground text-sm">Powered by</p>
          <p className="text-base font-medium">React + Vite</p>
          <p className="text-base font-medium">Google Apps Script</p>
          <p className="text-base font-medium">Google Sheets</p>
        </div>

        <p className="text-muted-foreground text-sm">Build: {BUILD_LABEL}</p>

        <p className="text-muted-foreground text-xs">
          © {COPYRIGHT_YEAR} {COMPANY_NAME}. All rights reserved.
        </p>
      </div>
    </PageThemeScope>
  );
}
