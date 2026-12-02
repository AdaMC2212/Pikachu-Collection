# Writing your stories

Each file in `pikachus/` is one Pikachu. Fill in the two fields at the top and write the story underneath the second `---` line, in plain paragraphs separated by a blank line.

```
---
name: Mount Fuji
dateBought: 2025-04-12
placeAcquired: Pokemon Center Tokyo DX, Japan
lat:
lng:
---
I found this one on the last day of the trip...

A second paragraph goes here.
```

- `name` is what appears on the brass plaque. Change it freely.
- `height` is the item's real height in cm (for example `height: 12`), so Pikachus stand at true size relative to each other in the cabinet. Left out, it is taken as 12 (a typical keychain plush).
- `lat` and `lng` place the pin on the globe. Leave them empty and ask Claude to fill them in from the places.
- A Pikachu with no story shows "Story coming soon."; one with no place has no pin.
