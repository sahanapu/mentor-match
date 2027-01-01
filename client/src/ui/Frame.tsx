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
  back = "Go back to MentorshipMatch",
  children,
}: {
  className?: string;
  back?: string;
  children: ReactNode;
}) {
  const hall = location.pathname.match(/^\/centers\/([a-z]+)\/?$/)?.[1];
  return (
    <div className={"atria " + className}>
      <div className="wrap">
        <nav className="backNav" aria-label="Back">
          <a
            className="back"
            href={hall ? "/dashboard?fromHall=" + hall : "/dashboard"}
          >
            <ArrowLeft /> {back}
          </a>
        </nav>
        <main>{children}</main>
        <Credits />
      </div>
    </div>
  );
}
