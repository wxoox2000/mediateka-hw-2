# Mediateka: product requirements

## Product

Mediateka is a REST API for a personal media list. Each user is one person who keeps their own list of books, movies, series and games. There is no frontend; clients call the API directly (for example with curl).

## Features

- **Account:** register, log in, log out, see the current user. Login uses a session cookie.
- **Media list:** add an item, view one item, edit it, delete it.
- **Browse:** list your own items, newest first, with an optional status filter and pagination.

Each item has a title, a type (`book`, `movie`, `series`, `game`), a status (`planned`, `in_progress`, `completed`), an optional rating and a completion date.

## Business rules

### Given by the customer

1. Users never see each other's items.
2. A rating is an integer from 1 to 5.
3. Only completed items have a rating.
4. There are no other rules or features.

### Current behavior, from the code (not confirmed by the customer)

- A new item is `planned` unless the request sets a status.
- When an item becomes `completed`, its completion date is set to the server time. It stays unchanged while the item stays `completed`. A user cannot set or change the completion date.
- Every status change is allowed, including `completed` back to `planned`.
- When an item leaves `completed`, its rating and completion date are cleared.
- A `completed` item may have no rating.
- A user cannot remove the rating of an item that stays `completed`: the API rejects `{"rating": null}`.
- A title is trimmed and has 1 to 100 characters. Titles may repeat, also for items of the same type.
- Another user's item looks like a missing item (404), not a forbidden one.
- An email is stored in lower case and must be unique. A password has at least 8 characters.
- A session lasts 7 days.
- A list page holds 1 to 100 items, 20 by default.
- The list ignores unknown query parameters.

## Open questions

None.
