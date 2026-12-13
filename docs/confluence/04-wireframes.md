Title: Package Delivery Status Tracker - Wireframes
Space: set when publishing

# Wireframes

Source: `docs/phase1-design.md` section 4 (text sketches). The sample numbers in the sketches follow the design; the running app knows `PKG-1001` to `PKG-1004` (see the design page for the differences).

## Screen A: default (idle)

```
+--------------------------------------+
| Package Delivery Status              |
|                                      |
| Tracking number: [______________]    |
| (Format: PKG-1234)                   |
| [ Track ]                            |
|                                      |
| Error:  (hidden)                     |
| Result: (hidden)                     |
+--------------------------------------+
```

## Screen B: empty input error

```
Tracking number: [______________]
[ Track ]

Error: Please enter a tracking number.
Result: (hidden)
```

## Screen C: invalid format error

```
Tracking number: [ABC-12_______]
[ Track ]

Error: Tracking number format must be PKG-1234.
Result: (hidden)
```

## Screen D: loading state (during the async lookup)

```
Tracking number: [PKG-1234_____] (disabled)
[ Track ] (disabled)

Loading: Looking up...   (visible)
Error: (hidden)
Result: (hidden)
```

## Screen E: success result

```
Tracking number: [PKG-1234_____]
[ Track ]

Result:
  Tracking: PKG-1234
  Status: In Transit

Error: (hidden)
```

## Screen F: not found

```
Tracking number: [PKG-9999_____]
[ Track ]

Error: Package not found. Please check the tracking number.
Result: (hidden)
```

## Screen G: service unavailable

```
Tracking number: [PKG-1234_____]
[ Track ]

Error: Service is temporarily unavailable. Please try again.
Result: (hidden)
```

## Elements in the built page (`src/index.html`)

- Heading "Package Delivery Tracker" with the subtitle "Enter your tracking number to check real-time package status".
- Label "Tracking Number", a text input with the placeholder `e.g. PKG-1001`, and a **Track** button.
- A hint line listing the sample numbers `PKG-1001`, `PKG-1002`, `PKG-1003`, `PKG-1004`.
- The "Looking up..." loading line, an error box, and a result box showing the tracking number and a status badge.
