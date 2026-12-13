import type { LocalePageProps } from "../../../page-locales.ts";
import renderDemoPage from "../../../DemoPage.tsx";
import Meeting from "../../../examples/meeting/Meeting.tsx";

export default function MeetingPage(props: LocalePageProps) {
  return renderDemoPage(Meeting, props);
}
