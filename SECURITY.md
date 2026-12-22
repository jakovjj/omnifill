# Security Policy

## Reporting a Vulnerability

If you discover a security vulnerability in Omnifill, please email `contact@omnifill.net` with details and reproduction steps. Please do not open a public GitHub issue for security reports.

We aim to acknowledge reports within 48 hours and coordinate a fix before public disclosure.

## Operational Security Notes

- Always set a strong random `OMNIFILL_ENCRYPTION_KEY` (32+ bytes) in production so OAuth tokens, TOTP secrets, and integration credentials are encrypted at rest using AES-256-GCM.
- Never commit `.env` files, SQLite database files (`*.db`), logs, or real customer addresses.
- Set `OMNIFILL_ADMIN_EMAILS` explicitly in `.env` rather than hardcoding admin emails in source.
- Run with `OMNIFILL_ALLOW_UNENCRYPTED_DEV=0` (the default) in every non-local environment.
