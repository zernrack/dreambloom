import "../globals.css";
import { InitialLanguage } from "@/lib/i18n/client";
export const metadata = {
  applicationName: "Dearbloom",
  title: "Dearbloom",
  robots: { index: false, follow: false },
};
export default function Layout({ children }: { children: React.ReactNode }) {
  return (
    <html lang="fil">
      <body>
        <InitialLanguage value="fil">{children}</InitialLanguage>
      </body>
    </html>
  );
}
