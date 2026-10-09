import { Studio } from "./studio";

// Cache Components hides this page with <Activity> instead of unmounting it, so the text and settings survive a trip to History.
export default function Home() {
  return <Studio />;
}
