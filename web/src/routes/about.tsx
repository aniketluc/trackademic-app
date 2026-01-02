import { createFileRoute } from "@tanstack/react-router";
import { useEffect } from "react";

export const Route = createFileRoute("/about")({
  component: AboutComponent,
});

function AboutComponent() {
  useEffect(() => {
    document.title = "About | Trackademic";
  }, []);

  return <div>Hello "/about"!</div>;
}
