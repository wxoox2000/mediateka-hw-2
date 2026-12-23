# Sort by rating

## Goal

A user sees their media list ordered by rating, highest first or lowest first, so they find their best or worst items without paging through the whole list.

The customer asked for this feature. It is a new customer decision, so PRD.md's "no other rules or features" does not block it.

## Behavior

Done when:

1. `GET /media` takes a `rating` query parameter with one of three values: `none`, `ascending` or `descending`. `none` is the default.
2. With `rating=none`, or with no `rating` parameter, the list comes as it does today: newest first.
3. With `rating=descending`, the highest rating comes first. With `rating=ascending`, the lowest rating comes first.
4. A sorted list still holds every item the same request returns without the sort. The sort changes only the order.
5. Items without a rating come after all rated items, in both directions.
6. Items with the same rating come in the order of the list without the sort: newest first. Items without a rating come in that order too.
7. The `status` filter and pagination work together with the sort. The sort orders the whole filtered list, and pages cut that order.
8. A `rating` value other than `none`, `ascending` or `descending` returns `400` with a validation error, as an invalid `status` does today.
9. Unknown query parameters are still ignored.
10. The list response has a top-level `rating` field with the sort it used, next to `page` and `perPage`. Without a `rating` parameter, the field is `none`.

## Edge cases

- A `completed` item without a rating counts as an item without a rating: it comes after all rated items.
- With `status=planned` or `status=in_progress`, no item has a rating, so the sorted list has the same order as the list without the sort.
- When no item has a rating, the sorted list has the same order as the list without the sort, in both directions.
- When the list does not change between requests, consecutive pages of a sorted list repeat no item and skip no item.
- An empty list stays empty with the sort, with `totalItems: 0`.
- Other users' items never appear in a sorted list.
- A misspelled parameter name, such as `ratnig=descending`, is ignored like any unknown parameter: the list comes newest first, and the response field `rating` is `none`.

## Out of scope

- Sorting by any other field: title, date, type or status.
- Sorting by several fields that the client chooses.
- A filter for items without a rating.
- A filter by type: it is a separate task in ROADMAP.md.
- Any change to the rating or status rules, and the open questions in PRD.md.

## Open questions

None.
