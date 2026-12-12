import HomePage from "../page.tsx";
import { homeMetadata } from "../home-metadata.ts";
export function generateMetadata() {
  return homeMetadata(true);
}
export default HomePage;
