import { cn } from "@/lib/utils";
import { createLink, type LinkComponent } from "@tanstack/react-router";
import type React from "react";

type BasicLinkProps = React.AnchorHTMLAttributes<HTMLAnchorElement> & {
  // other props
  ref: React.Ref<HTMLAnchorElement>;
};

const BasicLinkComponet = ({ className, ref, ...props }: BasicLinkProps) => {
  return <a ref={ref} {...props} className={cn("nav-link", className)} />;
};

const CreatedLinkComponent = createLink(BasicLinkComponet);

export const NavLink: LinkComponent<typeof BasicLinkComponet> = (props) => {
  return (
    <CreatedLinkComponent
      activeProps={{ className: "text-blue-500 font-bold" }}
      {...props}
    />
  );
};
