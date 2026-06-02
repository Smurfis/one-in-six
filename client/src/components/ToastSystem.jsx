import React from "react";
import { AlertTriangle, CheckCircle2, Info, X, XCircle } from "lucide-react";

export const APP_TOAST_EVENT = "one-in-six:toast";

const ICON_BY_KIND = {
  success: CheckCircle2,
  info: Info,
  warning: AlertTriangle,
  error: XCircle
};

function normalizeToastKind(value) {
  const kind = String(value || "success").trim().toLowerCase();
  if (kind === "info" || kind === "warning" || kind === "error") {
    return kind;
  }
  if (kind === "danger") {
    return "error";
  }
  return "success";
}

export function emitAppToast(detail) {
  if (typeof window === "undefined") {
    return;
  }

  window.dispatchEvent(new CustomEvent(APP_TOAST_EVENT, { detail: detail || {} }));
}

export function createToastPayload(input = {}) {
  const kind = normalizeToastKind(input.kind || input.type);
  const message = String(input.message || input.body || "").trim();

  return {
    id: String(input.id || "").trim() || `toast-${crypto.randomUUID()}`,
    kind,
    title:
      String(input.title || "").trim() ||
      (kind === "error" ? "Error" : kind === "warning" ? "Warning" : kind === "info" ? "Info" : "Success"),
    message,
    fullMessage: String(input.fullMessage || message).trim(),
    createdAt: String(input.createdAt || new Date().toISOString()),
    duration: Math.max(1800, Math.min(12000, Number(input.duration) || 5200))
  };
}

export function ToastSystem({ toasts = [], onDismiss, onOpenDetails, shape = "block" }) {
  if (!Array.isArray(toasts) || toasts.length === 0) {
    return null;
  }

  const shapeClass = shape === "rounded" ? "rounded" : "block";

  return (
    <div className="toast-stack" role="region" aria-label="System notifications" aria-live="polite">
      {toasts.map((toast) => {
        const Icon = ICON_BY_KIND[toast.kind] || ICON_BY_KIND.success;
        const isError = toast.kind === "error";

        return (
          <article
            className={`toast-card toast-${toast.kind} ${shapeClass} ${isError ? "is-clickable" : ""}`.trim()}
            key={toast.id}
            onClick={() => {
              if (!isError || !onOpenDetails) {
                return;
              }
              onOpenDetails(toast);
            }}
          >
            <div className="toast-main">
              <span className="toast-icon-wrap" aria-hidden="true">
                <Icon className="toast-icon" size={20} strokeWidth={2.4} />
              </span>
              <div className="toast-content">
                <div className="toast-title">{toast.title}</div>
                {toast.message ? <div className="toast-message">{toast.message}</div> : null}
              </div>
              <button
                aria-label="Dismiss notification"
                className="toast-close"
                onClick={(event) => {
                  event.stopPropagation();
                  if (onDismiss) {
                    onDismiss(toast.id);
                  }
                }}
                title="Dismiss"
                type="button"
              >
                <X size={16} />
              </button>
            </div>
            <div className="toast-progress-track">
              <span className="toast-progress-bar" style={{ animationDuration: `${toast.duration}ms` }} />
            </div>
          </article>
        );
      })}
    </div>
  );
}
