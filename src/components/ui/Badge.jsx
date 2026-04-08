import React from "react";

export default function Badge({ children, className = "", variant = "" }) {
  return (
    <span
      className={`inline-flex items-center rounded-full px-2.5 py-0.5 text-xs font-medium ${variant} ${className}`}
    >
      {children}
    </span>
  );
}
