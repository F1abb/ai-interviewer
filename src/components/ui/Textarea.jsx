import React from "react";

export default function Textarea({
  label,
  value,
  onChange,
  placeholder,
  rows = 4,
  error,
  className = "",
  maxLength,
  ...rest
}) {
  const charCount = value ? value.length : 0;

  return (
    <div className={className}>
      {label && (
        <label className="mb-1.5 block text-sm font-medium text-gray-700 dark:text-gray-300">
          {label}
        </label>
      )}
      <textarea
        value={value}
        onChange={onChange}
        placeholder={placeholder}
        rows={rows}
        maxLength={maxLength}
        className={`block w-full rounded-lg border bg-white px-3 py-2 text-sm text-gray-900 placeholder-gray-400 transition-colors focus:outline-none focus:ring-2 focus:ring-blue-500 dark:bg-gray-800 dark:text-gray-100 dark:placeholder-gray-500 ${error ? "border-red-500 focus:ring-red-500" : "border-gray-300 dark:border-gray-600"}`}
        {...rest}
      />
      <div className="mt-1 flex justify-between">
        {error && <p className="text-sm text-red-600 dark:text-red-400">{error}</p>}
        {maxLength != null && (
          <p className="ml-auto text-xs text-gray-400">
            {charCount}/{maxLength}
          </p>
        )}
      </div>
    </div>
  );
}
