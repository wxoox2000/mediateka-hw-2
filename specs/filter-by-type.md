# Filter by type

## Goal

A user sees only the media types they choose, such as only books, or books and movies together, so they find items of one kind without paging through the whole list.

The customer asked for this feature. It is a new customer decision, so PRD.md's "no other rules or features" does not block it.

## Behavior

Done when:

1. `GET /media` takes a `type` query parameter: a comma-separated list of one or more media types, such as `type=book` or `type=book,movie`. The types are `book`, `movie`, `series` and `game`.
2. With a `type` parameter, the list holds only items whose type is one of the listed types.
3. Without a `type` parameter, the list holds items of every type, as it does today.
4. Each value is trimmed before it is checked: `type=book, movie` returns the same list as `type=book,movie`.
5. A repeated type counts once: `type=book,book` returns the same list as `type=book`.
6. The request returns `400` with a validation error for the `type` field when any value in the list is invalid. A value is invalid when, after trimming, it is empty or is not one of the four types written in lower case.
7. The request returns `400` with a validation error for the `type` field when the `type` parameter appears more than once, such as `type=book&type=movie`.
8. The type filter and the `status` filter combine with "and": `type=book,movie&status=completed` returns completed books and completed movies.
9. The `rating` sort orders the whole filtered list, and pages cut that order. Without a sort, the filtered list comes newest first.
10. `totalItems` and `totalPages` count only the items that match the filters.
11. The list response keeps its current fields: `items`, `page`, `perPage`, `rating`, `totalItems`, `totalPages`. It has no field that echoes the type filter.
12. Unknown query parameters are still ignored.

## Edge cases

- Invalid values, each a `400`: `type=film` (unknown type), `type=Book` (upper case), `type=` (empty), `type=book,,movie` and `type=book,` (empty element), `type=book, ,movie` (element empty after trimming).
- One invalid value fails the whole request: `type=book,film` returns `400`, not the books.
- A filter that no item matches returns an empty list with `totalItems: 0`. It is not an error.
- A filter that lists all four types returns the same list as no filter.
- When the list does not change between requests, consecutive pages of a filtered list repeat no item and skip no item.
- Other users' items never appear in a filtered list.
- A misspelled parameter name, such as `tpye=book`, is ignored like any unknown parameter: the list holds items of every type.

## Out of scope

- An exclusive filter, such as "every type except `game`".
- Several values in the `status` filter: it keeps taking one status.
- Filters by any other field: title, rating or date.
- Counts of items per type in the response.
- New media types or changes to the existing ones.
- Any change to the rating or status rules.

## Open questions

None.
