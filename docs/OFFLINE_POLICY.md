# Offline and Unsaved-Change Policy

## Current behavior

The app is online-first. Reads and writes require the API unless the flow is explicitly unavailable or persisted locally by the platform.

## Required behavior for unsaved changes

- Unsaved form values must remain in memory until navigation intentionally discards them.
- Network mutations must expose an explicit error and retry action.
- Network failures must never silently discard a completed form.
- Local drafts may be stored persistently before submitting to the API.
- Final server persistence is the source of truth.

## Deferred behavior

Full offline synchronization, local database caching, and conflict resolution are deferred until explicitly approved. Conflicts must not silently overwrite server-owned data.
