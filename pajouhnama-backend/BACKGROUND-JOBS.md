# Background jobs

Celery is configured in `config/celery.py`. Broker and result backend default
to Redis (`CELERY_BROKER_URL`, `CELERY_RESULT_BACKEND`).

For local development `CELERY_TASK_ALWAYS_EAGER=1` is the default, so tasks run
inline without a worker. Set it to `0` to use a real worker.

## Tasks (`workspace/tasks.py`)

| Task | Purpose |
|---|---|
| `deliver_due_reminders` | Delivers due, active, uncancelled reminders once (row-locked). |
| `deliver_saved_search_digests(frequency)` | Sends digest notifications for saved searches (`daily`, `weekly`, `monthly`) with duplicate suppression. |
| `scan_upcoming_deadlines(days=7)` | Notifies matching saved searches and watchlists about deadlines within the window. |

## Celery Beat schedule (`config/settings/base.py`)

| Schedule key | Task | Interval | Args |
|---|---|---|---|
| `deliver-due-reminders` | `workspace.tasks.deliver_due_reminders` | 60s | — |
| `deliver-daily-digests` | `workspace.tasks.deliver_saved_search_digests` | 1h | `["daily"]` |
| `deliver-weekly-digests` | `workspace.tasks.deliver_saved_search_digests` | 1h | `["weekly"]` |
| `deliver-monthly-digests` | `workspace.tasks.deliver_saved_search_digests` | 1h | `["monthly"]` |
| `scan-upcoming-deadlines` | `workspace.tasks.scan_upcoming_deadlines` | 1h | `[7]` |

## Notification rules

- Event matching reuses `workspace/alerts.py`.
- Immediate in-app rules are notified on events via
  `notify_saved_searches_of_event`.
- Watchlists are notified for matching events (organization, discipline,
  country, program) when `notify=True`.
- Duplicate suppression uses `(user, deduplication_key)` where the key combines
  user, opportunity, event type and version.

## Email

Email uses Django's configured backend (`EMAIL_BACKEND`), console by default.
No email is reported as sent unless the configured backend actually sends it.
