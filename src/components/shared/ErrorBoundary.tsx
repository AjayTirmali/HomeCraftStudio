"use client";

import React from "react";
import Link from "next/link";

interface ErrorBoundaryState {
  hasError: boolean;
  message: string;
}

export class ErrorBoundary extends React.Component<
  { children: React.ReactNode },
  ErrorBoundaryState
> {
  constructor(props: { children: React.ReactNode }) {
    super(props);
    this.state = { hasError: false, message: "" };
  }

  static getDerivedStateFromError(error: Error): ErrorBoundaryState {
    return { hasError: true, message: error.message || "Unexpected error" };
  }

  render() {
    if (this.state.hasError) {
      return (
        <div className="flex h-screen w-screen flex-col items-center justify-center bg-[#060A14] p-6 text-center text-slate-200">
          <h2 className="text-xl font-semibold text-rose-400">
            Workspace Recovery Mode
          </h2>
          <p className="mt-2 max-w-md text-xs text-slate-400">
            {this.state.message}
          </p>
          <div className="mt-4 flex gap-3">
            <button
              type="button"
              onClick={() => this.setState({ hasError: false, message: "" })}
              className="rounded-lg bg-cyan-500 px-4 py-2 text-xs font-semibold text-slate-950"
            >
              Retry Render
            </button>
            <Link
              href="/dashboard"
              className="rounded-lg border border-slate-700 px-4 py-2 text-xs"
            >
              Back to Projects
            </Link>
          </div>
        </div>
      );
    }
    return this.props.children;
  }
}
