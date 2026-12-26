/** The page around every building, the admin tools and the About pages. */
import "@fontsource-variable/inter/index.css";
import "../centers.css";
import "./shared.css";
import "../centers/extra.css";
import type { ReactNode } from "react";
import { ArrowLeft } from "lucide-react";
import { Credits } from "./Credits";

export function Frame({
  className = "",
  back = "Go back to Atria",
  children,
}: {
  className?: string;
  back?: string;
  children: ReactNode;
}) {
  return (
    <div className={"atria " + className}>
      <div className="wrap">
        <a className="back" href="/dashboard">
          <ArrowLeft /> {back}
        </a>
        <main>{children}</main>
        <Credits />
      </div>
    </div>
  );
}
