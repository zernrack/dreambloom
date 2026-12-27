import "../globals.css";
import { InitialLanguage } from "@/lib/i18n/client";
export const metadata = {
  title: "Dearbloom",
  description: "Pamukadkarin ang iyong mga salita. Isang hardin ng mga alaala.",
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
