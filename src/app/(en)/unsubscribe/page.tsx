import { Unsubscribe } from "@/features/reminders/unsubscribe";
export const metadata = {
  title: "Stop reminders | Dearbloom",
  robots: { index: false, follow: false },
  referrer: "no-referrer" as const,
};
export default function Page() {
  return <Unsubscribe />;
}
