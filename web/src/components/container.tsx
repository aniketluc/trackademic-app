import React from "react";

const Container = ({ children }: { children: React.ReactNode }) => {
  return <div className="container p-4 mx-auto max-w-xl">{children}</div>;
};

export default Container;
