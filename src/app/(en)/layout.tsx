import "../globals.css";

export const metadata = {
  applicationName: "Dearbloom",
  title: "Dearbloom",
  robots: { index: false, follow: false },
};
export default function RootLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  return (
    <html lang="en">
      <body>{children}</body>
    </html>
  );
}
