to run npm run dev.

## JSON export

The `E` toolbar button downloads `knowledge-canvas-export.json`. The format
contains only the domain data required by the backend; canvas positions and
drawings are intentionally excluded.

```json
{
  "format": "knowledge-canvas",
  "version": 1,
  "words": [
    {
      "word": "Spring Boot",
      "tags": ["backend", "java"],
      "description": "Java application framework",
      "connections": ["H2"]
    },
    {
      "word": "H2",
      "tags": ["database"],
      "description": "In-memory database",
      "connections": ["Spring Boot"]
    }
  ]
}
```

`word` is unique in the editor, and connections are undirected. Each word
therefore lists the words it connects to. Tags remain embedded as `tags` on
each word because the app has no standalone tag metadata to export.
