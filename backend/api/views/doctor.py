"""
Doctor-Specific Views
Business logic for doctor operations: availability check-in, status updates, and shift management.

Planned endpoints (TODO: implement):
  GET  /doctor/availability/today/    - Load today's availability record (404 if not checked in)
  POST /doctor/availability/check-in/ - Create today's record (idempotent via get_or_create)
  PATCH /doctor/availability/today/   - Update status field on today's record
  GET  /doctor/availability/          - List all doctors' today records (nurse read-only)
"""
