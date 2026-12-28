import { Unsubscribe } from "@/features/reminders/unsubscribe";
export const metadata = {
  title: "Ihinto ang mga paalala | Dearbloom",
  robots: { index: false, follow: false },
  referrer: "no-referrer" as const,
};
export default function Page() {
  return <Unsubscribe />;
}
