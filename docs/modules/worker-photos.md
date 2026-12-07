# Worker Photos Module

## Purpose
Allow workers to upload job proof photos.

## Tables
- job_photos

## Photo Types
- BEFORE
- DURING
- AFTER
- PROOF

## API
- POST /api/v1/worker/jobs/:id/photos

## Rules
- Only assigned worker can upload.
- Max file size: 5MB.
- Allowed formats: JPG, PNG, WEBP.
- Storage provider is abstracted.