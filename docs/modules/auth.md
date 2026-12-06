# Auth Module

## Purpose
OTP-based customer authentication and session management.

## Tables
- users
- otp_codes
- user_sessions

## APIs
- POST /api/v1/auth/otp/send
- POST /api/v1/auth/otp/verify
- GET /api/v1/auth/me
- POST /api/v1/auth/logout

## Current OTP Provider
ConsoleOtpProvider

## Future OTP Provider
Fast2SMS OTP after DLT approval.

## Session Strategy
JWT token contains user id and session id.
Session is validated from database.
Session duration: 7 days.
Logout revokes session.