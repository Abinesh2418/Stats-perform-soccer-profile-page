/**
 * ErrorBox — dark-themed error alert with red accent.
 */

import React from "react";

interface Props {
  message: string;
}

const ErrorBox: React.FC<Props> = ({ message }) => (
  <div
    className="glass-card border-red-500/30 bg-red-500/5 px-6 py-5 mb-6 flex items-start gap-4"
    role="alert"
  >
    <span className="text-2xl flex-shrink-0">🚫</span>
    <div>
      <p className="font-bold text-red-400">Something went wrong</p>
      <p className="text-sm mt-1 text-red-300/80">{message}</p>
    </div>
  </div>
);

export default ErrorBox;
