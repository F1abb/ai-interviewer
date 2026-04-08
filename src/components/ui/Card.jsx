import React from "react";

export default function Card({ children, className = "", padding = true }) {
  return (
    <div
      className={`rounded-xl border border-gray-200 bg-white shadow-sm dark:border-gray-700 dark:bg-gray-800 ${padding ? "p-6" : ""} ${className}`}
    >
      {children}
    </div>
  );
}
