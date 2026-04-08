import React from "react";

export default function Input({
  label,
  value,
  onChange,
  placeholder,
  type = "text",
  error,
  className = "",
  disabled = false,
  icon,
  ...rest
}) {
  return (
    <div className={className}>
      {label && (
        <label className="mb-1.5 block text-sm font-medium text-gray-700 dark:text-gray-300">
          {label}
        </label>
      )}
      <div className="relative">
        {icon && (
          <div className="pointer-events-none absolute inset-y-0 left-0 flex items-center pl-3 text-gray-400">
            {icon}
          </div>
        )}
        <input
          type={type}
          value={value}
          onChange={onChange}
          placeholder={placeholder}
          disabled={disabled}
          className={`block w-full rounded-lg border bg-white px-3 py-2 text-sm text-gray-900 placeholder-gray-400 transition-colors focus:outline-none focus:ring-2 focus:ring-blue-500 dark:bg-gray-800 dark:text-gray-100 dark:placeholder-gray-500 ${icon ? "pl-10" : ""} ${error ? "border-red-500 focus:ring-red-500" : "border-gray-300 dark:border-gray-600"} ${disabled ? "cursor-not-allowed opacity-50" : ""}`}
          {...rest}
        />
      </div>
      {error && <p className="mt-1 text-sm text-red-600 dark:text-red-400">{error}</p>}
    </div>
  );
}
